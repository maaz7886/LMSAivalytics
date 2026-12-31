'use client';

import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  ProjectSubpart,
  ProjectMilestoneItem,
  StudentProjectSubmission,
  ProjectSubmissionStats,
  SubmissionReviewStatus,
  SubmittedFile,
} from '@/types';
import { supabase, isSupabaseConfigured } from '@/lib/supabase/client';
import { useAuth } from '@/context/AuthContext';
import { createDebouncedTrigger } from '@/lib/realtimeDebounce';

interface SubmitProjectParams {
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

interface AdminAddProjectParams {
  title: string;
  description: string;
  labUrl?: string;
  deadline: string;
  allowedFormats: ('pdf' | 'doc' | 'ppt' | 'image' | 'link')[];
  maxPoints?: number;
  guidelines?: string[];
  milestones?: MilestoneInput[];
}

interface AdminUpdateProjectParams {
  projectId: string;
  title?: string;
  description?: string;
  labUrl?: string | null;
  deadline?: string;
  milestones?: MilestoneInput[];
}

interface AdminEvaluateProjectParams {
  submissionId: string;
  remarks: string;
  status: SubmissionReviewStatus;
  score?: number;
  evaluatorName?: string;
}

interface ProjectSubmissionsContextType {
  projects: ProjectSubpart[];
  submissions: StudentProjectSubmission[];
  completedMilestoneIds: string[];
  stats: ProjectSubmissionStats;
  isLoading: boolean;
  submitProject: (params: SubmitProjectParams) => Promise<StudentProjectSubmission>;
  toggleMilestoneComplete: (projectId: string, milestoneId: string) => Promise<void>;
  isMilestoneCompleted: (milestoneId: string) => boolean;
  getProjectProgress: (
    project: ProjectSubpart,
    studentEmail?: string
  ) => { completed: number; total: number; percent: number };
  adminAddProject: (params: AdminAddProjectParams) => Promise<ProjectSubpart>;
  adminUpdateProject: (params: AdminUpdateProjectParams) => Promise<void>;
  adminUpdateDeadline: (projectId: string, newDeadline: string) => Promise<void>;
  adminDeleteProject: (projectId: string) => Promise<void>;
  adminEvaluateProject: (params: AdminEvaluateProjectParams) => Promise<void>;
  getSubmissionsByStudent: (studentEmail: string) => StudentProjectSubmission[];
  getSubmissionsByProject: (projectId: string) => StudentProjectSubmission[];
  getStudentProjectSubmission: (
    studentEmail: string,
    projectId: string
  ) => StudentProjectSubmission | undefined;
  refreshProjects: () => Promise<void>;
}

const ProjectSubmissionsContext = createContext<ProjectSubmissionsContextType | undefined>(
  undefined
);

const PROJECTS_STORAGE_KEY = 'aivalytics_lms_projects_v3';
const SUBMISSIONS_STORAGE_KEY = 'aivalytics_lms_project_entries_v3';
const LEGACY_KEYS = ['aivalytics_lms_modules_v2', 'aivalytics_lms_project_submissions_v2'];

function mapDbProject(row: any, idx = 0): ProjectSubpart {
  return {
    id: row.id,
    subpartCode: row.subpartCode || `P-${row.order || idx + 1}`,
    title: row.title,
    description: row.description || '',
    labUrl: row.labUrl || undefined,
    deadline: row.deadline || '',
    allowedFormats: (row.allowedFormats as ProjectSubpart['allowedFormats']) || ['pdf', 'link'],
    maxPoints: row.maxPoints || 100,
    guidelines: (row.guidelines as string[]) || [],
    milestones: ((row.milestones as ProjectMilestoneItem[]) || [])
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

  const [projects, setProjects] = useState<ProjectSubpart[]>([]);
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

  // Hydrate v3 cache and clear obsolete module-era localStorage keys
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      for (const legacyKey of LEGACY_KEYS) {
        window.localStorage.removeItem(legacyKey);
      }

      const storedProjects = localStorage.getItem(PROJECTS_STORAGE_KEY);
      if (storedProjects) {
        const parsed = JSON.parse(storedProjects);
        if (Array.isArray(parsed)) setProjects(parsed);
      }

      const storedEntries = localStorage.getItem(SUBMISSIONS_STORAGE_KEY);
      if (storedEntries) {
        const parsed = JSON.parse(storedEntries);
        if (Array.isArray(parsed)) setSubmissions(parsed);
      }
    } catch (err) {
      console.error('Failed to load cached project state', err);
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

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem(PROJECTS_STORAGE_KEY, JSON.stringify(projects));
      localStorage.setItem(SUBMISSIONS_STORAGE_KEY, JSON.stringify(submissions));
      if (userId && milestoneStorageKey && milestoneProgress.ownerId === userId) {
        localStorage.setItem(milestoneStorageKey, JSON.stringify(milestoneProgress.ids));
      }
    } catch (err) {
      console.error('Failed to cache project state', err);
    }
  }, [projects, submissions, milestoneProgress, userId, milestoneStorageKey]);

  const fetchProjectsFromDb = useCallback(async () => {
    const targetUserId = userId;
    if (!isSupabaseConfigured || !targetUserId) {
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);

      const entriesQuery = supabase
        .from('ProjectSubmission')
        .select('*')
        .order('submittedAt', { ascending: false });

      const [
        { data: projectData, error: projError },
        { data: entryData, error: entryError },
        { data: msProgressData, error: msProgressError },
      ] = await Promise.all([
        supabase
          .from('ProjectSubpart')
          .select(`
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
          `)
          .order('order', { ascending: true }),
        isAdmin ? entriesQuery : entriesQuery.eq('studentId', targetUserId),
        supabase
          .from('ProjectMilestoneProgress')
          .select('milestoneId, completed')
          .eq('userId', targetUserId),
      ]);

      if (activeUserIdRef.current !== targetUserId) return;

      if (!projError && projectData) {
        setProjects(projectData.map((p: any, idx: number) => mapDbProject(p, idx)));
      }

      if (!entryError && entryData) {
        const formatted: StudentProjectSubmission[] = entryData.map((s: any) => ({
          id: s.id,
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
          score: s.score ?? undefined,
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
        setSubmissions(formatted);
      }

      if (!msProgressError && msProgressData && activeUserIdRef.current === targetUserId) {
        const doneIds = msProgressData
          .filter((row: any) => row.completed)
          .map((row: any) => row.milestoneId);
        setMilestoneProgress({ ownerId: targetUserId, ids: doneIds });
      }
    } catch (err) {
      console.error('Failed to sync projects from DB:', err);
    } finally {
      setIsLoading(false);
    }
  }, [userId, isAdmin]);

  useEffect(() => {
    fetchProjectsFromDb();

    if (!isSupabaseConfigured || !userId) return;

    const debouncedRefresh = createDebouncedTrigger(fetchProjectsFromDb, 450);
    const channel = supabase
      .channel('realtime:projects')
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

  const approvedCount = useMemo(
    () => submissions.filter((s) => s.status === 'APPROVED' || s.status === 'EXCELLENT').length,
    [submissions]
  );

  const completedCount = useMemo(
    () => submissions.filter((s) => s.status === 'COMPLETED').length,
    [submissions]
  );

  const stats: ProjectSubmissionStats = useMemo(
    () => ({
      totalProjects: projects.length,
      totalSubmissions: submissions.length,
      approvedCount,
      completedCount,
    }),
    [projects.length, submissions.length, approvedCount, completedCount]
  );

  const submitProject = async (params: SubmitProjectParams): Promise<StudentProjectSubmission> => {
    const tempId = `proj_entry_${Date.now()}`;
    const newEntry: StudentProjectSubmission = {
      id: tempId,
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
        (s) =>
          !(
            s.subpartId === params.subpartId &&
            s.studentEmail.toLowerCase() === params.studentEmail.toLowerCase()
          )
      );
      return [newEntry, ...filtered];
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
        throw new Error(error?.message || 'Failed to save project update to database.');
      }

      const persisted: StudentProjectSubmission = { ...newEntry, id: dbRow.id };
      setSubmissions((prev) => prev.map((s) => (s.id === tempId ? persisted : s)));
      return persisted;
    }

    return newEntry;
  };

  const adminAddProject = async (params: AdminAddProjectParams): Promise<ProjectSubpart> => {
    const cleanedLabUrl = params.labUrl?.trim() || undefined;
    const cleanedMilestones = (params.milestones || [])
      .map((m) => ({ title: m.title.trim(), description: m.description?.trim() || '' }))
      .filter((m) => m.title.length > 0);

    if (isSupabaseConfigured) {
      const res = await callAdminProjectsApi<{ project: any }>('POST', {
        title: params.title.trim(),
        description: params.description.trim(),
        labUrl: cleanedLabUrl || null,
        deadline: params.deadline.trim(),
        allowedFormats: params.allowedFormats,
        maxPoints: params.maxPoints || 100,
        guidelines: params.guidelines || [],
        milestones: cleanedMilestones,
      });

      const persisted = mapDbProject(res.project, projects.length);
      setProjects((prev) => [...prev.filter((p) => p.id !== persisted.id), persisted]);
      return persisted;
    }

    const nextIdx = projects.length + 1;
    const tempId = `proj_${Date.now()}`;
    const localProject: ProjectSubpart = {
      id: tempId,
      subpartCode: `P-${nextIdx}`,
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
    setProjects((prev) => [...prev, localProject]);
    return localProject;
  };

  const adminUpdateProject = async (params: AdminUpdateProjectParams) => {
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
      const res = await callAdminProjectsApi<{ project: any }>('PATCH', {
        action: 'update_project',
        projectId: params.projectId,
        ...(params.title !== undefined ? { title: params.title.trim() } : {}),
        ...(params.description !== undefined ? { description: params.description.trim() } : {}),
        ...(cleanedLabUrl !== undefined ? { labUrl: cleanedLabUrl } : {}),
        ...(params.deadline !== undefined ? { deadline: params.deadline.trim() } : {}),
        ...(cleanedMilestones !== undefined ? { milestones: cleanedMilestones } : {}),
      });

      const persisted = mapDbProject(res.project);
      setProjects((prev) => prev.map((p) => (p.id === params.projectId ? persisted : p)));
      return;
    }

    setProjects((prev) =>
      prev.map((p) => {
        if (p.id !== params.projectId) return p;
        return {
          ...p,
          title: params.title !== undefined ? params.title.trim() : p.title,
          description: params.description !== undefined ? params.description.trim() : p.description,
          labUrl: cleanedLabUrl !== undefined ? cleanedLabUrl || undefined : p.labUrl,
          deadline: params.deadline !== undefined ? params.deadline.trim() : p.deadline,
          milestones:
            cleanedMilestones !== undefined
              ? cleanedMilestones.map((ms, idx) => ({
                  id: ms.id || p.milestones?.[idx]?.id || `ms_tmp_${Date.now()}_${idx}`,
                  subpartId: p.id,
                  title: ms.title,
                  description: ms.description,
                  order: idx + 1,
                }))
              : p.milestones,
        };
      })
    );
  };

  const adminUpdateDeadline = async (projectId: string, newDeadline: string) => {
    if (isSupabaseConfigured) {
      await callAdminProjectsApi<{ project: any }>('PATCH', {
        action: 'update_deadline',
        projectId,
        deadline: newDeadline,
      });
    }

    setProjects((prev) =>
      prev.map((p) => (p.id === projectId ? { ...p, deadline: newDeadline } : p))
    );
  };

  const adminDeleteProject = async (projectId: string) => {
    if (isSupabaseConfigured) {
      await callAdminProjectsApi<{ deletedProjectId: string }>('DELETE', {
        projectId,
      });
    }

    setProjects((prev) =>
      prev
        .filter((p) => p.id !== projectId)
        .map((p, idx) => ({
          ...p,
          subpartCode: `P-${idx + 1}`,
        }))
    );
    setSubmissions((prev) => prev.filter((s) => s.subpartId !== projectId));
  };

  const adminEvaluateProject = async (params: AdminEvaluateProjectParams) => {
    if (isSupabaseConfigured) {
      await callAdminProjectsApi<{ submission: any }>('PATCH', {
        action: 'evaluate_project',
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

  const getSubmissionsByStudent = useCallback(
    (studentEmail: string) => {
      if (!studentEmail || !studentEmail.trim()) return [];
      return submissions.filter(
        (s) => s.studentEmail && s.studentEmail.toLowerCase() === studentEmail.toLowerCase().trim()
      );
    },
    [submissions]
  );

  const getSubmissionsByProject = useCallback(
    (projectId: string) => submissions.filter((s) => s.subpartId === projectId),
    [submissions]
  );

  const getStudentProjectSubmission = useCallback(
    (studentEmail: string, projectId: string) => {
      if (!studentEmail || !studentEmail.trim()) return undefined;
      return submissions.find(
        (s) =>
          s.studentEmail &&
          s.studentEmail.toLowerCase() === studentEmail.toLowerCase().trim() &&
          s.subpartId === projectId
      );
    },
    [submissions]
  );

  const isMilestoneCompleted = useCallback(
    (milestoneId: string) => completedMilestoneIds.includes(milestoneId),
    [completedMilestoneIds]
  );

  const toggleMilestoneComplete = async (projectId: string, milestoneId: string) => {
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
          subpartId: projectId,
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

  const getProjectProgress = useCallback(
    (project: ProjectSubpart, studentEmail?: string) => {
      const milestones = project.milestones || [];
      if (milestones.length > 0) {
        const completed = milestones.filter((ms) => completedMilestoneIds.includes(ms.id)).length;
        const percent = Math.round((completed / milestones.length) * 100);
        return { completed, total: milestones.length, percent };
      }

      if (studentEmail) {
        const subm = getStudentProjectSubmission(studentEmail, project.id);
        if (
          subm &&
          (subm.status === 'APPROVED' || subm.status === 'COMPLETED' || subm.status === 'EXCELLENT')
        ) {
          return { completed: 1, total: 1, percent: 100 };
        }
        if (subm) {
          return { completed: 0, total: 1, percent: 50 };
        }
      }

      return { completed: 0, total: 0, percent: 0 };
    },
    [completedMilestoneIds, getStudentProjectSubmission]
  );

  return (
    <ProjectSubmissionsContext.Provider
      value={{
        projects,
        submissions,
        completedMilestoneIds,
        stats,
        isLoading,
        submitProject,
        toggleMilestoneComplete,
        isMilestoneCompleted,
        getProjectProgress,
        adminAddProject,
        adminUpdateProject,
        adminUpdateDeadline,
        adminDeleteProject,
        adminEvaluateProject,
        getSubmissionsByStudent,
        getSubmissionsByProject,
        getStudentProjectSubmission,
        refreshProjects: fetchProjectsFromDb,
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
