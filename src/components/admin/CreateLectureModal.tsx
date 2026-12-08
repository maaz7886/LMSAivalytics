'use client';

import React, { useState } from 'react';
import {
  Video,
  Clock,
  Calendar,
  User,
  Sparkles,
  Link as LinkIcon,
  X,
  Radio,
  Send,
} from 'lucide-react';
import { useAttendance } from '@/context/AttendanceContext';
import { useAuth } from '@/context/AuthContext';

interface CreateLectureModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: (title: string, meetingUrl: string) => void;
}

const TEST_GMEET_URL = 'https://meet.google.com/jye-igap-skb';

export const CreateLectureModal: React.FC<CreateLectureModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const { user } = useAuth();
  const { createLecture } = useAttendance();

  const [title, setTitle] = useState('');
  const [course, setCourse] = useState('AI-Native Project Management');
  const [instructor, setInstructor] = useState(user?.name || 'Admin Faculty');
  const [meetingUrl, setMeetingUrl] = useState(TEST_GMEET_URL);
  const [isLiveNow, setIsLiveNow] = useState(true);
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [scheduledDate, setScheduledDate] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    try {
      setIsSubmitting(true);
      const created = await createLecture({
        title: title.trim(),
        course,
        instructor,
        meetingUrl: meetingUrl.trim() || TEST_GMEET_URL,
        durationMinutes,
        isLiveNow,
        scheduledDate: !isLiveNow && scheduledDate ? scheduledDate : undefined,
      });

      onClose();
      if (onSuccess) {
        onSuccess(created.title, created.meetingUrl || TEST_GMEET_URL);
      }

      // Reset form
      setTitle('');
    } catch (err) {
      console.error('Failed to create lecture:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-brand-dark/55 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-surface rounded-[var(--radius-card)] max-w-xl w-full p-6 sm:p-7 shadow-lg max-h-[92dvh] overflow-y-auto space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-4 border-b border-rule">
          <div className="flex items-center gap-2.5">
            <Video className="w-5 h-5 text-brand-mint-text shrink-0" />
            <div>
              <h3 className="text-lg font-semibold text-ink">Launch live lecture</h3>
              <p className="text-xs text-muted">
                Broadcasting a meeting link alerts enrolled learners immediately.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-muted hover:text-ink p-1.5 rounded-[8px] hover:bg-paper-3 transition-colors cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="lecture-title-input" className="block text-xs font-medium text-ink-2 mb-1">
              Lecture title
            </label>
            <input
              type="text"
              required
              id="lecture-title-input"
              placeholder="Session 3: Neural Architectures & Transformer Scaling"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full h-10 text-sm px-3 rounded-[var(--radius-control)] border border-rule-2 bg-surface text-ink placeholder:text-muted field-input"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="lecture-course-select" className="block text-xs font-medium text-ink-2 mb-1">
                Course
              </label>
              <select
                id="lecture-course-select"
                value={course}
                onChange={(e) => setCourse(e.target.value)}
                className="w-full h-9 text-xs px-2.5 rounded-[var(--radius-control)] border border-rule-2 bg-surface text-ink field-input"
              >
                <option value="AI-Native Project Management">AI-Native Project Management (AINPM-101)</option>
                <option value="Module 1: AI Foundations">Module 1: AI Foundations</option>
                <option value="Module 2: AI Agents & Orchestration">Module 2: AI Agents &amp; Orchestration</option>
                <option value="Module 3: AI-Native Project Management">Module 3: AI-Native Project Management</option>
              </select>
            </div>

            <div>
              <label htmlFor="lecture-instructor-input" className="block text-xs font-medium text-ink-2 mb-1">
                Instructor
              </label>
              <div className="relative">
                <User className="w-3.5 h-3.5 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  required
                  id="lecture-instructor-input"
                  value={instructor}
                  onChange={(e) => setInstructor(e.target.value)}
                  className="w-full h-9 text-xs pl-8 pr-3 rounded-[var(--radius-control)] border border-rule-2 bg-surface text-ink field-input"
                />
              </div>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label htmlFor="lecture-meeting-url-input" className="block text-xs font-medium text-ink-2">
                Google Meet or conference URL
              </label>
              <button
                type="button"
                onClick={() => setMeetingUrl(TEST_GMEET_URL)}
                className="text-xs font-medium text-brand-mint-text hover:underline cursor-pointer"
              >
                Insert test link
              </button>
            </div>
            <div className="relative">
              <LinkIcon className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="url"
                required
                id="lecture-meeting-url-input"
                placeholder="https://meet.google.com/xxx-yyyy-zzz"
                value={meetingUrl}
                onChange={(e) => setMeetingUrl(e.target.value)}
                className="w-full h-10 text-xs sm:text-sm pl-9 pr-3 rounded-[var(--radius-control)] border border-rule-2 bg-surface font-mono text-ink field-input"
              />
            </div>
            <p className="text-[11px] text-muted mt-1">
              Test link:{' '}
              <span className="font-mono text-ink-2 font-medium">{TEST_GMEET_URL}</span>
            </p>
          </div>

          <div className="bg-paper p-3.5 rounded-[var(--radius-control)] border border-rule space-y-3">
            <span className="block text-xs font-semibold text-ink">
              Timing mode
            </span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                id="btn-live-now-toggle"
                onClick={() => setIsLiveNow(true)}
                className={`h-9 px-3 rounded-[var(--radius-control)] border text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
                  isLiveNow
                    ? 'bg-brand-dark text-brand-dark-ink border-brand-dark'
                    : 'bg-surface text-ink-2 border-rule-2 hover:bg-paper-3'
                }`}
              >
                <Radio className={`w-3.5 h-3.5 ${isLiveNow ? 'text-brand-mint' : 'text-muted'}`} />
                <span>Start live now</span>
              </button>

              <button
                type="button"
                id="btn-schedule-later-toggle"
                onClick={() => setIsLiveNow(false)}
                className={`h-9 px-3 rounded-[var(--radius-control)] border text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
                  !isLiveNow
                    ? 'bg-brand-dark text-brand-dark-ink border-brand-dark'
                    : 'bg-surface text-ink-2 border-rule-2 hover:bg-paper-3'
                }`}
              >
                <Calendar className={`w-3.5 h-3.5 ${!isLiveNow ? 'text-brand-mint' : 'text-muted'}`} />
                <span>Schedule later</span>
              </button>
            </div>

            {!isLiveNow && (
              <div className="pt-1">
                <label htmlFor="lecture-scheduled-time-input" className="block text-xs font-medium text-ink-2 mb-1">
                  Scheduled date &amp; time
                </label>
                <input
                  type="datetime-local"
                  required={!isLiveNow}
                  id="lecture-scheduled-time-input"
                  value={scheduledDate}
                  onChange={(e) => setScheduledDate(e.target.value)}
                  className="w-full h-9 text-xs px-3 rounded-[var(--radius-control)] border border-rule-2 bg-surface text-ink field-input"
                />
              </div>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="block text-xs font-medium text-ink-2">
                Session duration &amp; expiration
              </span>
              <span className="text-xs text-brand-mint-text font-semibold num">
                {durationMinutes} minutes
              </span>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {[15, 30, 45, 60, 90, 120].map((mins) => (
                <button
                  type="button"
                  key={mins}
                  onClick={() => setDurationMinutes(mins)}
                  className={`h-9 px-2 text-xs font-semibold rounded-[var(--radius-control)] border text-center transition-colors cursor-pointer num ${
                    durationMinutes === mins
                      ? 'bg-brand-mint text-brand-dark border-brand-mint'
                      : 'bg-paper text-ink-2 border-rule-2 hover:bg-paper-3'
                  }`}
                >
                  {mins}m
                </button>
              ))}
            </div>

            <div className="mt-2.5 text-xs text-ink-2 bg-warning-soft p-3 rounded-[var(--radius-control)] border border-warning/25 flex items-start gap-2">
              <Clock className="w-3.5 h-3.5 text-warning shrink-0 mt-0.5" />
              <span>
                Session stays marked as <strong className="text-brand-mint-text">Live now</strong> for {durationMinutes}{' '}
                minutes, then transitions to <strong className="text-ink">Closed</strong>.
              </span>
            </div>
          </div>

          <div className="pt-2 flex gap-3">
            <button
              type="submit"
              disabled={isSubmitting}
              id="submit-create-lecture-btn"
              className="flex-1 h-10 bg-brand-dark hover:bg-brand-dark-soft text-brand-dark-ink font-semibold px-4 rounded-[var(--radius-control)] text-xs transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5 text-brand-mint" />
              <span>
                {isLiveNow ? 'Broadcast & launch live' : 'Schedule & broadcast'}
              </span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="h-10 px-5 border border-rule-2 text-ink-2 rounded-[var(--radius-control)] text-xs hover:bg-paper-3 font-medium transition-colors cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
