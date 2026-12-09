'use client';

import React, { useState } from 'react';
import { SessionItem } from '@/types';
import { Clock, Play, Video, ExternalLink, Bookmark, CheckCircle2, X } from 'lucide-react';
import { parseDbTimestamp } from '@/lib/dateUtils';

interface RecentSessionsTableProps {
  sessions: SessionItem[];
}

export const RecentSessionsTable: React.FC<RecentSessionsTableProps> = ({ sessions }) => {
  const [activeSessionModal, setActiveSessionModal] = useState<SessionItem | null>(null);

  return (
    <div className="bg-surface rounded-[var(--radius-card)] border border-rule overflow-hidden">
      {/* Header */}
      <div className="px-6 py-4 forest-nano border-b border-brand-dark-border text-brand-dark-ink flex items-center justify-between">
        <h3 className="text-base font-semibold text-brand-dark-ink">
          Recent sessions
        </h3>
        <button
          type="button"
          className="p-1.5 rounded-[8px] text-brand-dark-ink/75 hover:text-brand-mint hover:bg-brand-dark-soft transition-colors cursor-pointer"
          title="Session records"
          aria-label="Session records"
        >
          <Bookmark className="w-4 h-4" />
        </button>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-rule text-xs font-medium text-muted bg-paper">
              <th className="py-3 px-6">Session</th>
              <th className="py-3 px-6">Course</th>
              <th className="py-3 px-6">Type</th>
              <th className="py-3 px-6">Status</th>
              <th className="py-3 px-6 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-rule">
            {sessions.map((session) => {
              const isLive = session.status === 'In Progress';
              const isUpcoming = session.status === 'Upcoming';

              let remainingMinutesText = '';
              if (isLive && session.expiresAt) {
                const exp = parseDbTimestamp(session.expiresAt);
                const diffMs = exp - Date.now();
                if (diffMs > 0) {
                  const mins = Math.max(1, Math.round(diffMs / 60000));
                  remainingMinutesText = ` (${mins}m left)`;
                }
              }

              const meetUrl = session.meetingUrl || 'https://meet.google.com/jye-igap-skb';

              return (
                <tr
                  key={session.id}
                  className="hover:bg-paper/70 transition-colors cursor-pointer"
                  onClick={() => setActiveSessionModal(session)}
                >
                  <td className="py-3.5 px-6 font-medium text-ink">
                    <span>{session.title}</span>
                  </td>

                  <td className="py-3.5 px-6 text-ink-2">
                    {session.course}
                  </td>

                  <td className="py-3.5 px-6">
                    <span className="text-xs font-medium text-brand-mint-text">
                      {session.type === 'LIVE' ? 'Live' : session.type}
                    </span>
                  </td>

                  <td className="py-3.5 px-6">
                    {isLive ? (
                      <span
                        suppressHydrationWarning
                        className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-brand-mint text-brand-dark num"
                      >
                        <Clock className="w-3 h-3" />
                        <span suppressHydrationWarning>Live now{remainingMinutesText}</span>
                      </span>
                    ) : isUpcoming ? (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-info-soft text-info">
                        <Clock className="w-3 h-3" />
                        <span>Upcoming</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-paper-3 text-ink-2">
                        <CheckCircle2 className="w-3 h-3 text-muted" />
                        <span>Closed</span>
                      </span>
                    )}
                  </td>

                  <td className="py-3.5 px-6 text-right">
                    {isLive ? (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          window.open(meetUrl, '_blank', 'noopener,noreferrer');
                        }}
                        className="text-xs font-semibold inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[var(--radius-control)] bg-brand-dark text-brand-dark-ink hover:bg-brand-dark-soft transition-colors cursor-pointer whitespace-nowrap"
                        title="Join Google Meet Live Room"
                      >
                        <Video className="w-3.5 h-3.5 text-brand-mint" />
                        <span>Join Live</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveSessionModal(session);
                        }}
                        className="text-xs font-medium inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[var(--radius-control)] text-ink-2 hover:text-ink hover:bg-paper-3 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <Play className="w-3 h-3" />
                        <span>Details</span>
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Session Details / Live Player Modal */}
      {activeSessionModal && (
        <div
          className="fixed inset-0 z-50 bg-brand-dark/55 flex items-center justify-center p-4"
          onClick={() => setActiveSessionModal(null)}
        >
          <div
            className="bg-surface rounded-[var(--radius-card)] max-w-lg w-full p-6 shadow-lg border border-rule-2"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-rule">
              <span className="text-xs font-semibold text-brand-mint-text bg-brand-mint-light px-2.5 py-0.5 rounded-full">
                {activeSessionModal.type} session
              </span>
              <button
                type="button"
                onClick={() => setActiveSessionModal(null)}
                className="text-muted hover:text-ink p-1 rounded-[6px] hover:bg-paper-3 transition-colors cursor-pointer"
                aria-label="Close session details"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-4">
              <h3 className="text-lg font-semibold text-ink">
                {activeSessionModal.title}
              </h3>
              <p className="text-sm text-muted mt-1">
                {activeSessionModal.course}
              </p>

              <div className="mt-4 bg-paper p-4 rounded-[var(--radius-control)] border border-rule space-y-2.5 text-xs text-ink-2">
                <div className="flex justify-between gap-4">
                  <span className="text-muted">Instructor</span>
                  <span className="font-semibold text-ink">{activeSessionModal.instructor || 'Faculty Member'}</span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-muted">Date &amp; time</span>
                  <span className="font-semibold text-ink num">{activeSessionModal.date} ({activeSessionModal.time})</span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-muted">Duration</span>
                  <span className="font-semibold text-ink num">{activeSessionModal.duration || '60 mins'}</span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-muted">Status</span>
                  <span className={`font-semibold ${activeSessionModal.status === 'In Progress' ? 'text-brand-mint-text' : 'text-ink'}`}>
                    {activeSessionModal.status === 'In Progress' ? 'Live now' : activeSessionModal.status}
                  </span>
                </div>
                {activeSessionModal.meetingUrl && (
                  <div className="pt-2 border-t border-rule flex items-center justify-between gap-3">
                    <span className="text-muted">Meet room</span>
                    <a
                      href={activeSessionModal.meetingUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-mono text-xs text-brand-mint-text hover:underline flex items-center gap-1 font-medium truncate max-w-[220px]"
                    >
                      <span className="truncate">{activeSessionModal.meetingUrl}</span>
                      <ExternalLink className="w-3 h-3 shrink-0" />
                    </a>
                  </div>
                )}
              </div>

              <div className="mt-6 flex gap-3">
                {activeSessionModal.status === 'In Progress' || activeSessionModal.meetingUrl ? (
                  <button
                    type="button"
                    onClick={() => {
                      const url = activeSessionModal.meetingUrl || 'https://meet.google.com/jye-igap-skb';
                      window.open(url, '_blank', 'noopener,noreferrer');
                      setActiveSessionModal(null);
                    }}
                    className="flex-1 h-10 bg-brand-mint hover:bg-brand-mint-hover text-brand-dark font-semibold px-4 rounded-[var(--radius-control)] text-xs transition-colors flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Video className="w-4 h-4" />
                    <span>Join Google Meet</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      if (activeSessionModal.recordingUrl) {
                        window.open(activeSessionModal.recordingUrl, '_blank', 'noopener,noreferrer');
                      }
                      setActiveSessionModal(null);
                    }}
                    className="flex-1 h-10 bg-brand-dark hover:bg-brand-dark-soft text-brand-dark-ink font-semibold px-4 rounded-[var(--radius-control)] text-xs transition-colors flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Play className="w-4 h-4 text-brand-mint" />
                    <span>Watch recording</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setActiveSessionModal(null)}
                  className="h-10 px-5 border border-rule-2 hover:bg-paper-3 text-ink-2 text-xs font-semibold rounded-[var(--radius-control)] transition-colors cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
