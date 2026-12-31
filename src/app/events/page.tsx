'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { AppShell } from '@/components/layout/AppShell';
import { useAttendance } from '@/context/AttendanceContext';
import { useAuth } from '@/context/AuthContext';
import { useCourses } from '@/context/CourseContext';
import { ConvertLectureModal } from '@/components/admin/ConvertLectureModal';
import { parseDbTimestamp } from '@/lib/dateUtils';
import { SessionItem } from '@/types';
import {
  Calendar as CalendarIcon,
  Video,
  Clock,
  User,
  Play,
  ExternalLink,
  Radio,
  CheckCircle2,
  Trash2,
  AlertTriangle,
  ArrowRightLeft,
} from 'lucide-react';

export default function EventsPage() {
  const { user, role } = useAuth();
  const isAdmin = role === 'admin' || user?.role === 'admin';
  const { sessions, activeLiveSession, deleteSession } = useAttendance();
  const { activeCourse } = useCourses();
  const [filter, setFilter] = useState<'All' | 'Live' | 'Upcoming' | 'Past'>('All');
  const [now, setNow] = useState<number>(Date.now());
  const [sessionToDelete, setSessionToDelete] = useState<SessionItem | null>(null);
  const [sessionToConvert, setSessionToConvert] = useState<SessionItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const liveSessions = sessions.filter((s) => s.status === 'In Progress');
  const upcomingSessions = sessions.filter((s) => s.status === 'Upcoming');

  const filteredSessions = sessions.filter((session) => {
    if (filter === 'Live') return session.status === 'In Progress';
    if (filter === 'Upcoming') return session.status === 'Upcoming';
    if (filter === 'Past') return session.status === 'Closed';
    return true;
  });

  const featured = activeLiveSession || liveSessions[0] || upcomingSessions[0];

  const getRemainingTimeText = (session: SessionItem) => {
    if (!session.expiresAt) return session.duration || '60m';
    const exp = parseDbTimestamp(session.expiresAt);
    const diff = exp - now;
    if (diff <= 0) return 'Expired / Closing';
    const mins = Math.floor(diff / 60000);
    const secs = Math.floor((diff % 60000) / 1000);
    return `${mins}m ${secs}s left`;
  };

  const handleJoin = (session: SessionItem) => {
    const url = session.meetingUrl || 'https://meet.google.com/jye-igap-skb';
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
    <AppShell>
      <div className="space-y-6 max-w-7xl mx-auto pb-12">
        {/* Header */}
        <div className="forest-nano rounded-[var(--radius-card)] px-6 py-5 border border-brand-dark-border text-brand-dark-ink flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-brand-dark-ink">
              Live Sessions &amp; Academic Events
            </h1>
            <p className="text-xs sm:text-sm text-brand-dark-ink/75 mt-1">
              Join interactive seminars, faculty office hours, and review archived recordings.
            </p>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-center">
            {liveSessions.length > 0 && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-error text-surface text-xs font-semibold num">
                {liveSessions.length} live now
              </span>
            )}
            <span className="text-xs font-semibold px-3 py-1 rounded-full frosted-glass-dark text-brand-mint num">
              {sessions.length} sessions
            </span>
          </div>
        </div>

        {/* Featured Session Strip */}
        {featured && (
          <div
            className={`rounded-[var(--radius-card)] p-6 sm:p-7 forest-nano text-brand-dark-ink border border-brand-dark-border border-l-4 ${
              featured.status === 'In Progress' ? 'border-l-error' : 'border-l-brand-mint'
            }`}
          >
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
              <div className="space-y-2">
                <div className="flex items-center gap-2.5 flex-wrap">
                  {featured.status === 'In Progress' ? (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-error text-surface">
                      Live classroom in session
                    </span>
                  ) : (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-brand-mint text-brand-dark">
                      Upcoming academic session
                    </span>
                  )}
                  <span className="text-xs text-brand-dark-ink/75 font-medium">{featured.course}</span>
                </div>

                <h2 className="text-xl sm:text-2xl font-semibold text-brand-dark-ink">
                  {featured.title}
                </h2>

                <p className="text-xs sm:text-sm text-brand-dark-ink/75 max-w-xl leading-relaxed">
                  Interactive real-time lecture session with Q&amp;A and faculty discussion.
                </p>

                <div className="flex flex-wrap items-center gap-4 text-xs text-brand-dark-ink/80 pt-1">
                  {featured.status === 'In Progress' && (
                    <span
                      suppressHydrationWarning
                      className="flex items-center gap-1.5 text-brand-mint font-semibold num"
                    >
                      <Clock className="w-3.5 h-3.5" />
                      Expires in {getRemainingTimeText(featured)}
                    </span>
                  )}
                  <span className="flex items-center gap-1.5 num">
                    <Clock className="w-3.5 h-3.5 text-brand-mint" />
                    {featured.date || 'Today'}, {featured.duration || '60m'}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-brand-mint" />
                    {featured.instructor || 'Faculty Member'}
                  </span>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => handleJoin(featured)}
                  className={`h-10 font-semibold px-5 rounded-[var(--radius-control)] text-xs sm:text-sm transition-colors flex items-center gap-2 cursor-pointer whitespace-nowrap ${
                    featured.status === 'In Progress'
                      ? 'bg-error hover:bg-error/90 text-surface'
                      : 'bg-brand-mint hover:bg-brand-mint-hover text-brand-dark'
                  }`}
                >
                  <Video className="w-4 h-4" />
                  <span>Join Google Meet</span>
                  <ExternalLink className="w-3.5 h-3.5 opacity-80" />
                </button>

                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => setSessionToDelete(featured)}
                    className="h-10 px-4 rounded-[var(--radius-control)] frosted-glass-dark hover:bg-error/25 text-brand-dark-ink hover:text-surface transition-colors flex items-center gap-2 text-xs font-semibold shrink-0 cursor-pointer whitespace-nowrap"
                    title="Delete session"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span className="hidden sm:inline">Delete</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Filter Navigation */}
        <div className="flex items-center gap-1.5 border-b border-rule pb-3">
          {(['All', 'Live', 'Upcoming', 'Past'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`h-8 px-3.5 rounded-[var(--radius-control)] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                filter === tab
                  ? 'bg-brand-dark text-brand-dark-ink'
                  : 'text-ink-2 hover:text-ink hover:bg-paper-3'
              }`}
            >
              {tab} {tab === 'Live' && liveSessions.length > 0 && `(${liveSessions.length})`}
            </button>
          ))}
        </div>

        {/* Sessions Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredSessions.map((session) => {
            const isLive = session.status === 'In Progress';
            const isClosed = session.status === 'Closed';

            return (
              <div
                key={session.id}
                className={`bg-surface rounded-[var(--radius-card)] p-5 border flex flex-col justify-between transition-colors ${
                  isLive
                    ? 'border-error/60'
                    : isClosed
                    ? 'border-rule opacity-90'
                    : 'border-rule hover:border-rule-2'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <span className="text-xs font-medium text-brand-mint-text bg-brand-mint-light px-2.5 py-0.5 rounded-full truncate max-w-[180px]">
                      {session.course}
                    </span>
                    <span
                      className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full whitespace-nowrap ${
                        isLive
                          ? 'bg-error text-surface'
                          : isClosed
                          ? 'bg-paper-3 text-muted'
                          : 'bg-brand-mint-light text-brand-mint-text'
                      }`}
                    >
                      {isLive ? 'Live now' : session.status}
                    </span>
                  </div>

                  <h4 className="text-base font-semibold text-ink mt-2 line-clamp-2">
                    {session.title}
                  </h4>

                  <div className="mt-4 space-y-1.5 text-xs text-muted">
                    <div className="flex items-center gap-2 num">
                      <CalendarIcon className="w-3.5 h-3.5 shrink-0" />
                      <span>{session.date || 'Today'}</span>
                    </div>
                    <div className="flex items-center gap-2 num">
                      <Clock className="w-3.5 h-3.5 shrink-0" />
                      <span suppressHydrationWarning>
                        {isLive ? getRemainingTimeText(session) : session.duration || '60m'}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <User className="w-3.5 h-3.5 shrink-0" />
                      <span>{session.instructor || 'Faculty Member'}</span>
                    </div>
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-rule flex items-center justify-between gap-2">
                  {isLive ? (
                    <button
                      type="button"
                      onClick={() => handleJoin(session)}
                      className="flex-1 h-9 bg-error hover:bg-error/90 text-surface font-semibold px-3 rounded-[var(--radius-control)] text-xs transition-colors flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
                    >
                      <Video className="w-3.5 h-3.5" />
                      <span>Join live meet</span>
                      <ExternalLink className="w-3 h-3" />
                    </button>
                  ) : isClosed ? (
                    session.convertedLessonId ? (
                      <Link
                        href={`/courses/${activeCourse.id}?lesson=${encodeURIComponent(session.convertedLessonId)}`}
                        className="flex-1 h-9 bg-brand-mint-light hover:bg-brand-mint/25 text-brand-mint-text font-semibold px-3 rounded-[var(--radius-control)] text-xs transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap"
                      >
                        <Play className="w-3.5 h-3.5" />
                        <span>Open course lecture</span>
                      </Link>
                    ) : session.recordingUrl ? (
                      <a
                        href={session.recordingUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-1 h-9 bg-paper-3 hover:bg-rule text-ink font-medium px-3 rounded-[var(--radius-control)] text-xs transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap"
                      >
                        <Play className="w-3.5 h-3.5" />
                        <span>Watch recording</span>
                      </a>
                    ) : isAdmin ? (
                      <button
                        type="button"
                        onClick={() => setSessionToConvert(session)}
                        className="flex-1 h-9 bg-brand-dark hover:bg-brand-dark-soft text-brand-dark-ink font-semibold px-3 rounded-[var(--radius-control)] text-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                      >
                        <ArrowRightLeft className="w-3.5 h-3.5 text-brand-mint" />
                        <span>Convert to lecture</span>
                      </button>
                    ) : (
                      <span className="flex-1 h-9 bg-paper-2 text-muted font-medium px-3 rounded-[var(--radius-control)] text-xs flex items-center justify-center whitespace-nowrap">
                        Recording pending
                      </span>
                    )
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleJoin(session)}
                      className="flex-1 h-9 bg-brand-dark hover:bg-brand-dark-soft text-brand-dark-ink font-semibold px-3 rounded-[var(--radius-control)] text-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <Video className="w-3.5 h-3.5 text-brand-mint" />
                      <span>Open meeting room</span>
                      <ExternalLink className="w-3 h-3" />
                    </button>
                  )}

                  {isAdmin && !session.convertedLessonId && !isClosed && (
                    <button
                      type="button"
                      onClick={() => setSessionToConvert(session)}
                      className="h-9 px-2.5 rounded-[var(--radius-control)] text-brand-mint-text hover:bg-brand-mint-light transition-colors border border-brand-mint/30 shrink-0 cursor-pointer"
                      title="Convert to course lecture"
                      aria-label="Convert to course lecture"
                    >
                      <ArrowRightLeft className="w-3.5 h-3.5" />
                    </button>
                  )}

                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => setSessionToDelete(session)}
                      className="h-9 px-2.5 rounded-[var(--radius-control)] text-error hover:bg-error-soft transition-colors border border-error/25 shrink-0 cursor-pointer"
                      title="Delete session"
                      aria-label="Delete session"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {filteredSessions.length === 0 && (
          <div className="bg-surface rounded-[var(--radius-card)] p-12 text-center border border-dashed border-rule-2">
            <Radio className="w-8 h-8 text-muted mx-auto mb-2 opacity-60" />
            <h3 className="text-base font-semibold text-ink">No sessions match this filter</h3>
            <p className="text-xs text-muted mt-1">Switch filter tabs to view all scheduled or archived sessions.</p>
          </div>
        )}

        {toastMessage && (
          <div className="fixed bottom-6 right-6 z-50 bg-brand-dark text-brand-dark-ink px-5 py-3 rounded-[var(--radius-control)] shadow-lg border border-brand-mint/30 text-xs font-medium flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-brand-mint" />
            <span>{toastMessage}</span>
          </div>
        )}

        {sessionToDelete && (
          <div
            className="fixed inset-0 z-50 bg-brand-dark/55 flex items-center justify-center p-4"
            onClick={() => !isDeleting && setSessionToDelete(null)}
          >
            <div
              className="bg-surface rounded-[var(--radius-card)] max-w-md w-full p-6 shadow-lg border border-error/30"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center gap-3 pb-3 border-b border-rule">
                <AlertTriangle className="w-5 h-5 text-error shrink-0" />
                <div>
                  <h3 className="text-base font-semibold text-ink">Delete lecture session</h3>
                  <p className="text-xs text-muted">Permanently removes session from all rosters</p>
                </div>
              </div>

              <div className="my-4 p-4 rounded-[var(--radius-control)] bg-error-soft border border-error/20">
                <p className="text-xs font-semibold text-ink">{sessionToDelete.title}</p>
                <div className="flex items-center gap-3 text-xs text-ink-2 mt-1 num">
                  <span>{sessionToDelete.course}</span>
                  <span>{sessionToDelete.date}</span>
                </div>
                <p className="text-xs text-error mt-2 font-medium">
                  This action cannot be undone. All associated attendance records will also be deleted.
                </p>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={() => setSessionToDelete(null)}
                  className="h-9 px-4 rounded-[var(--radius-control)] border border-rule-2 text-ink-2 hover:bg-paper-3 text-xs font-semibold transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={async () => {
                    try {
                      setIsDeleting(true);
                      await deleteSession(sessionToDelete.id);
                      setToastMessage(`Session "${sessionToDelete.title}" deleted.`);
                      setTimeout(() => setToastMessage(null), 3000);
                      setSessionToDelete(null);
                    } catch (err) {
                      console.error('Failed to delete session:', err);
                    } finally {
                      setIsDeleting(false);
                    }
                  }}
                  className="h-9 px-4 rounded-[var(--radius-control)] bg-error hover:bg-error/90 text-surface text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{isDeleting ? 'Deleting…' : 'Delete permanently'}</span>
                </button>
              </div>
            </div>
          </div>
        )}
        <ConvertLectureModal
          session={sessionToConvert}
          onClose={() => setSessionToConvert(null)}
          onSuccess={(_lessonId, title, moduleTitle) => {
            setToastMessage(`Converted "${title}" into a lesson in ${moduleTitle}.`);
            setTimeout(() => setToastMessage(null), 5000);
          }}
        />
      </div>
    </AppShell>
  );
}
