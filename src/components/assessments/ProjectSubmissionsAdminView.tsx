'use client';

import React, { useState } from 'react';
import { useProjectSubmissions } from '@/context/ProjectSubmissionsContext';
import {
  ProjectSubpart,
  StudentProjectSubmission,
  SubmissionReviewStatus,
  SubmissionFileType,
} from '@/types';
import {
  Plus,
  Users,
  Clock,
  CheckCircle2,
  AlertCircle,
  MessageSquare,
  Search,
  ExternalLink,
  FileText,
  Trash2,
  Calendar,
  Layers,
  X,
  Edit2,
  FlaskConical,
  ListTodo,
} from 'lucide-react';
import { isSafeUrl } from '@/lib/videoUtils';

interface DraftMilestone {
  id?: string;
  title: string;
  description: string;
}

const MilestoneListEditor: React.FC<{
  items: DraftMilestone[];
  onChange: (next: DraftMilestone[]) => void;
}> = ({ items, onChange }) => {
  const handleAdd = () => onChange([...items, { title: '', description: '' }]);
  const handleRemove = (idx: number) => onChange(items.filter((_, i) => i !== idx));
  const handleUpdate = (idx: number, field: 'title' | 'description', val: string) =>
    onChange(items.map((item, i) => (i === idx ? { ...item, [field]: val } : item)));

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="block text-xs font-semibold text-ink-2">
          Project Milestones (Task checklist)
        </label>
        <button
          type="button"
          onClick={handleAdd}
          className="inline-flex items-center gap-1 text-xs font-semibold text-brand-mint-text hover:underline cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Add task</span>
        </button>
      </div>

      {items.length === 0 ? (
        <p className="text-[11px] text-muted bg-paper-2 rounded-[var(--radius-control)] px-3 py-2 border border-rule">
          No milestone tasks added yet. Click &ldquo;Add task&rdquo; to track project checklist steps.
        </p>
      ) : (
        <div className="space-y-2">
          {items.map((item, idx) => (
            <div
              key={item.id ?? idx}
              className="p-2.5 rounded-[var(--radius-control)] bg-paper-2 border border-rule space-y-1.5"
            >
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-mono text-muted num shrink-0">#{idx + 1}</span>
                <input
                  type="text"
                  placeholder="Milestone task title (e.g. Initialize simulator workspace)"
                  value={item.title}
                  onChange={(e) => handleUpdate(idx, 'title', e.target.value)}
                  className="field-input flex-1 text-xs px-2.5 py-1.5 rounded-[var(--radius-control)] bg-surface"
                />
                <button
                  type="button"
                  onClick={() => handleRemove(idx)}
                  className="p-1 text-muted hover:text-error cursor-pointer"
                  aria-label={`Remove milestone ${idx + 1}`}
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
              <input
                type="text"
                placeholder="Optional short description or instructions"
                value={item.description}
                onChange={(e) => handleUpdate(idx, 'description', e.target.value)}
                className="field-input w-full text-[11px] px-2.5 py-1 rounded-[var(--radius-control)] bg-surface"
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export const ProjectSubmissionsAdminView: React.FC = () => {
  const {
    projects,
    submissions,
    stats,
    adminAddProject,
    adminUpdateProject,
    adminDeleteProject,
    adminUpdateDeadline,
    adminEvaluateProject,
  } = useProjectSubmissions();

  // Filter & Search states (status filter keeps only Approved and Completed; active pill toggles off)
  const [activeTab, setActiveTab] = useState<'reviews' | 'projects'>('reviews');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'APPROVED' | 'COMPLETED'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Modals state
  const [evaluatingEntry, setEvaluatingEntry] = useState<StudentProjectSubmission | null>(null);
  const [isAddProjectModalOpen, setIsAddProjectModalOpen] = useState(false);
  const [editingDeadlineProject, setEditingDeadlineProject] = useState<ProjectSubpart | null>(null);
  const [editingProjectConfig, setEditingProjectConfig] = useState<ProjectSubpart | null>(null);
  const [toastState, setToastState] = useState<{ text: string; kind: 'success' | 'error' } | null>(
    null
  );
  const [isSaving, setIsSaving] = useState(false);

  // New Project Form State
  const [newProjTitle, setNewProjTitle] = useState('');
  const [newProjDescription, setNewProjDescription] = useState('');
  const [newProjLabUrl, setNewProjLabUrl] = useState('');
  const [newProjDeadline, setNewProjDeadline] = useState('Nov 15, 2026 • 11:59 PM');
  const [newProjFormats, setNewProjFormats] = useState<SubmissionFileType[]>(['pdf', 'doc', 'link']);
  const [newProjGuidelines, setNewProjGuidelines] = useState('');
  const [newProjMilestones, setNewProjMilestones] = useState<DraftMilestone[]>([
    { title: '', description: '' },
  ]);

  // Edit Project Config Form State
  const [editProjTitle, setEditProjTitle] = useState('');
  const [editProjDescription, setEditProjDescription] = useState('');
  const [editProjLabUrl, setEditProjLabUrl] = useState('');
  const [editProjMilestones, setEditProjMilestones] = useState<DraftMilestone[]>([]);

  // Evaluating Form State
  const [evalRemarks, setEvalRemarks] = useState('');
  const [evalStatus, setEvalStatus] = useState<SubmissionReviewStatus>('APPROVED');
  const [evalScore, setEvalScore] = useState<number>(95);

  // Deadline Edit State
  const [newDeadlineVal, setNewDeadlineVal] = useState('');

  const showToast = (text: string, kind: 'success' | 'error' = 'success') => {
    setToastState({ text, kind });
    setTimeout(() => setToastState(null), 5000);
  };

  const handleOpenEvaluate = (entry: StudentProjectSubmission) => {
    setEvaluatingEntry(entry);
    setEvalRemarks(entry.adminRemarks || '');
    setEvalStatus(entry.status === 'PENDING_REVIEW' ? 'APPROVED' : entry.status);
    setEvalScore(entry.score || 90);
  };

  const handleSaveEvaluation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!evaluatingEntry || isSaving) return;

    try {
      setIsSaving(true);
      await adminEvaluateProject({
        submissionId: evaluatingEntry.id,
        remarks: evalRemarks.trim(),
        status: evalStatus,
        score: Number(evalScore),
        evaluatorName: 'Admin Faculty',
      });

      showToast(`Project status updated for ${evaluatingEntry.studentName}!`);
      setEvaluatingEntry(null);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to save remark.';
      showToast(msg, 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProjTitle.trim() || isSaving) return;

    const trimmedUrl = newProjLabUrl.trim();
    if (trimmedUrl && !isSafeUrl(trimmedUrl)) {
      showToast('Please enter a valid http:// or https:// Simulator Lab URL.', 'error');
      return;
    }

    const guidelinesArray = newProjGuidelines
      .split('\n')
      .map((g) => g.trim())
      .filter((g) => g.length > 0);

    try {
      setIsSaving(true);
      await adminAddProject({
        title: newProjTitle.trim(),
        description: newProjDescription.trim(),
        labUrl: trimmedUrl || undefined,
        deadline: newProjDeadline.trim(),
        allowedFormats: newProjFormats,
        maxPoints: 100,
        guidelines: guidelinesArray,
        milestones: newProjMilestones
          .map((m) => ({ title: m.title.trim(), description: m.description.trim() }))
          .filter((m) => m.title.length > 0),
      });

      setNewProjTitle('');
      setNewProjDescription('');
      setNewProjLabUrl('');
      setNewProjGuidelines('');
      setNewProjMilestones([{ title: '', description: '' }]);
      setIsAddProjectModalOpen(false);
      showToast('New project saved to database!');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to create project.';
      showToast(msg, 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleOpenEditProject = (project: ProjectSubpart) => {
    setEditingProjectConfig(project);
    setEditProjTitle(project.title);
    setEditProjDescription(project.description);
    setEditProjLabUrl(project.labUrl || '');
    setEditProjMilestones(
      (project.milestones || []).map((ms) => ({
        id: ms.id,
        title: ms.title,
        description: ms.description || '',
      }))
    );
  };

  const handleSaveProjectConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProjectConfig || !editProjTitle.trim() || isSaving) return;

    const trimmedUrl = editProjLabUrl.trim();
    if (trimmedUrl && !isSafeUrl(trimmedUrl)) {
      showToast('Please enter a valid http:// or https:// Simulator Lab URL.', 'error');
      return;
    }

    try {
      setIsSaving(true);
      await adminUpdateProject({
        projectId: editingProjectConfig.id,
        title: editProjTitle.trim(),
        description: editProjDescription.trim(),
        labUrl: trimmedUrl || null,
        milestones: editProjMilestones
          .map((m) => ({ id: m.id, title: m.title.trim(), description: m.description.trim() }))
          .filter((m) => m.title.length > 0),
      });

      showToast(`Updated project "${editProjTitle.trim()}"!`);
      setEditingProjectConfig(null);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to update project.';
      showToast(msg, 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveDeadline = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDeadlineProject || !newDeadlineVal.trim() || isSaving) return;

    try {
      setIsSaving(true);
      await adminUpdateDeadline(editingDeadlineProject.id, newDeadlineVal.trim());
      showToast(`Deadline updated for ${editingDeadlineProject.title}!`);
      setEditingDeadlineProject(null);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to update deadline.';
      showToast(msg, 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const filteredEntries = submissions.filter((entry) => {
    const matchesStatus =
      statusFilter === 'ALL'
        ? true
        : statusFilter === 'APPROVED'
        ? entry.status === 'APPROVED' || entry.status === 'EXCELLENT'
        : entry.status === 'COMPLETED';
    const matchesSearch =
      entry.studentName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      entry.studentEmail.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesStatus && matchesSearch;
  });

  return (
    <div className="space-y-6">
      {/* Toast Feedback */}
      {toastState && (
        <div
          role={toastState.kind === 'error' ? 'alert' : 'status'}
          aria-live="polite"
          className={`fixed bottom-6 right-6 z-[60] frosted-glass-dark px-4 py-3 rounded-[var(--radius-card)] shadow-lg flex items-center gap-3 animate-in slide-in-from-bottom-5 duration-300 ${
            toastState.kind === 'error'
              ? 'border border-error/50 text-brand-dark-ink'
              : 'text-brand-dark-ink'
          }`}
        >
          <div
            className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${
              toastState.kind === 'error' ? 'bg-error/20' : 'bg-brand-mint/20'
            }`}
          >
            {toastState.kind === 'error' ? (
              <AlertCircle className="w-4 h-4 text-error" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-brand-mint" aria-hidden="true" />
            )}
          </div>
          <span className="text-xs font-medium">{toastState.text}</span>
        </div>
      )}

      {/* Admin Top Action Header */}
      <div className="forest-nano rounded-[var(--radius-card)] p-6 border border-brand-dark-border text-brand-dark-ink flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="px-2.5 py-0.5 rounded-[var(--radius-control)] text-xs font-semibold bg-brand-mint text-brand-dark">
            Faculty Project Desk
          </span>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-brand-dark-ink mt-1.5">
            Project Management &amp; Reviews
          </h2>
          <p className="text-xs text-brand-dark-ink/75 mt-0.5">
            Create projects, configure simulator labs and milestone tasks, and review learner projects.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsAddProjectModalOpen(true)}
          id="admin-add-project-btn"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-[var(--radius-control)] text-xs font-bold text-brand-dark bg-brand-mint hover:bg-brand-mint-hover transition-colors self-start md:self-center shrink-0"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Add Project</span>
        </button>
      </div>

      {/* Unified 4-Column Hairline KPI Ledger */}
      <div className="grid grid-cols-2 lg:grid-cols-4 bg-surface rounded-[var(--radius-card)] border border-rule divide-y lg:divide-y-0 lg:divide-x divide-rule overflow-hidden">
        <div className="p-5">
          <div className="flex items-center justify-between text-ink-2 text-xs">
            <span>Total Projects</span>
            <Layers className="w-4 h-4 text-muted" aria-hidden="true" />
          </div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono text-ink num">{stats.totalProjects}</span>
            <span className="text-xs text-muted">active</span>
          </div>
        </div>

        <div className="p-5">
          <div className="flex items-center justify-between text-ink-2 text-xs">
            <span>Learner Projects</span>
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
          <div className="flex items-center justify-between text-brand-mint-text text-xs">
            <span>Approved</span>
            <CheckCircle2 className="w-4 h-4 text-brand-mint-text" aria-hidden="true" />
          </div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono text-brand-mint-text num">
              {stats.approvedCount}
            </span>
            <span className="text-xs text-muted">approved</span>
          </div>
        </div>

        <div className="p-5">
          <div className="flex items-center justify-between text-success text-xs">
            <span>Completed</span>
            <CheckCircle2 className="w-4 h-4 text-success" aria-hidden="true" />
          </div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono text-success num">
              {stats.completedCount}
            </span>
            <span className="text-xs text-muted">completed</span>
          </div>
        </div>
      </div>

      {/* Main Tab Switcher */}
      <div className="flex items-center justify-between border-b border-rule pb-2">
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setActiveTab('reviews')}
            className={`px-4 py-2 rounded-[var(--radius-control)] text-xs font-bold whitespace-nowrap transition-colors ${
              activeTab === 'reviews'
                ? 'bg-brand-dark text-brand-dark-ink'
                : 'text-ink-2 hover:text-ink bg-surface border border-rule'
            }`}
          >
            Project Reviews ({submissions.length})
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('projects')}
            className={`px-4 py-2 rounded-[var(--radius-control)] text-xs font-bold whitespace-nowrap transition-colors ${
              activeTab === 'projects'
                ? 'bg-brand-dark text-brand-dark-ink'
                : 'text-ink-2 hover:text-ink bg-surface border border-rule'
            }`}
          >
            Projects ({projects.length})
          </button>
        </div>
      </div>

      {/* ================= TAB 1: PROJECT REVIEWS DESK ================= */}
      {activeTab === 'reviews' && (
        <div className="space-y-4">
          {/* Filter Bar: ONLY Approved and Completed status filters, no module filter */}
          <div className="p-4 bg-surface rounded-[var(--radius-card)] border border-rule flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-muted font-mono mr-1">Status:</span>
              {(['APPROVED', 'COMPLETED'] as const).map((status) => (
                <button
                  type="button"
                  key={status}
                  aria-pressed={statusFilter === status}
                  onClick={() => setStatusFilter((prev) => (prev === status ? 'ALL' : status))}
                  className={`px-3 py-1.5 rounded-[var(--radius-control)] text-xs font-medium transition-colors cursor-pointer ${
                    statusFilter === status
                      ? 'bg-brand-dark text-brand-dark-ink font-bold'
                      : 'bg-paper-2 text-ink-2 hover:bg-paper-3 border border-rule'
                  }`}
                >
                  {status === 'APPROVED' ? 'Approved' : 'Completed'}
                </button>
              ))}
            </div>

            <div className="relative w-full md:w-64">
              <Search
                className="w-3.5 h-3.5 text-muted absolute left-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="text"
                aria-label="Search learner projects"
                placeholder="Search learner..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="field-input w-full text-xs pl-8 pr-3 py-2 rounded-[var(--radius-control)]"
              />
            </div>
          </div>

          {/* Learner Projects Table */}
          <div className="bg-surface rounded-[var(--radius-card)] border border-rule overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-rule bg-paper-2 text-muted font-mono text-xs">
                    <th className="py-3.5 px-6 font-medium">Learner</th>
                    <th className="py-3.5 px-6 font-medium">Project</th>
                    <th className="py-3.5 px-6 font-medium">Files &amp; Links</th>
                    <th className="py-3.5 px-6 font-medium">Status</th>
                    <th className="py-3.5 px-6 font-medium">Score</th>
                    <th className="py-3.5 px-6 font-medium text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-rule">
                  {filteredEntries.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-muted text-xs">
                        No projects found matching this filter.
                      </td>
                    </tr>
                  ) : (
                    filteredEntries.map((entry) => {
                      const project = projects.find((p) => p.id === entry.subpartId);

                      return (
                        <tr key={entry.id} className="hover:bg-paper-2 transition-colors">
                          <td className="py-4 px-6">
                            <div className="font-bold text-ink">{entry.studentName}</div>
                            <div className="text-xs text-ink-2">{entry.studentEmail}</div>
                            <div className="text-xs text-muted font-mono mt-0.5">
                              {entry.submittedAt}
                            </div>
                          </td>

                          <td className="py-4 px-6">
                            <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-[var(--radius-control)] bg-paper-2 border border-rule text-ink num">
                              {project?.subpartCode || 'Project'}
                            </span>
                            <div className="font-medium text-ink mt-1 max-w-xs truncate">
                              {project?.title || 'Deleted project'}
                            </div>
                          </td>

                          <td className="py-4 px-6">
                            <div className="flex flex-col gap-1 max-w-xs">
                              {entry.files.map((f, i) => (
                                <span
                                  key={i}
                                  className="inline-flex items-center gap-1.5 text-xs font-mono text-ink-2 truncate"
                                >
                                  <FileText
                                    className="w-3.5 h-3.5 text-brand-mint-text shrink-0"
                                    aria-hidden="true"
                                  />
                                  <span className="truncate">{f.name}</span>
                                </span>
                              ))}

                              {entry.links.map((l, i) => {
                                const safe = isSafeUrl(l);
                                return (
                                  <a
                                    key={i}
                                    href={safe ? l : '#'}
                                    target={safe ? '_blank' : undefined}
                                    rel="noopener noreferrer"
                                    onClick={safe ? undefined : (e) => e.preventDefault()}
                                    className={`inline-flex items-center gap-1 text-xs font-mono truncate ${
                                      safe
                                        ? 'text-info hover:underline'
                                        : 'text-muted cursor-not-allowed'
                                    }`}
                                    title={safe ? l : 'Untrusted or unsafe link scheme blocked'}
                                  >
                                    <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                    <span className="truncate">{l}</span>
                                  </a>
                                );
                              })}

                              {entry.studentNotes && (
                                <p className="text-xs text-muted italic line-clamp-1 mt-0.5">
                                  Note: &ldquo;{entry.studentNotes}&rdquo;
                                </p>
                              )}
                            </div>
                          </td>

                          <td className="py-4 px-6">
                            {entry.status === 'COMPLETED' ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-mono font-semibold bg-success-soft text-success">
                                <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                                Completed
                              </span>
                            ) : entry.status === 'APPROVED' || entry.status === 'EXCELLENT' ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-mono font-semibold bg-brand-mint-light text-brand-mint-text">
                                <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                                Approved
                              </span>
                            ) : entry.status === 'REVISION_REQUESTED' ? (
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

                          <td className="py-4 px-6 font-mono font-bold text-ink num">
                            {entry.score ? `${entry.score}/100` : '-'}
                          </td>

                          <td className="py-4 px-6 text-right">
                            <button
                              type="button"
                              onClick={() => handleOpenEvaluate(entry)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[var(--radius-control)] text-xs font-bold bg-brand-dark hover:bg-brand-dark-soft text-brand-dark-ink transition-colors"
                            >
                              <MessageSquare className="w-3.5 h-3.5 text-brand-mint" aria-hidden="true" />
                              <span>{entry.adminRemarks ? 'Edit Remark' : 'Give Remark'}</span>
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

      {/* ================= TAB 2: FLAT PROJECTS LIST ================= */}
      {activeTab === 'projects' && (
        <div className="bg-surface rounded-[var(--radius-card)] border border-rule overflow-hidden">
          {projects.length === 0 ? (
            <div className="p-12 text-center space-y-3">
              <p className="text-sm font-medium text-ink">No projects created yet.</p>
              <p className="text-xs text-muted">
                Click &ldquo;Add Project&rdquo; above to add your first project, simulator lab link, and milestone tasks.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-rule">
              {projects.map((project) => (
                <div
                  key={project.id}
                  className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-paper-2 transition-colors"
                >
                  <div className="space-y-1 max-w-xl">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-xs font-bold bg-paper-2 border border-rule px-2 py-0.5 rounded-[var(--radius-control)] text-ink num">
                        {project.subpartCode}
                      </span>
                      <h4 className="text-xs sm:text-sm font-bold text-ink">{project.title}</h4>
                    </div>
                    <p className="text-xs text-ink-2">{project.description}</p>
                    <div className="flex items-center gap-1.5 pt-1 flex-wrap">
                      <span className="text-xs text-muted font-mono">Accepted:</span>
                      {project.allowedFormats.map((fmt) => (
                        <span
                          key={fmt}
                          className="text-xs font-mono px-1.5 py-0.5 rounded-[var(--radius-control)] bg-paper-2 border border-rule text-ink-2"
                        >
                          {fmt}
                        </span>
                      ))}
                      {project.milestones && project.milestones.length > 0 && (
                        <span className="inline-flex items-center gap-1 text-xs font-mono px-2 py-0.5 rounded-[var(--radius-control)] bg-paper-2 border border-rule text-ink-2 num">
                          <ListTodo className="w-3 h-3 text-brand-mint-text" aria-hidden="true" />
                          {project.milestones.length} milestones
                        </span>
                      )}
                      {project.labUrl && isSafeUrl(project.labUrl) && (
                        <a
                          href={project.labUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-mono px-2 py-0.5 rounded-[var(--radius-control)] bg-brand-mint-light text-brand-mint-text hover:underline"
                        >
                          <FlaskConical className="w-3 h-3" aria-hidden="true" />
                          <span className="max-w-[220px] truncate">{project.labUrl}</span>
                          <ExternalLink className="w-3 h-3" aria-hidden="true" />
                        </a>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <div className="text-left md:text-right font-mono text-xs">
                      <div className="text-muted text-xs">Deadline</div>
                      <div className="font-semibold text-ink">{project.deadline}</div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleOpenEditProject(project)}
                      className="p-2 rounded-[var(--radius-control)] text-muted hover:text-ink hover:bg-paper-2 cursor-pointer"
                      title="Edit Project & Milestones"
                      aria-label={`Edit project ${project.title}`}
                    >
                      <Edit2 className="w-4 h-4" aria-hidden="true" />
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setEditingDeadlineProject(project);
                        setNewDeadlineVal(project.deadline);
                      }}
                      className="p-2 rounded-[var(--radius-control)] text-muted hover:text-ink hover:bg-paper-2 cursor-pointer"
                      title="Update Deadline"
                      aria-label={`Update deadline for ${project.title}`}
                    >
                      <Calendar className="w-4 h-4" aria-hidden="true" />
                    </button>

                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={async () => {
                        if (!confirm(`Remove project "${project.title}"?`)) return;
                        try {
                          setIsSaving(true);
                          await adminDeleteProject(project.id);
                          showToast('Project deleted from database.');
                        } catch (err: unknown) {
                          const msg =
                            err instanceof Error ? err.message : 'Failed to delete project.';
                          showToast(msg, 'error');
                        } finally {
                          setIsSaving(false);
                        }
                      }}
                      className="p-2 rounded-[var(--radius-control)] text-muted hover:text-error hover:bg-error-soft disabled:opacity-50"
                      title="Delete Project"
                      aria-label={`Delete project ${project.title}`}
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ================= MODAL 1: EVALUATE PROJECT ================= */}
      {evaluatingEntry && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-eval-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-brand-dark/70 animate-in fade-in duration-150"
        >
          <div className="bg-surface rounded-[var(--radius-card)] max-w-xl w-full shadow-lg overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-6 border-b border-rule flex items-center justify-between bg-paper-2">
              <div>
                <h3 id="admin-eval-modal-title" className="text-base font-bold text-ink">
                  Evaluate Project
                </h3>
                <p className="text-xs text-ink-2">
                  Learner: <strong>{evaluatingEntry.studentName}</strong> ({evaluatingEntry.studentEmail})
                </p>
              </div>
              <button
                type="button"
                aria-label="Close evaluation dialog"
                onClick={() => setEvaluatingEntry(null)}
                className="p-1.5 rounded-[var(--radius-control)] text-muted hover:text-ink hover:bg-surface"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleSaveEvaluation} className="p-6 overflow-y-auto space-y-4 flex-1">
              <div className="p-3.5 rounded-[var(--radius-control)] bg-paper-2 border border-rule text-xs space-y-2">
                <span className="font-semibold text-ink">Learner Files &amp; Links:</span>
                <div className="flex flex-wrap gap-2">
                  {evaluatingEntry.files.map((f, i) => (
                    <span
                      key={i}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[var(--radius-control)] bg-surface border border-rule font-mono text-xs text-ink"
                    >
                      <FileText className="w-3 h-3 text-brand-mint-text" aria-hidden="true" />
                      {f.name}
                    </span>
                  ))}
                  {evaluatingEntry.links.map((l, i) => {
                    const safe = isSafeUrl(l);
                    return (
                      <a
                        key={i}
                        href={safe ? l : '#'}
                        target={safe ? '_blank' : undefined}
                        rel="noopener noreferrer"
                        onClick={safe ? undefined : (e) => e.preventDefault()}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-[var(--radius-control)] font-mono text-xs ${
                          safe
                            ? 'bg-info-soft text-info hover:underline'
                            : 'bg-paper-2 text-muted cursor-not-allowed'
                        }`}
                      >
                        <ExternalLink className="w-3 h-3" aria-hidden="true" />
                        Link {i + 1}
                      </a>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-ink-2">Status *</label>
                  <select
                    value={evalStatus}
                    onChange={(e) => setEvalStatus(e.target.value as SubmissionReviewStatus)}
                    className="field-input w-full text-xs px-3 py-2.5 rounded-[var(--radius-control)] bg-surface"
                  >
                    <option value="APPROVED">Approved</option>
                    <option value="COMPLETED">Completed</option>
                    <option value="PENDING_REVIEW">Pending Review</option>
                    <option value="REVISION_REQUESTED">Revision Requested</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-ink-2">Score (out of 100)</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={evalScore}
                    onChange={(e) => setEvalScore(parseInt(e.target.value, 10) || 0)}
                    className="field-input w-full text-xs px-3 py-2.5 rounded-[var(--radius-control)] font-mono font-bold num"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-ink-2">
                  Faculty Remark &amp; Feedback *
                </label>
                <textarea
                  rows={4}
                  required
                  placeholder="Share evaluation feedback or revision guidance..."
                  value={evalRemarks}
                  onChange={(e) => setEvalRemarks(e.target.value)}
                  className="field-input w-full text-xs p-3 rounded-[var(--radius-control)]"
                />
              </div>

              <div className="pt-3 border-t border-rule flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setEvaluatingEntry(null)}
                  className="px-4 py-2.5 rounded-[var(--radius-control)] text-xs font-semibold text-ink-2 hover:bg-paper-2"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-5 py-2.5 rounded-[var(--radius-control)] text-xs font-bold text-brand-dark bg-brand-mint hover:bg-brand-mint-hover transition-colors disabled:opacity-60"
                >
                  {isSaving ? 'Saving...' : 'Save Remark & Grade'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL 2: ADD PROJECT ================= */}
      {isAddProjectModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-add-project-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-brand-dark/70 animate-in fade-in duration-150"
        >
          <div className="bg-surface rounded-[var(--radius-card)] max-w-lg w-full shadow-lg overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-6 border-b border-rule flex items-center justify-between bg-paper-2">
              <div>
                <h3 id="admin-add-project-title" className="text-base font-bold text-ink">
                  Add Project
                </h3>
                <p className="text-xs text-ink-2">
                  Create a new project with optional simulator lab link and milestone checklist.
                </p>
              </div>
              <button
                type="button"
                aria-label="Close add project dialog"
                onClick={() => setIsAddProjectModalOpen(false)}
                className="p-1.5 rounded-[var(--radius-control)] text-muted hover:text-ink hover:bg-surface"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleCreateProject} className="p-6 overflow-y-auto space-y-4 flex-1">
              <div>
                <label className="block text-xs font-semibold text-ink-2 mb-1">
                  Project Title *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. AI-Native Workflow Execution Lab"
                  value={newProjTitle}
                  onChange={(e) => setNewProjTitle(e.target.value)}
                  className="field-input w-full text-xs px-3.5 py-2.5 rounded-[var(--radius-control)]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink-2 mb-1">
                  Description / Goal *
                </label>
                <textarea
                  rows={2}
                  required
                  placeholder="Briefly describe what learners need to complete..."
                  value={newProjDescription}
                  onChange={(e) => setNewProjDescription(e.target.value)}
                  className="field-input w-full text-xs p-3 rounded-[var(--radius-control)]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink-2 mb-1">
                  External Simulator Lab URL (Optional)
                </label>
                <input
                  type="url"
                  placeholder="https://simulator.aivalytics.com/"
                  value={newProjLabUrl}
                  onChange={(e) => setNewProjLabUrl(e.target.value)}
                  className="field-input w-full text-xs px-3.5 py-2.5 rounded-[var(--radius-control)] font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink-2 mb-1">Deadline *</label>
                <input
                  type="text"
                  required
                  value={newProjDeadline}
                  onChange={(e) => setNewProjDeadline(e.target.value)}
                  className="field-input w-full text-xs px-3.5 py-2.5 rounded-[var(--radius-control)] font-mono"
                />
              </div>

              <MilestoneListEditor items={newProjMilestones} onChange={setNewProjMilestones} />

              <div>
                <label className="block text-xs font-semibold text-ink-2 mb-1.5">
                  Accepted Formats
                </label>
                <div className="flex flex-wrap gap-2">
                  {(['pdf', 'doc', 'ppt', 'image', 'link'] as const).map((fmt) => {
                    const selected = newProjFormats.includes(fmt);
                    return (
                      <button
                        type="button"
                        key={fmt}
                        onClick={() =>
                          setNewProjFormats((prev) =>
                            selected ? prev.filter((f) => f !== fmt) : [...prev, fmt]
                          )
                        }
                        className={`px-3 py-1 rounded-[var(--radius-control)] text-xs font-mono border cursor-pointer ${
                          selected
                            ? 'bg-brand-dark text-brand-dark-ink border-brand-dark'
                            : 'bg-surface text-ink-2 border-rule hover:bg-paper-2'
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
                  placeholder="Include video execution demo link"
                  value={newProjGuidelines}
                  onChange={(e) => setNewProjGuidelines(e.target.value)}
                  className="field-input w-full text-xs p-3 rounded-[var(--radius-control)]"
                />
              </div>

              <div className="pt-3 border-t border-rule flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsAddProjectModalOpen(false)}
                  className="px-4 py-2.5 rounded-[var(--radius-control)] text-xs font-semibold text-ink-2 hover:bg-paper-2"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-5 py-2.5 rounded-[var(--radius-control)] text-xs font-bold text-brand-dark bg-brand-mint hover:bg-brand-mint-hover disabled:opacity-60"
                >
                  {isSaving ? 'Saving...' : 'Save Project'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL 3: EDIT DEADLINE ================= */}
      {editingDeadlineProject && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-edit-deadline-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-brand-dark/70 animate-in fade-in duration-150"
        >
          <div className="bg-surface rounded-[var(--radius-card)] max-w-sm w-full shadow-lg p-6 space-y-4">
            <div>
              <span className="text-xs font-mono font-semibold bg-paper-2 border border-rule text-ink-2 px-2 py-0.5 rounded-[var(--radius-control)] num">
                {editingDeadlineProject.subpartCode}
              </span>
              <h3 id="admin-edit-deadline-title" className="text-sm font-bold text-ink mt-1.5">
                Update Deadline
              </h3>
              <p className="text-xs text-ink-2">{editingDeadlineProject.title}</p>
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
                  onClick={() => setEditingDeadlineProject(null)}
                  className="px-3.5 py-2 rounded-[var(--radius-control)] text-xs font-semibold text-ink-2 hover:bg-paper-2"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-4 py-2 rounded-[var(--radius-control)] text-xs font-bold text-brand-dark bg-brand-mint hover:bg-brand-mint-hover disabled:opacity-60"
                >
                  {isSaving ? 'Saving...' : 'Save Deadline'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL 4: EDIT PROJECT & MILESTONES ================= */}
      {editingProjectConfig && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-edit-project-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-brand-dark/70 animate-in fade-in duration-150"
        >
          <div className="bg-surface rounded-[var(--radius-card)] max-w-lg w-full shadow-lg overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-6 border-b border-rule flex items-center justify-between bg-paper-2">
              <div>
                <span className="text-xs font-mono font-semibold bg-brand-mint-light text-brand-mint-text px-2 py-0.5 rounded-[var(--radius-control)] num">
                  {editingProjectConfig.subpartCode}
                </span>
                <h3 id="admin-edit-project-title" className="text-base font-bold text-ink mt-1">
                  Configure Project &amp; Milestones
                </h3>
              </div>
              <button
                type="button"
                aria-label="Close edit project dialog"
                onClick={() => setEditingProjectConfig(null)}
                className="p-1.5 rounded-[var(--radius-control)] text-muted hover:text-ink hover:bg-surface"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleSaveProjectConfig} className="p-6 overflow-y-auto space-y-4 flex-1">
              <div>
                <label className="block text-xs font-semibold text-ink-2 mb-1">
                  Project Title *
                </label>
                <input
                  type="text"
                  required
                  value={editProjTitle}
                  onChange={(e) => setEditProjTitle(e.target.value)}
                  className="field-input w-full text-xs px-3.5 py-2.5 rounded-[var(--radius-control)]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink-2 mb-1">
                  Description *
                </label>
                <textarea
                  rows={2}
                  required
                  value={editProjDescription}
                  onChange={(e) => setEditProjDescription(e.target.value)}
                  className="field-input w-full text-xs p-3 rounded-[var(--radius-control)]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink-2 mb-1">
                  External Simulator Lab URL
                </label>
                <input
                  type="url"
                  placeholder="https://simulator.aivalytics.com/"
                  value={editProjLabUrl}
                  onChange={(e) => setEditProjLabUrl(e.target.value)}
                  className="field-input w-full text-xs px-3.5 py-2.5 rounded-[var(--radius-control)] font-mono"
                />
              </div>

              <MilestoneListEditor items={editProjMilestones} onChange={setEditProjMilestones} />

              <div className="pt-3 border-t border-rule flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setEditingProjectConfig(null)}
                  className="px-4 py-2.5 rounded-[var(--radius-control)] text-xs font-semibold text-ink-2 hover:bg-paper-2 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-5 py-2.5 rounded-[var(--radius-control)] text-xs font-bold text-brand-dark bg-brand-mint hover:bg-brand-mint-hover cursor-pointer disabled:opacity-60"
                >
                  {isSaving ? 'Saving...' : 'Save Project'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
