'use client';

import React, { createContext, useContext, useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  SessionItem,
  SessionStatus,
  SessionType,
  SessionAttendance,
  StudentAttendanceRecord,
  AttendanceStatus,
  StudentAttendanceStats,
} from '@/types';
import { calculateAttendanceMetrics } from '@/data/attendanceMockData';
import { useNotifications } from '@/context/NotificationContext';
import { useAuth } from '@/context/AuthContext';
import { supabase, isSupabaseConfigured } from '@/lib/supabase/client';
import { parseDbTimestamp } from '@/lib/dateUtils';
import { createDebouncedTrigger } from '@/lib/realtimeDebounce';

interface CreateLectureParams {
  title: string;
  course?: string;
  moduleId?: string;
  description?: string;
  notesUrl?: string;
  lessonType?: 'video' | 'interactive' | 'challenge' | 'reading';
  meetingUrl?: string;
  durationMinutes?: number;
  instructor?: string;
  isLiveNow?: boolean;
  scheduledDate?: string;
  scheduledTime?: string;
}

interface ConvertLectureParams {
  sessionId: string;
  moduleId: string;
  title?: string;
  description?: string;
  durationMinutes?: number;
  lessonType?: 'video' | 'interactive' | 'challenge' | 'reading';
  recordingUrl?: string;
  notesUrl?: string;
}

async function callAdminSessionsApi<T>(
  method: 'POST' | 'PATCH' | 'DELETE',
  payload?: Record<string, unknown>,
  query?: string
): Promise<T> {
  const { data: authSessionData } = await supabase.auth.getSession();
  const accessToken = authSessionData?.session?.access_token;
  if (!accessToken) {
    throw new Error('Admin session expired. Please sign in again.');
  }

  const res = await fetch(`/api/admin/sessions${query ? `?${query}` : ''}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
    ...(payload ? { body: JSON.stringify(payload) } : {}),
  });

  const data = (await res.json().catch(() => ({}))) as {
    success?: boolean;
    error?: string;
  } & T;

  if (!res.ok || !data?.success) {
    throw new Error(data?.error || `Server error (${res.status}) while updating live lecture.`);
  }

  return data;
}

interface AttendanceContextType {
  sessions: SessionItem[];
  activeLiveSession: SessionItem | null;
  attendances: Record<string, SessionAttendance>;
  isLoading: boolean;
  addSession: (sessionData: Omit<SessionItem, 'id'>) => Promise<SessionItem>;
  createLecture: (lectureData: CreateLectureParams) => Promise<SessionItem>;
  convertLectureToLesson: (
    params: ConvertLectureParams
  ) => Promise<{ session: SessionItem; lessonId: string }>;
  updateSessionAttendance: (
    sessionId: string,
    records: Record<string, StudentAttendanceRecord>
  ) => Promise<void>;
  markAllSessionStatus: (sessionId: string, status: AttendanceStatus) => Promise<void>;
  getStudentAttendance: (studentEmail: string) => StudentAttendanceStats;
  getSessionAttendance: (sessionId: string) => SessionAttendance;
  deleteSession: (sessionId: string) => Promise<{ success: boolean; error?: string } | void>;
  overallInstitutionAttendance: number;
  refreshSessions: () => Promise<void>;
}

const AttendanceContext = createContext<AttendanceContextType | undefined>(undefined);

const SESSIONS_STORAGE_KEY = 'aivalytics_sessions_v3';
const ATTENDANCE_STORAGE_KEY = 'aivalytics_attendance_v3';

// Format helper
function formatTimeRange(start: Date, durationMinutes: number): string {
  const end = new Date(start.getTime() + durationMinutes * 60000);
  const startStr = start.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  const endStr = end.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  return `${startStr} - ${endStr}`;
}

// Convert DB ClassSession row to SessionItem
function mapDbToSession(row: any): SessionItem {
  const startTime = parseDbTimestamp(row.startTime);
  const durationMinutes = row.durationMinutes || 60;
  const expiresAt = row.expiresAt
    ? parseDbTimestamp(row.expiresAt)
    : startTime + durationMinutes * 60000;

  const now = Date.now();
  let status: SessionStatus = 'Closed';

  if (row.status === 'ENDED' || row.status === 'Closed' || row.status === 'CLOSED') {
    status = 'Closed';
  } else if (now < startTime - 60000) {
    status = 'Upcoming';
  } else if (now >= startTime - 60000 && now < expiresAt) {
    status = 'In Progress';
  } else {
    status = 'Closed';
  }

  const startDate = new Date(startTime);
  const dateStr = startDate.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });
  const timeStr = formatTimeRange(startDate, durationMinutes);

  return {
    id: row.id,
    title: row.title,
    course: row.course || 'AI-Native Project Management',
    type: (row.type as SessionType) || 'LIVE',
    status,
    date: dateStr,
    time: timeStr,
    duration: `${durationMinutes} mins`,
    durationMinutes,
    startTime,
    expiresAt,
    instructor: row.instructor || 'Admin Faculty',
    recordingUrl: row.recordingUrl || undefined,
    meetingUrl: row.meetingUrl || undefined,
    moduleId: row.module_id || row.moduleId || undefined,
    description: row.description || undefined,
    notesUrl: row.notes_url || row.notesUrl || undefined,
    lessonType: (row.lesson_type || row.lessonType || 'video') as SessionItem['lessonType'],
    convertedLessonId: row.converted_lesson_id || row.convertedLessonId || undefined,
  };
}

export const AttendanceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, role } = useAuth();
  const { sendNotification } = useNotifications();
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const userId = user?.id;
  const userEmail = user?.email;
  const userName = user?.name || 'Student';
  const isAdmin = role === 'admin' || user?.role === 'admin';

  // 1. Initial State starts empty on both server and client to guarantee identical initial render tree
  const [sessions, setSessions] = useState<SessionItem[]>([]);
  const [attendances, setAttendances] = useState<Record<string, SessionAttendance>>({});

  // Hydrate from localStorage on client mount
  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        const savedSessions = localStorage.getItem(SESSIONS_STORAGE_KEY);
        if (savedSessions) {
          const parsed = JSON.parse(savedSessions);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setSessions(parsed);
          }
        }
        const savedAttendance = localStorage.getItem(ATTENDANCE_STORAGE_KEY);
        if (savedAttendance) {
          setAttendances(JSON.parse(savedAttendance));
        }
      } catch (err) {
        console.error('Failed to load sessions from localStorage', err);
      }
    }
  }, []);

  // Cached learners list for session initialization
  const [dbLearners, setDbLearners] = useState<Array<{ id: string; fullName: string; email: string }>>([]);
  const dbLearnersRef = useRef(dbLearners);
  dbLearnersRef.current = dbLearners;

  // Save to localStorage on change
  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(SESSIONS_STORAGE_KEY, JSON.stringify(sessions));
        localStorage.setItem(ATTENDANCE_STORAGE_KEY, JSON.stringify(attendances));
      } catch (err) {
        console.error('Failed to save attendance to localStorage', err);
      }
    }
  }, [sessions, attendances]);

  // 2. Fetch Sessions and Attendance Records in parallel (scoped to learner unless admin)
  const fetchSessionsFromDb = useCallback(async () => {
    if (!isSupabaseConfigured || !userId) {
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);

      const recordsQuery = supabase.from('AttendanceRecord').select(`
        id,
        sessionId,
        userId,
        status,
        attendedAt,
        user:User (
          id,
          fullName,
          email
        )
      `);

      const [learnersRes, sessionsRes, recordsRes] = await Promise.all([
        isAdmin
          ? supabase.from('User').select('id, fullName, email').eq('role', 'LEARNER')
          : Promise.resolve({
              data: userEmail ? [{ id: userId, fullName: userName, email: userEmail }] : [],
            }),
        supabase.from('ClassSession').select('*').order('createdAt', { ascending: false }),
        isAdmin ? recordsQuery : recordsQuery.eq('userId', userId),
      ]);

      const learners = learnersRes.data || [];
      setDbLearners(learners);

      if (sessionsRes.error) {
        console.warn('Supabase ClassSession fetch notice:', sessionsRes.error.message);
        return;
      }

      const sessionsData = sessionsRes.data || [];
      if (sessionsData.length === 0) {
        setSessions([]);
        setAttendances({});
        return;
      }

      const dbSessions = sessionsData.map(mapDbToSession);
      setSessions(dbSessions);

      if (!recordsRes.error && recordsRes.data) {
        const recordsBySession = new Map<string, any[]>();
        for (const r of recordsRes.data) {
          const list = recordsBySession.get(r.sessionId) || [];
          list.push(r);
          recordsBySession.set(r.sessionId, list);
        }

        const grouped: Record<string, SessionAttendance> = {};

        dbSessions.forEach((sess) => {
          const sessRecords: Record<string, StudentAttendanceRecord> = {};
          const matching = recordsBySession.get(sess.id) || [];

          matching.forEach((r: any) => {
            const u = r.user;
            if (u && u.email) {
              sessRecords[u.email.toLowerCase()] = {
                studentId: u.id,
                studentName: u.fullName || 'Student',
                studentEmail: u.email,
                status: (r.status as AttendanceStatus) || 'PRESENT',
                markedAt: r.attendedAt
                  ? new Date(r.attendedAt).toLocaleTimeString('en-US', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })
                  : 'Saved',
              };
            }
          });

          if (isAdmin && learners.length > 0) {
            learners.forEach((l) => {
              const emailKey = l.email.toLowerCase().trim();
              if (!sessRecords[emailKey]) {
                sessRecords[emailKey] = {
                  studentId: l.id,
                  studentName: l.fullName,
                  studentEmail: l.email,
                  status: 'PRESENT',
                  markedAt: 'Pending confirmation',
                };
              }
            });
          }

          const metrics = calculateAttendanceMetrics(sessRecords);

          grouped[sess.id] = {
            sessionId: sess.id,
            sessionTitle: sess.title,
            course: sess.course,
            date: sess.date || 'Today',
            time: sess.time || '10:00 AM',
            lastUpdated: 'Live Database',
            ...metrics,
            records: sessRecords,
          };
        });

        setAttendances(grouped);
      }
    } catch (err) {
      console.error('Failed to load ClassSession & Attendance from DB:', err);
    } finally {
      setIsLoading(false);
    }
  }, [userId, userEmail, userName, isAdmin]);

  // 3. Supabase Realtime Subscriptions for sessions and attendance records (debounced)
  useEffect(() => {
    fetchSessionsFromDb();

    if (!isSupabaseConfigured || !userId) return;

    const debouncedRefresh = createDebouncedTrigger(fetchSessionsFromDb, 450);

    const sessionChannel = supabase
      .channel('realtime:class_sessions')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'ClassSession' },
        () => {
          debouncedRefresh.trigger();
        }
      )
      .subscribe();

    const attendanceChannel = supabase
      .channel('realtime:attendance_records')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'AttendanceRecord' },
        (payload) => {
          const rec = payload.new as any;
          if (rec && rec.sessionId && rec.userId) {
            setAttendances((prev) => {
              const currentSess = prev[rec.sessionId];
              if (!currentSess) return prev;

              // Find matching learner using live ref to avoid stale closures
              const learner = dbLearnersRef.current.find((l) => l.id === rec.userId);
              const emailKey = learner?.email?.toLowerCase();
              if (!emailKey) return prev;

              const updatedRecords = {
                ...currentSess.records,
                [emailKey]: {
                  ...currentSess.records[emailKey],
                  studentId: rec.userId,
                  status: rec.status as AttendanceStatus,
                  markedAt: 'Just now',
                },
              };

              const metrics = calculateAttendanceMetrics(updatedRecords);

              return {
                ...prev,
                [rec.sessionId]: {
                  ...currentSess,
                  ...metrics,
                  records: updatedRecords,
                  lastUpdated: 'Just now',
                },
              };
            });
          }
        }
      )
      .subscribe();

    return () => {
      debouncedRefresh.cancel();
      supabase.removeChannel(sessionChannel);
      supabase.removeChannel(attendanceChannel);
    };
  }, [fetchSessionsFromDb, userId]);

  // 4. Dynamic Expiration & Status Transition Engine
  useEffect(() => {
    const checkExpirations = () => {
      const now = Date.now();
      let hasChanges = false;

      setSessions((prev) => {
        const updated = prev.map((session) => {
          if (!session.expiresAt) return session;

          const expTime = parseDbTimestamp(session.expiresAt);
          const startTimeNum = session.startTime ? parseDbTimestamp(session.startTime) : null;

          if (now >= expTime && session.status === 'In Progress') {
            hasChanges = true;
            return {
              ...session,
              status: 'Closed' as SessionStatus,
            };
          }

          if (
            startTimeNum !== null &&
            now >= startTimeNum - 60000 &&
            now < expTime &&
            session.status === 'Upcoming'
          ) {
            hasChanges = true;
            return {
              ...session,
              status: 'In Progress' as SessionStatus,
            };
          }

          return session;
        });

        return hasChanges ? updated : prev;
      });
    };

    const interval = setInterval(checkExpirations, 5000);
    return () => clearInterval(interval);
  }, []);

  // Helper to initialize attendance record for a session
  const initAttendanceForSession = useCallback(
    (sessionId: string, sessionTitle: string, course: string, date: string, time: string) => {
      const initialRecords: Record<string, StudentAttendanceRecord> = {};
      
      dbLearners.forEach((student) => {
        initialRecords[student.email.toLowerCase()] = {
          studentId: student.id,
          studentName: student.fullName,
          studentEmail: student.email,
          status: 'PRESENT',
          markedAt: 'Just now',
        };
      });

      const metrics = calculateAttendanceMetrics(initialRecords);

      const newAttendance: SessionAttendance = {
        sessionId,
        sessionTitle,
        course,
        date,
        time,
        lastUpdated: 'Just now',
        ...metrics,
        records: initialRecords,
      };

      setAttendances((prev) => ({
        ...prev,
        [sessionId]: newAttendance,
      }));
    },
    [dbLearners]
  );

  // 5. Create Lecture (Admin Pipeline)
  const createLecture = useCallback(
    async (params: CreateLectureParams): Promise<SessionItem> => {
      const durationMin = params.durationMinutes || 60;
      const isLive = params.isLiveNow !== false;
      const meetingUrl = params.meetingUrl?.trim() || '';
      const instructor = params.instructor?.trim() || 'Admin Faculty';
      const cleanedTitle = params.title.trim();

      let persistedSession: SessionItem;

      if (isSupabaseConfigured) {
        const res = await callAdminSessionsApi<{ session: any }>('POST', {
          action: 'create',
          title: cleanedTitle,
          course: params.course,
          moduleId: params.moduleId || undefined,
          description: params.description?.trim() || '',
          notesUrl: params.notesUrl?.trim() || undefined,
          lessonType: params.lessonType || 'video',
          instructor,
          meetingUrl,
          durationMinutes: durationMin,
          isLiveNow: isLive,
          scheduledDate: !isLive ? params.scheduledDate : undefined,
        });

        persistedSession = mapDbToSession(res.session);
      } else {
        const startTime = isLive
          ? Date.now()
          : params.scheduledDate
          ? new Date(params.scheduledDate).getTime()
          : Date.now();
        const expiresAt = startTime + durationMin * 60000;
        const startDate = new Date(startTime);
        persistedSession = {
          id: `sess_live_${Date.now()}`,
          title: cleanedTitle,
          course: params.course || 'AI-Native Project Management',
          moduleId: params.moduleId,
          description: params.description?.trim() || undefined,
          notesUrl: params.notesUrl?.trim() || undefined,
          lessonType: params.lessonType || 'video',
          type: 'LIVE',
          status: isLive ? 'In Progress' : 'Upcoming',
          date: isLive
            ? 'Today'
            : startDate.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' }),
          time: formatTimeRange(startDate, durationMin),
          duration: `${durationMin} mins`,
          durationMinutes: durationMin,
          startTime,
          expiresAt,
          instructor,
          meetingUrl,
        };
      }

      setSessions((prev) => [persistedSession, ...prev.filter((s) => s.id !== persistedSession.id)]);
      initAttendanceForSession(
        persistedSession.id,
        persistedSession.title,
        persistedSession.course,
        persistedSession.date || 'Today',
        persistedSession.time || ''
      );

      // Broadcast notification only after DB persistence succeeds
      sendNotification({
        title: isLive
          ? `Live Lecture Started: ${persistedSession.title}`
          : `New Lecture Scheduled: ${persistedSession.title}`,
        message: `${instructor} has ${
          isLive ? 'started an interactive live classroom' : 'scheduled a lecture'
        } for ${persistedSession.course}. Duration: ${durationMin} mins. Open Events to join.`,
        priority: isLive ? 'Urgent' : 'Important',
        type: 'session',
        targetType: 'all',
        actionUrl: persistedSession.meetingUrl || '/events',
      });

      return persistedSession;
    },
    [sendNotification, initAttendanceForSession]
  );

  const convertLectureToLesson = useCallback(
    async (
      params: ConvertLectureParams
    ): Promise<{ session: SessionItem; lessonId: string }> => {
      const res = await callAdminSessionsApi<{ session: any; lesson: { id: string } }>('POST', {
        action: 'convert_to_lesson',
        sessionId: params.sessionId,
        moduleId: params.moduleId,
        title: params.title?.trim(),
        description: params.description?.trim(),
        durationMinutes: params.durationMinutes,
        lessonType: params.lessonType,
        recordingUrl: params.recordingUrl?.trim(),
        notesUrl: params.notesUrl?.trim(),
      });

      const updatedSession = mapDbToSession(res.session);
      setSessions((prev) =>
        prev.map((s) => (s.id === params.sessionId ? updatedSession : s))
      );

      return { session: updatedSession, lessonId: res.lesson.id };
    },
    []
  );

  // Backward-compatible addSession
  const addSession = useCallback(
    async (sessionData: Omit<SessionItem, 'id'>): Promise<SessionItem> => {
      const created = await createLecture({
        title: sessionData.title,
        course: sessionData.course,
        meetingUrl: sessionData.meetingUrl,
        durationMinutes: sessionData.durationMinutes || 60,
        instructor: sessionData.instructor,
        isLiveNow: sessionData.status === 'In Progress',
      });
      return created;
    },
    [createLecture]
  );

  // 6. Update Session Attendance with Database Persistence
  const updateSessionAttendance = useCallback(
    async (sessionId: string, records: Record<string, StudentAttendanceRecord>) => {
      const session = sessions.find((s) => s.id === sessionId);
      const metrics = calculateAttendanceMetrics(records);

      const updated: SessionAttendance = {
        sessionId,
        sessionTitle: session?.title || 'Course Lecture Session',
        course: session?.course || 'General',
        date: session?.date || 'Today',
        time: session?.time || '10:00 AM',
        lastUpdated:
          new Date().toLocaleDateString('en-US', {
            month: 'short',
            day: '2-digit',
            year: 'numeric',
          }) +
          ' • ' +
          new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
        ...metrics,
        records,
      };

      // 1. Optimistic update in state immediately
      setAttendances((prev) => ({
        ...prev,
        [sessionId]: updated,
      }));

      // 2. Persist all attendance records in a single batch upsert (eliminates N+1 round trips)
      if (isSupabaseConfigured) {
        try {
          const nowIso = new Date().toISOString();
          const recordsToUpsert = Object.values(records)
            .map((rec) => {
              const uid =
                rec.studentId ||
                dbLearnersRef.current.find(
                  (l) => l.email.toLowerCase() === rec.studentEmail.toLowerCase()
                )?.id;
              return uid
                ? {
                    userId: uid,
                    sessionId,
                    status: rec.status,
                    attendedAt: nowIso,
                  }
                : null;
            })
            .filter((item): item is NonNullable<typeof item> => item !== null);

          if (recordsToUpsert.length > 0) {
            await supabase
              .from('AttendanceRecord')
              .upsert(recordsToUpsert, { onConflict: 'userId,sessionId' });
          }
        } catch (err) {
          console.error('Error persisting attendance records to Supabase:', err);
        }
      }
    },
    [sessions]
  );

  // Mark all students in session with a specific status
  const markAllSessionStatus = useCallback(
    async (sessionId: string, status: AttendanceStatus) => {
      const currentAttendance = attendances[sessionId];
      if (!currentAttendance) return;

      const updatedRecords: Record<string, StudentAttendanceRecord> = {};
      Object.entries(currentAttendance.records).forEach(([email, rec]) => {
        updatedRecords[email] = {
          ...rec,
          status,
          markedAt: 'Just now',
        };
      });

      await updateSessionAttendance(sessionId, updatedRecords);
    },
    [attendances, updateSessionAttendance]
  );

  // Get or initialize attendance for a session
  const getSessionAttendance = useCallback(
    (sessionId: string): SessionAttendance => {
      const session = sessions.find((s) => s.id === sessionId);
      const existing = attendances[sessionId];

      const mergedRecords: Record<string, StudentAttendanceRecord> = existing?.records
        ? { ...existing.records }
        : {};

      // Ensure every active learner in cohort is represented while preserving marked status
      dbLearnersRef.current.forEach((student) => {
        const emailKey = student.email.toLowerCase().trim();
        if (!mergedRecords[emailKey]) {
          mergedRecords[emailKey] = {
            studentId: student.id,
            studentName: student.fullName,
            studentEmail: student.email,
            status: 'PRESENT',
            markedAt: 'Pending confirmation',
          };
        }
      });

      const metrics = calculateAttendanceMetrics(mergedRecords);

      return {
        sessionId,
        sessionTitle: session?.title || existing?.sessionTitle || 'Course Lecture Session',
        course: session?.course || existing?.course || 'General',
        date: session?.date || existing?.date || 'Scheduled',
        time: session?.time || existing?.time || '10:00 AM',
        lastUpdated: existing?.lastUpdated || 'Recent',
        ...metrics,
        records: mergedRecords,
      };
    },
    [attendances, sessions]
  );

  // Get student attendance metrics for the student dashboard
  const getStudentAttendance = useCallback(
    (studentEmail: string): StudentAttendanceStats => {
      if (!studentEmail || !studentEmail.trim()) {
        return {
          studentEmail: '',
          totalSessions: 0,
          attendedSessions: 0,
          missedSessions: 0,
          lateSessions: 0,
          percentage: 0,
          sessionDetails: [],
        };
      }

      const emailNorm = studentEmail.toLowerCase().trim();
      const sessionDetails: Array<{
        sessionId: string;
        sessionTitle: string;
        date: string;
        status: AttendanceStatus;
      }> = [];

      let attendedCount = 0;
      let lateCount = 0;
      let absentCount = 0;

      sessions.forEach((s) => {
        const att = attendances[s.id];
        if (att && att.records[emailNorm]) {
          const rec = att.records[emailNorm];
          if (rec.status === 'PRESENT') {
            attendedCount++;
          } else if (rec.status === 'LATE') {
            attendedCount++;
            lateCount++;
          } else {
            absentCount++;
          }

          sessionDetails.push({
            sessionId: s.id,
            sessionTitle: s.title,
            date: s.date || 'Recent',
            status: rec.status,
          });
        }
      });

      const totalSessions = sessionDetails.length;
      const percentage = totalSessions > 0 ? Math.round((attendedCount / totalSessions) * 100) : 0;

      return {
        studentEmail,
        totalSessions,
        attendedSessions: attendedCount,
        missedSessions: absentCount,
        lateSessions: lateCount,
        percentage,
        sessionDetails,
      };
    },
    [sessions, attendances]
  );

  // Current active live session
  const activeLiveSession = useMemo(() => {
    const liveSessions = sessions.filter((s) => s.status === 'In Progress');
    if (liveSessions.length === 0) return null;
    return liveSessions.slice().sort((a, b) => {
      const timeA = parseDbTimestamp(a.startTime);
      const timeB = parseDbTimestamp(b.startTime);
      return timeB - timeA;
    })[0];
  }, [sessions]);

  // Overall institution attendance
  const markedSessions = Object.values(attendances);
  const overallInstitutionAttendance =
    markedSessions.length > 0
      ? Math.round(
          markedSessions.reduce((acc, curr) => acc + curr.attendanceRate, 0) /
            markedSessions.length
        )
      : 88;

  // Delete Session (Admin Action - Permanently deletes from DB via authenticated API)
  const deleteSession = useCallback(async (sessionId: string): Promise<{ success: boolean; error?: string }> => {
    try {
      if (isSupabaseConfigured) {
        await callAdminSessionsApi('DELETE', undefined, `id=${encodeURIComponent(sessionId)}`);
      }

      setSessions((prev) => {
        const updated = prev.filter((s) => s.id !== sessionId);
        if (typeof window !== 'undefined') {
          try {
            localStorage.setItem(SESSIONS_STORAGE_KEY, JSON.stringify(updated));
          } catch (e) {
            console.error('Failed to sync updated sessions to localStorage', e);
          }
        }
        return updated;
      });

      setAttendances((prev) => {
        const copy = { ...prev };
        delete copy[sessionId];
        if (typeof window !== 'undefined') {
          try {
            localStorage.setItem(ATTENDANCE_STORAGE_KEY, JSON.stringify(copy));
          } catch (e) {
            console.error('Failed to sync updated attendances to localStorage', e);
          }
        }
        return copy;
      });

      return { success: true };
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to delete session.';
      console.error('Error deleting session:', err);
      return { success: false, error: message };
    }
  }, []);

  return (
    <AttendanceContext.Provider
      value={{
        sessions,
        activeLiveSession,
        attendances,
        isLoading,
        addSession,
        createLecture,
        convertLectureToLesson,
        updateSessionAttendance,
        markAllSessionStatus,
        getStudentAttendance,
        getSessionAttendance,
        deleteSession,
        overallInstitutionAttendance,
        refreshSessions: fetchSessionsFromDb,
      }}
    >
      {children}
    </AttendanceContext.Provider>
  );
};

export const useAttendance = () => {
  const context = useContext(AttendanceContext);
  if (!context) {
    throw new Error('useAttendance must be used within an AttendanceProvider');
  }
  return context;
};
