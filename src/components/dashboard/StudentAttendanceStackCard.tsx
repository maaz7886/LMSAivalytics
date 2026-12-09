'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { SessionItem } from '@/types';
import { useAttendance } from '@/context/AttendanceContext';
import {
  Calendar,
  Video,
  Clock,
  User,
  CheckCircle2,
  XCircle,
  Sparkles,
  Check,
  ChevronRight,
  X,
} from 'lucide-react';

interface StudentAttendanceStackCardProps {
  sessions: SessionItem[];
  studentEmail: string;
}

interface StudentReflection {
  sessionId: string;
  takeaway: string;
  comprehension: 'Mastered' | 'Understood' | 'Needs Review';
  keyQuestion?: string;
  savedAt: string;
}

interface LectureReflectionModalProps {
  session: SessionItem;
  initialReflection?: StudentReflection;
  attendanceInfo: { label: string; badgeBg: string };
  onSave: (data: {
    takeaway: string;
    comprehension: 'Mastered' | 'Understood' | 'Needs Review';
    keyQuestion?: string;
  }) => void;
  onClose: () => void;
}

const LectureReflectionModal: React.FC<LectureReflectionModalProps> = ({
  session,
  initialReflection,
  attendanceInfo,
  onSave,
  onClose,
}) => {
  const [reflectionInput, setReflectionInput] = useState(
    initialReflection?.takeaway || ''
  );
  const [comprehensionInput, setComprehensionInput] = useState<
    'Mastered' | 'Understood' | 'Needs Review'
  >(initialReflection?.comprehension || 'Understood');
  const [questionInput, setQuestionInput] = useState(
    initialReflection?.keyQuestion || ''
  );

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = originalOverflow;
    };
  }, [onClose]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      takeaway: reflectionInput.trim() || 'Attended lecture and reviewed lecture materials.',
      comprehension: comprehensionInput,
      keyQuestion: questionInput.trim() || undefined,
    });
  };

  return (
    <div
      className="fixed inset-0 z-[9999] bg-brand-dark/55 flex items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="bg-surface rounded-[var(--radius-card)] max-w-lg w-full p-6 shadow-lg space-y-5 relative my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between pb-3 border-b border-rule">
          <div className="flex items-center gap-2.5">
            <Sparkles className="w-4 h-4 text-brand-mint-text shrink-0" />
            <div>
              <h3 className="text-base font-semibold text-ink">Lecture reflection &amp; notes</h3>
              <p className="text-xs text-muted">Record key takeaways from this session</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-muted hover:text-ink p-1 rounded-[6px] hover:bg-paper-3 transition-colors cursor-pointer"
            aria-label="Close reflection modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="bg-paper p-4 rounded-[var(--radius-control)] border border-rule space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-brand-mint-text bg-brand-mint-light px-2.5 py-0.5 rounded-full">
              {session.course}
            </span>
            <span className={`text-[11px] font-medium px-2 py-0.5 rounded-full ${attendanceInfo.badgeBg}`}>
              {attendanceInfo.label}
            </span>
          </div>
          <h4 className="text-sm font-semibold text-ink">{session.title}</h4>
          <div className="flex items-center gap-4 text-xs text-muted">
            <span className="num">{session.date} at {session.time}</span>
            <span>{session.instructor || 'Faculty Member'}</span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-ink-2 mb-1.5">
              Comprehension level
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(['Mastered', 'Understood', 'Needs Review'] as const).map((level) => (
                <button
                  key={level}
                  type="button"
                  onClick={() => setComprehensionInput(level)}
                  className={`py-2 px-3 rounded-[var(--radius-control)] text-xs font-semibold border transition-colors text-center cursor-pointer ${
                    comprehensionInput === level
                      ? level === 'Mastered'
                        ? 'bg-brand-mint-text text-surface border-brand-mint-text'
                        : level === 'Understood'
                        ? 'bg-brand-dark text-brand-dark-ink border-brand-dark'
                        : 'bg-warning text-surface border-warning'
                      : 'bg-surface text-ink-2 border-rule-2 hover:bg-paper-3'
                  }`}
                >
                  {level}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="reflection-takeaway" className="block text-xs font-medium text-ink-2 mb-1">
              Key concept takeaway
            </label>
            <textarea
              id="reflection-takeaway"
              rows={3}
              required
              placeholder="What was the core principle covered in this lecture?"
              value={reflectionInput}
              onChange={(e) => setReflectionInput(e.target.value)}
              className="w-full text-sm p-3 rounded-[var(--radius-control)] border border-rule-2 bg-surface text-ink placeholder:text-muted field-input leading-relaxed resize-none"
            />
          </div>

          <div>
            <label htmlFor="reflection-question" className="block text-xs font-medium text-ink-2 mb-1">
              Follow-up question for office hours (optional)
            </label>
            <input
              id="reflection-question"
              type="text"
              placeholder="Any topic to revisit during office hours"
              value={questionInput}
              onChange={(e) => setQuestionInput(e.target.value)}
              className="w-full h-9 text-sm px-3 rounded-[var(--radius-control)] border border-rule-2 bg-surface text-ink placeholder:text-muted field-input"
            />
          </div>

          <div className="flex gap-2.5 pt-2">
            <button
              type="submit"
              className="flex-1 h-10 bg-brand-dark hover:bg-brand-dark-soft text-brand-dark-ink font-semibold px-4 rounded-[var(--radius-control)] text-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Check className="w-3.5 h-3.5 text-brand-mint" />
              <span>Save reflection</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="h-10 px-4 border border-rule-2 hover:bg-paper-3 text-ink-2 text-xs font-medium rounded-[var(--radius-control)] transition-colors cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

const getReflectionStorageKey = (email: string) =>
  `aivalytics_student_reflections_${email ? email.toLowerCase().trim() : 'guest'}`;

export const StudentAttendanceStackCard: React.FC<StudentAttendanceStackCardProps> = ({
  sessions,
  studentEmail,
}) => {
  const { getSessionAttendance, getStudentAttendance } = useAttendance();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const studentStats = useMemo(
    () => getStudentAttendance(studentEmail),
    [getStudentAttendance, studentEmail]
  );

  const [filter, setFilter] = useState<'All' | 'Present' | 'Absent' | 'Live'>('All');
  const [selectedSessionForReflection, setSelectedSessionForReflection] = useState<SessionItem | null>(null);
  const [reflections, setReflections] = useState<Record<string, StudentReflection>>({});
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined' && studentEmail) {
      try {
        const key = getReflectionStorageKey(studentEmail);
        const saved = localStorage.getItem(key);
        if (saved) {
          setReflections(JSON.parse(saved));
        }
      } catch (err) {
        console.error('Failed to load reflections', err);
      }
    }
  }, [studentEmail]);

  useEffect(() => {
    if (typeof window !== 'undefined' && studentEmail && Object.keys(reflections).length > 0) {
      try {
        const key = getReflectionStorageKey(studentEmail);
        localStorage.setItem(key, JSON.stringify(reflections));
      } catch (err) {
        console.error('Failed to save reflections', err);
      }
    }
  }, [reflections, studentEmail]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const getAttendanceInfo = useCallback(
    (session: SessionItem) => {
      const isLive = session.status === 'In Progress';
      const isUpcoming = session.status === 'Upcoming';

      if (isLive) {
        return {
          status: 'LIVE',
          label: 'Live now',
          sublabel: 'In session',
          badgeBg: 'bg-brand-mint text-brand-dark',
          isLive: true,
        };
      }

      if (isUpcoming) {
        return {
          status: 'UPCOMING',
          label: 'Upcoming',
          sublabel: 'Scheduled',
          badgeBg: 'bg-info-soft text-info',
          isUpcoming: true,
        };
      }

      const sessionAtt = getSessionAttendance(session.id);
      const emailNorm = studentEmail.toLowerCase();
      const record = sessionAtt?.records?.[emailNorm];

      if (record) {
        if (record.status === 'PRESENT') {
          return {
            status: 'PRESENT',
            label: 'Present',
            sublabel: 'Attended (100%)',
            badgeBg: 'bg-brand-mint-light text-brand-mint-text',
          };
        }
        if (record.status === 'LATE') {
          return {
            status: 'LATE',
            label: 'Late',
            sublabel: 'Partial attendance',
            badgeBg: 'bg-warning-soft text-warning',
          };
        }
        return {
          status: 'ABSENT',
          label: 'Absent',
          sublabel: 'Missed lecture',
          badgeBg: 'bg-error-soft text-error',
        };
      }

      const detail = studentStats.sessionDetails.find((d) => d.sessionId === session.id);
      if (detail) {
        if (detail.status === 'PRESENT') {
          return {
            status: 'PRESENT',
            label: 'Present',
            sublabel: 'Attended (100%)',
            badgeBg: 'bg-brand-mint-light text-brand-mint-text',
          };
        }
        if (detail.status === 'LATE') {
          return {
            status: 'LATE',
            label: 'Late',
            sublabel: 'Partial attendance',
            badgeBg: 'bg-warning-soft text-warning',
          };
        }
        return {
          status: 'ABSENT',
          label: 'Absent',
          sublabel: 'Missed lecture',
          badgeBg: 'bg-error-soft text-error',
        };
      }

      return {
        status: 'ABSENT',
        label: 'Not attended',
        sublabel: 'Unrecorded',
        badgeBg: 'bg-paper-3 text-muted',
      };
    },
    [getSessionAttendance, studentEmail, studentStats]
  );

  const handleOpenReflection = (session: SessionItem) => {
    setSelectedSessionForReflection(session);
  };

  const handleSaveReflection = (data: {
    takeaway: string;
    comprehension: 'Mastered' | 'Understood' | 'Needs Review';
    keyQuestion?: string;
  }) => {
    if (!selectedSessionForReflection) return;

    const newReflection: StudentReflection = {
      sessionId: selectedSessionForReflection.id,
      takeaway: data.takeaway,
      comprehension: data.comprehension,
      keyQuestion: data.keyQuestion,
      savedAt: 'Just now',
    };

    setReflections((prev) => ({
      ...prev,
      [selectedSessionForReflection.id]: newReflection,
    }));

    showToast(`Reflection for "${selectedSessionForReflection.title.slice(0, 24)}…" saved.`);
    setSelectedSessionForReflection(null);
  };

  const filteredSessions = useMemo(() => {
    return sessions.filter((session) => {
      const info = getAttendanceInfo(session);
      if (filter === 'Present') return info.status === 'PRESENT' || info.status === 'LATE';
      if (filter === 'Absent') return info.status === 'ABSENT';
      if (filter === 'Live') return info.status === 'LIVE' || info.status === 'UPCOMING';
      return true;
    });
  }, [sessions, filter, getAttendanceInfo]);

  return (
    <div className="bg-surface rounded-[var(--radius-card)] border border-rule flex flex-col justify-between relative overflow-hidden">
      {toastMessage && (
        <div className="absolute top-3 right-3 z-30 bg-brand-dark text-brand-dark-ink px-3 py-1.5 rounded-[var(--radius-control)] text-xs font-medium shadow-lg flex items-center gap-2">
          <CheckCircle2 className="w-3.5 h-3.5 text-brand-mint" />
          <span>{toastMessage}</span>
        </div>
      )}

      <div>
        {/* Header Bar */}
        <div className="px-5 py-4 border-b border-rule bg-paper-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2.5">
              <h3 className="text-base font-semibold text-ink">Events &amp; attendance</h3>
              <span className="text-xs font-semibold frosted-mint text-brand-mint-text px-2.5 py-0.5 rounded-full num">
                {studentStats.percentage}% attended
              </span>
            </div>
            <p className="text-xs text-muted mt-0.5">
              Scheduled lectures, live classes, and personal reflections
            </p>
          </div>

          <div className="flex items-center gap-1 self-start sm:self-center bg-paper-3 p-1 rounded-[var(--radius-control)]">
            {(['All', 'Present', 'Absent', 'Live'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`px-2.5 py-1 rounded-[6px] transition-colors text-xs font-medium cursor-pointer whitespace-nowrap ${
                  filter === tab
                    ? 'bg-brand-dark text-brand-dark-ink'
                    : 'text-ink-2 hover:text-ink'
                }`}
              >
                {tab}
                {tab === 'Present' && ` (${studentStats.attendedSessions})`}
                {tab === 'Absent' && ` (${studentStats.missedSessions})`}
              </button>
            ))}
          </div>
        </div>

        {/* Sessions List */}
        <div className="divide-y divide-rule max-h-[300px] overflow-y-auto">
          {filteredSessions.map((session) => {
            const attInfo = getAttendanceInfo(session);
            const isLive = session.status === 'In Progress';
            const hasReflection = Boolean(reflections[session.id]);
            const meetUrl = session.meetingUrl || 'https://meet.google.com/jye-igap-skb';

            return (
              <div
                key={session.id}
                className="px-5 py-3.5 hover:bg-paper/70 transition-colors flex items-center justify-between gap-4 group"
              >
                <div className="space-y-1 flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[11px] font-medium text-ink-2 truncate max-w-[200px]">
                      {session.course}
                    </span>

                    <span
                      className={`inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full ${attInfo.badgeBg}`}
                      title={`Your attendance record: ${attInfo.label}`}
                    >
                      {attInfo.status === 'PRESENT' && <CheckCircle2 className="w-3 h-3" />}
                      {attInfo.status === 'LATE' && <Clock className="w-3 h-3" />}
                      {attInfo.status === 'ABSENT' && <XCircle className="w-3 h-3" />}
                      <span>{attInfo.label}</span>
                    </span>

                    {hasReflection && (
                      <button
                        type="button"
                        onClick={() => handleOpenReflection(session)}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-brand-mint-text bg-brand-mint-light px-2 py-0.5 rounded-full cursor-pointer hover:underline"
                        title="View saved lecture reflection"
                      >
                        <Sparkles className="w-3 h-3" />
                        <span>Reflected</span>
                      </button>
                    )}
                  </div>

                  <h4
                    onClick={() => handleOpenReflection(session)}
                    className="text-sm font-semibold text-ink group-hover:text-brand-mint-text transition-colors cursor-pointer truncate"
                  >
                    {session.title}
                  </h4>

                  <div className="flex items-center gap-4 text-xs text-muted flex-wrap">
                    <span className="flex items-center gap-1 num">
                      <Clock className="w-3 h-3" />
                      {session.date || 'Today'} at {session.time || '11:00 AM'}
                    </span>
                    {session.instructor && (
                      <span className="flex items-center gap-1">
                        <User className="w-3 h-3" />
                        {session.instructor}
                      </span>
                    )}
                  </div>
                </div>

                <div className="shrink-0 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleOpenReflection(session)}
                    className={`h-8 px-3 rounded-[var(--radius-control)] text-xs font-medium transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap border ${
                      hasReflection
                        ? 'text-brand-mint-text bg-brand-mint-light border-brand-mint/30'
                        : 'text-ink-2 hover:text-ink hover:bg-paper-3 border-rule-2'
                    }`}
                    title="Add or review personal lecture reflection"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-brand-mint-text" />
                    <span className="hidden sm:inline">
                      {hasReflection ? 'Notes' : 'Reflect'}
                    </span>
                  </button>

                  {isLive ? (
                    <button
                      type="button"
                      onClick={() => window.open(meetUrl, '_blank', 'noopener,noreferrer')}
                      className="h-8 px-3 rounded-[var(--radius-control)] text-xs font-semibold bg-brand-mint text-brand-dark hover:bg-brand-mint-hover flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                      title="Join Live Google Meet Room"
                    >
                      <Video className="w-3.5 h-3.5" />
                      <span>Join Room</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleOpenReflection(session)}
                      className="p-1.5 rounded-[var(--radius-control)] text-muted hover:text-ink hover:bg-paper-3 transition-colors cursor-pointer"
                      aria-label="Open session reflection"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}

          {filteredSessions.length === 0 && (
            <div className="py-10 px-4 text-center text-muted space-y-1">
              <Calendar className="w-6 h-6 mx-auto opacity-50 mb-1" />
              <p className="text-xs font-medium text-ink-2">No sessions match this filter.</p>
              <p className="text-xs text-muted">Select &ldquo;All&rdquo; to view your complete session history.</p>
            </div>
          )}
        </div>
      </div>

      {/* Footer Tracker Bar */}
      <div className="px-5 py-3 bg-paper border-t border-rule flex items-center justify-between text-xs text-muted">
        <span className="num">
          Attendance: <strong className="text-ink font-semibold">{studentStats.attendedSessions}</strong> attended,{' '}
          <strong className="text-ink font-semibold">{studentStats.missedSessions}</strong> missed
        </span>
        <Link
          href="/events"
          className="text-xs font-semibold text-brand-mint-text hover:underline flex items-center gap-1 whitespace-nowrap"
        >
          <span>All seminars</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {mounted &&
        selectedSessionForReflection &&
        createPortal(
          <LectureReflectionModal
            session={selectedSessionForReflection}
            initialReflection={reflections[selectedSessionForReflection.id]}
            attendanceInfo={getAttendanceInfo(selectedSessionForReflection)}
            onSave={handleSaveReflection}
            onClose={() => setSelectedSessionForReflection(null)}
          />,
          document.body
        )}
    </div>
  );
};
