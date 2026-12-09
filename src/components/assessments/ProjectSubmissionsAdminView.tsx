'use client';

import React, { useState } from 'react';
import { useProjectSubmissions } from '@/context/ProjectSubmissionsContext';
import {
  ProjectModule,
  ProjectSubpart,
  StudentProjectSubmission,
  SubmissionReviewStatus,
  SubmissionFileType,
} from '@/types';
import {
  FolderKanban,
  FileCheck,
  Plus,
  Users,
  Clock,
  CheckCircle2,
  AlertCircle,
  Award,
  MessageSquare,
  Search,
  Filter,
  ExternalLink,
  FileText,
  Trash2,
  Calendar,
  Layers,
  X,
  Send,
  Edit2,
  ChevronRight,
} from 'lucide-react';
import { isSafeUrl } from '@/lib/videoUtils';

export const ProjectSubmissionsAdminView: React.FC = () => {
  const {
    modules,
    submissions,
    stats,
    adminAddModule,
    adminAddSubpart,
    adminDeleteSubpart,
    adminUpdateDeadline,
    adminGiveRemark,
  } = useProjectSubmissions();

  // Filter & Search states
  const [activeTab, setActiveTab] = useState<'submissions' | 'curriculum'>('submissions');
  const [statusFilter, setStatusFilter] = useState<'ALL' | SubmissionReviewStatus>('ALL');
  const [selectedModuleFilter, setSelectedModuleFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Modals state
  const [evaluatingSubmission, setEvaluatingSubmission] =
    useState<StudentProjectSubmission | null>(null);
  const [isAddModuleModalOpen, setIsAddModuleModalOpen] = useState(false);
  const [isAddSubpartModalOpen, setIsAddSubpartModalOpen] = useState(false);
  const [editingDeadlineSubpart, setEditingDeadlineSubpart] = useState<ProjectSubpart | null>(
    null
  );
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // New Module Form State
  const [newModTitle, setNewModTitle] = useState('');
  const [newModSubtitle, setNewModSubtitle] = useState('');
  const [newModWeeks, setNewModWeeks] = useState('Weeks 13–16');
  const [newModChallenge, setNewModChallenge] = useState('');
  const [newModBuild, setNewModBuild] = useState('');

  // New Subpart Form State
  const [selectedModuleForSubpart, setSelectedModuleForSubpart] = useState<string>(
    modules[0]?.id || 'mod_1'
  );
  const [newSubTitle, setNewSubTitle] = useState('');
  const [newSubDescription, setNewSubDescription] = useState('');
  const [newSubDeadline, setNewSubDeadline] = useState('Nov 15, 2026 • 11:59 PM');
  const [newSubFormats, setNewSubFormats] = useState<SubmissionFileType[]>([
    'pdf',
    'doc',
    'link',
  ]);
  const [newSubGuidelines, setNewSubGuidelines] = useState('');

  // Evaluating Form State
  const [evalRemarks, setEvalRemarks] = useState('');
  const [evalStatus, setEvalStatus] = useState<SubmissionReviewStatus>('APPROVED');
  const [evalScore, setEvalScore] = useState<number>(95);

  // Deadline Edit State
  const [newDeadlineVal, setNewDeadlineVal] = useState('');

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  // Open evaluation modal
  const handleOpenEvaluate = (subm: StudentProjectSubmission) => {
    setEvaluatingSubmission(subm);
    setEvalRemarks(subm.adminRemarks || '');
    setEvalStatus(subm.status === 'PENDING_REVIEW' ? 'APPROVED' : subm.status);
    setEvalScore(subm.score || 90);
  };

  // Submit evaluation remark
  const handleSaveEvaluation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!evaluatingSubmission) return;

    adminGiveRemark({
      submissionId: evaluatingSubmission.id,
      remarks: evalRemarks.trim(),
      status: evalStatus,
      score: Number(evalScore),
      evaluatorName: 'Admin Faculty',
    });

    showToast(`Remark saved for ${evaluatingSubmission.studentName}!`);
    setEvaluatingSubmission(null);
  };

  // Create Module
  const handleCreateModule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newModTitle.trim()) return;

    adminAddModule({
      title: newModTitle.trim(),
      subtitle: newModSubtitle.trim(),
      weeks: newModWeeks.trim(),
      miniChallenge: newModChallenge.trim(),
      deliverableBuild: newModBuild.trim(),
    });

    setNewModTitle('');
    setNewModSubtitle('');
    setNewModChallenge('');
    setNewModBuild('');
    setIsAddModuleModalOpen(false);
    showToast('New project module created successfully!');
  };

  // Create Subpart
  const handleCreateSubpart = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubTitle.trim()) return;

    const guidelinesArray = newSubGuidelines
      .split('\n')
      .map((g) => g.trim())
      .filter((g) => g.length > 0);

    adminAddSubpart({
      moduleId: selectedModuleForSubpart,
      title: newSubTitle.trim(),
      description: newSubDescription.trim(),
      deadline: newSubDeadline.trim(),
      allowedFormats: newSubFormats,
      maxPoints: 100,
      guidelines: guidelinesArray,
    });

    setNewSubTitle('');
    setNewSubDescription('');
    setNewSubGuidelines('');
    setIsAddSubpartModalOpen(false);
    showToast('New submission subpart added to module!');
  };

  // Update Deadline
  const handleSaveDeadline = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDeadlineSubpart || !newDeadlineVal.trim()) return;

    adminUpdateDeadline(editingDeadlineSubpart.id, newDeadlineVal.trim());
    showToast(`Deadline updated for ${editingDeadlineSubpart.title}!`);
    setEditingDeadlineSubpart(null);
  };

  // Filter Submissions
  const filteredSubmissions = submissions.filter((subm) => {
    const matchesStatus = statusFilter === 'ALL' || subm.status === statusFilter;
    const matchesModule =
      selectedModuleFilter === 'ALL' || subm.moduleId === selectedModuleFilter;
    const matchesSearch =
      subm.studentName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      subm.studentEmail.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesStatus && matchesModule && matchesSearch;
  });

  return (
    <div className="space-y-6">
      {/* Toast Feedback */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 right-6 z-[60] frosted-glass-dark text-brand-dark-ink px-4 py-3 rounded-[var(--radius-card)] shadow-lg flex items-center gap-3 animate-in slide-in-from-bottom-5 duration-300"
        >
          <div className="w-6 h-6 rounded-full bg-brand-mint/20 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-4 h-4 text-brand-mint" aria-hidden="true" />
          </div>
          <span className="text-xs font-medium">{toastMessage}</span>
        </div>
      )}

      {/* Admin Top Action Header */}
      <div className="forest-nano rounded-[var(--radius-card)] p-6 border border-brand-dark-border text-brand-dark-ink flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="px-2.5 py-0.5 rounded-[var(--radius-control)] text-xs font-semibold bg-brand-mint text-brand-dark">
            Faculty Review &amp; Curriculum Desk
          </span>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-brand-dark-ink mt-1.5">
            Project Submissions &amp; Assessment Management
          </h2>
          <p className="text-xs text-brand-dark-ink/75 mt-0.5">
            Review student deliverables, provide qualitative feedback remarks, and configure submission subparts.
          </p>
        </div>

        {/* Global Action CTAs */}
        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={() => setIsAddSubpartModalOpen(true)}
            id="admin-add-subpart-btn"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-[var(--radius-control)] text-xs font-bold text-brand-dark bg-brand-mint hover:bg-brand-mint-hover transition-colors"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Add Submission Subpart</span>
          </button>

          <button
            type="button"
            onClick={() => setIsAddModuleModalOpen(true)}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-[var(--radius-control)] text-xs font-semibold text-brand-dark-ink frosted-glass-dark hover:border-brand-mint/45 transition-colors"
          >
            <FolderKanban className="w-4 h-4 text-brand-mint" aria-hidden="true" />
            <span>New Module</span>
          </button>
        </div>
      </div>

      {/* Unified 4-Column Hairline KPI Ledger */}
      <div className="grid grid-cols-2 lg:grid-cols-4 bg-surface rounded-[var(--radius-card)] border border-rule divide-y lg:divide-y-0 lg:divide-x divide-rule overflow-hidden">
        <div className="p-5">
          <div className="flex items-center justify-between text-ink-2 text-xs">
            <span>Total Subparts</span>
            <Layers className="w-4 h-4 text-muted" aria-hidden="true" />
          </div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono text-ink num">{stats.totalSubparts}</span>
            <span className="text-xs text-muted">across 3 modules</span>
          </div>
        </div>

        <div className="p-5">
          <div className="flex items-center justify-between text-ink-2 text-xs">
            <span>Total Submissions</span>
            <Users className="w-4 h-4 text-muted" aria-hidden="true" />
          </div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono text-ink num">
              {stats.totalSubmissions}
            </span>
            <span className="text-xs text-brand-mint-text font-medium">all learners</span>
          </div>
        </div>

        <div className="p-5">
          <div className="flex items-center justify-between text-warning text-xs">
            <span>Awaiting Review</span>
            <Clock className="w-4 h-4 text-warning" aria-hidden="true" />
          </div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono text-warning num">{stats.pendingReview}</span>
            <span className="text-xs text-warning font-medium">action required</span>
          </div>
        </div>

        <div className="p-5">
          <div className="flex items-center justify-between text-brand-mint-text text-xs">
            <span>Approved / Excellent</span>
            <Award className="w-4 h-4 text-brand-mint-text" aria-hidden="true" />
          </div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono text-brand-mint-text num">
              {stats.approvedCount}
            </span>
            <span className="text-xs text-muted">graded</span>
          </div>
        </div>
      </div>

      {/* Main Tab Switcher */}
      <div className="flex items-center justify-between border-b border-rule pb-2">
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setActiveTab('submissions')}
            className={`px-4 py-2 rounded-[var(--radius-control)] text-xs font-bold whitespace-nowrap transition-colors ${
              activeTab === 'submissions'
                ? 'bg-brand-dark text-brand-dark-ink'
                : 'text-ink-2 hover:text-ink bg-surface border border-rule'
            }`}
          >
            Submissions ({submissions.length})
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('curriculum')}
            className={`px-4 py-2 rounded-[var(--radius-control)] text-xs font-bold whitespace-nowrap transition-colors ${
              activeTab === 'curriculum'
                ? 'bg-brand-dark text-brand-dark-ink'
                : 'text-ink-2 hover:text-ink bg-surface border border-rule'
            }`}
          >
            Curriculum Setup ({modules.length})
          </button>
        </div>
      </div>

      {/* ================= TAB 1: SUBMISSIONS AUDIT & REMARKS DESK ================= */}
      {activeTab === 'submissions' && (
        <div className="space-y-4">
          {/* Filter Bar */}
          <div className="p-4 bg-surface rounded-[var(--radius-card)] border border-rule flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-muted font-mono mr-1">Status:</span>
              {(['ALL', 'PENDING_REVIEW', 'APPROVED', 'REVISION_REQUESTED'] as const).map(
                (status) => (
                  <button
                    type="button"
                    key={status}
                    onClick={() => setStatusFilter(status)}
                    className={`px-3 py-1.5 rounded-[var(--radius-control)] text-xs font-medium transition-colors ${
                      statusFilter === status
                        ? 'bg-brand-dark text-brand-dark-ink font-bold'
                        : 'bg-paper-2 text-ink-2 hover:bg-paper-3 border border-rule'
                    }`}
                  >
                    {status === 'ALL'
                      ? 'All'
                      : status === 'PENDING_REVIEW'
                      ? 'Pending Review'
                      : status === 'APPROVED'
                      ? 'Approved'
                      : 'Revision Needed'}
                  </button>
                )
              )}
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <select
                aria-label="Filter by module"
                value={selectedModuleFilter}
                onChange={(e) => setSelectedModuleFilter(e.target.value)}
                className="field-input text-xs px-3 py-2 rounded-[var(--radius-control)] bg-surface"
              >
                <option value="ALL">All Modules</option>
                {modules.map((m) => (
                  <option key={m.id} value={m.id}>
                    Module {m.moduleNumber}: {m.title}
                  </option>
                ))}
              </select>

              <div className="relative w-48 sm:w-60">
                <Search className="w-3.5 h-3.5 text-muted absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                <input
                  type="text"
                  aria-label="Search student submissions"
                  placeholder="Search student..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="field-input w-full text-xs pl-8 pr-3 py-2 rounded-[var(--radius-control)]"
                />
              </div>
            </div>
          </div>

          {/* Submissions Table */}
          <div className="bg-surface rounded-[var(--radius-card)] border border-rule overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-rule bg-paper-2 text-muted font-mono text-xs">
                    <th className="py-3.5 px-6 font-medium">Student</th>
                    <th className="py-3.5 px-6 font-medium">Module &amp; Subpart</th>
                    <th className="py-3.5 px-6 font-medium">Submitted Files &amp; Links</th>
                    <th className="py-3.5 px-6 font-medium">Status</th>
                    <th className="py-3.5 px-6 font-medium">Score</th>
                    <th className="py-3.5 px-6 font-medium text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-rule">
                  {filteredSubmissions.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-muted text-xs">
                        No submissions found matching this filter.
                      </td>
                    </tr>
                  ) : (
                    filteredSubmissions.map((subm) => {
                      const mod = modules.find((m) => m.id === subm.moduleId);
                      const sub = mod?.subparts.find((s) => s.id === subm.subpartId);

                      return (
                        <tr key={subm.id} className="hover:bg-paper-2 transition-colors">
                          {/* Student */}
                          <td className="py-4 px-6">
                            <div className="font-bold text-ink">{subm.studentName}</div>
                            <div className="text-xs text-ink-2">{subm.studentEmail}</div>
                            <div className="text-xs text-muted font-mono mt-0.5">
                              {subm.submittedAt}
                            </div>
                          </td>

                          {/* Module & Subpart */}
                          <td className="py-4 px-6">
                            <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-[var(--radius-control)] bg-paper-2 border border-rule text-ink num">
                              Part {sub?.subpartCode || '1.1'}
                            </span>
                            <div className="font-medium text-ink mt-1 max-w-xs truncate">
                              {sub?.title}
                            </div>
                            <div className="text-xs text-muted">
                              Module {mod?.moduleNumber}: {mod?.title}
                            </div>
                          </td>

                          {/* Files & Links */}
                          <td className="py-4 px-6">
                            <div className="flex flex-col gap-1 max-w-xs">
                              {subm.files.map((f, i) => (
                                <span
                                  key={i}
                                  className="inline-flex items-center gap-1.5 text-xs font-mono text-ink-2 truncate"
                                >
                                  <FileText className="w-3.5 h-3.5 text-brand-mint-text shrink-0" aria-hidden="true" />
                                  <span className="truncate">{f.name}</span>
                                </span>
                              ))}

                              {subm.links.map((l, i) => {
                                const safe = isSafeUrl(l);
                                return (
                                  <a
                                    key={i}
                                    href={safe ? l : '#'}
                                    target={safe ? '_blank' : undefined}
                                    rel="noopener noreferrer"
                                    onClick={safe ? undefined : (e) => e.preventDefault()}
                                    className={`inline-flex items-center gap-1 text-xs font-mono truncate ${
                                      safe ? 'text-info hover:underline' : 'text-muted cursor-not-allowed'
                                    }`}
                                    title={safe ? l : 'Untrusted or unsafe link scheme blocked'}
                                  >
                                    <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                    <span className="truncate">{l}</span>
                                  </a>
                                );
                              })}

                              {subm.studentNotes && (
                                <p className="text-xs text-muted italic line-clamp-1 mt-0.5">
                                  Note: &ldquo;{subm.studentNotes}&rdquo;
                                </p>
                              )}
                            </div>
                          </td>

                          {/* Status */}
                          <td className="py-4 px-6">
                            {subm.status === 'EXCELLENT' ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-mono font-semibold bg-success-soft text-success">
                                <Award className="w-3 h-3" aria-hidden="true" />
                                Excellent
                              </span>
                            ) : subm.status === 'APPROVED' ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-mono font-semibold bg-success-soft text-success">
                                <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                                Approved
                              </span>
                            ) : subm.status === 'REVISION_REQUESTED' ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-mono font-semibold bg-error-soft text-error">
                                <AlertCircle className="w-3 h-3" aria-hidden="true" />
                                Revision Req.
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-mono font-semibold bg-warning-soft text-warning">
                                <Clock className="w-3 h-3" aria-hidden="true" />
                                Pending Review
                              </span>
                            )}
                          </td>

                          {/* Score */}
                          <td className="py-4 px-6 font-mono font-bold text-ink num">
                            {subm.score ? `${subm.score}/100` : '-'}
                          </td>

                          {/* Action Button */}
                          <td className="py-4 px-6 text-right">
                            <button
                              type="button"
                              onClick={() => handleOpenEvaluate(subm)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[var(--radius-control)] text-xs font-bold bg-brand-dark hover:bg-brand-dark-soft text-brand-dark-ink transition-colors"
                            >
                              <MessageSquare className="w-3.5 h-3.5 text-brand-mint" aria-hidden="true" />
                              <span>{subm.adminRemarks ? 'Edit Remark' : 'Give Remark'}</span>
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ================= TAB 2: CURRICULUM SETUP (MODULES & SUBPARTS) ================= */}
      {activeTab === 'curriculum' && (
        <div className="space-y-6">
          {modules.map((module) => (
            <div
              key={module.id}
              className="bg-surface rounded-[var(--radius-card)] border border-rule overflow-hidden"
            >
              <div className="p-6 border-b border-rule flex flex-col md:flex-row md:items-center justify-between gap-4 bg-paper-2">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-xs font-semibold text-brand-mint-text bg-brand-mint-light px-2.5 py-0.5 rounded-[var(--radius-control)]">
                      Module {module.moduleNumber} ({module.weeks})
                    </span>
                    <span className="text-xs text-muted font-mono">{module.certificationName}</span>
                  </div>
                  <h3 className="text-base font-bold text-ink">{module.title}</h3>
                  <p className="text-xs text-ink-2">{module.subtitle}</p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setSelectedModuleForSubpart(module.id);
                    setIsAddSubpartModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[var(--radius-control)] text-xs font-bold text-ink bg-surface border border-rule hover:bg-paper-3 transition-colors shrink-0"
                >
                  <Plus className="w-3.5 h-3.5 text-brand-mint-text" aria-hidden="true" />
                  <span>Add Subpart</span>
                </button>
              </div>

              {/* Subparts Table */}
              <div className="divide-y divide-rule">
                {module.subparts.map((subpart) => (
                  <div
                    key={subpart.id}
                    className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-paper-2 transition-colors"
                  >
                    <div className="space-y-1 max-w-xl">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold bg-paper-2 border border-rule px-2 py-0.5 rounded-[var(--radius-control)] text-ink num">
                          Part {subpart.subpartCode}
                        </span>
                        <h4 className="text-xs sm:text-sm font-bold text-ink">
                          {subpart.title}
                        </h4>
                      </div>
                      <p className="text-xs text-ink-2">{subpart.description}</p>
                      <div className="flex items-center gap-1.5 pt-1 flex-wrap">
                        <span className="text-xs text-muted font-mono">Accepted:</span>
                        {subpart.allowedFormats.map((fmt) => (
                          <span
                            key={fmt}
                            className="text-xs font-mono px-1.5 py-0.5 rounded-[var(--radius-control)] bg-paper-2 border border-rule text-ink-2"
                          >
                            {fmt}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <div className="text-left md:text-right font-mono text-xs">
                        <div className="text-muted text-xs">Deadline</div>
                        <div className="font-semibold text-ink">{subpart.deadline}</div>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setEditingDeadlineSubpart(subpart);
                          setNewDeadlineVal(subpart.deadline);
                        }}
                        className="p-2 rounded-[var(--radius-control)] text-muted hover:text-ink hover:bg-paper-2"
                        title="Update Deadline"
                        aria-label={`Update deadline for ${subpart.title}`}
                      >
                        <Calendar className="w-4 h-4" aria-hidden="true" />
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          if (confirm(`Remove subpart "${subpart.title}"?`)) {
                            adminDeleteSubpart(subpart.id);
                            showToast('Subpart deleted.');
                          }
                        }}
                        className="p-2 rounded-[var(--radius-control)] text-muted hover:text-error hover:bg-error-soft"
                        title="Delete Subpart"
                        aria-label={`Delete subpart ${subpart.title}`}
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ================= MODAL 1: EVALUATE & GIVE REMARK ================= */}
      {evaluatingSubmission && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-eval-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-brand-dark/70 animate-in fade-in duration-150"
        >
          <div className="bg-surface rounded-[var(--radius-card)] max-w-xl w-full shadow-lg overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-6 border-b border-rule flex items-center justify-between bg-paper-2">
              <div>
                <span className="text-xs font-mono font-semibold px-2 py-0.5 rounded-[var(--radius-control)] bg-brand-mint-light text-brand-mint-text">
                  Evaluator Desk
                </span>
                <h3 id="admin-eval-modal-title" className="text-base font-bold text-ink mt-1">
                  Deliverable Review &amp; Remarks
                </h3>
                <p className="text-xs text-ink-2">
                  Student: <strong className="text-ink">{evaluatingSubmission.studentName}</strong> ({evaluatingSubmission.studentEmail})
                </p>
              </div>
              <button
                type="button"
                aria-label="Close evaluation dialog"
                onClick={() => setEvaluatingSubmission(null)}
                className="p-1.5 rounded-[var(--radius-control)] text-muted hover:text-ink hover:bg-surface"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleSaveEvaluation} className="p-6 overflow-y-auto space-y-4 flex-1">
              {/* Deliverables summary */}
              <div className="p-3.5 rounded-[var(--radius-control)] bg-paper-2 border border-rule text-xs space-y-2">
                <span className="font-semibold text-ink">Submitted Deliverables:</span>
                <div className="space-y-1">
                  {evaluatingSubmission.files.map((f, i) => (
                    <div key={i} className="flex items-center gap-1.5 text-xs font-mono text-ink-2">
                      <FileText className="w-3.5 h-3.5 text-brand-mint-text" aria-hidden="true" />
                      <span>{f.name}</span>
                      <span className="text-muted">({f.size})</span>
                    </div>
                  ))}

                  {evaluatingSubmission.links.map((l, i) => {
                    const safe = isSafeUrl(l);
                    return (
                      <a
                        key={i}
                        href={safe ? l : '#'}
                        target={safe ? '_blank' : undefined}
                        rel={safe ? 'noreferrer noopener' : undefined}
                        onClick={safe ? undefined : (e) => e.preventDefault()}
                        title={safe ? l : 'Untrusted or invalid link blocked for security'}
                        className={`flex items-center gap-1 text-xs font-mono ${
                          safe ? 'text-info hover:underline' : 'text-muted cursor-not-allowed line-through'
                        }`}
                      >
                        <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{l}</span>
                      </a>
                    );
                  })}
                </div>

                {evaluatingSubmission.studentNotes && (
                  <p className="text-xs text-ink-2 italic pt-1 border-t border-rule">
                    Student note: &ldquo;{evaluatingSubmission.studentNotes}&rdquo;
                  </p>
                )}
              </div>

              {/* Status and Score */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-ink-2 mb-1">
                    Evaluation Status *
                  </label>
                  <select
                    value={evalStatus}
                    onChange={(e) => setEvalStatus(e.target.value as SubmissionReviewStatus)}
                    className="field-input w-full text-xs px-3 py-2.5 rounded-[var(--radius-control)] bg-surface font-medium"
                  >
                    <option value="APPROVED">Approved (Pass)</option>
                    <option value="EXCELLENT">Excellent (Distinction)</option>
                    <option value="REVISION_REQUESTED">Revision Requested</option>
                    <option value="PENDING_REVIEW">Pending Review</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-ink-2 mb-1">
                    Points Score (Out of 100) *
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    required
                    value={evalScore}
                    onChange={(e) => setEvalScore(parseInt(e.target.value, 10) || 0)}
                    className="field-input w-full text-xs px-3 py-2.5 rounded-[var(--radius-control)] font-mono font-bold num"
                  />
                </div>
              </div>

              {/* Remarks Textarea */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-ink-2">
                  Faculty Remark &amp; Feedback for Student *
                </label>
                <textarea
                  rows={4}
                  required
                  placeholder="Explain why this deliverable was approved or what specific revisions are required..."
                  value={evalRemarks}
                  onChange={(e) => setEvalRemarks(e.target.value)}
                  className="field-input w-full text-xs p-3 rounded-[var(--radius-control)]"
                />
              </div>

              {/* Actions */}
              <div className="pt-3 border-t border-rule flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setEvaluatingSubmission(null)}
                  className="px-4 py-2.5 rounded-[var(--radius-control)] text-xs font-semibold text-ink-2 hover:bg-paper-2"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-[var(--radius-control)] text-xs font-bold text-brand-dark bg-brand-mint hover:bg-brand-mint-hover transition-colors"
                >
                  Save Remark &amp; Grade
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL 2: ADD SUBMISSION SUBPART ================= */}
      {isAddSubpartModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-add-subpart-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-brand-dark/70 animate-in fade-in duration-150"
        >
          <div className="bg-surface rounded-[var(--radius-card)] max-w-lg w-full shadow-lg overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-6 border-b border-rule flex items-center justify-between bg-paper-2">
              <div>
                <h3 id="admin-add-subpart-title" className="text-base font-bold text-ink">
                  Add Submission Subpart
                </h3>
                <p className="text-xs text-ink-2">
                  Assign a new deliverable and deadline under a project module.
                </p>
              </div>
              <button
                type="button"
                aria-label="Close add subpart dialog"
                onClick={() => setIsAddSubpartModalOpen(false)}
                className="p-1.5 rounded-[var(--radius-control)] text-muted hover:text-ink hover:bg-surface"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleCreateSubpart} className="p-6 overflow-y-auto space-y-4 flex-1">
              <div>
                <label className="block text-xs font-semibold text-ink-2 mb-1">
                  Assign to Module *
                </label>
                <select
                  value={selectedModuleForSubpart}
                  onChange={(e) => setSelectedModuleForSubpart(e.target.value)}
                  className="field-input w-full text-xs px-3 py-2.5 rounded-[var(--radius-control)] bg-surface"
                >
                  {modules.map((m) => (
                    <option key={m.id} value={m.id}>
                      Module {m.moduleNumber}: {m.title} ({m.weeks})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink-2 mb-1">
                  Subpart Title *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 1.4 Production Tool Deployment & Error Tracing"
                  value={newSubTitle}
                  onChange={(e) => setNewSubTitle(e.target.value)}
                  className="field-input w-full text-xs px-3.5 py-2.5 rounded-[var(--radius-control)]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink-2 mb-1">
                  Description / Task Goal *
                </label>
                <textarea
                  rows={2}
                  required
                  placeholder="Briefly describe what students need to produce..."
                  value={newSubDescription}
                  onChange={(e) => setNewSubDescription(e.target.value)}
                  className="field-input w-full text-xs p-3 rounded-[var(--radius-control)]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink-2 mb-1">
                  Deadline Date &amp; Cutoff Time *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Nov 15, 2026 at 11:59 PM"
                  value={newSubDeadline}
                  onChange={(e) => setNewSubDeadline(e.target.value)}
                  className="field-input w-full text-xs px-3.5 py-2.5 rounded-[var(--radius-control)] font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink-2 mb-1.5">
                  Allowed Submission Formats *
                </label>
                <div className="flex flex-wrap gap-2">
                  {(['pdf', 'doc', 'ppt', 'image', 'link'] as const).map((fmt) => {
                    const isChecked = newSubFormats.includes(fmt);
                    return (
                      <button
                        type="button"
                        key={fmt}
                        onClick={() => {
                          if (isChecked) {
                            if (newSubFormats.length > 1) {
                              setNewSubFormats((prev) => prev.filter((f) => f !== fmt));
                            }
                          } else {
                            setNewSubFormats((prev) => [...prev, fmt]);
                          }
                        }}
                        className={`px-3 py-1.5 rounded-[var(--radius-control)] text-xs font-mono font-bold transition-colors ${
                          isChecked
                            ? 'bg-brand-dark text-brand-dark-ink'
                            : 'bg-paper-2 text-ink-2 hover:bg-paper-3 border border-rule'
                        }`}
                      >
                        {fmt}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink-2 mb-1">
                  Rubric Guidelines (One item per line)
                </label>
                <textarea
                  rows={2}
                  placeholder="Ensure schema adheres to Pydantic models&#10;Include video execution demo link"
                  value={newSubGuidelines}
                  onChange={(e) => setNewSubGuidelines(e.target.value)}
                  className="field-input w-full text-xs p-3 rounded-[var(--radius-control)]"
                />
              </div>

              <div className="pt-3 border-t border-rule flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsAddSubpartModalOpen(false)}
                  className="px-4 py-2.5 rounded-[var(--radius-control)] text-xs font-semibold text-ink-2 hover:bg-paper-2"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-[var(--radius-control)] text-xs font-bold text-brand-dark bg-brand-mint hover:bg-brand-mint-hover"
                >
                  Save Subpart
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL 3: ADD PROJECT MODULE ================= */}
      {isAddModuleModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-add-module-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-brand-dark/70 animate-in fade-in duration-150"
        >
          <div className="bg-surface rounded-[var(--radius-card)] max-w-lg w-full shadow-lg overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-6 border-b border-rule flex items-center justify-between bg-paper-2">
              <div>
                <h3 id="admin-add-module-title" className="text-base font-bold text-ink">
                  Add Project Module
                </h3>
                <p className="text-xs text-ink-2">
                  Define a new milestone project block in the program.
                </p>
              </div>
              <button
                type="button"
                aria-label="Close add module dialog"
                onClick={() => setIsAddModuleModalOpen(false)}
                className="p-1.5 rounded-[var(--radius-control)] text-muted hover:text-ink hover:bg-surface"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleCreateModule} className="p-6 overflow-y-auto space-y-4 flex-1">
              <div>
                <label className="block text-xs font-semibold text-ink-2 mb-1">
                  Module Title *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Enterprise AI Deployment & LLMOps"
                  value={newModTitle}
                  onChange={(e) => setNewModTitle(e.target.value)}
                  className="field-input w-full text-xs px-3.5 py-2.5 rounded-[var(--radius-control)]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink-2 mb-1">
                  Subtitle / Learning Theme *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Scale agent pipelines with observability, telemetry, and CI/CD."
                  value={newModSubtitle}
                  onChange={(e) => setNewModSubtitle(e.target.value)}
                  className="field-input w-full text-xs px-3.5 py-2.5 rounded-[var(--radius-control)]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink-2 mb-1">
                  Timeline / Weeks *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Weeks 13-16"
                  value={newModWeeks}
                  onChange={(e) => setNewModWeeks(e.target.value)}
                  className="field-input w-full text-xs px-3.5 py-2.5 rounded-[var(--radius-control)] font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink-2 mb-1">
                  Mini Challenge Prompt *
                </label>
                <textarea
                  rows={2}
                  required
                  placeholder="e.g. Deploy an autonomous observability agent that detects drift and triggers automated rollbacks."
                  value={newModChallenge}
                  onChange={(e) => setNewModChallenge(e.target.value)}
                  className="field-input w-full text-xs p-3 rounded-[var(--radius-control)]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink-2 mb-1">
                  Deliverable Build Target *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. A production-ready LLMOps monitoring pipeline."
                  value={newModBuild}
                  onChange={(e) => setNewModBuild(e.target.value)}
                  className="field-input w-full text-xs px-3.5 py-2.5 rounded-[var(--radius-control)]"
                />
              </div>

              <div className="pt-3 border-t border-rule flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsAddModuleModalOpen(false)}
                  className="px-4 py-2.5 rounded-[var(--radius-control)] text-xs font-semibold text-ink-2 hover:bg-paper-2"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-[var(--radius-control)] text-xs font-bold text-brand-dark bg-brand-mint hover:bg-brand-mint-hover"
                >
                  Create Module
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL 4: EDIT DEADLINE ================= */}
      {editingDeadlineSubpart && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-edit-deadline-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-brand-dark/70 animate-in fade-in duration-150"
        >
          <div className="bg-surface rounded-[var(--radius-card)] max-w-sm w-full shadow-lg p-6 space-y-4">
            <div>
              <span className="text-xs font-mono font-semibold bg-paper-2 border border-rule text-ink-2 px-2 py-0.5 rounded-[var(--radius-control)] num">
                Part {editingDeadlineSubpart.subpartCode}
              </span>
              <h3 id="admin-edit-deadline-title" className="text-sm font-bold text-ink mt-1.5">
                Update Deadline
              </h3>
              <p className="text-xs text-ink-2">{editingDeadlineSubpart.title}</p>
            </div>

            <form onSubmit={handleSaveDeadline} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-ink-2 mb-1">
                  Cutoff Date &amp; Time
                </label>
                <input
                  type="text"
                  required
                  value={newDeadlineVal}
                  onChange={(e) => setNewDeadlineVal(e.target.value)}
                  className="field-input w-full text-xs px-3.5 py-2.5 rounded-[var(--radius-control)] font-mono"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingDeadlineSubpart(null)}
                  className="px-3.5 py-2 rounded-[var(--radius-control)] text-xs font-semibold text-ink-2 hover:bg-paper-2"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-[var(--radius-control)] text-xs font-bold text-brand-dark bg-brand-mint hover:bg-brand-mint-hover"
                >
                  Save Deadline
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
