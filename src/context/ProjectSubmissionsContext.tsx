'use client';

import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  ProjectModule,
  ProjectSubpart,
  ProjectMilestoneItem,
  StudentProjectSubmission,
  ProjectSubmissionStats,
  SubmissionReviewStatus,
  SubmittedFile,
} from '@/types';
import {
  initialProjectModules,
  initialProjectSubmissions,
} from '@/data/projectSubmissionsData';
import { supabase, isSupabaseConfigured } from '@/lib/supabase/client';
import { useAuth } from '@/context/AuthContext';
import { createDebouncedTrigger } from '@/lib/realtimeDebounce';

interface SubmitProjectParams {
  moduleId: string;
  subpartId: string;
  studentId: string;
  studentName: string;
  studentEmail: string;
  files: SubmittedFile[];
  links: string[];
  studentNotes?: string;
}

interface MilestoneInput {
  id?: string;
  title: string;
  description?: string;
}

interface AdminAddSubpartParams {
  moduleId: string;
  title: string;
  description: string;
  labUrl?: string;
  deadline: string;
  allowedFormats: ('pdf' | 'doc' | 'ppt' | 'image' | 'link')[];
  maxPoints?: number;
  guidelines?: string[];
  milestones?: MilestoneInput[];
}

interface AdminUpdateSubpartParams {
  subpartId: string;
  title?: string;
  description?: string;
  labUrl?: string | null;
  deadline?: string;
  milestones?: MilestoneInput[];
}

interface AdminGiveRemarkParams {
  submissionId: string;
  remarks: string;
  status: SubmissionReviewStatus;
  score?: number;
  evaluatorName?: string;
}

interface ProjectSubmissionsContextType {
  modules: ProjectModule[];
  submissions: StudentProjectSubmission[];
  completedMilestoneIds: string[];
  stats: ProjectSubmissionStats;
  isLoading: boolean;
  submitProject: (params: SubmitProjectParams) => Promise<StudentProjectSubmission>;
  toggleMilestoneComplete: (subpartId: string, milestoneId: string) => Promise<void>;
  isMilestoneCompleted: (milestoneId: string) => boolean;
  getSubpartProgress: (
    subpart: ProjectSubpart,
    studentEmail?: string
  ) => { completed: number; total: number; percent: number };
  adminAddModule: (moduleData: {
    title: string;
    subtitle: string;
    weeks: string;
    miniChallenge: string;
    deliverableBuild: string;
    certificationName?: string;
  }) => Promise<ProjectModule>;
  adminAddSubpart: (params: AdminAddSubpartParams) => Promise<ProjectSubpart>;
  adminUpdateSubpart: (params: AdminUpdateSubpartParams) => Promise<void>;
  adminUpdateDeadline: (subpartId: string, newDeadline: string) => Promise<void>;
  adminDeleteSubpart: (subpartId: string) => Promise<void>;
  adminGiveRemark: (params: AdminGiveRemarkParams) => Promise<void>;
  getSubmissionsByStudent: (studentEmail: string) => StudentProjectSubmission[];
  getSubmissionsBySubpart: (subpartId: string) => StudentProjectSubmission[];
  getStudentSubpartSubmission: (
    studentEmail: string,
    subpartId: string
  ) => StudentProjectSubmission | undefined;
  getModuleById: (moduleId: string) => ProjectModule | undefined;
  refreshSubmissions: () => Promise<void>;
}

const ProjectSubmissionsContext = createContext<ProjectSubmissionsContextType | undefined>(
  undefined
);

const MODULES_STORAGE_KEY = 'aivalytics_lms_modules_v2';
const SUBMISSIONS_STORAGE_KEY = 'aivalytics_lms_project_submissions_v2';

function mapDbSubpart(sp: any, moduleId: string): ProjectSubpart {
  return {
    id: sp.id,
    moduleId,
    subpartCode: sp.subpartCode || '',
    title: sp.title,
    description: sp.description || '',
    labUrl: sp.labUrl || undefined,
    deadline: sp.deadline || '',
    allowedFormats: (sp.allowedFormats as ProjectSubpart['allowedFormats']) || ['pdf', 'link'],
    maxPoints: sp.maxPoints || 100,
    guidelines: (sp.guidelines as string[]) || [],
    milestones: ((sp.milestones as ProjectMilestoneItem[]) || [])
      .slice()
      .sort((a, b) => a.order - b.order),
  };
}

async function callAdminProjectsApi<T>(
  method: 'POST' | 'PATCH' | 'DELETE',
  payload: Record<string, unknown>
): Promise<T> {
  const { data: authSessionData } = await supabase.auth.getSession();
  const accessToken = authSessionData?.session?.access_token;
  if (!accessToken) {
    throw new Error('Admin session expired. Please sign in again before saving.');
  }

  const res = await fetch('/api/admin/projects', {
    method,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify(payload),
  });

  const data = (await res.json().catch(() => ({}))) as {
    success?: boolean;
    error?: string;
  } & T;

  if (!res.ok || !data?.success) {
    throw new Error(data?.error || `Server error (${res.status}) while saving project changes.`);
  }

  return data;
}

export const ProjectSubmissionsProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { user, role } = useAuth();
  const userId = user?.id;
  const activeUserIdRef = useRef<string | undefined>(userId);
  activeUserIdRef.current = userId;
  const isAdmin = role === 'admin' || user?.role === 'admin';
  const [modules, setModules] = useState<ProjectModule[]>(initialProjectModules);
  const [submissions, setSubmissions] = useState<StudentProjectSubmission[]>([]);
  const [milestoneProgress, setMilestoneProgress] = useState<{
    ownerId: string | null;
    ids: string[];
  }>({ ownerId: null, ids: [] });
  const milestoneStorageKey = userId ? `aivalytics_lms_milestone_progress_${userId}` : null;

  const completedMilestoneIds = useMemo(
    () => (userId && milestoneProgress.ownerId === userId ? milestoneProgress.ids : []),
    [userId, milestoneProgress]
  );

  // Hydrate from localStorage on client mount
  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem(MODULES_STORAGE_KEY);
        if (stored) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setModules(parsed);
          }
        }
      } catch (err) {
        console.error('Failed to load cached project modules', err);
      }

      try {
        const stored = localStorage.getItem(SUBMISSIONS_STORAGE_KEY);
        if (stored) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setSubmissions(parsed);
          }
        }
      } catch (err) {
        console.error('Failed to load cached project submissions', err);
      }
    }
  }, []);

  // Hydrate per-user milestone progress atomically when active user changes
  useEffect(() => {
    if (!userId || !milestoneStorageKey || typeof window === 'undefined') {
      setMilestoneProgress({ ownerId: null, ids: [] });
      return;
    }

    let cachedIds: string[] = [];
    try {
      const stored = localStorage.getItem(milestoneStorageKey);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) cachedIds = parsed;
      }
    } catch {
      // Ignore cache read error
    }
    setMilestoneProgress({ ownerId: userId, ids: cachedIds });
  }, [userId, milestoneStorageKey]);

  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Sync to localStorage (owner-verified for milestone progress)
  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(MODULES_STORAGE_KEY, JSON.stringify(modules));
        localStorage.setItem(SUBMISSIONS_STORAGE_KEY, JSON.stringify(submissions));
        if (userId && milestoneStorageKey && milestoneProgress.ownerId === userId) {
          localStorage.setItem(milestoneStorageKey, JSON.stringify(milestoneProgress.ids));
        }
      } catch (err) {
        console.error('Failed to cache project state', err);
      }
    }
  }, [modules, submissions, milestoneProgress, userId, milestoneStorageKey]);

  // Fetch project modules, milestones, progress, and submissions in parallel
  const fetchProjectsFromDb = useCallback(async () => {
    const targetUserId = userId;
    if (!isSupabaseConfigured || !targetUserId) {
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);

      const submissionsQuery = supabase
        .from('ProjectSubmission')
        .select('*')
        .order('submittedAt', { ascending: false });

      const [
        { data: moduleData, error: modError },
        { data: subData, error: subError },
        { data: msProgressData, error: msProgressError },
      ] = await Promise.all([
        supabase
          .from('ProjectModule')
          .select(`
            id,
            title,
            subtitle,
            weeks,
            miniChallenge,
            deliverableBuild,
            certificationName,
            order,
            subparts:ProjectSubpart (
              id,
              subpartCode,
              title,
              description,
              labUrl,
              deadline,
              allowedFormats,
              maxPoints,
              guidelines,
              order,
              milestones:ProjectMilestone (
                id,
                subpartId,
                title,
                description,
                order
              )
            )
          `)
          .order('order', { ascending: true }),
        isAdmin ? submissionsQuery : submissionsQuery.eq('studentId', targetUserId),
        supabase
          .from('ProjectMilestoneProgress')
          .select('milestoneId, completed')
          .eq('userId', targetUserId),
      ]);

      if (activeUserIdRef.current !== targetUserId) return;

      if (!modError && moduleData && moduleData.length > 0) {
        const formattedModules: ProjectModule[] = moduleData.map((m: any, idx: number) => ({
          id: m.id,
          moduleNumber: m.order || idx + 1,
          title: m.title,
          subtitle: m.subtitle || '',
          weeks: m.weeks || '',
          miniChallenge: m.miniChallenge || '',
          deliverableBuild: m.deliverableBuild || '',
          certificationName: m.certificationName || `${m.title} Certified`,
          status: idx === 0 ? ('active' as const) : ('upcoming' as const),
          subparts: (m.subparts || [])
            .slice()
            .sort((a: any, b: any) => a.order - b.order)
            .map((sp: any) => mapDbSubpart(sp, m.id)),
        }));

        setModules(formattedModules);
      }

      if (!subError && subData) {
        const formattedSubmissions: StudentProjectSubmission[] = subData.map((s: any) => ({
          id: s.id,
          moduleId: s.moduleId,
          subpartId: s.subpartId,
          studentId: s.studentId,
          studentName: s.studentName,
          studentEmail: s.studentEmail,
          submittedAt: s.submittedAt
            ? new Date(s.submittedAt).toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              })
            : 'Recent',
          status: (s.status as SubmissionReviewStatus) || 'PENDING_REVIEW',
          score: s.score || undefined,
          maxPoints: s.maxPoints || 100,
          adminEvaluatorName: s.evaluatorName || undefined,
          adminRemarks: s.evaluatorRemarks || undefined,
          adminEvaluatedAt: s.evaluatedAt
            ? new Date(s.evaluatedAt).toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              })
            : undefined,
          studentNotes: s.studentNotes || undefined,
          files: (s.filesJson as SubmittedFile[]) || [],
          links: (s.linksJson as string[]) || [],
        }));

        setSubmissions(formattedSubmissions);
      }

      if (!msProgressError && msProgressData && activeUserIdRef.current === targetUserId) {
        const doneIds = msProgressData
          .filter((row: any) => row.completed)
          .map((row: any) => row.milestoneId);
        setMilestoneProgress({ ownerId: targetUserId, ids: doneIds });
      }
    } catch (err) {
      console.error('Failed to sync project modules/submissions from DB:', err);
    } finally {
      setIsLoading(false);
    }
  }, [userId, isAdmin]);

  // Realtime subscription (debounced, including simulator lab milestones/progress updates)
  useEffect(() => {
    fetchProjectsFromDb();

    if (!isSupabaseConfigured || !userId) return;

    const debouncedRefresh = createDebouncedTrigger(fetchProjectsFromDb, 450);
    const channel = supabase
      .channel('realtime:projects')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'ProjectModule' }, () => {
        debouncedRefresh.trigger();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'ProjectSubpart' }, () => {
        debouncedRefresh.trigger();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'ProjectMilestone' }, () => {
        debouncedRefresh.trigger();
      })
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'ProjectMilestoneProgress' },
        () => {
          debouncedRefresh.trigger();
        }
      )
      .on('postgres_changes', { event: '*', schema: 'public', table: 'ProjectSubmission' }, () => {
        debouncedRefresh.trigger();
      })
      .subscribe();

    return () => {
      debouncedRefresh.cancel();
      supabase.removeChannel(channel);
    };
  }, [fetchProjectsFromDb, userId]);

  // Derived Stats
  const totalSubparts = useMemo(
    () => modules.reduce((acc, m) => acc + m.subparts.length, 0),
    [modules]
  );
  const totalSubmissions = submissions.length;
  const pendingReview = useMemo(
    () => submissions.filter((s) => s.status === 'PENDING_REVIEW').length,
    [submissions]
  );
  const approvedCount = useMemo(
    () => submissions.filter((s) => s.status === 'APPROVED' || s.status === 'EXCELLENT').length,
    [submissions]
  );
  const revisionRequestedCount = useMemo(
    () => submissions.filter((s) => s.status === 'REVISION_REQUESTED').length,
    [submissions]
  );

  const stats: ProjectSubmissionStats = useMemo(
    () => ({
      totalSubparts,
      totalSubmissions,
      pendingReview,
      approvedCount,
      revisionRequestedCount,
    }),
    [totalSubparts, totalSubmissions, pendingReview, approvedCount, revisionRequestedCount]
  );

  const submitProject = async (params: SubmitProjectParams): Promise<StudentProjectSubmission> => {
    const tempId = `subm_${Date.now()}`;
    const newSubmission: StudentProjectSubmission = {
      id: tempId,
      moduleId: params.moduleId,
      subpartId: params.subpartId,
      studentId: params.studentId,
      studentName: params.studentName,
      studentEmail: params.studentEmail,
      submittedAt: 'Just now',
      status: 'PENDING_REVIEW',
      maxPoints: 100,
      studentNotes: params.studentNotes,
      files: params.files,
      links: params.links,
    };

    const previousSubmissions = submissions;
    setSubmissions((prev) => {
      const filtered = prev.filter(
        (s) => !(s.subpartId === params.subpartId && s.studentEmail.toLowerCase() === params.studentEmail.toLowerCase())
      );
      return [newSubmission, ...filtered];
    });

    if (isSupabaseConfigured) {
      const generatedId =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : tempId;

      const { data: dbRow, error } = await supabase
        .from('ProjectSubmission')
        .insert({
          id: generatedId,
          moduleId: params.moduleId,
          subpartId: params.subpartId,
          studentId: params.studentId,
          studentEmail: params.studentEmail,
          studentName: params.studentName,
          status: 'PENDING_REVIEW',
          maxPoints: 100,
          studentNotes: params.studentNotes || null,
          filesJson: params.files,
          linksJson: params.links,
        })
        .select()
        .single();

      if (error || !dbRow) {
        setSubmissions(previousSubmissions);
        throw new Error(error?.message || 'Failed to save project submission to database.');
      }

      const persisted: StudentProjectSubmission = {
        ...newSubmission,
        id: dbRow.id,
      };
      setSubmissions((prev) => prev.map((s) => (s.id === tempId ? persisted : s)));
      return persisted;
    }

    return newSubmission;
  };

  const adminAddModule = async (moduleData: {
    title: string;
    subtitle: string;
    weeks: string;
    miniChallenge: string;
    deliverableBuild: string;
    certificationName?: string;
  }): Promise<ProjectModule> => {
    const certName = moduleData.certificationName?.trim() || `${moduleData.title.trim()} Certified`;

    if (isSupabaseConfigured) {
      const res = await callAdminProjectsApi<{ module: any }>('POST', {
        action: 'create_module',
        title: moduleData.title.trim(),
        subtitle: moduleData.subtitle.trim(),
        weeks: moduleData.weeks.trim(),
        miniChallenge: moduleData.miniChallenge.trim(),
        deliverableBuild: moduleData.deliverableBuild.trim(),
        certificationName: certName,
      });

      const dbMod = res.module;
      const persisted: ProjectModule = {
        id: dbMod.id,
        moduleNumber: dbMod.order || modules.length + 1,
        title: dbMod.title,
        subtitle: dbMod.subtitle || '',
        weeks: dbMod.weeks || '',
        miniChallenge: dbMod.miniChallenge || '',
        deliverableBuild: dbMod.deliverableBuild || '',
        certificationName: dbMod.certificationName || certName,
        status: 'upcoming',
        subparts: (dbMod.subparts || []).map((sp: any) => mapDbSubpart(sp, dbMod.id)),
      };
      setModules((prev) => [...prev.filter((m) => m.id !== persisted.id), persisted]);
      return persisted;
    }

    const nextNumber = modules.length + 1;
    const newModule: ProjectModule = {
      id: `pmod_${Date.now()}`,
      moduleNumber: nextNumber,
      title: moduleData.title.trim(),
      subtitle: moduleData.subtitle.trim(),
      weeks: moduleData.weeks.trim(),
      miniChallenge: moduleData.miniChallenge.trim(),
      deliverableBuild: moduleData.deliverableBuild.trim(),
      certificationName: certName,
      status: 'upcoming',
      subparts: [],
    };
    setModules((prev) => [...prev, newModule]);
    return newModule;
  };

  const adminAddSubpart = async (params: AdminAddSubpartParams): Promise<ProjectSubpart> => {
    const cleanedLabUrl = params.labUrl?.trim() || undefined;
    const cleanedMilestones = (params.milestones || [])
      .map((m) => ({ title: m.title.trim(), description: m.description?.trim() || '' }))
      .filter((m) => m.title.length > 0);

    if (isSupabaseConfigured) {
      const res = await callAdminProjectsApi<{ subpart: any }>('POST', {
        action: 'create_subpart',
        moduleId: params.moduleId,
        title: params.title.trim(),
        description: params.description.trim(),
        labUrl: cleanedLabUrl || null,
        deadline: params.deadline.trim(),
        allowedFormats: params.allowedFormats,
        maxPoints: params.maxPoints || 100,
        guidelines: params.guidelines || [],
        milestones: cleanedMilestones,
      });

      const persisted = mapDbSubpart(res.subpart, params.moduleId);
      setModules((prev) =>
        prev.map((m) => {
          if (m.id !== params.moduleId) return m;
          return {
            ...m,
            subparts: [...m.subparts.filter((sp) => sp.id !== persisted.id), persisted],
          };
        })
      );
      return persisted;
    }

    const targetMod = modules.find((m) => m.id === params.moduleId);
    const modNumber = targetMod?.moduleNumber || 1;
    const currentCount = (targetMod?.subparts.length || 0) + 1;
    const tempId = `psub_${Date.now()}`;
    const newSubpart: ProjectSubpart = {
      id: tempId,
      moduleId: params.moduleId,
      subpartCode: `${modNumber}.${currentCount}`,
      title: params.title.trim(),
      description: params.description.trim(),
      labUrl: cleanedLabUrl,
      deadline: params.deadline.trim(),
      allowedFormats: params.allowedFormats,
      maxPoints: params.maxPoints || 100,
      guidelines: params.guidelines || [],
      milestones: cleanedMilestones.map((m, idx) => ({
        id: `ms_tmp_${Date.now()}_${idx}`,
        subpartId: tempId,
        title: m.title,
        description: m.description,
        order: idx + 1,
      })),
    };

    setModules((prev) =>
      prev.map((m) => {
        if (m.id !== params.moduleId) return m;
        return { ...m, subparts: [...m.subparts, newSubpart] };
      })
    );
    return newSubpart;
  };

  const adminUpdateSubpart = async (params: AdminUpdateSubpartParams) => {
    const cleanedLabUrl = params.labUrl !== undefined ? params.labUrl?.trim() || null : undefined;
    const cleanedMilestones =
      params.milestones !== undefined
        ? params.milestones
            .map((m) => ({
              id: m.id,
              title: m.title.trim(),
              description: m.description?.trim() || '',
            }))
            .filter((m) => m.title.length > 0)
        : undefined;

    if (isSupabaseConfigured) {
      const res = await callAdminProjectsApi<{ subpart: any }>('PATCH', {
        action: 'update_subpart',
        subpartId: params.subpartId,
        ...(params.title !== undefined ? { title: params.title.trim() } : {}),
        ...(params.description !== undefined ? { description: params.description.trim() } : {}),
        ...(cleanedLabUrl !== undefined ? { labUrl: cleanedLabUrl } : {}),
        ...(params.deadline !== undefined ? { deadline: params.deadline.trim() } : {}),
        ...(cleanedMilestones !== undefined ? { milestones: cleanedMilestones } : {}),
      });

      const persisted = mapDbSubpart(res.subpart, res.subpart.moduleId);
      setModules((prev) =>
        prev.map((m) => ({
          ...m,
          subparts: m.subparts.map((sp) => (sp.id === params.subpartId ? persisted : sp)),
        }))
      );
      return;
    }

    setModules((prev) =>
      prev.map((m) => ({
        ...m,
        subparts: m.subparts.map((sp) => {
          if (sp.id !== params.subpartId) return sp;
          return {
            ...sp,
            title: params.title !== undefined ? params.title.trim() : sp.title,
            description:
              params.description !== undefined ? params.description.trim() : sp.description,
            labUrl: cleanedLabUrl !== undefined ? cleanedLabUrl || undefined : sp.labUrl,
            deadline: params.deadline !== undefined ? params.deadline.trim() : sp.deadline,
            milestones:
              cleanedMilestones !== undefined
                ? cleanedMilestones.map((ms, idx) => ({
                    id: ms.id || sp.milestones?.[idx]?.id || `ms_tmp_${Date.now()}_${idx}`,
                    subpartId: sp.id,
                    title: ms.title,
                    description: ms.description,
                    order: idx + 1,
                  }))
                : sp.milestones,
          };
        }),
      }))
    );
  };

  const adminUpdateDeadline = async (subpartId: string, newDeadline: string) => {
    if (isSupabaseConfigured) {
      await callAdminProjectsApi<{ subpart: any }>('PATCH', {
        action: 'update_deadline',
        subpartId,
        deadline: newDeadline,
      });
    }

    setModules((prev) =>
      prev.map((m) => ({
        ...m,
        subparts: m.subparts.map((sp) => (sp.id === subpartId ? { ...sp, deadline: newDeadline } : sp)),
      }))
    );
  };

  const adminDeleteSubpart = async (subpartId: string) => {
    if (isSupabaseConfigured) {
      await callAdminProjectsApi<{ deletedSubpartId: string }>('DELETE', {
        subpartId,
      });
    }

    setModules((prev) =>
      prev.map((m) => {
        const has = m.subparts.some((sp) => sp.id === subpartId);
        if (!has) return m;
        const filtered = m.subparts.filter((sp) => sp.id !== subpartId);
        return {
          ...m,
          subparts: filtered.map((sp, idx) => ({
            ...sp,
            subpartCode: `${m.moduleNumber}.${idx + 1}`,
          })),
        };
      })
    );
  };

  const adminGiveRemark = async (params: AdminGiveRemarkParams) => {
    if (isSupabaseConfigured) {
      await callAdminProjectsApi<{ submission: any }>('PATCH', {
        action: 'evaluate_submission',
        submissionId: params.submissionId,
        status: params.status,
        remarks: params.remarks,
        score: params.score,
        evaluatorName: params.evaluatorName || 'Lead Course Evaluator',
      });
    }

    setSubmissions((prev) =>
      prev.map((s) => {
        if (s.id !== params.submissionId) return s;
        return {
          ...s,
          status: params.status,
          adminRemarks: params.remarks,
          score: params.score !== undefined ? params.score : s.score,
          adminEvaluatorName: params.evaluatorName || 'Lead Course Evaluator',
          adminEvaluatedAt: 'Just now',
        };
      })
    );
  };

  const getSubmissionsByStudent = (studentEmail: string) => {
    if (!studentEmail || !studentEmail.trim()) return [];
    return submissions.filter(
      (s) => s.studentEmail && s.studentEmail.toLowerCase() === studentEmail.toLowerCase().trim()
    );
  };

  const getSubmissionsBySubpart = (subpartId: string) => {
    return submissions.filter((s) => s.subpartId === subpartId);
  };

  const getStudentSubpartSubmission = (studentEmail: string, subpartId: string) => {
    if (!studentEmail || !studentEmail.trim()) return undefined;
    return submissions.find(
      (s) =>
        s.studentEmail &&
        s.studentEmail.toLowerCase() === studentEmail.toLowerCase().trim() &&
        s.subpartId === subpartId
    );
  };

  const getModuleById = (moduleId: string) => {
    return modules.find((m) => m.id === moduleId);
  };

  const isMilestoneCompleted = useCallback(
    (milestoneId: string) => completedMilestoneIds.includes(milestoneId),
    [completedMilestoneIds]
  );

  const toggleMilestoneComplete = async (subpartId: string, milestoneId: string) => {
    if (!user?.id) return;
    const targetUserId = user.id;
    const currentlyDone = completedMilestoneIds.includes(milestoneId);
    const nextDone = !currentlyDone;

    setMilestoneProgress((prev) => {
      const baseIds = prev.ownerId === targetUserId ? prev.ids : [];
      const nextIds = currentlyDone
        ? baseIds.filter((id) => id !== milestoneId)
        : [...baseIds, milestoneId];
      return { ownerId: targetUserId, ids: nextIds };
    });

    if (isSupabaseConfigured) {
      const { error } = await supabase.from('ProjectMilestoneProgress').upsert(
        {
          id:
            typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
              ? crypto.randomUUID()
              : `pmp_${targetUserId}_${milestoneId}`,
          userId: targetUserId,
          subpartId,
          milestoneId,
          completed: nextDone,
          completedAt: nextDone ? new Date().toISOString() : null,
          updatedAt: new Date().toISOString(),
        },
        { onConflict: 'userId,milestoneId' }
      );

      if (error) {
        console.error('Error persisting ProjectMilestoneProgress:', error);
        setMilestoneProgress((prev) => {
          const baseIds = prev.ownerId === targetUserId ? prev.ids : [];
          const reverted = currentlyDone
            ? baseIds.includes(milestoneId)
              ? baseIds
              : [...baseIds, milestoneId]
            : baseIds.filter((id) => id !== milestoneId);
          return { ownerId: targetUserId, ids: reverted };
        });
      }
    }
  };

  const getSubpartProgress = useCallback(
    (subpart: ProjectSubpart, studentEmail?: string) => {
      const milestones = subpart.milestones || [];
      if (milestones.length > 0) {
        const completed = milestones.filter((ms) => completedMilestoneIds.includes(ms.id)).length;
        const percent = Math.round((completed / milestones.length) * 100);
        return { completed, total: milestones.length, percent };
      }

      if (studentEmail) {
        const subm = getStudentSubpartSubmission(studentEmail, subpart.id);
        if (subm && (subm.status === 'APPROVED' || subm.status === 'EXCELLENT')) {
          return { completed: 1, total: 1, percent: 100 };
        }
        if (subm) {
          return { completed: 0, total: 1, percent: 50 };
        }
      }

      return { completed: 0, total: 0, percent: 0 };
    },
    [completedMilestoneIds, submissions]
  );

  return (
    <ProjectSubmissionsContext.Provider
      value={{
        modules,
        submissions,
        completedMilestoneIds,
        stats,
        isLoading,
        submitProject,
        toggleMilestoneComplete,
        isMilestoneCompleted,
        getSubpartProgress,
        adminAddModule,
        adminAddSubpart,
        adminUpdateSubpart,
        adminUpdateDeadline,
        adminDeleteSubpart,
        adminGiveRemark,
        getSubmissionsByStudent,
        getSubmissionsBySubpart,
        getStudentSubpartSubmission,
        getModuleById,
        refreshSubmissions: fetchProjectsFromDb,
      }}
    >
      {children}
    </ProjectSubmissionsContext.Provider>
  );
};

export const useProjectSubmissions = () => {
  const context = useContext(ProjectSubmissionsContext);
  if (!context) {
    throw new Error('useProjectSubmissions must be used within a ProjectSubmissionsProvider');
  }
  return context;
};
