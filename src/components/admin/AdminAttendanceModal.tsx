'use client';

import React, { useState, useEffect } from 'react';
import { useAttendance } from '@/context/AttendanceContext';
import { SessionItem, StudentAttendanceRecord, AttendanceStatus } from '@/types';
import {
  UserCheck,
  X,
  CheckCircle2,
  XCircle,
  Clock,
  Calendar,
  Sparkles,
  Users,
  Check,
  AlertCircle,
  Save,
  Trash2,
} from 'lucide-react';

interface AdminAttendanceModalProps {
  isOpen: boolean;
  onClose: () => void;
  session: SessionItem | null;
  onSuccess?: (message: string) => void;
  onDelete?: (session: SessionItem) => void;
}

export const AdminAttendanceModal: React.FC<AdminAttendanceModalProps> = ({
  isOpen,
  onClose,
  session,
  onSuccess,
  onDelete,
}) => {
  const { getSessionAttendance, updateSessionAttendance } = useAttendance();

  // Local state of records while editing inside modal
  const [localRecords, setLocalRecords] = useState<Record<string, StudentAttendanceRecord>>({});
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (isOpen && session?.id) {
      const currentAttendance = getSessionAttendance(session.id);
      setLocalRecords(currentAttendance.records || {});
      setSavedSuccess(false);
    }
  }, [isOpen, session?.id]);

  if (!isOpen || !session) return null;

  const recordsList = Object.values(localRecords);
  const totalStudents = recordsList.length;
  const presentCount = recordsList.filter((r) => r.status === 'PRESENT').length;
  const lateCount = recordsList.filter((r) => r.status === 'LATE').length;
  const absentCount = recordsList.filter((r) => r.status === 'ABSENT').length;
  const attendedCount = presentCount + lateCount;
  const attendanceRate =
    totalStudents > 0 ? Math.round((attendedCount / totalStudents) * 100) : 0;

  const handleToggleStatus = (email: string, newStatus: AttendanceStatus) => {
    const key = email.toLowerCase().trim();
    setLocalRecords((prev) => {
      const matchedKey =
        Object.keys(prev).find((k) => k.toLowerCase().trim() === key) || key;
      const existing = prev[matchedKey] || prev[email];
      if (!existing) return prev;
      return {
        ...prev,
        [matchedKey]: {
          ...existing,
          status: newStatus,
          markedAt: 'Just now',
        },
      };
    });
  };

  const handleMarkAll = (status: AttendanceStatus) => {
    setLocalRecords((prev) => {
      const updated: Record<string, StudentAttendanceRecord> = {};
      Object.entries(prev).forEach(([key, rec]) => {
        updated[key] = {
          ...rec,
          status,
          markedAt: 'Just now',
        };
      });
      return updated;
    });
  };

  const handleSave = async () => {
    try {
      setIsSaving(true);
      await updateSessionAttendance(session.id, localRecords);
      setSavedSuccess(true);
      if (onSuccess) {
        onSuccess(`Attendance saved for ${session.title}! (${attendanceRate}% attendance)`);
      }
      setTimeout(() => {
        onClose();
      }, 700);
    } catch (err) {
      console.error('Error saving attendance:', err);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-brand-dark/55"
      onClick={onClose}
    >
      <div
        className="bg-surface rounded-[var(--radius-card)] max-w-2xl sm:max-w-3xl w-full border border-rule-2 shadow-lg overflow-hidden flex flex-col max-h-[92dvh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-rule flex items-center justify-between shrink-0 bg-surface">
          <div className="flex items-center gap-3 min-w-0">
            <UserCheck className="w-5 h-5 text-brand-mint-text shrink-0" />
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base font-semibold text-ink">Mark session attendance</h2>
                <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-paper-3 text-ink-2">
                  {session.course}
                </span>
              </div>
              <p className="text-xs text-muted truncate max-w-md sm:max-w-lg num">
                {session.title} ({session.date}, {session.time})
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-[8px] text-muted hover:text-ink hover:bg-paper-3 transition-colors cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-5 flex-1">
          {savedSuccess && (
            <div className="p-3.5 rounded-[var(--radius-control)] bg-brand-mint-light border border-brand-mint/30 text-brand-mint-text flex items-center gap-3">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <div>
                <p className="text-xs font-semibold">Attendance saved</p>
                <p className="text-xs text-ink-2">
                  Student dashboards and institutional records have been updated.
                </p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-rule bg-paper rounded-[var(--radius-control)] border border-rule">
            <div className="p-3.5">
              <span className="text-xs font-medium text-muted flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5" />
                Cohort
              </span>
              <p className="text-lg font-semibold text-ink mt-1 font-mono num">{totalStudents}</p>
            </div>

            <div className="p-3.5">
              <span className="text-xs font-medium text-brand-mint-text flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Present
              </span>
              <p className="text-lg font-semibold text-ink mt-1 font-mono num">{presentCount}</p>
            </div>

            <div className="p-3.5">
              <span className="text-xs font-medium text-warning flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" />
                Late
              </span>
              <p className="text-lg font-semibold text-ink mt-1 font-mono num">{lateCount}</p>
            </div>

            <div className="p-3.5">
              <span className="text-xs font-medium text-error flex items-center gap-1.5">
                <XCircle className="w-3.5 h-3.5" />
                Absent
              </span>
              <div className="flex items-baseline justify-between mt-1">
                <p className="text-lg font-semibold text-ink font-mono num">{absentCount}</p>
                <span className="text-xs font-medium text-brand-mint-text num">
                  {attendanceRate}% rate
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
            <div>
              <h4 className="text-sm font-semibold text-ink">
                Student roster attendance
              </h4>
              <p className="text-xs text-muted">
                Set status per student or apply a batch action.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleMarkAll('PRESENT')}
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-[var(--radius-control)] text-xs font-semibold text-brand-mint-text bg-brand-mint-light border border-brand-mint/30 hover:bg-brand-mint/20 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Mark all present</span>
              </button>
              <button
                type="button"
                onClick={() => handleMarkAll('ABSENT')}
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-[var(--radius-control)] text-xs font-semibold text-error bg-error-soft border border-error/25 hover:bg-error/15 transition-colors cursor-pointer whitespace-nowrap"
              >
                <X className="w-3.5 h-3.5" />
                <span>Mark all absent</span>
              </button>
            </div>
          </div>

          <div className="border border-rule rounded-[var(--radius-control)] divide-y divide-rule overflow-hidden bg-surface">
            {recordsList.map((rec) => {
              const initials = rec.studentName
                .split(' ')
                .map((n) => n[0])
                .join('')
                .slice(0, 2);

              return (
                <div
                  key={rec.studentEmail}
                  className="p-3.5 hover:bg-paper/70 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-[8px] bg-paper-3 text-ink font-semibold text-xs flex items-center justify-center shrink-0">
                      {initials}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-ink truncate">
                        {rec.studentName}
                      </p>
                      <p className="text-[11px] text-muted truncate">
                        {rec.studentEmail}
                      </p>
                    </div>
                  </div>

                  <div className="inline-flex p-1 rounded-[var(--radius-control)] bg-paper-3 self-start sm:self-center shrink-0">
                    <button
                      type="button"
                      onClick={() => handleToggleStatus(rec.studentEmail, 'PRESENT')}
                      className={`inline-flex items-center gap-1 px-3 py-1 rounded-[6px] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        rec.status === 'PRESENT'
                          ? 'bg-brand-mint text-brand-dark'
                          : 'text-ink-2 hover:text-ink'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Present</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleToggleStatus(rec.studentEmail, 'LATE')}
                      className={`inline-flex items-center gap-1 px-3 py-1 rounded-[6px] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        rec.status === 'LATE'
                          ? 'bg-warning text-surface'
                          : 'text-ink-2 hover:text-ink'
                      }`}
                    >
                      <Clock className="w-3.5 h-3.5" />
                      <span>Late</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleToggleStatus(rec.studentEmail, 'ABSENT')}
                      className={`inline-flex items-center gap-1 px-3 py-1 rounded-[6px] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        rec.status === 'ABSENT'
                          ? 'bg-error text-surface'
                          : 'text-ink-2 hover:text-ink'
                      }`}
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      <span>Absent</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="px-6 py-4 border-t border-rule flex items-center justify-between shrink-0 bg-paper flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <span className="text-xs text-muted num">
              {attendedCount} of {totalStudents} students marked present
            </span>
            {onDelete && (
              <button
                type="button"
                onClick={() => onDelete(session)}
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-[var(--radius-control)] text-xs font-semibold text-error hover:bg-error-soft border border-error/25 transition-colors cursor-pointer whitespace-nowrap"
                title="Delete this session"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete session</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-4 rounded-[var(--radius-control)] text-xs font-medium text-ink-2 hover:bg-paper-3 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={isSaving}
              className="inline-flex items-center gap-2 h-9 px-5 rounded-[var(--radius-control)] text-xs font-semibold text-brand-dark bg-brand-mint hover:bg-brand-mint-hover transition-colors cursor-pointer whitespace-nowrap"
            >
              <Save className={`w-3.5 h-3.5 ${isSaving ? 'motion-safe:animate-spin' : ''}`} />
              <span>{isSaving ? 'Saving…' : 'Save attendance'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
