'use client';

import React, { useState } from 'react';
import {
  Video,
  Clock,
  Calendar,
  User,
  Link as LinkIcon,
  X,
  Radio,
  Send,
  AlertCircle,
  BookOpen,
} from 'lucide-react';
import { useAttendance } from '@/context/AttendanceContext';
import { useAuth } from '@/context/AuthContext';
import { useCourses } from '@/context/CourseContext';
import { isHttpUrl } from '@/lib/videoUtils';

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
  const { modules } = useCourses();

  const [title, setTitle] = useState('');
  const [moduleId, setModuleId] = useState<string>(modules[0]?.id || '');
  const [description, setDescription] = useState('');
  const [lessonType, setLessonType] = useState<'video' | 'interactive' | 'challenge' | 'reading'>('video');
  const [notesUrl, setNotesUrl] = useState('');
  const [instructor, setInstructor] = useState(user?.name || 'Admin Faculty');
  const [meetingUrl, setMeetingUrl] = useState('');
  const [isLiveNow, setIsLiveNow] = useState(true);
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [scheduledDate, setScheduledDate] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const effectiveModuleId = modules.some((m) => m.id === moduleId)
    ? moduleId
    : modules[0]?.id || '';

  if (!isOpen) return null;

  const selectedModule = modules.find((m) => m.id === effectiveModuleId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || isSubmitting) return;

    const cleanMeetingUrl = meetingUrl.trim();
    if (!cleanMeetingUrl || !isHttpUrl(cleanMeetingUrl)) {
      setErrorMsg('Please enter a valid http:// or https:// meeting URL.');
      return;
    }

    const cleanNotesUrl = notesUrl.trim();
    if (cleanNotesUrl && !isHttpUrl(cleanNotesUrl)) {
      setErrorMsg('Google Drive notes link must start with http:// or https://.');
      return;
    }

    if (!isLiveNow && !scheduledDate) {
      setErrorMsg('Please choose a scheduled date and time.');
      return;
    }

    try {
      setErrorMsg(null);
      setIsSubmitting(true);
      const created = await createLecture({
        title: title.trim(),
        moduleId: selectedModule?.id,
        course: selectedModule
          ? `Module ${selectedModule.moduleNumber}: ${selectedModule.title}`
          : 'AI-Native Project Management',
        description: description.trim(),
        notesUrl: cleanNotesUrl || undefined,
        lessonType,
        instructor: instructor.trim() || 'Admin Faculty',
        meetingUrl: cleanMeetingUrl,
        durationMinutes,
        isLiveNow,
        scheduledDate: !isLiveNow ? scheduledDate : undefined,
      });

      setTitle('');
      setDescription('');
      setNotesUrl('');
      setMeetingUrl('');
      setScheduledDate('');
      setLessonType('video');
      onClose();
      if (onSuccess) {
        onSuccess(created.title, created.meetingUrl || cleanMeetingUrl);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to create live lecture.';
      setErrorMsg(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-brand-dark/55 flex items-center justify-center p-4"
      onClick={() => !isSubmitting && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-lecture-modal-title"
        className="bg-surface rounded-[var(--radius-card)] max-w-xl w-full p-6 sm:p-7 shadow-lg max-h-[92dvh] overflow-y-auto space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-4 border-b border-rule">
          <div className="flex items-center gap-2.5">
            <Video className="w-5 h-5 text-brand-mint-text shrink-0" />
            <div>
              <h3 id="create-lecture-modal-title" className="text-lg font-semibold text-ink">
                Launch live lecture
              </h3>
              <p className="text-xs text-muted">
                Saved directly to the module pipeline so it converts cleanly into a course lesson after ending.
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            className="text-muted hover:text-ink p-1.5 rounded-[8px] hover:bg-paper-3 transition-colors cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="p-3 rounded-[var(--radius-control)] bg-error-soft border border-error/30 text-error text-xs flex items-start gap-2"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="lecture-title-input" className="block text-xs font-medium text-ink-2 mb-1">
              Lecture title *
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
              <label htmlFor="lecture-module-select" className="block text-xs font-medium text-ink-2 mb-1">
                Target course module *
              </label>
              <div className="relative">
                <BookOpen className="w-3.5 h-3.5 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <select
                  id="lecture-module-select"
                  value={effectiveModuleId}
                  onChange={(e) => setModuleId(e.target.value)}
                  className="w-full h-9 text-xs pl-8 pr-2.5 rounded-[var(--radius-control)] border border-rule-2 bg-surface text-ink field-input"
                >
                  {modules.length === 0 && (
                    <option value="">No modules available</option>
                  )}
                  {modules.map((m) => (
                    <option key={m.id} value={m.id}>
                      Module {m.moduleNumber}: {m.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="lecture-type-select" className="block text-xs font-medium text-ink-2 mb-1">
                Course lesson type
              </label>
              <select
                id="lecture-type-select"
                value={lessonType}
                onChange={(e) => setLessonType(e.target.value as typeof lessonType)}
                className="w-full h-9 text-xs px-2.5 rounded-[var(--radius-control)] border border-rule-2 bg-surface text-ink field-input"
              >
                <option value="video">Video Lecture</option>
                <option value="interactive">Interactive Build</option>
                <option value="challenge">Mini Challenge</option>
                <option value="reading">Reading / Documentation</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="lecture-description-input" className="block text-xs font-medium text-ink-2 mb-1">
              Lesson description &amp; learning scope
            </label>
            <textarea
              id="lecture-description-input"
              rows={2}
              placeholder="Carried over into the course lesson when this live session is converted."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full text-xs p-2.5 rounded-[var(--radius-control)] border border-rule-2 bg-surface text-ink placeholder:text-muted field-input"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="lecture-instructor-input" className="block text-xs font-medium text-ink-2 mb-1">
                Instructor *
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

            <div>
              <label htmlFor="lecture-notes-url-input" className="block text-xs font-medium text-ink-2 mb-1">
                Google Drive notes link (optional)
              </label>
              <input
                type="url"
                id="lecture-notes-url-input"
                placeholder="https://drive.google.com/file/d/.../view"
                value={notesUrl}
                onChange={(e) => setNotesUrl(e.target.value)}
                className="w-full h-9 text-xs px-3 rounded-[var(--radius-control)] border border-rule-2 bg-surface font-mono text-ink field-input"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label htmlFor="lecture-meeting-url-input" className="block text-xs font-medium text-ink-2">
                Google Meet or conference URL *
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
          </div>

          <div className="bg-paper p-3.5 rounded-[var(--radius-control)] border border-rule space-y-3">
            <span className="block text-xs font-semibold text-ink">Timing mode</span>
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
                  Scheduled date &amp; time *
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
                Session stays <strong className="text-brand-mint-text">Live now</strong> for {durationMinutes}{' '}
                minutes, then transitions to <strong className="text-ink">Closed</strong> so you can convert it into a module lesson.
              </span>
            </div>
          </div>

          <div className="pt-2 flex gap-3">
            <button
              type="submit"
              disabled={isSubmitting}
              id="submit-create-lecture-btn"
              className="flex-1 h-10 bg-brand-dark hover:bg-brand-dark-soft text-brand-dark-ink font-semibold px-4 rounded-[var(--radius-control)] text-xs transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <Send className="w-3.5 h-3.5 text-brand-mint" />
              <span>
                {isSubmitting
                  ? 'Saving...'
                  : isLiveNow
                  ? 'Broadcast & launch live'
                  : 'Schedule & broadcast'}
              </span>
            </button>
            <button
              type="button"
              disabled={isSubmitting}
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
