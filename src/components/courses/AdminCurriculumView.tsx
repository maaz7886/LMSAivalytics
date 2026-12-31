'use client';

import React, { useState } from 'react';
import { useCourses } from '@/context/CourseContext';
import { CurriculumModule, CourseSubmodule } from '@/types';
import { toYouTubeEmbedUrl, getVideoEmbedInfo, isYouTubeUrl, isHttpUrl } from '@/lib/videoUtils';
import { parseVideoUrl, toCanonicalBunnyUrl } from '@/lib/video-parser';
import Link from 'next/link';
import {
  Layers,
  Plus,
  Edit2,
  Trash2,
  CheckCircle2,
  Clock,
  Video,
  FileText,
  Award,
  Sparkles,
  ExternalLink,
  BookOpen,
  ArrowRight,
  X,
  Play,
  Save,
  Check,
} from 'lucide-react';

export const AdminCurriculumView: React.FC = () => {
  const {
    activeCourse,
    modules,
    totalLessons,
    completedLessonsCount,
    courseProgress,
    adminAddModule,
    adminEditModule,
    adminDeleteModule,
    adminAddSubmodule,
    adminEditSubmodule,
    adminDeleteSubmodule,
  } = useCourses();

  // Toast feedback state
  const [toastState, setToastState] = useState<{ text: string; kind: 'success' | 'error' } | null>(
    null
  );
  const [isSaving, setIsSaving] = useState(false);

  const showToast = (text: string, kind: 'success' | 'error' = 'success') => {
    setToastState({ text, kind });
    setTimeout(() => setToastState(null), 4000);
  };

  // Modal States
  const [isAddModuleModalOpen, setIsAddModuleModalOpen] = useState(false);
  const [editingModule, setEditingModule] = useState<CurriculumModule | null>(null);

  const [isAddSubmoduleModalOpen, setIsAddSubmoduleModalOpen] = useState(false);
  const [selectedModuleIdForSub, setSelectedModuleIdForSub] = useState<string>(
    modules[0]?.id || 'mod_1'
  );
  const [editingSubmodule, setEditingSubmodule] = useState<CourseSubmodule | null>(null);

  // New Module Form State
  const [newModTitle, setNewModTitle] = useState('');
  const [newModSubtitle, setNewModSubtitle] = useState('');
  const [newModWeeks, setNewModWeeks] = useState('Weeks 13–16');
  const [newModCert, setNewModCert] = useState('');

  // Edit Module Form State
  const [editModTitle, setEditModTitle] = useState('');
  const [editModSubtitle, setEditModSubtitle] = useState('');
  const [editModWeeks, setEditModWeeks] = useState('');
  const [editModCert, setEditModCert] = useState('');

  // New Sub-module Form State
  const [newSubTitle, setNewSubTitle] = useState('');
  const [newSubDesc, setNewSubDesc] = useState('');
  const [newSubDuration, setNewSubDuration] = useState('45m');
  const [newSubVideoUrl, setNewSubVideoUrl] = useState('');
  const [newSubNotesUrl, setNewSubNotesUrl] = useState('');
  const [newSubType, setNewSubType] = useState<'video' | 'interactive' | 'challenge' | 'reading'>('video');
  const [newSubTakeaways, setNewSubTakeaways] = useState('');

  // Edit Sub-module Form State
  const [editSubTitle, setEditSubTitle] = useState('');
  const [editSubDesc, setEditSubDesc] = useState('');
  const [editSubDuration, setEditSubDuration] = useState('');
  const [editSubVideoUrl, setEditSubVideoUrl] = useState('');
  const [editSubNotesUrl, setEditSubNotesUrl] = useState('');
  const [editSubType, setEditSubType] = useState<'video' | 'interactive' | 'challenge' | 'reading'>('video');
  const [editSubTakeaways, setEditSubTakeaways] = useState('');

  // Handlers for Module Creation
  const handleCreateModule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newModTitle.trim()) return;

    adminAddModule({
      title: newModTitle.trim(),
      subtitle: newModSubtitle.trim(),
      weeks: newModWeeks.trim(),
      certificationName: newModCert.trim() || `${newModTitle.trim()} Certified`,
    });

    setNewModTitle('');
    setNewModSubtitle('');
    setNewModWeeks('Weeks 13–16');
    setNewModCert('');
    setIsAddModuleModalOpen(false);
    showToast(`Curriculum Module "${newModTitle.slice(0, 30)}" created successfully!`);
  };

  // Handlers for Module Editing
  const handleOpenEditModule = (mod: CurriculumModule) => {
    setEditingModule(mod);
    setEditModTitle(mod.title);
    setEditModSubtitle(mod.subtitle);
    setEditModWeeks(mod.weeks);
    setEditModCert(mod.certificationName || '');
  };

  const handleSaveEditModule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingModule || !editModTitle.trim()) return;

    adminEditModule({
      moduleId: editingModule.id,
      title: editModTitle.trim(),
      subtitle: editModSubtitle.trim(),
      weeks: editModWeeks.trim(),
      certificationName: editModCert.trim(),
    });

    setEditingModule(null);
    showToast(`Module updated successfully!`);
  };

  const handleDeleteModule = (mod: CurriculumModule) => {
    if (confirm(`Are you sure you want to delete "${mod.title}" and its ${mod.submodules.length} sub-modules?`)) {
      adminDeleteModule(mod.id);
      showToast(`Module "${mod.title}" deleted.`);
    }
  };

  // Handlers for Sub-module Creation
  const handleOpenAddSubmodule = (modId: string) => {
    setSelectedModuleIdForSub(modId);
    setNewSubTitle('');
    setNewSubDesc('');
    setNewSubDuration('45m');
    setNewSubVideoUrl('');
    setNewSubNotesUrl('');
    setNewSubTakeaways('');
    setIsAddSubmoduleModalOpen(true);
  };

  const handleCreateSubmodule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubTitle.trim() || isSaving) return;

    const trimmedNotesUrl = newSubNotesUrl.trim();
    if (trimmedNotesUrl && !isHttpUrl(trimmedNotesUrl)) {
      showToast('Please enter a valid http:// or https:// Google Drive file link.', 'error');
      return;
    }

    const takeawaysArray = newSubTakeaways
      .split('\n')
      .map((t) => t.trim())
      .filter((t) => t.length > 0);

    const trimmedVideo = newSubVideoUrl.trim();
    const parsedVideo = trimmedVideo ? parseVideoUrl(trimmedVideo) : null;
    const isBunnyVideo = parsedVideo?.provider === 'bunny';
    const embedUrl = isBunnyVideo
      ? undefined
      : trimmedVideo
      ? toYouTubeEmbedUrl(trimmedVideo) || trimmedVideo
      : '';

    try {
      setIsSaving(true);
      await adminAddSubmodule({
        moduleId: selectedModuleIdForSub,
        title: newSubTitle.trim(),
        description: newSubDesc.trim(),
        duration: newSubDuration.trim() || '45m',
        videoUrl: embedUrl,
        videoProvider: isBunnyVideo ? 'bunny' : 'youtube',
        bunnyLibraryId: isBunnyVideo ? parsedVideo.libraryId : undefined,
        bunnyVideoId: isBunnyVideo ? parsedVideo.videoId : undefined,
        notesUrl: trimmedNotesUrl,
        type: newSubType,
        takeaways: takeawaysArray,
      });

      setIsAddSubmoduleModalOpen(false);
      showToast(`Sub-module "${newSubTitle.slice(0, 30)}" added successfully!`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to add sub-module.';
      showToast(msg, 'error');
    } finally {
      setIsSaving(false);
    }
  };

  // Handlers for Sub-module Editing
  const handleOpenEditSubmodule = (sub: CourseSubmodule) => {
    setEditingSubmodule(sub);
    setEditSubTitle(sub.title);
    setEditSubDesc(sub.description);
    setEditSubDuration(sub.duration);
    if (sub.videoProvider === 'bunny' && sub.bunnyLibraryId && sub.bunnyVideoId) {
      setEditSubVideoUrl(toCanonicalBunnyUrl(sub.bunnyLibraryId, sub.bunnyVideoId));
    } else {
      // If it has a YouTube URL, ensure it is presented cleanly as embed URL
      const embedUrl = sub.videoUrl ? toYouTubeEmbedUrl(sub.videoUrl) || sub.videoUrl : '';
      setEditSubVideoUrl(embedUrl);
    }
    setEditSubNotesUrl(sub.notesUrl || '');
    setEditSubType(sub.type || 'video');
    setEditSubTakeaways((sub.takeaways || []).join('\n'));
  };

  const handleSaveEditSubmodule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSubmodule || !editSubTitle.trim() || isSaving) return;

    const trimmedNotesUrl = editSubNotesUrl.trim();
    if (trimmedNotesUrl && !isHttpUrl(trimmedNotesUrl)) {
      showToast('Please enter a valid http:// or https:// Google Drive file link.', 'error');
      return;
    }

    const takeawaysArray = editSubTakeaways
      .split('\n')
      .map((t) => t.trim())
      .filter((t) => t.length > 0);

    const trimmedVideo = editSubVideoUrl.trim();
    const parsedVideo = trimmedVideo ? parseVideoUrl(trimmedVideo) : null;
    const isBunnyVideo = parsedVideo?.provider === 'bunny';
    const embedUrl = isBunnyVideo
      ? undefined
      : trimmedVideo
      ? toYouTubeEmbedUrl(trimmedVideo) || trimmedVideo
      : '';

    try {
      setIsSaving(true);
      await adminEditSubmodule({
        submoduleId: editingSubmodule.id,
        title: editSubTitle.trim(),
        description: editSubDesc.trim(),
        duration: editSubDuration.trim(),
        videoUrl: embedUrl,
        videoProvider: isBunnyVideo ? 'bunny' : 'youtube',
        bunnyLibraryId: isBunnyVideo ? parsedVideo.libraryId : undefined,
        bunnyVideoId: isBunnyVideo ? parsedVideo.videoId : undefined,
        notesUrl: trimmedNotesUrl,
        type: editSubType,
        takeaways: takeawaysArray,
      });

      setEditingSubmodule(null);
      showToast(`Sub-module updated successfully!`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to update sub-module.';
      showToast(msg, 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteSubmodule = (sub: CourseSubmodule) => {
    if (confirm(`Are you sure you want to delete sub-module Part ${sub.subpartCode}: "${sub.title}"?`)) {
      adminDeleteSubmodule(sub.id);
      showToast(`Sub-module removed.`);
    }
  };

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {toastState && (
        <div
          role={toastState.kind === 'error' ? 'alert' : 'status'}
          aria-live="polite"
          className={`fixed bottom-6 right-6 z-[60] frosted-glass-dark text-brand-dark-ink px-4 py-3 rounded-[var(--radius-card)] shadow-lg flex items-center gap-3 animate-in slide-in-from-bottom-5 duration-300 ${
            toastState.kind === 'error' ? 'border border-error/50' : ''
          }`}
        >
          <div
            className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${
              toastState.kind === 'error' ? 'bg-error/20' : 'bg-brand-mint/20'
            }`}
          >
            {toastState.kind === 'error' ? (
              <X className="w-4 h-4 text-error" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-brand-mint" aria-hidden="true" />
            )}
          </div>
          <span className="text-xs font-medium">{toastState.text}</span>
        </div>
      )}

      {/* Program Header & Action Bar */}
      <div className="forest-nano rounded-[var(--radius-card)] p-6 border border-brand-dark-border text-brand-dark-ink flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap mb-1.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-[var(--radius-control)] text-xs font-mono font-semibold bg-brand-mint text-brand-dark">
              <Layers className="w-3.5 h-3.5" aria-hidden="true" />
              Flagship Curriculum / {activeCourse.code}
            </span>
            <span className="text-xs text-brand-dark-ink/70 font-mono">4 Professional Certifications</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-brand-dark-ink">
            {activeCourse.title}
          </h1>
          <p className="text-xs sm:text-sm text-brand-dark-ink/75 mt-1 max-w-2xl">
            {activeCourse.description}
          </p>
        </div>

        {/* Global Admin Curriculum Actions */}
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Link
            href={`/courses/${activeCourse.id}`}
            id="admin-launch-classroom-btn"
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-[var(--radius-control)] text-xs font-bold text-brand-dark-ink frosted-glass-dark hover:border-brand-mint/45 transition-colors"
            title="Preview Learner Classroom & Video Player"
          >
            <Play className="w-3.5 h-3.5 text-brand-mint" aria-hidden="true" />
            <span>Classroom View</span>
          </Link>

          <button
            type="button"
            onClick={() => setIsAddModuleModalOpen(true)}
            id="admin-add-module-btn"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[var(--radius-control)] text-xs font-bold text-brand-dark bg-brand-mint hover:bg-brand-mint-hover transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Add Module</span>
          </button>
        </div>
      </div>

      {/* Unified 4-Column Program Statistics Ledger */}
      <div className="grid grid-cols-2 sm:grid-cols-4 bg-surface rounded-[var(--radius-card)] border border-rule divide-y sm:divide-y-0 sm:divide-x divide-rule overflow-hidden">
        <div className="p-4 sm:p-5">
          <div className="text-xs text-muted font-medium">
            Total Modules
          </div>
          <div className="text-2xl font-bold font-mono text-ink mt-1 num">
            {modules.length}
          </div>
          <div className="text-xs text-brand-mint-text font-medium mt-0.5">
            12-Week Executive Roadmap
          </div>
        </div>

        <div className="p-4 sm:p-5">
          <div className="text-xs text-muted font-medium">
            Sub-modules / Lessons
          </div>
          <div className="text-2xl font-bold font-mono text-ink mt-1 num">
            {totalLessons}
          </div>
          <div className="text-xs text-ink-2 font-medium mt-0.5">
            Structured Syllabus Units
          </div>
        </div>

        <div className="p-4 sm:p-5">
          <div className="text-xs text-muted font-medium">
            Enrolled Learners
          </div>
          <div className="text-2xl font-bold font-mono text-ink mt-1 num">
            {activeCourse.enrolledStudentsCount || 148}
          </div>
          <div className="text-xs text-info font-medium mt-0.5">
            Active Cohort 2026
          </div>
        </div>

        <div className="p-4 sm:p-5">
          <div className="text-xs text-muted font-medium">
            Cohort Benchmark Progress
          </div>
          <div className="text-2xl font-bold font-mono text-brand-mint-text mt-1 num">
            {courseProgress}%
          </div>
          <div className="text-xs text-ink-2 font-mono mt-0.5 num">
            {completedLessonsCount}/{totalLessons} completed
          </div>
        </div>
      </div>

      {/* ================= CURRICULUM MODULES LIST ================= */}
      <div className="space-y-6">
        {modules.map((module) => (
          <div
            key={module.id}
            className="bg-surface rounded-[var(--radius-card)] border border-rule overflow-hidden"
          >
            {/* Module Header Bar */}
            <div className="p-6 border-b border-rule flex flex-col md:flex-row md:items-center justify-between gap-4 bg-paper-2">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="font-mono text-xs font-semibold text-brand-mint-text bg-brand-mint-light px-2.5 py-0.5 rounded-[var(--radius-control)]">
                    Module {module.moduleNumber} ({module.weeks})
                  </span>
                  {module.certificationName && (
                    <span className="text-xs text-ink-2 font-mono">
                      {module.certificationName}
                    </span>
                  )}
                  <span className="text-xs font-mono text-muted num">
                    {module.submodules.length} Sub-modules
                  </span>
                </div>
                <h3 className="text-lg font-bold text-ink">{module.title}</h3>
                <p className="text-xs text-ink-2 max-w-3xl leading-relaxed">
                  {module.subtitle}
                </p>
              </div>

              {/* Module Action CTAs */}
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleOpenAddSubmodule(module.id)}
                  id={`admin-add-subpart-btn-${module.id}`}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[var(--radius-control)] text-xs font-bold text-ink bg-surface border border-rule hover:bg-paper-3 transition-colors"
                  title="Add Sub-module under this module"
                >
                  <Plus className="w-3.5 h-3.5 text-brand-mint-text" aria-hidden="true" />
                  <span>Add Sub-Module</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleOpenEditModule(module)}
                  className="p-2 rounded-[var(--radius-control)] text-ink-2 hover:text-ink hover:bg-paper-3 transition-colors border border-rule bg-surface"
                  title="Edit Module Details"
                  aria-label={`Edit module ${module.title}`}
                >
                  <Edit2 className="w-3.5 h-3.5" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={() => handleDeleteModule(module)}
                  className="p-2 rounded-[var(--radius-control)] text-error hover:bg-error-soft transition-colors border border-error/25 bg-surface"
                  title="Delete Module"
                  aria-label={`Delete module ${module.title}`}
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Sub-modules List */}
            <div className="divide-y divide-rule">
              {module.submodules.length === 0 ? (
                <div className="p-8 text-center text-muted text-xs">
                  No sub-modules added yet. Click &ldquo;Add Sub-Module&rdquo; above to create syllabus units.
                </div>
              ) : (
                module.submodules.map((subpart) => (
                  <div
                    key={subpart.id}
                    className="p-5 flex flex-col md:flex-row md:items-start justify-between gap-4 hover:bg-paper-2 transition-colors"
                  >
                    <div className="space-y-1.5 max-w-2xl">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-xs font-bold bg-paper-2 px-2 py-0.5 rounded-[var(--radius-control)] border border-rule text-ink num">
                          Part {subpart.subpartCode}
                        </span>
                        <h4 className="text-sm font-bold text-ink">
                          {subpart.title}
                        </h4>
                        <span className="inline-flex items-center gap-1 text-xs font-mono text-muted bg-paper-2 px-2 py-0.5 rounded-[var(--radius-control)] border border-rule">
                          <Clock className="w-3 h-3 text-muted" aria-hidden="true" />
                          {subpart.duration}
                        </span>
                        {subpart.type && (
                          <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-info-soft text-info">
                            {subpart.type}
                          </span>
                        )}
                        {subpart.videoProvider === 'bunny' && subpart.bunnyLibraryId && subpart.bunnyVideoId ? (
                          <span className="inline-flex items-center gap-1 text-xs font-mono font-semibold px-2 py-0.5 rounded-full bg-brand-mint-light text-brand-mint-text">
                            <Video className="w-3 h-3" aria-hidden="true" />
                            Bunny Stream
                          </span>
                        ) : (
                          subpart.videoUrl &&
                          getVideoEmbedInfo(subpart.videoUrl).isValid && (
                            <span className="inline-flex items-center gap-1 text-xs font-mono font-semibold px-2 py-0.5 rounded-full bg-error-soft text-error">
                              <Video className="w-3 h-3" aria-hidden="true" />
                              {getVideoEmbedInfo(subpart.videoUrl).provider === 'youtube'
                                ? 'YouTube Embedded'
                                : 'Video Linked'}
                            </span>
                          )
                        )}
                      </div>

                      <p className="text-xs text-ink-2 leading-relaxed">
                        {subpart.description}
                      </p>

                      {/* Takeaways & Keywords */}
                      {subpart.takeaways && subpart.takeaways.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1.5 pt-1">
                          {subpart.takeaways.map((takeaway, idx) => (
                            <span
                              key={idx}
                              className="inline-flex items-center gap-1 text-xs font-mono bg-paper-2 text-ink-2 px-2 py-0.5 rounded-[var(--radius-control)] border border-rule"
                            >
                              <Check className="w-3 h-3 text-brand-mint-text" aria-hidden="true" />
                              {takeaway}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Sub-module Actions */}
                    <div className="flex items-center gap-2 self-start md:self-center shrink-0">
                      <Link
                        href={`/courses/${activeCourse.id}?lesson=${subpart.id}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[var(--radius-control)] text-xs font-semibold bg-paper-2 hover:bg-paper-3 border border-rule text-ink transition-colors"
                        title="View Lesson in Classroom"
                      >
                        <Play className="w-3 h-3 text-brand-mint-text" aria-hidden="true" />
                        <span>Preview</span>
                      </Link>

                      <button
                        type="button"
                        onClick={() => handleOpenEditSubmodule(subpart)}
                        className="p-1.5 rounded-[var(--radius-control)] text-muted hover:text-ink hover:bg-paper-2 transition-colors"
                        title="Edit Sub-module"
                        aria-label={`Edit sub-module ${subpart.title}`}
                      >
                        <Edit2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDeleteSubmodule(subpart)}
                        className="p-1.5 rounded-[var(--radius-control)] text-muted hover:text-error hover:bg-error-soft transition-colors"
                        title="Delete Sub-module"
                        aria-label={`Delete sub-module ${subpart.title}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        ))}
      </div>

      {/* ================= MODAL 1: ADD MODULE ================= */}
      {isAddModuleModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="curriculum-add-module-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-brand-dark/70 animate-in fade-in duration-200"
        >
          <div className="bg-surface rounded-[var(--radius-card)] max-w-lg w-full p-6 shadow-lg space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-rule">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-[var(--radius-control)] bg-brand-mint-light flex items-center justify-center text-brand-mint-text">
                  <Layers className="w-4 h-4" aria-hidden="true" />
                </div>
                <div>
                  <h3 id="curriculum-add-module-title" className="text-base font-bold text-ink">
                    Add Course Module
                  </h3>
                  <p className="text-xs text-muted">Expand the curriculum hierarchy</p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Close add course module modal"
                onClick={() => setIsAddModuleModalOpen(false)}
                className="p-1.5 rounded-[var(--radius-control)] text-muted hover:text-ink hover:bg-paper-2"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleCreateModule} className="space-y-3.5 text-xs">
              <div>
                <label className="block text-ink-2 font-semibold mb-1">
                  Module Title *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. AI-Native Project Management"
                  value={newModTitle}
                  onChange={(e) => setNewModTitle(e.target.value)}
                  className="field-input w-full px-3 py-2 rounded-[var(--radius-control)]"
                />
              </div>

              <div>
                <label className="block text-ink-2 font-semibold mb-1">
                  Subtitle / Learning Scope *
                </label>
                <textarea
                  required
                  rows={2}
                  placeholder="e.g. Lead AI-powered projects. Deliver outcomes, not just plans."
                  value={newModSubtitle}
                  onChange={(e) => setNewModSubtitle(e.target.value)}
                  className="field-input w-full px-3 py-2 rounded-[var(--radius-control)]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-ink-2 font-semibold mb-1">
                    Weeks Duration *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Weeks 9-12"
                    value={newModWeeks}
                    onChange={(e) => setNewModWeeks(e.target.value)}
                    className="field-input w-full px-3 py-2 rounded-[var(--radius-control)] font-mono"
                  />
                </div>

                <div>
                  <label className="block text-ink-2 font-semibold mb-1">
                    Certification Tag
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. AI-Native PM Certified"
                    value={newModCert}
                    onChange={(e) => setNewModCert(e.target.value)}
                    className="field-input w-full px-3 py-2 rounded-[var(--radius-control)]"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-rule">
                <button
                  type="button"
                  onClick={() => setIsAddModuleModalOpen(false)}
                  className="px-4 py-2 rounded-[var(--radius-control)] text-ink-2 hover:bg-paper-2 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-[var(--radius-control)] bg-brand-dark hover:bg-brand-dark-soft text-brand-dark-ink font-bold transition-colors"
                >
                  Create Module
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL 2: EDIT MODULE ================= */}
      {editingModule && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="curriculum-edit-module-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-brand-dark/70 animate-in fade-in duration-200"
        >
          <div className="bg-surface rounded-[var(--radius-card)] max-w-lg w-full p-6 shadow-lg space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-rule">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-[var(--radius-control)] bg-brand-mint-light flex items-center justify-center text-brand-mint-text">
                  <Edit2 className="w-4 h-4" aria-hidden="true" />
                </div>
                <div>
                  <h3 id="curriculum-edit-module-title" className="text-base font-bold text-ink">
                    Edit Module {editingModule.moduleNumber}
                  </h3>
                  <p className="text-xs text-muted">Update module parameters</p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Close edit module modal"
                onClick={() => setEditingModule(null)}
                className="p-1.5 rounded-[var(--radius-control)] text-muted hover:text-ink hover:bg-paper-2"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleSaveEditModule} className="space-y-3.5 text-xs">
              <div>
                <label className="block text-ink-2 font-semibold mb-1">
                  Module Title *
                </label>
                <input
                  type="text"
                  required
                  value={editModTitle}
                  onChange={(e) => setEditModTitle(e.target.value)}
                  className="field-input w-full px-3 py-2 rounded-[var(--radius-control)]"
                />
              </div>

              <div>
                <label className="block text-ink-2 font-semibold mb-1">
                  Subtitle / Learning Scope *
                </label>
                <textarea
                  required
                  rows={2}
                  value={editModSubtitle}
                  onChange={(e) => setEditModSubtitle(e.target.value)}
                  className="field-input w-full px-3 py-2 rounded-[var(--radius-control)]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-ink-2 font-semibold mb-1">
                    Weeks Duration *
                  </label>
                  <input
                    type="text"
                    required
                    value={editModWeeks}
                    onChange={(e) => setEditModWeeks(e.target.value)}
                    className="field-input w-full px-3 py-2 rounded-[var(--radius-control)] font-mono"
                  />
                </div>

                <div>
                  <label className="block text-ink-2 font-semibold mb-1">
                    Certification Tag
                  </label>
                  <input
                    type="text"
                    value={editModCert}
                    onChange={(e) => setEditModCert(e.target.value)}
                    className="field-input w-full px-3 py-2 rounded-[var(--radius-control)]"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-rule">
                <button
                  type="button"
                  onClick={() => setEditingModule(null)}
                  className="px-4 py-2 rounded-[var(--radius-control)] text-ink-2 hover:bg-paper-2 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-[var(--radius-control)] bg-brand-dark hover:bg-brand-dark-soft text-brand-dark-ink font-bold transition-colors"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL 3: ADD SUB-MODULE ================= */}
      {isAddSubmoduleModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="curriculum-add-submodule-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-brand-dark/70 animate-in fade-in duration-200"
        >
          <div className="bg-surface rounded-[var(--radius-card)] max-w-lg w-full p-6 shadow-lg space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-rule">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-[var(--radius-control)] bg-brand-mint-light flex items-center justify-center text-brand-mint-text">
                  <Plus className="w-4 h-4" aria-hidden="true" />
                </div>
                <div>
                  <h3 id="curriculum-add-submodule-title" className="text-base font-bold text-ink">
                    Add Sub-Module / Lesson
                  </h3>
                  <p className="text-xs text-muted">
                    Create a new syllabus unit beneath the selected module
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Close add sub-module modal"
                onClick={() => setIsAddSubmoduleModalOpen(false)}
                className="p-1.5 rounded-[var(--radius-control)] text-muted hover:text-ink hover:bg-paper-2"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmodule} className="space-y-3.5 text-xs">
              <div>
                <label className="block text-ink-2 font-semibold mb-1">
                  Target Module *
                </label>
                <select
                  value={selectedModuleIdForSub}
                  onChange={(e) => setSelectedModuleIdForSub(e.target.value)}
                  className="field-input w-full px-3 py-2 rounded-[var(--radius-control)] bg-surface"
                >
                  {modules.map((m) => (
                    <option key={m.id} value={m.id}>
                      Module {m.moduleNumber}: {m.title} ({m.weeks})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-ink-2 font-semibold mb-1">
                  Sub-Module Title *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Context Engineering & Structured Prompting"
                  value={newSubTitle}
                  onChange={(e) => setNewSubTitle(e.target.value)}
                  className="field-input w-full px-3 py-2 rounded-[var(--radius-control)]"
                />
              </div>

              <div>
                <label className="block text-ink-2 font-semibold mb-1">
                  Description &amp; Learning Scope *
                </label>
                <textarea
                  required
                  rows={2}
                  placeholder="Explain what the learner will build, understand, or execute in this lesson."
                  value={newSubDesc}
                  onChange={(e) => setNewSubDesc(e.target.value)}
                  className="field-input w-full px-3 py-2 rounded-[var(--radius-control)]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-ink-2 font-semibold mb-1">
                    Duration (e.g. 45m, 1h 15m) *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="45m"
                    value={newSubDuration}
                    onChange={(e) => setNewSubDuration(e.target.value)}
                    className="field-input w-full px-3 py-2 rounded-[var(--radius-control)] font-mono"
                  />
                </div>

                <div>
                  <label className="block text-ink-2 font-semibold mb-1">
                    Content Type
                  </label>
                  <select
                    value={newSubType}
                    onChange={(e) => setNewSubType(e.target.value as typeof newSubType)}
                    className="field-input w-full px-3 py-2 rounded-[var(--radius-control)] bg-surface"
                  >
                    <option value="video">Video Lecture</option>
                    <option value="interactive">Interactive Build</option>
                    <option value="challenge">Mini Challenge</option>
                    <option value="reading">Reading / Documentation</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="block text-ink-2 font-semibold">
                    Video URL (YouTube or Bunny Stream)
                  </label>
                  {toYouTubeEmbedUrl(newSubVideoUrl) && newSubVideoUrl !== toYouTubeEmbedUrl(newSubVideoUrl) && (
                    <button
                      type="button"
                      onClick={() => {
                        const embed = toYouTubeEmbedUrl(newSubVideoUrl);
                        if (embed) setNewSubVideoUrl(embed);
                      }}
                      className="text-xs font-mono font-bold text-brand-mint-text hover:underline flex items-center gap-1"
                    >
                      <Sparkles className="w-3 h-3" aria-hidden="true" />
                      Auto-Format Embed
                    </button>
                  )}
                </div>
                <input
                  type="text"
                  placeholder="https://youtu.be/... or https://player.mediadelivery.net/embed/{libraryId}/{videoId}"
                  value={newSubVideoUrl}
                  onChange={(e) => setNewSubVideoUrl(e.target.value)}
                  onBlur={() => {
                    const parsed = parseVideoUrl(newSubVideoUrl);
                    if (parsed?.provider === 'bunny') {
                      setNewSubVideoUrl(toCanonicalBunnyUrl(parsed.libraryId, parsed.videoId));
                      return;
                    }
                    const embed = toYouTubeEmbedUrl(newSubVideoUrl);
                    if (embed) setNewSubVideoUrl(embed);
                  }}
                  onPaste={(e) => {
                    const text = e.clipboardData.getData('text');
                    const parsed = parseVideoUrl(text);
                    if (parsed?.provider === 'bunny') {
                      e.preventDefault();
                      setNewSubVideoUrl(toCanonicalBunnyUrl(parsed.libraryId, parsed.videoId));
                      return;
                    }
                    const embed = toYouTubeEmbedUrl(text);
                    if (embed) {
                      e.preventDefault();
                      setNewSubVideoUrl(embed);
                    }
                  }}
                  className="field-input w-full px-3 py-2 rounded-[var(--radius-control)]"
                />
                {(() => {
                  const parsedNew = parseVideoUrl(newSubVideoUrl);
                  if (parsedNew?.provider === 'bunny') {
                    return (
                      <div className="space-y-1 pt-1">
                        <div className="flex items-center justify-between text-xs font-mono text-success bg-success-soft px-2.5 py-1.5 rounded-[var(--radius-control)] border border-success/25">
                          <span className="flex items-center gap-1 font-semibold">
                            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                            Bunny Stream Detected
                          </span>
                          <span className="text-xs text-success truncate max-w-[210px]">
                            Lib {parsedNew.libraryId} · {parsedNew.videoId}
                          </span>
                        </div>
                        <p className="text-xs text-muted">
                          Signed playback URLs are generated server-side automatically. Only Library ID and Video ID are saved (never pre-signed tokens).
                        </p>
                      </div>
                    );
                  }
                  if (getVideoEmbedInfo(newSubVideoUrl).isValid) {
                    return (
                      <div className="space-y-1 pt-1">
                        <div className="flex items-center justify-between text-xs font-mono text-success bg-success-soft px-2.5 py-1 rounded-[var(--radius-control)] border border-success/25">
                          <span className="flex items-center gap-1 font-semibold">
                            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                            Embed Link Created for Platform
                          </span>
                          <span className="text-xs text-success truncate max-w-[200px]">
                            {getVideoEmbedInfo(newSubVideoUrl).embedUrl}
                          </span>
                        </div>
                        <div className="rounded-[var(--radius-control)] overflow-hidden border border-rule bg-brand-dark aspect-video max-h-48 w-full mt-1.5">
                          <iframe
                            src={getVideoEmbedInfo(newSubVideoUrl).embedUrl}
                            title="New Sub-module Video Preview"
                            className="w-full h-full border-0"
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                            allowFullScreen
                          />
                        </div>
                      </div>
                    );
                  }
                  return (
                    <p className="text-xs text-muted">
                      Paste a YouTube link or Bunny Stream embed/play link (`player.mediadelivery.net`).
                    </p>
                  );
                })()}
              </div>

              <div className="space-y-1.5">
                <label className="block text-ink-2 font-semibold">
                  Notes / Study Guide Link (Google Drive)
                </label>
                <input
                  type="url"
                  placeholder="https://drive.google.com/file/d/.../view?usp=sharing"
                  value={newSubNotesUrl}
                  onChange={(e) => setNewSubNotesUrl(e.target.value)}
                  className="field-input w-full px-3 py-2 rounded-[var(--radius-control)] font-mono"
                />
                {newSubNotesUrl.trim() && isHttpUrl(newSubNotesUrl) ? (
                  <p className="text-xs text-success flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Drive link will be attached to the lecture Download button.</span>
                  </p>
                ) : (
                  <p className="text-xs text-muted">
                    Paste a shareable Google Drive file link (set sharing to &ldquo;Anyone with the link&rdquo; so learners can view and download notes).
                  </p>
                )}
              </div>

              <div>
                <label className="block text-ink-2 font-semibold mb-1">
                  Key Takeaways (one per line)
                </label>
                <textarea
                  rows={3}
                  placeholder="The CTID Framework&#10;System prompts and role engineering&#10;Prompt library management"
                  value={newSubTakeaways}
                  onChange={(e) => setNewSubTakeaways(e.target.value)}
                  className="field-input w-full px-3 py-2 rounded-[var(--radius-control)]"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-rule">
                <button
                  type="button"
                  onClick={() => setIsAddSubmoduleModalOpen(false)}
                  className="px-4 py-2 rounded-[var(--radius-control)] text-ink-2 hover:bg-paper-2 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-4 py-2 rounded-[var(--radius-control)] bg-brand-dark hover:bg-brand-dark-soft text-brand-dark-ink font-bold transition-colors disabled:opacity-60"
                >
                  {isSaving ? 'Adding...' : 'Add Sub-Module'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL 4: EDIT SUB-MODULE ================= */}
      {editingSubmodule && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="curriculum-edit-submodule-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-brand-dark/70 animate-in fade-in duration-200"
        >
          <div className="bg-surface rounded-[var(--radius-card)] max-w-lg w-full p-6 shadow-lg space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-rule">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-[var(--radius-control)] bg-brand-mint-light flex items-center justify-center text-brand-mint-text">
                  <Edit2 className="w-4 h-4" aria-hidden="true" />
                </div>
                <div>
                  <h3 id="curriculum-edit-submodule-title" className="text-base font-bold text-ink">
                    Edit Part {editingSubmodule.subpartCode}
                  </h3>
                  <p className="text-xs text-muted">Update sub-module details</p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Close edit sub-module modal"
                onClick={() => setEditingSubmodule(null)}
                className="p-1.5 rounded-[var(--radius-control)] text-muted hover:text-ink hover:bg-paper-2"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleSaveEditSubmodule} className="space-y-3.5 text-xs">
              <div>
                <label className="block text-ink-2 font-semibold mb-1">
                  Sub-Module Title *
                </label>
                <input
                  type="text"
                  required
                  value={editSubTitle}
                  onChange={(e) => setEditSubTitle(e.target.value)}
                  className="field-input w-full px-3 py-2 rounded-[var(--radius-control)]"
                />
              </div>

              <div>
                <label className="block text-ink-2 font-semibold mb-1">
                  Description *
                </label>
                <textarea
                  required
                  rows={2}
                  value={editSubDesc}
                  onChange={(e) => setEditSubDesc(e.target.value)}
                  className="field-input w-full px-3 py-2 rounded-[var(--radius-control)]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-ink-2 font-semibold mb-1">
                    Duration *
                  </label>
                  <input
                    type="text"
                    required
                    value={editSubDuration}
                    onChange={(e) => setEditSubDuration(e.target.value)}
                    className="field-input w-full px-3 py-2 rounded-[var(--radius-control)] font-mono"
                  />
                </div>

                <div>
                  <label className="block text-ink-2 font-semibold mb-1">
                    Content Type
                  </label>
                  <select
                    value={editSubType}
                    onChange={(e) => setEditSubType(e.target.value as typeof editSubType)}
                    className="field-input w-full px-3 py-2 rounded-[var(--radius-control)] bg-surface"
                  >
                    <option value="video">Video Lecture</option>
                    <option value="interactive">Interactive Build</option>
                    <option value="challenge">Mini Challenge</option>
                    <option value="reading">Reading / Documentation</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="block text-ink-2 font-semibold">
                    Video URL (YouTube or Bunny Stream)
                  </label>
                  {toYouTubeEmbedUrl(editSubVideoUrl) && editSubVideoUrl !== toYouTubeEmbedUrl(editSubVideoUrl) && (
                    <button
                      type="button"
                      onClick={() => {
                        const embed = toYouTubeEmbedUrl(editSubVideoUrl);
                        if (embed) setEditSubVideoUrl(embed);
                      }}
                      className="text-xs font-mono font-bold text-brand-mint-text hover:underline flex items-center gap-1"
                    >
                      <Sparkles className="w-3 h-3" aria-hidden="true" />
                      Auto-Format Embed
                    </button>
                  )}
                </div>
                <input
                  type="text"
                  placeholder="https://youtu.be/... or https://player.mediadelivery.net/embed/{libraryId}/{videoId}"
                  value={editSubVideoUrl}
                  onChange={(e) => setEditSubVideoUrl(e.target.value)}
                  onBlur={() => {
                    const parsed = parseVideoUrl(editSubVideoUrl);
                    if (parsed?.provider === 'bunny') {
                      setEditSubVideoUrl(toCanonicalBunnyUrl(parsed.libraryId, parsed.videoId));
                      return;
                    }
                    const embed = toYouTubeEmbedUrl(editSubVideoUrl);
                    if (embed) setEditSubVideoUrl(embed);
                  }}
                  onPaste={(e) => {
                    const text = e.clipboardData.getData('text');
                    const parsed = parseVideoUrl(text);
                    if (parsed?.provider === 'bunny') {
                      e.preventDefault();
                      setEditSubVideoUrl(toCanonicalBunnyUrl(parsed.libraryId, parsed.videoId));
                      showToast('Detected Bunny Stream link (unsigned IDs will be saved)!');
                      return;
                    }
                    const embed = toYouTubeEmbedUrl(text);
                    if (embed) {
                      e.preventDefault();
                      setEditSubVideoUrl(embed);
                      showToast('Converted to YouTube embed link!');
                    }
                  }}
                  className="field-input w-full px-3 py-2 rounded-[var(--radius-control)]"
                />
                {(() => {
                  const parsedEdit = parseVideoUrl(editSubVideoUrl);
                  if (parsedEdit?.provider === 'bunny') {
                    return (
                      <div className="space-y-1 pt-1">
                        <div className="flex items-center justify-between text-xs font-mono text-success bg-success-soft px-2.5 py-1.5 rounded-[var(--radius-control)] border border-success/25">
                          <span className="flex items-center gap-1.5 font-bold">
                            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                            Bunny Stream Detected
                          </span>
                          <span className="text-xs text-success truncate max-w-[210px]">
                            Lib {parsedEdit.libraryId} · {parsedEdit.videoId}
                          </span>
                        </div>
                        <p className="text-xs text-muted">
                          Signed playback URLs are generated server-side automatically. Only Library ID and Video ID are saved (never pre-signed tokens).
                        </p>
                      </div>
                    );
                  }
                  if (getVideoEmbedInfo(editSubVideoUrl).isValid) {
                    return (
                      <div className="space-y-1.5 pt-1">
                        <div className="flex items-center justify-between text-xs font-mono text-success bg-success-soft px-2.5 py-1 rounded-[var(--radius-control)] border border-success/25">
                          <span className="flex items-center gap-1.5 font-bold">
                            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                            YouTube Embed Link Created
                          </span>
                          <span className="text-xs text-success truncate max-w-[220px]">
                            {getVideoEmbedInfo(editSubVideoUrl).embedUrl}
                          </span>
                        </div>
                        <div className="rounded-[var(--radius-control)] overflow-hidden border border-rule bg-brand-dark aspect-video max-h-52 w-full">
                          <iframe
                            src={getVideoEmbedInfo(editSubVideoUrl).embedUrl}
                            title="Live Platform Embed Preview"
                            className="w-full h-full border-0"
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                            allowFullScreen
                          />
                        </div>
                      </div>
                    );
                  }
                  return (
                    <p className="text-xs text-muted">
                      Paste a YouTube link or Bunny Stream embed/play link (`player.mediadelivery.net`).
                    </p>
                  );
                })()}
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="block text-ink-2 font-semibold">
                    Notes / Study Guide Link (Google Drive)
                  </label>
                  {editSubNotesUrl.trim() && isHttpUrl(editSubNotesUrl) && (
                    <a
                      href={editSubNotesUrl.trim()}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-mono font-bold text-brand-mint-text hover:underline inline-flex items-center gap-1"
                    >
                      <ExternalLink className="w-3 h-3" aria-hidden="true" />
                      Open Link
                    </a>
                  )}
                </div>
                <input
                  type="url"
                  placeholder="https://drive.google.com/file/d/.../view?usp=sharing"
                  value={editSubNotesUrl}
                  onChange={(e) => setEditSubNotesUrl(e.target.value)}
                  className="field-input w-full px-3 py-2 rounded-[var(--radius-control)] font-mono"
                />
                {editSubNotesUrl.trim() && isHttpUrl(editSubNotesUrl) ? (
                  <p className="text-xs text-success flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Drive link will be attached to the lecture Download button.</span>
                  </p>
                ) : (
                  <p className="text-xs text-muted">
                    Paste a shareable Google Drive file link (set sharing to &ldquo;Anyone with the link&rdquo; so learners can view and download notes).
                  </p>
                )}
              </div>

              <div>
                <label className="block text-ink-2 font-semibold mb-1">
                  Key Takeaways (one per line)
                </label>
                <textarea
                  rows={3}
                  value={editSubTakeaways}
                  onChange={(e) => setEditSubTakeaways(e.target.value)}
                  className="field-input w-full px-3 py-2 rounded-[var(--radius-control)]"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-rule">
                <button
                  type="button"
                  onClick={() => setEditingSubmodule(null)}
                  className="px-4 py-2 rounded-[var(--radius-control)] text-ink-2 hover:bg-paper-2 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-4 py-2 rounded-[var(--radius-control)] bg-brand-dark hover:bg-brand-dark-soft text-brand-dark-ink font-bold transition-colors disabled:opacity-60"
                >
                  {isSaving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
