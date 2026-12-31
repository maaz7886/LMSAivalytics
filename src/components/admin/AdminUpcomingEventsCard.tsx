'use client';

import React from 'react';
import Link from 'next/link';
import { SessionItem } from '@/types';
import { useAttendance } from '@/context/AttendanceContext';
import { useCourses } from '@/context/CourseContext';
import { ConvertLectureModal } from '@/components/admin/ConvertLectureModal';
import {
  Video,
  Clock,
  Plus,
  ExternalLink,
  User,
  UserCheck,
  Trash2,
  AlertTriangle,
  ArrowRightLeft,
  CheckCircle2,
} from 'lucide-react';

interface AdminUpcomingEventsCardProps {
  events: SessionItem[];
  onAddEvent?: (event: Omit<SessionItem, 'id'>) => void;
  onOpenCreateModal?: () => void;
}

export const AdminUpcomingEventsCard: React.FC<AdminUpcomingEventsCardProps> = ({
  events,
  onOpenCreateModal,
}) => {
  const { getSessionAttendance, deleteSession } = useAttendance();
  const { activeCourse } = useCourses();
  const [eventToDelete, setEventToDelete] = React.useState<SessionItem | null>(null);
  const [eventToConvert, setEventToConvert] = React.useState<SessionItem | null>(null);
  const [isDeleting, setIsDeleting] = React.useState(false);

  return (
    <div className="bg-surface rounded-[var(--radius-card)] border border-rule flex flex-col justify-between overflow-hidden">
      <div>
        <div className="px-5 py-4 forest-nano border-b border-brand-dark-border text-brand-dark-ink flex items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-brand-dark-ink">Upcoming events</h3>
            <p className="text-xs text-brand-dark-ink/70 mt-0.5">Scheduled seminars, exams, and reviews</p>
          </div>

          {onOpenCreateModal ? (
            <button
              type="button"
              onClick={onOpenCreateModal}
              id="admin-events-schedule-btn"
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-[var(--radius-control)] text-xs font-semibold frosted-glass-dark text-brand-dark-ink hover:border-brand-mint/45 transition-colors cursor-pointer whitespace-nowrap"
              title="Launch Live Lecture"
            >
              <Plus className="w-3.5 h-3.5 text-brand-mint" />
              <span>Lecture</span>
            </button>
          ) : (
            <Link
              href="/attendance?action=schedule"
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-[var(--radius-control)] text-xs font-semibold frosted-glass-dark text-brand-dark-ink hover:border-brand-mint/45 transition-colors whitespace-nowrap"
              title="Schedule new session on Attendance page"
            >
              <Plus className="w-3.5 h-3.5 text-brand-mint" />
              <span>Schedule</span>
            </Link>
          )}
        </div>

        <div className="divide-y divide-rule max-h-[360px] overflow-y-auto">
          {events.map((event) => {
            const isLive = event.status === 'In Progress';
            const attendance = getSessionAttendance(event.id);
            const hasAttendance = attendance && attendance.totalEnrolled > 0;

            return (
              <div
                key={event.id}
                className="px-5 py-3.5 hover:bg-paper/70 transition-colors flex items-start justify-between gap-3"
              >
                <div className="space-y-1 flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[11px] font-medium text-ink-2">
                      {event.course}
                    </span>

                    {isLive ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-brand-mint text-brand-dark">
                        Live now
                      </span>
                    ) : (
                      <span className="text-[11px] font-medium text-muted bg-paper-3 px-2 py-0.5 rounded-full">
                        {event.type === 'LIVE' ? 'Live' : event.type}
                      </span>
                    )}

                    <Link
                      href={`/attendance?session=${event.id}`}
                      className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-brand-mint-light text-brand-mint-text hover:underline num"
                      title="Manage session attendance on Attendance page"
                    >
                      <UserCheck className="w-3 h-3" />
                      <span>
                        {hasAttendance
                          ? `${attendance.presentCount + attendance.lateCount}/${attendance.totalEnrolled} (${attendance.attendanceRate}%)`
                          : 'Mark attendance'}
                      </span>
                    </Link>
                  </div>

                  <h4 className="text-sm font-semibold text-ink truncate">
                    {event.title}
                  </h4>

                  <div className="flex items-center gap-4 text-xs text-muted flex-wrap">
                    <span className="flex items-center gap-1 num">
                      <Clock className="w-3 h-3" />
                      {event.date} at {event.time}
                    </span>
                    {event.instructor && (
                      <span className="flex items-center gap-1">
                        <User className="w-3 h-3" />
                        {event.instructor}
                      </span>
                    )}
                  </div>
                </div>

                <div className="shrink-0 self-center flex items-center gap-1.5">
                  {event.convertedLessonId ? (
                    <Link
                      href={`/courses/${activeCourse.id}?lesson=${encodeURIComponent(event.convertedLessonId)}`}
                      className="h-8 px-2.5 rounded-[var(--radius-control)] text-xs font-semibold text-brand-mint-text bg-brand-mint-light hover:underline flex items-center gap-1 whitespace-nowrap"
                      title="Open converted course lesson"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">In Course</span>
                    </Link>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setEventToConvert(event)}
                      className="h-8 px-2.5 rounded-[var(--radius-control)] text-xs font-medium text-ink-2 hover:text-ink hover:bg-paper-3 border border-rule-2 transition-colors flex items-center gap-1 whitespace-nowrap cursor-pointer"
                      title="Convert this live lecture into a permanent module lesson"
                    >
                      <ArrowRightLeft className="w-3.5 h-3.5 text-brand-mint-text" />
                      <span className="hidden sm:inline">Convert</span>
                    </button>
                  )}

                  <Link
                    href={`/attendance?session=${event.id}`}
                    className="h-8 px-2.5 rounded-[var(--radius-control)] text-xs font-medium text-ink-2 hover:text-ink hover:bg-paper-3 border border-rule-2 transition-colors flex items-center gap-1.5 whitespace-nowrap"
                    title="Update Attendance on Attendance page"
                  >
                    <UserCheck className="w-3.5 h-3.5 text-brand-mint-text" />
                    <span className="hidden sm:inline">Attendance</span>
                  </Link>

                  {isLive ? (
                    <button
                      type="button"
                      onClick={() => {
                        const url = event.meetingUrl || 'https://meet.google.com/jye-igap-skb';
                        window.open(url, '_blank', 'noopener,noreferrer');
                      }}
                      className="h-8 px-3 rounded-[var(--radius-control)] text-xs font-semibold bg-brand-mint text-brand-dark hover:bg-brand-mint-hover flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
                      title="Join Google Meet Live Room"
                    >
                      <Video className="w-3 h-3" />
                      <span>Join Room</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        const url = event.meetingUrl || event.recordingUrl || 'https://meet.google.com/jye-igap-skb';
                        window.open(url, '_blank', 'noopener,noreferrer');
                      }}
                      className="p-1.5 rounded-[var(--radius-control)] text-muted hover:text-ink hover:bg-paper-3 transition-colors cursor-pointer"
                      title="Open meeting room"
                      aria-label="Open meeting room"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setEventToDelete(event)}
                    className="p-1.5 rounded-[var(--radius-control)] text-muted hover:text-error hover:bg-error-soft transition-colors cursor-pointer"
                    title="Delete session from all platform areas"
                    aria-label="Delete session"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {eventToDelete && (
        <div
          className="fixed inset-0 z-50 bg-brand-dark/55 flex items-center justify-center p-4"
          onClick={() => !isDeleting && setEventToDelete(null)}
        >
          <div
            className="bg-surface rounded-[var(--radius-card)] max-w-md w-full p-6 shadow-lg"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 pb-3 border-b border-rule">
              <AlertTriangle className="w-5 h-5 text-error shrink-0" />
              <div>
                <h3 className="text-base font-semibold text-ink">Delete lecture session</h3>
                <p className="text-xs text-muted">Permanently removes this session and its rosters</p>
              </div>
            </div>

            <div className="my-4 p-4 rounded-[var(--radius-control)] bg-error-soft border border-error/20">
              <p className="text-xs font-semibold text-ink">{eventToDelete.title}</p>
              <div className="flex items-center gap-3 text-xs text-ink-2 mt-1 num">
                <span>{eventToDelete.course}</span>
                <span>{eventToDelete.date}</span>
              </div>
              <p className="text-xs text-error mt-2 font-medium">
                This action cannot be undone. All associated attendance records will also be removed.
              </p>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setEventToDelete(null)}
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
                    await deleteSession(eventToDelete.id);
                    setEventToDelete(null);
                  } catch (err) {
                    console.error('Failed to delete event:', err);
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
        session={eventToConvert}
        onClose={() => setEventToConvert(null)}
      />
    </div>
  );
};
