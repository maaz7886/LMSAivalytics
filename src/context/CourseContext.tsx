'use client';

import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Course, CurriculumModule, CourseSubmodule } from '@/types';
import {
  flagshipCourse,
  flagshipCoursesList,
  initialCurriculumModules,
} from '@/data/flagshipCourseData';
import { supabase, isSupabaseConfigured } from '@/lib/supabase/client';
import { useAuth } from '@/context/AuthContext';
import { toYouTubeEmbedUrl } from '@/lib/videoUtils';
import { parseVideoUrl } from '@/lib/video-parser';
import { createDebouncedTrigger } from '@/lib/realtimeDebounce';

interface AdminAddModuleParams {
  courseId?: string;
  title: string;
  subtitle: string;
  weeks: string;
  certificationName?: string;
}

interface AdminEditModuleParams {
  moduleId: string;
  title: string;
  subtitle: string;
  weeks: string;
  certificationName?: string;
}

interface AdminAddSubmoduleParams {
  moduleId: string;
  title: string;
  description: string;
  duration?: string;
  videoUrl?: string;
  videoProvider?: 'youtube' | 'bunny';
  bunnyLibraryId?: string;
  bunnyVideoId?: string;
  notesUrl?: string;
  type?: 'video' | 'interactive' | 'challenge' | 'reading';
  takeaways?: string[];
}

interface AdminEditSubmoduleParams {
  submoduleId: string;
  title: string;
  description: string;
  duration?: string;
  videoUrl?: string;
  videoProvider?: 'youtube' | 'bunny';
  bunnyLibraryId?: string;
  bunnyVideoId?: string;
  notesUrl?: string;
  type?: 'video' | 'interactive' | 'challenge' | 'reading';
  takeaways?: string[];
}

interface CourseContextType {
  courses: Course[];
  activeCourse: Course;
  modules: CurriculumModule[];
  completedLessonIds: string[];
  courseProgress: number;
  totalLessons: number;
  completedLessonsCount: number;
  isLoading: boolean;
  // Admin Operations
  adminAddModule: (params: AdminAddModuleParams) => Promise<CurriculumModule>;
  adminEditModule: (params: AdminEditModuleParams) => Promise<void>;
  adminDeleteModule: (moduleId: string) => Promise<void>;
  adminAddSubmodule: (params: AdminAddSubmoduleParams) => Promise<CourseSubmodule>;
  adminEditSubmodule: (params: AdminEditSubmoduleParams) => Promise<void>;
  adminDeleteSubmodule: (submoduleId: string) => Promise<void>;
  // Learner Operations
  toggleLessonComplete: (lessonId: string) => Promise<void>;
  isLessonCompleted: (lessonId: string) => boolean;
  getCourseById: (courseId: string) => Course | undefined;
  getModuleById: (moduleId: string) => CurriculumModule | undefined;
  getSubmoduleById: (submoduleId: string) => CourseSubmodule | undefined;
  refreshCourseData: () => Promise<void>;
}

const CourseContext = createContext<CourseContextType | undefined>(undefined);

const MODULES_STORAGE_KEY = 'aivalytics_lms_curriculum_modules_v3';
const COMPLETED_LESSONS_STORAGE_KEY = 'aivalytics_lms_completed_lessons_v3';

export const CourseProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [courses, setCourses] = useState<Course[]>(flagshipCoursesList);
  const [modules, setModules] = useState<CurriculumModule[]>(initialCurriculumModules);

  // Hydrate cached modules from localStorage on client mount
  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem(MODULES_STORAGE_KEY);
        if (stored) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed) && parsed.length > 0) {
            // Automatically normalize any stored YouTube links to embed format
            const sanitized = parsed.map((m: CurriculumModule) => ({
              ...m,
              submodules: (m.submodules || []).map((s: CourseSubmodule) => ({
                ...s,
                videoProvider: s.videoProvider === 'bunny' ? ('bunny' as const) : ('youtube' as const),
                videoUrl:
                  s.videoProvider === 'bunny'
                    ? undefined
                    : s.videoUrl
                    ? toYouTubeEmbedUrl(s.videoUrl) || s.videoUrl
                    : s.videoUrl,
              })),
            }));
            setModules(sanitized);
          }
        }
      } catch (err) {
        console.error('Failed to load cached modules:', err);
      }
    }
  }, []);

  const [lessonProgress, setLessonProgress] = useState<{ ownerId: string | null; ids: string[] }>({
    ownerId: null,
    ids: [],
  });

  const [isLoading, setIsLoading] = useState<boolean>(true);

  const userId = user?.id;
  const activeUserIdRef = useRef<string | undefined>(userId);
  activeUserIdRef.current = userId;
  const userLessonKey = userId ? `aivalytics_lms_completed_lessons_${userId}` : null;

  const completedLessonIds = useMemo(
    () => (userId && lessonProgress.ownerId === userId ? lessonProgress.ids : []),
    [userId, lessonProgress]
  );

  // Hydrate per-user completed lessons atomically when active user changes
  useEffect(() => {
    if (!userId || !userLessonKey || typeof window === 'undefined') {
      setLessonProgress({ ownerId: null, ids: [] });
      return;
    }

    let cachedIds: string[] = [];
    try {
      const stored = localStorage.getItem(userLessonKey);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) cachedIds = parsed;
      }
    } catch {
      // Ignore cache read error
    }
    setLessonProgress({ ownerId: userId, ids: cachedIds });
  }, [userId, userLessonKey]);

  // Persist modules and per-user lesson progress only when ownerId matches the active user
  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(MODULES_STORAGE_KEY, JSON.stringify(modules));
        if (userId && userLessonKey && lessonProgress.ownerId === userId) {
          localStorage.setItem(userLessonKey, JSON.stringify(lessonProgress.ids));
        }
      } catch (err) {
        console.error('Failed to cache course state:', err);
      }
    }
  }, [modules, lessonProgress, userId, userLessonKey]);

  // Fetch course, modules, lessons and user progress in parallel from Supabase Postgres
  const fetchCourseDataFromDb = useCallback(async () => {
    const targetUserId = userId;
    if (!isSupabaseConfigured || !targetUserId) {
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);

      const [{ data: courseRows, error: courseErr }, { data: progressData, error: progErr }] =
        await Promise.all([
          supabase
            .from('Course')
            .select(`
              id,
              code,
              title,
              description,
              category,
              modules:CourseModule (
                id,
                title,
                subtitle,
                weeks,
                certificationName,
                order,
                courseId,
                lessons:Lesson (
                  id,
                  title,
                  description,
                  order,
                  durationMin,
                  videoUrl,
                  video_provider,
                  bunny_library_id,
                  bunny_video_id,
                  notesUrl,
                  type,
                  moduleId
                )
              )
            `)
            .eq('code', 'AINPM-101')
            .maybeSingle(),
          supabase
            .from('UserLessonProgress')
            .select('lessonId, completed')
            .eq('userId', targetUserId),
        ]);

      if (activeUserIdRef.current !== targetUserId) return;

      if (courseErr) {
        console.warn('Supabase course fetch notice:', courseErr.message);
      } else if (courseRows && courseRows.modules && courseRows.modules.length > 0) {
        const sortedModules = (courseRows.modules as any[])
          .sort((a, b) => a.order - b.order)
          .map((m, idx) => {
            const sortedLessons = (m.lessons || []).sort((a: any, b: any) => a.order - b.order);
            const submodules: CourseSubmodule[] = sortedLessons.map((l: any, lIdx: number) => {
              const provider: 'youtube' | 'bunny' =
                l.video_provider === 'bunny' ? 'bunny' : 'youtube';
              return {
                id: l.id,
                moduleId: m.id,
                subpartCode: `${m.order || idx + 1}.${l.order || lIdx + 1}`,
                title: l.title,
                description: l.description || '',
                duration: `${l.durationMin || 45}m`,
                videoProvider: provider,
                bunnyLibraryId: l.bunny_library_id || undefined,
                bunnyVideoId: l.bunny_video_id || undefined,
                videoUrl:
                  provider === 'bunny'
                    ? undefined
                    : (l.videoUrl && toYouTubeEmbedUrl(l.videoUrl)) ||
                      l.videoUrl ||
                      'https://example.com/videos/module-1-lesson',
                notesUrl: l.notesUrl || undefined,
                type: l.type || 'video',
                isCompleted: false,
                order: l.order || lIdx + 1,
                takeaways: ['Key framework application & execution best practices.'],
                resources: [
                  {
                    name: `${l.title.replace(/\s+/g, '_')}_Study_Guide.pdf`,
                    url: l.notesUrl || '',
                    size: l.notesUrl ? 'Google Drive notes' : '1.8 MB',
                  },
                ],
              };
            });

            return {
              id: m.id,
              courseId: m.courseId || courseRows.id,
              moduleNumber: m.order || idx + 1,
              title: m.title,
              subtitle: m.subtitle || '',
              weeks: m.weeks || `Weeks ${(idx * 4) + 1}–${(idx + 1) * 4}`,
              certificationName: m.certificationName || `${m.title} Certified`,
              order: m.order || idx + 1,
              status: idx === 0 ? ('active' as const) : ('upcoming' as const),
              submodules,
            };
          });

        setModules(sortedModules);
      }

      if (!progErr && progressData && activeUserIdRef.current === targetUserId) {
        const completedIds = progressData
          .filter((p: any) => p.completed)
          .map((p: any) => p.lessonId);
        setLessonProgress({ ownerId: targetUserId, ids: completedIds });
      }
    } catch (err) {
      console.error('Failed to sync course data from DB:', err);
    } finally {
      setIsLoading(false);
    }
  }, [userId]);

  // Realtime subscription for CourseModule and Lesson changes (debounced)
  useEffect(() => {
    fetchCourseDataFromDb();

    if (!isSupabaseConfigured || !userId) return;

    const debouncedRefresh = createDebouncedTrigger(fetchCourseDataFromDb, 450);
    const channel = supabase
      .channel('realtime:curriculum')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'CourseModule' }, () => {
        debouncedRefresh.trigger();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'Lesson' }, () => {
        debouncedRefresh.trigger();
      })
      .subscribe();

    return () => {
      debouncedRefresh.cancel();
      supabase.removeChannel(channel);
    };
  }, [fetchCourseDataFromDb, userId]);

  // Derived metrics
  const allSubmodules = useMemo(() => modules.flatMap((m) => m.submodules), [modules]);
  const totalLessons = allSubmodules.length;
  const completedLessonsCount = allSubmodules.filter((s) =>
    completedLessonIds.includes(s.id)
  ).length;

  const courseProgress =
    totalLessons > 0 ? Math.round((completedLessonsCount / totalLessons) * 100) : 0;

  // Active course with dynamically computed metrics
  const activeCourse: Course = useMemo(
    () => ({
      ...flagshipCourse,
      totalModules: modules.length,
      totalLessons,
      completedLessons: completedLessonsCount,
      progress: courseProgress,
      modules,
    }),
    [modules, totalLessons, completedLessonsCount, courseProgress]
  );

  const currentCourses = useMemo(() => [activeCourse], [activeCourse]);

  // Helper getters
  const getCourseById = (courseId: string) => {
    return currentCourses.find((c) => c.id === courseId || c.code.toLowerCase() === courseId.toLowerCase()) || activeCourse;
  };

  const getModuleById = (moduleId: string) => {
    return modules.find((m) => m.id === moduleId);
  };

  const getSubmoduleById = (submoduleId: string) => {
    return allSubmodules.find((s) => s.id === submoduleId);
  };

  const isLessonCompleted = (lessonId: string) => {
    return completedLessonIds.includes(lessonId);
  };

  // Learner Action: Toggle lesson completion with DB persistence
  const toggleLessonComplete = async (lessonId: string) => {
    if (!user?.id) return;
    const targetUserId = user.id;
    const isCurrentlyDone = completedLessonIds.includes(lessonId);
    const nextCompleted = !isCurrentlyDone;

    // 1. Optimistic update scoped to current owner
    setLessonProgress((prev) => {
      const currentIds = prev.ownerId === targetUserId ? prev.ids : [];
      const nextIds = currentIds.includes(lessonId)
        ? currentIds.filter((id) => id !== lessonId)
        : [...currentIds, lessonId];
      return { ownerId: targetUserId, ids: nextIds };
    });

    // 2. Persist to UserLessonProgress in Supabase
    if (isSupabaseConfigured) {
      try {
        await supabase.from('UserLessonProgress').upsert(
          {
            userId: targetUserId,
            lessonId,
            completed: nextCompleted,
            completedAt: nextCompleted ? new Date().toISOString() : null,
          },
          { onConflict: 'userId,lessonId' }
        );
      } catch (err) {
        console.error('Error saving lesson progress to DB:', err);
      }
    }
  };

  // Admin Action: Add Module with DB persistence
  const adminAddModule = async ({
    title,
    subtitle,
    weeks,
    certificationName,
  }: AdminAddModuleParams): Promise<CurriculumModule> => {
    const nextNumber = modules.length + 1;
    const tempId = `mod_${Date.now()}`;
    const newModule: CurriculumModule = {
      id: tempId,
      courseId: activeCourse.id,
      moduleNumber: nextNumber,
      title: title.trim(),
      subtitle: subtitle.trim(),
      weeks: weeks.trim(),
      certificationName: certificationName?.trim() || `${title.trim()} Certified`,
      order: nextNumber,
      status: 'upcoming',
      submodules: [],
    };

    setModules((prev) => [...prev, newModule]);

    if (isSupabaseConfigured) {
      try {
        const { data: dbMod, error } = await supabase
          .from('CourseModule')
          .insert({
            courseId: activeCourse.id,
            title: title.trim(),
            subtitle: subtitle.trim(),
            weeks: weeks.trim(),
            certificationName: certificationName?.trim() || `${title.trim()} Certified`,
            order: nextNumber,
          })
          .select()
          .single();

        if (!error && dbMod) {
          const persisted: CurriculumModule = {
            ...newModule,
            id: dbMod.id,
          };
          setModules((prev) => prev.map((m) => (m.id === tempId ? persisted : m)));
          return persisted;
        }
      } catch (err) {
        console.error('Error inserting CourseModule to DB:', err);
      }
    }

    return newModule;
  };

  // Admin Action: Edit Module with DB persistence
  const adminEditModule = async ({
    moduleId,
    title,
    subtitle,
    weeks,
    certificationName,
  }: AdminEditModuleParams) => {
    setModules((prev) =>
      prev.map((m) => {
        if (m.id !== moduleId) return m;
        return {
          ...m,
          title: title.trim(),
          subtitle: subtitle.trim(),
          weeks: weeks.trim(),
          certificationName: certificationName ? certificationName.trim() : m.certificationName,
        };
      })
    );

    if (isSupabaseConfigured) {
      try {
        await supabase
          .from('CourseModule')
          .update({
            title: title.trim(),
            subtitle: subtitle.trim(),
            weeks: weeks.trim(),
            certificationName: certificationName?.trim(),
          })
          .eq('id', moduleId);
      } catch (err) {
        console.error('Error updating CourseModule in DB:', err);
      }
    }
  };

  // Admin Action: Delete Module with DB persistence
  const adminDeleteModule = async (moduleId: string) => {
    setModules((prev) => {
      const filtered = prev.filter((m) => m.id !== moduleId);
      return filtered.map((m, idx) => ({
        ...m,
        moduleNumber: idx + 1,
        order: idx + 1,
      }));
    });

    if (isSupabaseConfigured) {
      try {
        await supabase.from('CourseModule').delete().eq('id', moduleId);
      } catch (err) {
        console.error('Error deleting CourseModule from DB:', err);
      }
    }
  };

  // Admin Action: Add Sub-module (Lesson) with DB persistence
  const adminAddSubmodule = async ({
    moduleId,
    title,
    description,
    duration = '45m',
    videoUrl,
    videoProvider,
    bunnyLibraryId,
    bunnyVideoId,
    notesUrl,
    type = 'video',
    takeaways = [],
  }: AdminAddSubmoduleParams): Promise<CourseSubmodule> => {
    const targetModule = modules.find((m) => m.id === moduleId);
    const modNumber = targetModule?.moduleNumber || 1;
    const currentSubCount = (targetModule?.submodules.length || 0) + 1;
    const tempId = `sub_${Date.now()}`;
    const durationMin = parseInt(duration) || 45;
    const trimmedVideoInput = videoUrl?.trim() || '';
    const parsedVideo = trimmedVideoInput ? parseVideoUrl(trimmedVideoInput) : null;

    let resolvedProvider: 'youtube' | 'bunny' = 'youtube';
    let resolvedBunnyLibraryId: string | undefined;
    let resolvedBunnyVideoId: string | undefined;
    let normalizedVideoUrl: string | undefined;

    if (videoProvider === 'bunny' && bunnyLibraryId && bunnyVideoId) {
      resolvedProvider = 'bunny';
      resolvedBunnyLibraryId = bunnyLibraryId.trim();
      resolvedBunnyVideoId = bunnyVideoId.trim();
      normalizedVideoUrl = undefined;
    } else if (parsedVideo?.provider === 'bunny') {
      resolvedProvider = 'bunny';
      resolvedBunnyLibraryId = parsedVideo.libraryId;
      resolvedBunnyVideoId = parsedVideo.videoId;
      // Never store a pre-signed Bunny URL in the database
      normalizedVideoUrl = undefined;
    } else if (parsedVideo?.provider === 'youtube') {
      resolvedProvider = 'youtube';
      normalizedVideoUrl =
        toYouTubeEmbedUrl(trimmedVideoInput) || `https://www.youtube.com/embed/${parsedVideo.videoId}`;
    } else {
      resolvedProvider = 'youtube';
      normalizedVideoUrl = trimmedVideoInput || 'https://example.com/videos/lecture-placeholder';
    }

    const cleanedNotesUrl = notesUrl?.trim() || undefined;

    const newSubmodule: CourseSubmodule = {
      id: tempId,
      moduleId,
      subpartCode: `${modNumber}.${currentSubCount}`,
      title: title.trim(),
      description: description.trim(),
      duration: `${durationMin}m`,
      videoProvider: resolvedProvider,
      bunnyLibraryId: resolvedBunnyLibraryId,
      bunnyVideoId: resolvedBunnyVideoId,
      videoUrl: normalizedVideoUrl,
      notesUrl: cleanedNotesUrl,
      type,
      isCompleted: false,
      order: currentSubCount,
      takeaways: takeaways.length > 0 ? takeaways : ['Key framework application & execution best practices.'],
      resources: [
        {
          name: `${title.replace(/\s+/g, '_')}_Study_Guide.pdf`,
          url: cleanedNotesUrl || '',
          size: cleanedNotesUrl ? 'Google Drive notes' : '1.8 MB',
        },
      ],
    };

    const previousModules = modules;
    setModules((prev) =>
      prev.map((m) => {
        if (m.id !== moduleId) return m;
        return {
          ...m,
          submodules: [...m.submodules, newSubmodule],
        };
      })
    );

    if (isSupabaseConfigured) {
      const generatedId =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : tempId;

      const { data: dbLesson, error } = await supabase
        .from('Lesson')
        .insert({
          id: generatedId,
          moduleId,
          title: title.trim(),
          description: description.trim(),
          durationMin,
          videoUrl: normalizedVideoUrl || null,
          video_provider: resolvedProvider,
          bunny_library_id: resolvedBunnyLibraryId || null,
          bunny_video_id: resolvedBunnyVideoId || null,
          notesUrl: cleanedNotesUrl || null,
          type,
          order: currentSubCount,
        })
        .select()
        .single();

      if (error || !dbLesson) {
        setModules(previousModules);
        throw new Error(error?.message || 'Failed to save lecture to database.');
      }

      const persisted: CourseSubmodule = {
        ...newSubmodule,
        id: dbLesson.id,
      };
      setModules((prev) =>
        prev.map((m) => {
          if (m.id !== moduleId) return m;
          return {
            ...m,
            submodules: m.submodules.map((s) => (s.id === tempId ? persisted : s)),
          };
        })
      );
      return persisted;
    }

    return newSubmodule;
  };

  // Admin Action: Edit Submodule with DB persistence
  const adminEditSubmodule = async ({
    submoduleId,
    title,
    description,
    duration,
    videoUrl,
    videoProvider,
    bunnyLibraryId,
    bunnyVideoId,
    notesUrl,
    type,
    takeaways,
  }: AdminEditSubmoduleParams) => {
    const durationMin = duration ? parseInt(duration) || 45 : undefined;
    const hasVideoChange =
      videoUrl !== undefined || videoProvider !== undefined || bunnyLibraryId !== undefined || bunnyVideoId !== undefined;

    let nextProvider: 'youtube' | 'bunny' | undefined;
    let nextBunnyLibraryId: string | null | undefined;
    let nextBunnyVideoId: string | null | undefined;
    let nextVideoUrl: string | null | undefined;

    if (hasVideoChange) {
      const trimmedVideoInput = videoUrl?.trim() || '';
      const parsedVideo = trimmedVideoInput ? parseVideoUrl(trimmedVideoInput) : null;

      if (videoProvider === 'bunny' && bunnyLibraryId && bunnyVideoId) {
        nextProvider = 'bunny';
        nextBunnyLibraryId = bunnyLibraryId.trim();
        nextBunnyVideoId = bunnyVideoId.trim();
        nextVideoUrl = null;
      } else if (parsedVideo?.provider === 'bunny') {
        nextProvider = 'bunny';
        nextBunnyLibraryId = parsedVideo.libraryId;
        nextBunnyVideoId = parsedVideo.videoId;
        // Never store a pre-signed Bunny URL in the database
        nextVideoUrl = null;
      } else if (parsedVideo?.provider === 'youtube') {
        nextProvider = 'youtube';
        nextBunnyLibraryId = null;
        nextBunnyVideoId = null;
        nextVideoUrl =
          toYouTubeEmbedUrl(trimmedVideoInput) || `https://www.youtube.com/embed/${parsedVideo.videoId}`;
      } else {
        nextProvider = 'youtube';
        nextBunnyLibraryId = null;
        nextBunnyVideoId = null;
        nextVideoUrl = trimmedVideoInput || null;
      }
    }

    const cleanedNotesUrl = notesUrl !== undefined ? notesUrl.trim() || undefined : undefined;

    const previousModules = modules;
    setModules((prev) =>
      prev.map((m) => {
        const hasSub = m.submodules.some((s) => s.id === submoduleId);
        if (!hasSub) return m;

        return {
          ...m,
          submodules: m.submodules.map((s) => {
            if (s.id !== submoduleId) return s;
            const nextNotesUrl = notesUrl !== undefined ? cleanedNotesUrl : s.notesUrl;
            const nextTitle = title.trim();
            return {
              ...s,
              title: nextTitle,
              description: description.trim(),
              duration: duration ? duration.trim() : s.duration,
              videoProvider: nextProvider !== undefined ? nextProvider : s.videoProvider,
              bunnyLibraryId:
                nextBunnyLibraryId !== undefined ? nextBunnyLibraryId || undefined : s.bunnyLibraryId,
              bunnyVideoId:
                nextBunnyVideoId !== undefined ? nextBunnyVideoId || undefined : s.bunnyVideoId,
              videoUrl: nextVideoUrl !== undefined ? nextVideoUrl || undefined : s.videoUrl,
              notesUrl: nextNotesUrl,
              type: type || s.type,
              takeaways: takeaways || s.takeaways,
              resources: [
                {
                  name: `${nextTitle.replace(/\s+/g, '_')}_Study_Guide.pdf`,
                  url: nextNotesUrl || '',
                  size: nextNotesUrl ? 'Google Drive notes' : '1.8 MB',
                },
              ],
            };
          }),
        };
      })
    );

    if (isSupabaseConfigured) {
      const updatePayload: Record<string, any> = {
        title: title.trim(),
        description: description.trim(),
      };
      if (durationMin !== undefined) updatePayload.durationMin = durationMin;
      if (nextVideoUrl !== undefined) updatePayload.videoUrl = nextVideoUrl;
      if (nextProvider !== undefined) updatePayload.video_provider = nextProvider;
      if (nextBunnyLibraryId !== undefined) updatePayload.bunny_library_id = nextBunnyLibraryId;
      if (nextBunnyVideoId !== undefined) updatePayload.bunny_video_id = nextBunnyVideoId;
      if (notesUrl !== undefined) updatePayload.notesUrl = cleanedNotesUrl || null;
      if (type !== undefined) updatePayload.type = type;

      const { error } = await supabase.from('Lesson').update(updatePayload).eq('id', submoduleId);
      if (error) {
        setModules(previousModules);
        throw new Error(error.message || 'Failed to update lecture in database.');
      }
    }
  };

  // Admin Action: Delete Submodule with DB persistence
  const adminDeleteSubmodule = async (submoduleId: string) => {
    setModules((prev) =>
      prev.map((m) => {
        const hasSub = m.submodules.some((s) => s.id === submoduleId);
        if (!hasSub) return m;

        const filtered = m.submodules.filter((s) => s.id !== submoduleId);
        const reindexed = filtered.map((s, idx) => ({
          ...s,
          subpartCode: `${m.moduleNumber}.${idx + 1}`,
          order: idx + 1,
        }));

        return {
          ...m,
          submodules: reindexed,
        };
      })
    );

    if (isSupabaseConfigured) {
      try {
        await supabase.from('Lesson').delete().eq('id', submoduleId);
      } catch (err) {
        console.error('Error deleting Lesson from DB:', err);
      }
    }
  };

  return (
    <CourseContext.Provider
      value={{
        courses: currentCourses,
        activeCourse,
        modules,
        completedLessonIds,
        courseProgress,
        totalLessons,
        completedLessonsCount,
        isLoading,
        adminAddModule,
        adminEditModule,
        adminDeleteModule,
        adminAddSubmodule,
        adminEditSubmodule,
        adminDeleteSubmodule,
        toggleLessonComplete,
        isLessonCompleted,
        getCourseById,
        getModuleById,
        getSubmoduleById,
        refreshCourseData: fetchCourseDataFromDb,
      }}
    >
      {children}
    </CourseContext.Provider>
  );
};

export const useCourses = (): CourseContextType => {
  const context = useContext(CourseContext);
  if (!context) {
    throw new Error('useCourses must be used within a CourseProvider');
  }
  return context;
};
