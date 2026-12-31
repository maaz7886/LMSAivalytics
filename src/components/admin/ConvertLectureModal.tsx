'use client';

import React, { useState } from 'react';
import {
  X,
  BookOpen,
  Video,
  CheckCircle2,
  AlertCircle,
  ArrowRightLeft,
} from 'lucide-react';
import { SessionItem } from '@/types';
import { useAttendance } from '@/context/AttendanceContext';
import { useCourses } from '@/context/CourseContext';
import { parseVideoUrl, toCanonicalBunnyUrl } from '@/lib/video-parser';
import { isHttpUrl } from '@/lib/videoUtils';

interface ConvertLectureModalProps {
  session: SessionItem | null;
  onClose: () => void;
  onSuccess?: (lessonId: string, title: string, moduleTitle: string) => void;
}

export const ConvertLectureModal: React.FC<ConvertLectureModalProps> = ({
  session,
  onClose,
  onSuccess,
}) => {
  if (!session) return null;
  return (
    <ConvertLectureModalForm
      key={session.id}
      session={session}
      onClose={onClose}
      onSuccess={onSuccess}
    />
  );
};

const ConvertLectureModalForm: React.FC<{
  session: SessionItem;
  onClose: () => void;
  onSuccess?: (lessonId: string, title: string, moduleTitle: string) => void;
}> = ({ session, onClose, onSuccess }) => {
  const { convertLectureToLesson } = useAttendance();
  const { modules, refreshCourseData } = useCourses();

  const initialModuleId =
    (session.moduleId && modules.some((m) => m.id === session.moduleId)
      ? session.moduleId
      : modules[0]?.id) || '';

  const [moduleId, setModuleId] = useState(initialModuleId);
  const [title, setTitle] = useState(session.title || '');
  const [description, setDescription] = useState(session.description || '');
  const [durationMinutes, setDurationMinutes] = useState(session.durationMinutes || 60);
  const [lessonType, setLessonType] = useState<'video' | 'interactive' | 'challenge' | 'reading'>(
    session.lessonType || 'video'
  );
  const [recordingUrl, setRecordingUrl] = useState(session.recordingUrl || '');
  const [notesUrl, setNotesUrl] = useState(session.notesUrl || '');
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const effectiveModuleId = modules.some((m) => m.id === moduleId)
    ? moduleId
    : modules[0]?.id || '';

  const parsedVideo = recordingUrl.trim() ? parseVideoUrl(recordingUrl.trim()) : null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!effectiveModuleId) {
      setErrorMsg('Please select a target course module.');
      return;
    }

    const cleanRecording = recordingUrl.trim();
    if (cleanRecording && !isHttpUrl(cleanRecording)) {
      setErrorMsg('Recording URL must start with http:// or https://.');
      return;
    }

    const cleanNotes = notesUrl.trim();
    if (cleanNotes && !isHttpUrl(cleanNotes)) {
      setErrorMsg('Google Drive notes link must start with http:// or https://.');
      return;
    }

    try {
      setErrorMsg(null);
      setIsSaving(true);
      const result = await convertLectureToLesson({
        sessionId: session.id,
        moduleId: effectiveModuleId,
        title: title.trim() || session.title,
        description: description.trim(),
        durationMinutes,
        lessonType,
        recordingUrl: cleanRecording || undefined,
        notesUrl: cleanNotes || undefined,
      });

      await refreshCourseData();
      const targetMod = modules.find((m) => m.id === effectiveModuleId);
      onClose();
      if (onSuccess) {
        onSuccess(
          result.lessonId,
          title.trim() || session.title,
          targetMod ? `Module ${targetMod.moduleNumber}: ${targetMod.title}` : 'Course'
        );
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to convert live lecture.';
      setErrorMsg(msg);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-brand-dark/60 flex items-center justify-center p-4"
      onClick={() => !isSaving && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="convert-lecture-modal-title"
        className="bg-surface rounded-[var(--radius-card)] max-w-lg w-full p-6 shadow-lg max-h-[92dvh] overflow-y-auto space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-3 border-b border-rule">
          <div className="flex items-center gap-2.5">
            <ArrowRightLeft className="w-5 h-5 text-brand-mint-text shrink-0" />
            <div>
              <h3 id="convert-lecture-modal-title" className="text-base font-semibold text-ink">
                Convert to course lecture
              </h3>
              <p className="text-xs text-muted">
                Publishes this live session as a permanent lesson inside the selected module and closes the live room.
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={isSaving}
            onClick={onClose}
            aria-label="Close convert lecture dialog"
            className="text-muted hover:text-ink p-1.5 rounded-[8px] hover:bg-paper-3 cursor-pointer"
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

        <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
          <div>
            <label htmlFor="conv-module-select" className="block font-semibold text-ink-2 mb-1">
              Target Course Module *
            </label>
            <div className="relative">
              <BookOpen className="w-3.5 h-3.5 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                id="conv-module-select"
                required
                value={effectiveModuleId}
                onChange={(e) => setModuleId(e.target.value)}
                className="field-input w-full h-9 pl-8 pr-2.5 rounded-[var(--radius-control)] bg-surface"
              >
                {modules.map((m) => (
                  <option key={m.id} value={m.id}>
                    Module {m.moduleNumber}: {m.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="conv-title-input" className="block font-semibold text-ink-2 mb-1">
              Course Lesson Title *
            </label>
            <input
              id="conv-title-input"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="field-input w-full h-9 px-3 rounded-[var(--radius-control)]"
            />
          </div>

          <div>
            <label htmlFor="conv-desc-input" className="block font-semibold text-ink-2 mb-1">
              Lesson Description
            </label>
            <textarea
              id="conv-desc-input"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="field-input w-full p-2.5 rounded-[var(--radius-control)]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="conv-duration-input" className="block font-semibold text-ink-2 mb-1">
                Duration (minutes) *
              </label>
              <input
                id="conv-duration-input"
                type="number"
                min={5}
                max={480}
                required
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(parseInt(e.target.value, 10) || 60)}
                className="field-input w-full h-9 px-3 rounded-[var(--radius-control)] font-mono num"
              />
            </div>

            <div>
              <label htmlFor="conv-type-select" className="block font-semibold text-ink-2 mb-1">
                Lesson Type
              </label>
              <select
                id="conv-type-select"
                value={lessonType}
                onChange={(e) => setLessonType(e.target.value as typeof lessonType)}
                className="field-input w-full h-9 px-2.5 rounded-[var(--radius-control)] bg-surface"
              >
                <option value="video">Video Lecture</option>
                <option value="interactive">Interactive Build</option>
                <option value="challenge">Mini Challenge</option>
                <option value="reading">Reading / Documentation</option>
              </select>
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor="conv-recording-input" className="block font-semibold text-ink-2">
              Recording URL (YouTube or Bunny Stream)
            </label>
            <div className="relative">
              <Video className="w-3.5 h-3.5 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="conv-recording-input"
                type="url"
                placeholder="https://youtu.be/... or https://player.mediadelivery.net/embed/{lib}/{vid}"
                value={recordingUrl}
                onChange={(e) => setRecordingUrl(e.target.value)}
                onBlur={() => {
                  const p = parseVideoUrl(recordingUrl);
                  if (p?.provider === 'bunny') {
                    setRecordingUrl(toCanonicalBunnyUrl(p.libraryId, p.videoId));
                  }
                }}
                className="field-input w-full h-9 pl-8 pr-3 rounded-[var(--radius-control)] font-mono"
              />
            </div>
            {parsedVideo?.provider === 'bunny' && (
              <p className="text-[11px] text-success flex items-center gap-1 pt-0.5">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>
                  Bunny Stream detected (Lib {parsedVideo.libraryId} · {parsedVideo.videoId}). Unsigned IDs will be stored.
                </span>
              </p>
            )}
            {parsedVideo?.provider === 'youtube' && (
              <p className="text-[11px] text-success flex items-center gap-1 pt-0.5">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>YouTube recording detected ({parsedVideo.videoId}).</span>
              </p>
            )}
          </div>

          <div>
            <label htmlFor="conv-notes-input" className="block font-semibold text-ink-2 mb-1">
              Notes / Study Guide Link (Google Drive, Optional)
            </label>
            <input
              id="conv-notes-input"
              type="url"
              placeholder="https://drive.google.com/file/d/.../view?usp=sharing"
              value={notesUrl}
              onChange={(e) => setNotesUrl(e.target.value)}
              className="field-input w-full h-9 px-3 rounded-[var(--radius-control)] font-mono"
            />
          </div>

          <div className="pt-3 border-t border-rule flex items-center justify-end gap-2">
            <button
              type="button"
              disabled={isSaving}
              onClick={onClose}
              className="h-9 px-4 rounded-[var(--radius-control)] text-ink-2 hover:bg-paper-2 font-medium cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="h-9 px-4 rounded-[var(--radius-control)] bg-brand-dark hover:bg-brand-dark-soft text-brand-dark-ink font-semibold transition-colors cursor-pointer disabled:opacity-60"
            >
              {isSaving ? 'Converting...' : 'Convert to Course Lecture'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
