'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { useProjectSubmissions } from '@/context/ProjectSubmissionsContext';
import { ProjectSubpart, SubmittedFile } from '@/types';
import {
  FileText,
  Upload,
  Link as LinkIcon,
  CheckCircle2,
  Clock,
  AlertCircle,
  ExternalLink,
  X,
  RefreshCw,
  Send,
  FlaskConical,
  CheckSquare,
  Square,
  ListTodo,
  Sparkles,
} from 'lucide-react';
import { isSafeUrl } from '@/lib/videoUtils';
import { resolveLocalFriendlyLabUrl } from '@/lib/supabase/client';

export const ProjectSubmissionsLearnerView: React.FC = () => {
  const { user } = useAuth();
  const {
    projects,
    getStudentProjectSubmission,
    submitProject,
    toggleMilestoneComplete,
    isMilestoneCompleted,
    getProjectProgress,
  } = useProjectSubmissions();

  const studentEmail = user?.email || '';
  const studentName = user?.name || 'Learner';

  const [activeProjectModal, setActiveProjectModal] = useState<ProjectSubpart | null>(null);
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

  const handleOpenProjectModal = (project: ProjectSubpart) => {
    const existing = getStudentProjectSubmission(studentEmail, project.id);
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
    setActiveProjectModal(project);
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

  const handleSubmitProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProjectModal || isSubmitting) return;

    if (uploadedFiles.length === 0 && linksList.length === 0) {
      alert('Please upload at least one document/file or provide a live project link.');
      return;
    }

    try {
      setIsSubmitting(true);
      await submitProject({
        subpartId: activeProjectModal.id,
        studentId: user?.id || '',
        studentName,
        studentEmail,
        files: uploadedFiles,
        links: linksList,
        studentNotes,
      });

      showToast(`Project "${activeProjectModal.title}" saved successfully!`);
      setActiveProjectModal(null);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to submit project.';
      alert(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const myCompletedCount = projects.filter((p) => {
    const entry = getStudentProjectSubmission(studentEmail, p.id);
    return (
      entry &&
      (entry.status === 'APPROVED' || entry.status === 'COMPLETED' || entry.status === 'EXCELLENT')
    );
  }).length;
  const progressPercent =
    projects.length > 0 ? Math.round((myCompletedCount / projects.length) * 100) : 0;

  return (
    <div className="space-y-6">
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

      {/* Projects Overview Strip */}
      <div className="forest-nano text-brand-dark-ink rounded-[var(--radius-card)] p-6 sm:p-8 border border-brand-dark-border border-l-4 border-l-brand-mint">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="px-2.5 py-0.5 rounded-[var(--radius-control)] text-xs font-semibold bg-brand-mint text-brand-dark">
                Guided Projects
              </span>
              <span className="text-xs text-brand-dark-ink/70 font-mono">
                Simulator Labs &amp; Milestones
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-brand-dark-ink">
              AI-Native Project Workspace
            </h2>
            <p className="text-xs sm:text-sm text-brand-dark-ink/75 leading-relaxed">
              Complete each project&apos;s simulator lab, check off your milestone tasks, and share your project links or files for review.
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

          <div className="frosted-glass-dark rounded-[var(--radius-card)] p-4 sm:p-5 flex items-center gap-4 shrink-0">
            <div className="w-14 h-14 rounded-[var(--radius-control)] bg-brand-mint/15 border border-brand-mint/30 flex items-center justify-center font-mono font-bold text-xl text-brand-mint num">
              {progressPercent}%
            </div>
            <div>
              <div className="text-xs text-brand-dark-ink/75 font-medium">Projects Done</div>
              <div className="text-sm font-bold text-brand-dark-ink mt-0.5 num">
                {myCompletedCount} of {projects.length} Projects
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

      {/* Flat Projects List */}
      {projects.length === 0 ? (
        <div className="bg-surface rounded-[var(--radius-card)] border border-rule p-12 text-center space-y-2">
          <p className="text-sm font-semibold text-ink">No projects assigned yet.</p>
          <p className="text-xs text-muted">
            Check back once faculty publishes a project or simulator lab.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {projects.map((project) => {
            const entry = getStudentProjectSubmission(studentEmail, project.id);
            const progress = getProjectProgress(project, studentEmail);
            const milestones = project.milestones || [];
            const resolvedLabUrl =
              project.labUrl && isSafeUrl(project.labUrl)
                ? resolveLocalFriendlyLabUrl(project.labUrl)
                : null;
            const safeLabUrl =
              resolvedLabUrl && isSafeUrl(resolvedLabUrl) ? resolvedLabUrl : null;

            return (
              <div
                key={project.id}
                className="bg-surface rounded-[var(--radius-card)] p-4 sm:p-5 border border-rule hover:border-rule-2 transition-colors space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1 flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-xs font-bold text-ink bg-paper-2 px-2 py-0.5 rounded-[var(--radius-control)] border border-rule num">
                        {project.subpartCode}
                      </span>
                      {safeLabUrl && (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-[var(--radius-control)] bg-brand-mint-light text-brand-mint-text">
                          <FlaskConical className="w-3 h-3" aria-hidden="true" />
                          Simulator Lab
                        </span>
                      )}
                      <span className="text-xs text-muted font-mono num">
                        Max: {project.maxPoints} pts
                      </span>
                      <div className="flex items-center gap-1 flex-wrap">
                        {project.allowedFormats.map((fmt) => (
                          <span
                            key={fmt}
                            className="text-xs font-mono px-1.5 py-0.5 rounded-[var(--radius-control)] bg-paper-2 text-ink-2 border border-rule"
                          >
                            {fmt}
                          </span>
                        ))}
                      </div>
                    </div>

                    <h4 className="text-sm font-bold text-ink">{project.title}</h4>
                    <p className="text-xs text-ink-2 leading-relaxed">{project.description}</p>
                  </div>

                  {/* Status Pill & Action Buttons */}
                  <div className="flex flex-col items-start sm:items-end gap-2 shrink-0">
                    {entry ? (
                      entry.status === 'COMPLETED' ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-semibold bg-success-soft text-success num">
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          Completed{entry.score ? ` (${entry.score}/100)` : ''}
                        </span>
                      ) : entry.status === 'APPROVED' || entry.status === 'EXCELLENT' ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-semibold bg-brand-mint-light text-brand-mint-text num">
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          Approved{entry.score ? ` (${entry.score}/100)` : ''}
                        </span>
                      ) : entry.status === 'REVISION_REQUESTED' ? (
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
                        {progress.percent === 100 ? 'Ready for Review' : 'In Progress'}
                      </span>
                    )}

                    <div className="flex items-center gap-2 flex-wrap">
                      {safeLabUrl && (
                        <a
                          href={safeLabUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-[var(--radius-control)] text-xs font-bold whitespace-nowrap bg-brand-dark text-brand-mint hover:bg-brand-dark-soft transition-colors"
                        >
                          <FlaskConical className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Start Lab</span>
                          <ExternalLink className="w-3 h-3" aria-hidden="true" />
                        </a>
                      )}

                      <button
                        type="button"
                        onClick={() => handleOpenProjectModal(project)}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-[var(--radius-control)] text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                          entry && entry.status === 'REVISION_REQUESTED'
                            ? 'bg-error hover:opacity-90 text-surface'
                            : entry
                            ? 'bg-paper-2 hover:bg-paper-3 text-ink border border-rule'
                            : 'bg-brand-mint hover:bg-brand-mint-hover text-brand-dark'
                        }`}
                      >
                        {entry?.status === 'REVISION_REQUESTED' ? (
                          <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                        ) : (
                          <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                        <span>
                          {entry?.status === 'REVISION_REQUESTED'
                            ? 'Resubmit Fixes'
                            : entry
                            ? 'Update Project'
                            : 'Submit Project'}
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
                      Project Progress
                    </span>
                    <span className="font-mono font-bold text-brand-mint-text num">
                      {progress.percent}%
                      {progress.total > 0 ? ` (${progress.completed}/${progress.total})` : ''}
                    </span>
                  </div>
                  <div className="w-full h-2 bg-paper-3 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-brand-mint rounded-full transition-all duration-300"
                      style={{ width: `${progress.percent}%` }}
                    />
                  </div>
                </div>

                {/* Milestone Task Checklist */}
                {milestones.length > 0 && (
                  <div className="space-y-2">
                    <div className="text-xs font-semibold text-ink-2">Milestones &amp; Tasks</div>
                    <ul className="space-y-1.5">
                      {milestones.map((ms) => {
                        const checked = isMilestoneCompleted(ms.id);
                        return (
                          <li key={ms.id}>
                            <button
                              type="button"
                              onClick={() => toggleMilestoneComplete(project.id, ms.id)}
                              className={`w-full text-left flex items-start justify-between gap-3 p-2.5 rounded-[var(--radius-control)] border transition-colors cursor-pointer ${
                                checked
                                  ? 'bg-brand-mint-light/50 border-brand-mint/30'
                                  : 'bg-paper border-rule hover:border-rule-2'
                              }`}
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

                {/* Evaluation Feedback Box */}
                {entry?.adminRemarks && (
                  <div className="pt-3 border-t border-rule">
                    <div className="p-3.5 rounded-[var(--radius-control)] bg-paper-2 border border-rule space-y-1">
                      <div className="flex items-center flex-wrap gap-2">
                        <span className="text-xs font-bold font-mono text-ink">
                          Faculty Remark ({entry.adminEvaluatorName || 'Admin'}):
                        </span>
                        {entry.score && (
                          <span className="text-xs font-bold font-mono px-2 py-0.5 rounded-[var(--radius-control)] bg-surface border border-rule text-ink num">
                            Score: {entry.score}/100
                          </span>
                        )}
                        <span className="text-xs text-muted font-mono">
                          {entry.adminEvaluatedAt}
                        </span>
                      </div>
                      <p className="text-xs text-ink-2 leading-relaxed">{entry.adminRemarks}</p>
                    </div>
                  </div>
                )}

                {/* Footer Deadline */}
                <div className="flex items-center justify-between text-xs font-mono text-muted pt-2 border-t border-rule">
                  <span className="flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-muted" aria-hidden="true" />
                    Deadline: <strong className="text-ink-2">{project.deadline}</strong>
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ================= PROJECT MODAL ================= */}
      {activeProjectModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="learner-project-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-brand-dark/70 animate-in fade-in duration-200"
        >
          <div className="bg-surface rounded-[var(--radius-card)] max-w-2xl w-full shadow-lg overflow-hidden flex flex-col max-h-[92vh]">
            <div className="px-6 py-5 border-b border-rule flex items-center justify-between bg-paper-2">
              <div>
                <span className="px-2.5 py-0.5 rounded-[var(--radius-control)] text-xs font-mono font-semibold bg-brand-mint-light text-brand-mint-text">
                  {activeProjectModal.subpartCode}
                </span>
                <h3 id="learner-project-modal-title" className="text-base font-bold text-ink mt-1">
                  {activeProjectModal.title}
                </h3>
              </div>
              <button
                type="button"
                aria-label="Close project modal"
                onClick={() => setActiveProjectModal(null)}
                className="p-1.5 rounded-[var(--radius-control)] text-muted hover:text-ink hover:bg-surface"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleSubmitProject} className="p-6 overflow-y-auto space-y-5 flex-1">
              {activeProjectModal.guidelines.length > 0 && (
                <div className="p-3.5 rounded-[var(--radius-control)] bg-paper-2 border border-rule text-xs space-y-1.5">
                  <span className="font-semibold text-ink">Rubric &amp; Project Instructions:</span>
                  <ul className="list-disc list-inside space-y-1 text-ink-2 text-xs">
                    {activeProjectModal.guidelines.map((g, idx) => (
                      <li key={idx}>{g}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="space-y-2">
                <label className="block text-xs font-semibold text-ink-2">
                  Upload Project Files (PDF, DOC, PPT, Images)
                </label>

                <div className="relative border-2 border-dashed border-rule-2 hover:border-brand-mint rounded-[var(--radius-card)] p-5 text-center transition-colors bg-surface group cursor-pointer">
                  <input
                    type="file"
                    multiple
                    aria-label="Upload project files"
                    accept=".pdf,.doc,.docx,.ppt,.pptx,.png,.jpg,.jpeg,.svg,.webp"
                    onChange={handleFileUpload}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                  <div className="flex flex-col items-center">
                    <Upload
                      className="w-6 h-6 text-muted group-hover:text-brand-mint-text mb-1.5 transition-colors"
                      aria-hidden="true"
                    />
                    <p className="text-xs font-medium text-ink-2">
                      Click or drag &amp; drop files here to upload
                    </p>
                    <p className="text-xs text-muted mt-0.5">
                      Accepted: PDF, Word (DOC/DOCX), PowerPoint (PPT/PPTX), PNG/JPG
                    </p>
                  </div>
                </div>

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

              <div className="space-y-2">
                <label className="block text-xs font-semibold text-ink-2">
                  External Links (Loom Walkthrough, GitHub Repo, Live URL)
                </label>
                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <LinkIcon
                      className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2"
                      aria-hidden="true"
                    />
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

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-ink-2">
                  Notes for Evaluator (Optional)
                </label>
                <textarea
                  rows={2}
                  placeholder="Provide context on your project or questions for feedback..."
                  value={studentNotes}
                  onChange={(e) => setStudentNotes(e.target.value)}
                  className="field-input w-full text-xs p-3 rounded-[var(--radius-control)] resize-none"
                />
              </div>

              <div className="pt-4 border-t border-rule flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setActiveProjectModal(null)}
                  className="px-4 py-2.5 rounded-[var(--radius-control)] text-xs font-semibold text-ink-2 hover:bg-paper-2"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-6 py-2.5 rounded-[var(--radius-control)] text-xs font-bold text-brand-dark bg-brand-mint hover:bg-brand-mint-hover transition-colors flex items-center gap-2 disabled:opacity-60"
                >
                  <Send className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{isSubmitting ? 'Saving…' : 'Submit Project'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
