'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { useProjectSubmissions } from '@/context/ProjectSubmissionsContext';
import {
  ProjectModule,
  ProjectSubpart,
  StudentProjectSubmission,
  SubmittedFile,
} from '@/types';
import {
  FolderKanban,
  FileText,
  Upload,
  Link as LinkIcon,
  CheckCircle2,
  Clock,
  AlertCircle,
  Award,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  MessageSquare,
  Sparkles,
  FileCode,
  File,
  X,
  Plus,
  RefreshCw,
  Send,
  FlaskConical,
  CheckSquare,
  Square,
  ListTodo,
} from 'lucide-react';
import { isSafeUrl } from '@/lib/videoUtils';
import {
  buildSimulatorHandoffUrl,
  isAllowedRedirectTarget,
  resolveLocalFriendlyLabUrl,
} from '@/lib/supabase/client';

export const ProjectSubmissionsLearnerView: React.FC = () => {
  const { user } = useAuth();
  const {
    modules,
    getStudentSubpartSubmission,
    submitProject,
    toggleMilestoneComplete,
    isMilestoneCompleted,
    getSubpartProgress,
  } = useProjectSubmissions();

  const studentEmail = user?.email || '';
  const studentName = user?.name || 'Learner';

  // UI state
  const [expandedModuleId, setExpandedModuleId] = useState<string>('mod_1');
  const [activeSubpartModal, setActiveSubpartModal] = useState<{
    module: ProjectModule;
    subpart: ProjectSubpart;
  } | null>(null);

  // Submission Form State inside modal
  const [uploadedFiles, setUploadedFiles] = useState<SubmittedFile[]>([]);
  const [linkInput, setLinkInput] = useState('');
  const [linksList, setLinksList] = useState<string[]>([]);
  const [studentNotes, setStudentNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  const handleOpenSubmissionModal = (module: ProjectModule, subpart: ProjectSubpart) => {
    const existing = getStudentSubpartSubmission(studentEmail, subpart.id);
    if (existing) {
      setUploadedFiles(existing.files || []);
      setLinksList(existing.links || []);
      setStudentNotes(existing.studentNotes || '');
    } else {
      setUploadedFiles([]);
      setLinksList([]);
      setStudentNotes('');
    }
    setLinkInput('');
    setActiveSubpartModal({ module, subpart });
  };

  const handleAddLink = () => {
    if (!linkInput.trim()) return;
    let url = linkInput.trim();
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
      url = 'https://' + url;
    }
    setLinksList((prev) => [...prev, url]);
    setLinkInput('');
  };

  const handleRemoveLink = (idx: number) => {
    setLinksList((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const newFiles: SubmittedFile[] = [];
    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      const ext = f.name.split('.').pop()?.toLowerCase() || '';

      let type: SubmittedFile['type'] = 'doc';
      if (ext === 'pdf') type = 'pdf';
      else if (['ppt', 'pptx'].includes(ext)) type = 'ppt';
      else if (['png', 'jpg', 'jpeg', 'webp', 'svg'].includes(ext)) type = 'image';
      else if (['doc', 'docx', 'txt', 'rtf'].includes(ext)) type = 'doc';

      const sizeInMb = (f.size / (1024 * 1024)).toFixed(1);

      newFiles.push({
        name: f.name,
        size: `${sizeInMb} MB`,
        type,
        url: '#',
      });
    }

    setUploadedFiles((prev) => [...prev, ...newFiles]);
  };

  const handleRemoveFile = (idx: number) => {
    setUploadedFiles((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmitDeliverable = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSubpartModal || isSubmitting) return;

    if (uploadedFiles.length === 0 && linksList.length === 0) {
      alert('Please upload at least one document/file or provide a live project link.');
      return;
    }

    try {
      setIsSubmitting(true);
      await submitProject({
        moduleId: activeSubpartModal.module.id,
        subpartId: activeSubpartModal.subpart.id,
        studentId: user?.id || '',
        studentName,
        studentEmail,
        files: uploadedFiles,
        links: linksList,
        studentNotes,
      });

      showToast(`Deliverable for "${activeSubpartModal.subpart.title}" submitted successfully!`);
      setActiveSubpartModal(null);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to submit deliverable.';
      alert(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Progress metrics
  const allSubparts = modules.flatMap((m) => m.subparts);
  const myCompletedCount = allSubparts.filter((s) => {
    const subm = getStudentSubpartSubmission(studentEmail, s.id);
    return subm && (subm.status === 'APPROVED' || subm.status === 'EXCELLENT');
  }).length;
  const progressPercent = Math.round((myCompletedCount / (allSubparts.length || 1)) * 100);

  return (
    <div className="space-y-6">
      {/* Toast Feedback */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 right-6 z-50 bg-brand-dark text-brand-dark-ink px-4 py-3 rounded-[var(--radius-card)] shadow-lg flex items-center gap-3 animate-in slide-in-from-bottom-5 duration-300"
        >
          <div className="w-6 h-6 rounded-full bg-brand-mint/20 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-4 h-4 text-brand-mint" aria-hidden="true" />
          </div>
          <span className="text-xs font-medium">{toastMessage}</span>
        </div>
      )}

      {/* Flagship Program Overview Strip */}
      <div className="forest-nano text-brand-dark-ink rounded-[var(--radius-card)] p-6 sm:p-8 border border-brand-dark-border border-l-4 border-l-brand-mint">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="px-2.5 py-0.5 rounded-[var(--radius-control)] text-xs font-semibold bg-brand-mint text-brand-dark">
                Executive Curriculum
              </span>
              <span className="text-xs text-brand-dark-ink/70 font-mono">
                3 Months / 4 Certifications / Live Guided Projects
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-brand-dark-ink">
              AI-Native Project Management Program
            </h2>
            <p className="text-xs sm:text-sm text-brand-dark-ink/75 leading-relaxed">
              &ldquo;This is not just a course. This is an AI-native execution system. You don&apos;t just learn how execution works. You build and run it.&rdquo;
            </p>
            <div className="pt-2">
              <Link
                href="/projects"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-[var(--radius-control)] bg-brand-mint hover:bg-brand-mint-hover text-brand-dark text-xs font-semibold transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Enter AIValytics Situation Room (Live PM Simulations)
                <ExternalLink className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          {/* Overall Completion Gauge */}
          <div className="frosted-glass-dark rounded-[var(--radius-card)] p-4 sm:p-5 flex items-center gap-4 shrink-0">
            <div className="w-14 h-14 rounded-[var(--radius-control)] bg-brand-mint/15 border border-brand-mint/30 flex items-center justify-center font-mono font-bold text-xl text-brand-mint num">
              {progressPercent}%
            </div>
            <div>
              <div className="text-xs text-brand-dark-ink/75 font-medium">Deliverables Approved</div>
              <div className="text-sm font-bold text-brand-dark-ink mt-0.5 num">
                {myCompletedCount} of {allSubparts.length} Subparts
              </div>
              <div className="w-32 h-1.5 bg-brand-dark-ink/15 rounded-full mt-2 overflow-hidden">
                <div
                  className="h-full bg-brand-mint rounded-full"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Module Submissions Accordion List */}
      <div className="space-y-4">
        {modules.map((module) => {
          const isExpanded = expandedModuleId === module.id;
          const moduleSubparts = module.subparts;
          const completedInModule = moduleSubparts.filter((s) => {
            const subm = getStudentSubpartSubmission(studentEmail, s.id);
            return subm && (subm.status === 'APPROVED' || subm.status === 'EXCELLENT');
          }).length;

          return (
            <div
              key={module.id}
              className="bg-surface rounded-[var(--radius-card)] border border-rule overflow-hidden transition-colors"
            >
              {/* Module Header Bar */}
              <div
                onClick={() => setExpandedModuleId(isExpanded ? '' : module.id)}
                className="p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 cursor-pointer hover:bg-paper-2 transition-colors"
              >
                <div className="flex items-start sm:items-center gap-3.5">
                  <div className="w-11 h-11 rounded-[var(--radius-control)] bg-brand-mint-light text-brand-mint-text flex items-center justify-center font-mono font-bold text-sm shrink-0 border border-brand-mint/25 num">
                    0{module.moduleNumber}
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <span className="font-mono text-xs font-semibold text-brand-mint-text bg-brand-mint-light px-2 py-0.5 rounded-[var(--radius-control)]">
                        {module.weeks}
                      </span>
                      <span className="text-xs text-muted font-mono">{module.certificationName}</span>
                    </div>
                    <h3 className="text-base sm:text-lg font-bold text-ink">
                      Module {module.moduleNumber}: {module.title}
                    </h3>
                    <p className="text-xs text-ink-2 mt-0.5 leading-relaxed line-clamp-1 sm:line-clamp-none">
                      {module.subtitle}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between md:justify-end gap-4 shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-rule">
                  <div className="text-right">
                    <span className="text-xs font-mono font-bold text-ink num">
                      {completedInModule} / {moduleSubparts.length} Approved
                    </span>
                    <span className="text-xs text-muted block font-mono">
                      Submissions Track
                    </span>
                  </div>

                  <button
                    type="button"
                    aria-expanded={isExpanded}
                    aria-label={isExpanded ? `Collapse Module ${module.moduleNumber}` : `Expand Module ${module.moduleNumber}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      setExpandedModuleId(isExpanded ? '' : module.id);
                    }}
                    className="p-2 rounded-[var(--radius-control)] text-ink-2 bg-paper-2 hover:bg-paper-3 transition-colors"
                  >
                    {isExpanded ? (
                      <ChevronUp className="w-4 h-4 text-ink-2" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-ink-2" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              {/* Module Subparts Detail Section */}
              {isExpanded && (
                <div className="border-t border-rule bg-paper-2 p-4 sm:p-6 space-y-4">
                  {/* Mini Challenge Banner */}
                  <div className="p-4 rounded-[var(--radius-card)] bg-surface border border-rule flex items-start gap-3">
                    <div className="p-2 rounded-[var(--radius-control)] bg-brand-mint-light text-brand-mint-text shrink-0">
                      <Sparkles className="w-4 h-4" aria-hidden="true" />
                    </div>
                    <div>
                      <span className="text-xs font-semibold text-brand-mint-text">
                        Core Guided Project Challenge
                      </span>
                      <p className="text-xs sm:text-sm font-semibold text-ink mt-0.5">
                        {module.miniChallenge}
                      </p>
                      <p className="text-xs text-ink-2 mt-1">
                        Build Goal: <strong className="text-ink">{module.deliverableBuild}</strong>
                      </p>
                    </div>
                  </div>

                  {/* Subparts Grid / List */}
                  <div className="space-y-3">
                    {moduleSubparts.map((subpart) => {
                      const submission = getStudentSubpartSubmission(studentEmail, subpart.id);
                      const progress = getSubpartProgress(subpart, studentEmail);
                      const milestones = subpart.milestones || [];
                      const resolvedLabUrl =
                        subpart.labUrl && isSafeUrl(subpart.labUrl)
                          ? resolveLocalFriendlyLabUrl(subpart.labUrl)
                          : null;
                      const safeLabUrl =
                        resolvedLabUrl && isSafeUrl(resolvedLabUrl) ? resolvedLabUrl : null;

                      return (
                        <div
                          key={subpart.id}
                          className="bg-surface rounded-[var(--radius-card)] p-4 sm:p-5 border border-rule hover:border-rule-2 transition-colors space-y-4"
                        >
                          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                            <div className="space-y-1 flex-1 min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-mono text-xs font-bold text-ink bg-paper-2 px-2 py-0.5 rounded-[var(--radius-control)] border border-rule num">
                                  Part {subpart.subpartCode}
                                </span>
                                {safeLabUrl && (
                                  <span className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-[var(--radius-control)] bg-brand-mint-light text-brand-mint-text">
                                    <FlaskConical className="w-3 h-3" aria-hidden="true" />
                                    Simulator Lab
                                  </span>
                                )}
                                <span className="text-xs text-muted font-mono num">
                                  Max: {subpart.maxPoints} pts
                                </span>

                                {/* Accepted Formats Pills */}
                                <div className="flex items-center gap-1 flex-wrap">
                                  {subpart.allowedFormats.map((fmt) => (
                                    <span
                                      key={fmt}
                                      className="text-xs font-mono px-1.5 py-0.5 rounded-[var(--radius-control)] bg-paper-2 text-ink-2 border border-rule"
                                    >
                                      {fmt}
                                    </span>
                                  ))}
                                </div>
                              </div>

                              <h4 className="text-sm font-bold text-ink">
                                {subpart.title}
                              </h4>
                              <p className="text-xs text-ink-2 leading-relaxed">
                                {subpart.description}
                              </p>
                            </div>

                            {/* Status Pill & Action Buttons (Start Lab + Submit) */}
                            <div className="flex flex-col items-start sm:items-end gap-2 shrink-0">
                              {submission ? (
                                submission.status === 'EXCELLENT' ? (
                                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-semibold bg-success-soft text-success num">
                                    <Award className="w-3.5 h-3.5" aria-hidden="true" />
                                    Excellent ({submission.score}/100)
                                  </span>
                                ) : submission.status === 'APPROVED' ? (
                                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-semibold bg-success-soft text-success num">
                                    <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                                    Approved ({submission.score}/100)
                                  </span>
                                ) : submission.status === 'REVISION_REQUESTED' ? (
                                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-semibold bg-error-soft text-error">
                                    <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />
                                    Revision Requested
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-semibold bg-warning-soft text-warning">
                                    <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                                    Awaiting Review
                                  </span>
                                )
                              ) : (
                                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-medium bg-paper-2 text-ink-2 border border-rule">
                                  <Clock className="w-3.5 h-3.5 text-muted" aria-hidden="true" />
                                  {progress.percent === 100 ? 'Lab Ready for Submission' : 'In Progress'}
                                </span>
                              )}

                              <div className="flex items-center gap-2 flex-wrap">
                                {safeLabUrl && (
                                  <a
                                    href={safeLabUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    onClick={(e) => {
                                      const parsed = isAllowedRedirectTarget(safeLabUrl);
                                      if (!parsed?.externalUrl) return;
                                      e.preventDefault();
                                      const win = window.open('about:blank', '_blank', 'noopener,noreferrer');
                                      void buildSimulatorHandoffUrl(parsed.externalUrl).then((launchUrl) => {
                                        if (win) {
                                          win.location.href = launchUrl;
                                        } else {
                                          window.location.href = launchUrl;
                                        }
                                      });
                                    }}
                                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-[var(--radius-control)] text-xs font-bold whitespace-nowrap bg-brand-dark text-brand-mint hover:bg-brand-dark-soft transition-colors"
                                  >
                                    <FlaskConical className="w-3.5 h-3.5" aria-hidden="true" />
                                    <span>Start Lab</span>
                                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                                  </a>
                                )}

                                <button
                                  type="button"
                                  onClick={() => handleOpenSubmissionModal(module, subpart)}
                                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-[var(--radius-control)] text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                                    submission && submission.status === 'REVISION_REQUESTED'
                                      ? 'bg-error hover:opacity-90 text-surface'
                                      : submission
                                      ? 'bg-paper-2 hover:bg-paper-3 text-ink border border-rule'
                                      : 'bg-brand-mint hover:bg-brand-mint-hover text-brand-dark'
                                  }`}
                                >
                                  {submission?.status === 'REVISION_REQUESTED' ? (
                                    <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                                  ) : (
                                    <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                                  )}
                                  <span>
                                    {submission?.status === 'REVISION_REQUESTED'
                                      ? 'Resubmit Fixes'
                                      : submission
                                      ? 'Update Deliverable'
                                      : 'Submit Deliverable'}
                                  </span>
                                </button>
                              </div>
                            </div>
                          </div>

                          {/* Per-Project Progress Bar */}
                          <div className="bg-paper rounded-[var(--radius-control)] p-3 border border-rule space-y-2">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-semibold text-ink flex items-center gap-1.5">
                                <ListTodo className="w-3.5 h-3.5 text-brand-mint-text" aria-hidden="true" />
                                <span>Project Completion Progress</span>
                              </span>
                              <span className="font-mono font-semibold text-brand-mint-text num">
                                {milestones.length > 0
                                  ? `${progress.completed}/${progress.total} tasks (${progress.percent}%)`
                                  : `${progress.percent}%`}
                              </span>
                            </div>
                            <div
                              className="w-full h-2 bg-paper-3 rounded-full overflow-hidden"
                              role="progressbar"
                              aria-valuenow={progress.percent}
                              aria-valuemin={0}
                              aria-valuemax={100}
                              aria-label={`${subpart.title} completion progress`}
                            >
                              <div
                                className="h-full bg-brand-mint rounded-full transition-all duration-300"
                                style={{ width: `${progress.percent}%` }}
                              />
                            </div>
                          </div>

                          {/* Project Milestones Checklist (Task Management Format) */}
                          {milestones.length > 0 && (
                            <div className="bg-paper rounded-[var(--radius-control)] border border-rule overflow-hidden">
                              <div className="px-3.5 py-2.5 border-b border-rule flex items-center justify-between bg-paper-2">
                                <span className="text-xs font-semibold text-ink">
                                  Project Milestones &amp; Tasks
                                </span>
                                <span className="text-[11px] font-mono text-muted num">
                                  Synced with Simulator Lab DB
                                </span>
                              </div>
                              <ul className="divide-y divide-rule">
                                {milestones.map((ms) => {
                                  const checked = isMilestoneCompleted(ms.id);
                                  return (
                                    <li key={ms.id}>
                                      <button
                                        type="button"
                                        onClick={() => toggleMilestoneComplete(subpart.id, ms.id)}
                                        aria-pressed={checked}
                                        className="w-full px-3.5 py-2.5 flex items-start justify-between gap-3 text-left hover:bg-paper-2 transition-colors cursor-pointer"
                                      >
                                        <div className="flex items-start gap-2.5 min-w-0">
                                          {checked ? (
                                            <CheckSquare
                                              className="w-4 h-4 text-brand-mint-text shrink-0 mt-0.5"
                                              aria-hidden="true"
                                            />
                                          ) : (
                                            <Square
                                              className="w-4 h-4 text-muted shrink-0 mt-0.5"
                                              aria-hidden="true"
                                            />
                                          )}
                                          <div className="min-w-0">
                                            <div
                                              className={`text-xs font-medium leading-snug ${
                                                checked ? 'line-through text-muted' : 'text-ink'
                                              }`}
                                            >
                                              {ms.order}. {ms.title}
                                            </div>
                                            {ms.description && (
                                              <p className="text-[11px] text-muted mt-0.5 leading-snug">
                                                {ms.description}
                                              </p>
                                            )}
                                          </div>
                                        </div>
                                        <span
                                          className={`text-[11px] font-semibold px-2 py-0.5 rounded-full shrink-0 ${
                                            checked
                                              ? 'bg-brand-mint-light text-brand-mint-text'
                                              : 'bg-paper-3 text-muted'
                                          }`}
                                        >
                                          {checked ? 'Done' : 'Pending'}
                                        </span>
                                      </button>
                                    </li>
                                  );
                                })}
                              </ul>
                            </div>
                          )}

                          {/* Submission Details & Admin Feedback Box */}
                          {submission && (
                            <div className="pt-3 border-t border-rule space-y-3">
                              {/* Files & Links Submitted */}
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-xs font-mono text-muted">
                                  Submitted {submission.submittedAt}:
                                </span>

                                {submission.files.map((file, fIdx) => (
                                  <span
                                    key={fIdx}
                                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[var(--radius-control)] text-xs font-mono bg-paper-2 border border-rule text-ink-2"
                                  >
                                    <FileText className="w-3.5 h-3.5 text-brand-mint-text" aria-hidden="true" />
                                    <span>{file.name}</span>
                                    <span className="text-muted text-xs">({file.size})</span>
                                  </span>
                                ))}

                                {submission.links.map((link, lIdx) => {
                                  const safe = isSafeUrl(link);
                                  return (
                                    <a
                                      key={lIdx}
                                      href={safe ? link : '#'}
                                      target={safe ? '_blank' : undefined}
                                      rel={safe ? 'noreferrer noopener' : undefined}
                                      onClick={safe ? undefined : (e) => e.preventDefault()}
                                      title={safe ? link : 'Untrusted or invalid link blocked for security'}
                                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[var(--radius-control)] text-xs font-mono ${
                                        safe
                                          ? 'bg-info-soft border border-info/25 text-info hover:underline'
                                          : 'bg-paper-2 border border-rule text-muted cursor-not-allowed line-through'
                                      }`}
                                    >
                                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                                      <span className="max-w-xs truncate">{link}</span>
                                    </a>
                                  );
                                })}
                              </div>

                              {/* Student Notes */}
                              {submission.studentNotes && (
                                <p className="text-xs text-ink-2 italic bg-paper-2 p-2.5 rounded-[var(--radius-control)] border border-rule">
                                  &ldquo;{submission.studentNotes}&rdquo;
                                </p>
                              )}

                              {/* Admin Remark Box */}
                              {submission.adminRemarks && (
                                <div
                                  className={`p-3.5 rounded-[var(--radius-control)] border flex items-start gap-3 ${
                                    submission.status === 'REVISION_REQUESTED'
                                      ? 'bg-error-soft border-error/25 text-ink'
                                      : 'bg-success-soft border-success/25 text-ink'
                                  }`}
                                >
                                  <MessageSquare
                                    aria-hidden="true"
                                    className={`w-4 h-4 shrink-0 mt-0.5 ${
                                      submission.status === 'REVISION_REQUESTED'
                                        ? 'text-error'
                                        : 'text-success'
                                    }`}
                                  />
                                  <div className="space-y-1">
                                    <div className="flex items-center gap-2 flex-wrap">
                                      <span className="text-xs font-bold font-mono text-ink">
                                        Faculty Remark ({submission.adminEvaluatorName || 'Admin'}):
                                      </span>
                                      {submission.score && (
                                        <span className="text-xs font-bold font-mono px-2 py-0.5 rounded-[var(--radius-control)] bg-surface border border-rule text-ink num">
                                          Score: {submission.score}/100
                                        </span>
                                      )}
                                      <span className="text-xs text-muted font-mono">
                                        {submission.adminEvaluatedAt}
                                      </span>
                                    </div>
                                    <p className="text-xs text-ink-2 leading-relaxed">
                                      {submission.adminRemarks}
                                    </p>
                                  </div>
                                </div>
                              )}
                            </div>
                          )}

                          {/* Footer Deadline */}
                          <div className="flex items-center justify-between text-xs font-mono text-muted pt-2 border-t border-rule">
                            <span className="flex items-center gap-1.5">
                              <Clock className="w-3.5 h-3.5 text-muted" aria-hidden="true" />
                              Deadline: <strong className="text-ink-2">{subpart.deadline}</strong>
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* ================= SUBMISSION MODAL ================= */}
      {activeSubpartModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="learner-submission-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-brand-dark/70 animate-in fade-in duration-200"
        >
          <div className="bg-surface rounded-[var(--radius-card)] max-w-2xl w-full shadow-lg overflow-hidden flex flex-col max-h-[92vh]">
            {/* Header */}
            <div className="px-6 py-5 border-b border-rule flex items-center justify-between bg-paper-2">
              <div>
                <span className="px-2.5 py-0.5 rounded-[var(--radius-control)] text-xs font-mono font-semibold bg-brand-mint-light text-brand-mint-text">
                  Part {activeSubpartModal.subpart.subpartCode}
                </span>
                <h3 id="learner-submission-modal-title" className="text-base font-bold text-ink mt-1">
                  {activeSubpartModal.subpart.title}
                </h3>
                <p className="text-xs text-ink-2">
                  Module {activeSubpartModal.module.moduleNumber}: {activeSubpartModal.module.title}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close submission modal"
                onClick={() => setActiveSubpartModal(null)}
                className="p-1.5 rounded-[var(--radius-control)] text-muted hover:text-ink hover:bg-surface"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            {/* Modal Body */}
            <form onSubmit={handleSubmitDeliverable} className="p-6 overflow-y-auto space-y-5 flex-1">
              {/* Guidelines Box */}
              <div className="p-3.5 rounded-[var(--radius-control)] bg-paper-2 border border-rule text-xs space-y-1.5">
                <span className="font-semibold text-ink">Rubric &amp; Submission Instructions:</span>
                <ul className="list-disc list-inside space-y-1 text-ink-2 text-xs">
                  {activeSubpartModal.subpart.guidelines.map((g, idx) => (
                    <li key={idx}>{g}</li>
                  ))}
                </ul>
              </div>

              {/* 1. File Upload Dropzone */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-ink-2">
                  Upload Deliverables (PDF, DOC, PPT, Images)
                </label>

                <div className="relative border-2 border-dashed border-rule-2 hover:border-brand-mint rounded-[var(--radius-card)] p-5 text-center transition-colors bg-surface group cursor-pointer">
                  <input
                    type="file"
                    multiple
                    aria-label="Upload deliverables"
                    accept=".pdf,.doc,.docx,.ppt,.pptx,.png,.jpg,.jpeg,.svg,.webp"
                    onChange={handleFileUpload}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                  <div className="flex flex-col items-center">
                    <Upload className="w-6 h-6 text-muted group-hover:text-brand-mint-text mb-1.5 transition-colors" aria-hidden="true" />
                    <p className="text-xs font-medium text-ink-2">
                      Click or drag &amp; drop files here to upload
                    </p>
                    <p className="text-xs text-muted mt-0.5">
                      Accepted: PDF, Word (DOC/DOCX), PowerPoint (PPT/PPTX), PNG/JPG
                    </p>
                  </div>
                </div>

                {/* Uploaded Files Pills */}
                {uploadedFiles.length > 0 && (
                  <div className="space-y-1.5 pt-1">
                    <span className="text-xs font-mono text-muted">Attached Files:</span>
                    <div className="flex flex-wrap gap-2">
                      {uploadedFiles.map((file, idx) => (
                        <div
                          key={idx}
                          className="flex items-center gap-2 px-3 py-1.5 rounded-[var(--radius-control)] bg-brand-mint-light border border-brand-mint/25 text-xs font-mono text-ink"
                        >
                          <FileText className="w-3.5 h-3.5 text-brand-mint-text" aria-hidden="true" />
                          <span className="font-medium max-w-xs truncate">{file.name}</span>
                          <span className="text-xs text-muted">({file.size})</span>
                          <button
                            type="button"
                            aria-label={`Remove file ${file.name}`}
                            onClick={() => handleRemoveFile(idx)}
                            className="text-muted hover:text-error ml-1"
                          >
                            <X className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* 2. External Links (Loom, GitHub, Google Drive, Live App) */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-ink-2">
                  External Links (Loom Walkthrough, GitHub Repo, n8n Live URL)
                </label>
                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <LinkIcon className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                    <input
                      type="text"
                      placeholder="https://loom.com/share/... or https://github.com/..."
                      value={linkInput}
                      onChange={(e) => setLinkInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddLink();
                        }
                      }}
                      className="field-input w-full text-xs pl-9 pr-3 py-2.5 rounded-[var(--radius-control)]"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleAddLink}
                    className="px-3.5 py-2.5 rounded-[var(--radius-control)] text-xs font-semibold bg-paper-2 hover:bg-paper-3 text-ink border border-rule transition-colors"
                  >
                    Add Link
                  </button>
                </div>

                {/* Added Links List */}
                {linksList.length > 0 && (
                  <div className="space-y-1.5 pt-1">
                    <span className="text-xs font-mono text-muted">Attached Links:</span>
                    <div className="space-y-1">
                      {linksList.map((link, idx) => (
                        <div
                          key={idx}
                          className="flex items-center justify-between p-2 rounded-[var(--radius-control)] bg-info-soft border border-info/25 text-xs font-mono text-info"
                        >
                          <span className="truncate max-w-md">{link}</span>
                          <button
                            type="button"
                            aria-label={`Remove link ${link}`}
                            onClick={() => handleRemoveLink(idx)}
                            className="text-muted hover:text-error ml-2"
                          >
                            <X className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* 3. Optional Student Notes to Faculty */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-ink-2">
                  Student Notes for Evaluator (Optional)
                </label>
                <textarea
                  rows={2}
                  placeholder="Provide context on your implementation, testing methodology, or questions for feedback..."
                  value={studentNotes}
                  onChange={(e) => setStudentNotes(e.target.value)}
                  className="field-input w-full text-xs p-3 rounded-[var(--radius-control)] resize-none"
                />
              </div>

              {/* Submit Buttons */}
              <div className="pt-4 border-t border-rule flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setActiveSubpartModal(null)}
                  className="px-4 py-2.5 rounded-[var(--radius-control)] text-xs font-semibold text-ink-2 hover:bg-paper-2"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-6 py-2.5 rounded-[var(--radius-control)] text-xs font-bold text-brand-dark bg-brand-mint hover:bg-brand-mint-hover transition-colors flex items-center gap-2"
                >
                  <Send className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{isSubmitting ? 'Submitting…' : 'Submit Deliverable'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
