'use client';

import React, { useState } from 'react';
import { useTests } from '@/context/TestContext';
import { Quiz } from '@/types';
import {
  Plus,
  Users,
  Award,
  TrendingUp,
  Clock,
  CheckCircle2,
  XCircle,
  ExternalLink,
  Search,
  Layers,
  X,
  Trash2,
} from 'lucide-react';

interface AdminQuizStatsCardProps {
  onOpenCreateModal: () => void;
}

export const AdminQuizStatsCard: React.FC<AdminQuizStatsCardProps> = ({
  onOpenCreateModal,
}) => {
  const { quizzes, attempts, stats, deleteQuiz } = useTests();
  const [activeTab, setActiveTab] = useState<'quizzes' | 'submissions'>('quizzes');
  const [search, setSearch] = useState('');
  const [inspectQuiz, setInspectQuiz] = useState<Quiz | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const handleDeleteQuiz = async (quizId: string) => {
    setDeletingId(quizId);
    try {
      await deleteQuiz(quizId);
      if (inspectQuiz?.id === quizId) {
        setInspectQuiz(null);
      }
    } finally {
      setDeletingId(null);
      setConfirmDeleteId(null);
    }
  };

  const filteredQuizzes = quizzes.filter(
    (q) =>
      q.title.toLowerCase().includes(search.toLowerCase()) ||
      q.courseCode.toLowerCase().includes(search.toLowerCase())
  );

  const filteredAttempts = attempts.filter(
    (a) =>
      a.studentName.toLowerCase().includes(search.toLowerCase()) ||
      a.studentEmail.toLowerCase().includes(search.toLowerCase()) ||
      a.quizTitle.toLowerCase().includes(search.toLowerCase())
  );

  const inspectAttempts = inspectQuiz
    ? attempts.filter((a) => a.quizId === inspectQuiz.id)
    : [];

  return (
    <div className="bg-surface rounded-[var(--radius-card)] border border-rule overflow-hidden">
      {/* Header */}
      <div className="px-6 py-4 border-b border-rule flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h3 className="text-base font-semibold text-ink">
            Assessment &amp; quiz performance
          </h3>
          <p className="text-xs text-muted mt-0.5">
            Institutional assessment results, pass rates, and cohort submissions.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenCreateModal}
          id="admin-create-test-csv-btn"
          className="inline-flex items-center gap-2 h-9 px-3.5 rounded-[var(--radius-control)] text-xs font-semibold text-brand-dark bg-brand-mint hover:bg-brand-mint-hover transition-colors cursor-pointer whitespace-nowrap self-start md:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Create test via CSV</span>
        </button>
      </div>

      {/* 4 Summary Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-rule bg-paper border-b border-rule">
        <div className="p-4 sm:p-5">
          <div className="flex items-center justify-between text-ink-2 text-xs font-medium">
            <span>Published quizzes</span>
            <Layers className="w-4 h-4 text-muted" />
          </div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="text-2xl font-semibold font-mono text-ink num">
              {stats.totalQuizzes}
            </span>
            <span className="text-xs text-muted">assessments</span>
          </div>
        </div>

        <div className="p-4 sm:p-5">
          <div className="flex items-center justify-between text-ink-2 text-xs font-medium">
            <span>Student attempts</span>
            <Users className="w-4 h-4 text-muted" />
          </div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="text-2xl font-semibold font-mono text-ink num">
              {stats.totalAttempts}
            </span>
            <span className="text-xs text-brand-mint-text font-medium">all cohorts</span>
          </div>
        </div>

        <div className="p-4 sm:p-5">
          <div className="flex items-center justify-between text-ink-2 text-xs font-medium">
            <span>Overall pass rate</span>
            <Award className="w-4 h-4 text-brand-mint-text" />
          </div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="text-2xl font-semibold font-mono text-ink num">
              {stats.passRate}%
            </span>
            <span className="text-xs text-brand-mint-text font-medium">cohort average</span>
          </div>
        </div>

        <div className="p-4 sm:p-5">
          <div className="flex items-center justify-between text-ink-2 text-xs font-medium">
            <span>Average score</span>
            <TrendingUp className="w-4 h-4 text-muted" />
          </div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="text-2xl font-semibold font-mono text-ink num">
              {stats.avgScore}%
            </span>
            <span className="text-xs text-muted">across submissions</span>
          </div>
        </div>
      </div>

      {/* Tabs & Search Controls */}
      <div className="px-4 py-3 sm:px-6 bg-surface border-b border-rule flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-paper-3 rounded-[var(--radius-control)] self-start">
          <button
            type="button"
            onClick={() => setActiveTab('quizzes')}
            className={`px-3 py-1 rounded-[6px] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'quizzes'
                ? 'bg-surface text-ink'
                : 'text-ink-2 hover:text-ink'
            }`}
          >
            Quizzes ({quizzes.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('submissions')}
            className={`px-3 py-1 rounded-[6px] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'submissions'
                ? 'bg-surface text-ink'
                : 'text-ink-2 hover:text-ink'
            }`}
          >
            Submissions ({attempts.length})
          </button>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder={
              activeTab === 'quizzes' ? 'Search by quiz or course…' : 'Search student or test…'
            }
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full h-9 text-xs pl-8 pr-3 rounded-[var(--radius-control)] border border-rule-2 bg-surface text-ink placeholder:text-muted field-input"
            aria-label="Filter quizzes and submissions"
          />
        </div>
      </div>

      {/* Tab 1: Quizzes Table */}
      {activeTab === 'quizzes' && (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-rule bg-paper text-muted text-xs font-medium">
                <th className="py-3 px-6">Assessment title</th>
                <th className="py-3 px-6">Cohort</th>
                <th className="py-3 px-6">Duration</th>
                <th className="py-3 px-6">Attempts</th>
                <th className="py-3 px-6">Avg score</th>
                <th className="py-3 px-6">Pass rate</th>
                <th className="py-3 px-6 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rule">
              {filteredQuizzes.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-muted">
                    No quizzes found matching your search.
                  </td>
                </tr>
              ) : (
                filteredQuizzes.map((quiz) => {
                  const quizAttempts = attempts.filter((a) => a.quizId === quiz.id);
                  const attemptCount = quizAttempts.length;
                  const avgQuizScore =
                    attemptCount > 0
                      ? Math.round(quizAttempts.reduce((s, a) => s + a.score, 0) / attemptCount)
                      : 0;
                  const quizPassRate =
                    attemptCount > 0
                      ? Math.round(
                          (quizAttempts.filter((a) => a.passed).length / attemptCount) * 100
                        )
                      : 0;

                  return (
                  <tr key={quiz.id} className="hover:bg-paper/70 transition-colors">
                    <td className="py-3.5 px-6">
                      <div className="font-semibold text-ink">{quiz.title}</div>
                      <div className="text-xs text-muted mt-0.5 num">
                        {quiz.questions.length} questions, {quiz.totalPoints} total points
                      </div>
                    </td>
                    <td className="py-3.5 px-6">
                      <span className="font-mono px-2 py-0.5 rounded-[6px] text-[11px] font-semibold bg-brand-mint-light text-brand-mint-text">
                        {quiz.courseCode}
                      </span>
                    </td>
                    <td className="py-3.5 px-6 text-ink-2 num">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-muted" />
                        {quiz.timeLimitMinutes} mins
                      </span>
                    </td>
                    <td className="py-3.5 px-6 font-mono font-semibold text-ink num">
                      {attemptCount}
                    </td>
                    <td className="py-3.5 px-6">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-semibold text-ink num">{avgQuizScore}%</span>
                        <div className="w-16 h-1.5 bg-paper-3 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-brand-mint rounded-full"
                            style={{ width: `${Math.min(100, avgQuizScore)}%` }}
                          />
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-6 font-mono font-semibold text-brand-mint-text num">
                      {quizPassRate}%
                    </td>
                    <td className="py-3.5 px-6 text-right">
                      <div className="inline-flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setInspectQuiz(quiz)}
                          className="inline-flex items-center gap-1 h-8 text-xs font-medium text-ink-2 bg-paper hover:bg-paper-3 px-2.5 rounded-[var(--radius-control)] border border-rule-2 transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <span>Submissions</span>
                          <ExternalLink className="w-3 h-3 text-muted" />
                        </button>

                        {confirmDeleteId === quiz.id ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={deletingId === quiz.id}
                              onClick={() => handleDeleteQuiz(quiz.id)}
                              className="inline-flex items-center gap-1 h-8 text-xs font-semibold text-surface bg-error hover:bg-error/90 px-2.5 rounded-[var(--radius-control)] transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60"
                            >
                              <Trash2 className="w-3 h-3" />
                              <span>{deletingId === quiz.id ? 'Deleting…' : 'Confirm'}</span>
                            </button>
                            <button
                              type="button"
                              disabled={deletingId === quiz.id}
                              onClick={() => setConfirmDeleteId(null)}
                              className="inline-flex items-center h-8 text-xs font-medium text-ink-2 bg-paper hover:bg-paper-3 px-2.5 rounded-[var(--radius-control)] border border-rule-2 transition-colors cursor-pointer whitespace-nowrap"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(quiz.id)}
                            className="inline-flex items-center gap-1 h-8 text-xs font-medium text-error bg-error-soft hover:bg-error/15 px-2.5 rounded-[var(--radius-control)] border border-error/25 transition-colors cursor-pointer whitespace-nowrap"
                            aria-label={`Delete quiz ${quiz.title}`}
                            title="Delete quiz"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>Delete</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Tab 2: Recent Student Submissions Table */}
      {activeTab === 'submissions' && (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-rule bg-paper text-muted text-xs font-medium">
                <th className="py-3 px-6">Student</th>
                <th className="py-3 px-6">Assessment</th>
                <th className="py-3 px-6">Cohort</th>
                <th className="py-3 px-6">Score</th>
                <th className="py-3 px-6">Status</th>
                <th className="py-3 px-6">Completed at</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rule">
              {filteredAttempts.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-muted">
                    No submissions found.
                  </td>
                </tr>
              ) : (
                filteredAttempts.map((attempt) => (
                  <tr key={attempt.id} className="hover:bg-paper/70 transition-colors">
                    <td className="py-3.5 px-6">
                      <div className="font-semibold text-ink">{attempt.studentName}</div>
                      <div className="text-xs text-muted">{attempt.studentEmail}</div>
                    </td>
                    <td className="py-3.5 px-6 text-ink-2 font-medium max-w-xs truncate">
                      {attempt.quizTitle}
                    </td>
                    <td className="py-3.5 px-6">
                      <span className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded-[6px] bg-paper-3 text-ink-2">
                        {attempt.courseCode}
                      </span>
                    </td>
                    <td className="py-3.5 px-6 font-mono font-semibold text-ink num">
                      {attempt.score}%{' '}
                      <span className="text-xs text-muted font-sans font-normal">
                        ({attempt.pointsScored}/{attempt.totalPoints} pts)
                      </span>
                    </td>
                    <td className="py-3.5 px-6">
                      {attempt.passed ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-brand-mint-light text-brand-mint-text">
                          <CheckCircle2 className="w-3 h-3" />
                          Passed
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-error-soft text-error">
                          <XCircle className="w-3 h-3" />
                          Failed
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-6 font-mono text-xs text-muted num">
                      {attempt.completedAt}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Drilldown Modal */}
      {inspectQuiz && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-brand-dark/55"
          onClick={() => setInspectQuiz(null)}
        >
          <div
            className="bg-surface rounded-[var(--radius-card)] max-w-3xl w-full shadow-lg overflow-hidden flex flex-col max-h-[85dvh]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-6 border-b border-rule flex items-center justify-between gap-4">
              <div>
                <span className="text-[11px] font-mono font-semibold px-2 py-0.5 rounded-[6px] bg-brand-mint-light text-brand-mint-text">
                  {inspectQuiz.courseCode}
                </span>
                <h3 className="text-base font-semibold text-ink mt-1.5">{inspectQuiz.title}</h3>
                <p className="text-xs text-muted mt-0.5 num">
                  Total submissions: {inspectAttempts.length}, pass criterion: {inspectQuiz.passingPercentage}%
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInspectQuiz(null)}
                className="p-1.5 rounded-[8px] text-muted hover:text-ink hover:bg-paper-3 transition-colors cursor-pointer"
                aria-label="Close submissions modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto flex-1">
              {inspectAttempts.length === 0 ? (
                <div className="py-12 text-center text-muted text-xs">
                  No learner submissions recorded for this test yet.
                </div>
              ) : (
                <div className="divide-y divide-rule">
                  {inspectAttempts.map((att) => (
                    <div
                      key={att.id}
                      className="py-3 flex items-center justify-between text-xs gap-3"
                    >
                      <div>
                        <div className="font-semibold text-ink">{att.studentName}</div>
                        <div className="text-xs text-muted">{att.studentEmail}</div>
                      </div>
                      <div className="flex items-center gap-4 text-right">
                        <div>
                          <div className="font-mono font-semibold text-ink num">{att.score}%</div>
                          <div className="text-[11px] text-muted font-mono num">
                            {att.completedAt}
                          </div>
                        </div>
                        {att.passed ? (
                          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-brand-mint-light text-brand-mint-text">
                            Passed
                          </span>
                        ) : (
                          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-error-soft text-error">
                            Retake req.
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="p-4 border-t border-rule flex items-center justify-between gap-3">
              {confirmDeleteId === inspectQuiz.id ? (
                <div className="inline-flex items-center gap-2">
                  <button
                    type="button"
                    disabled={deletingId === inspectQuiz.id}
                    onClick={() => handleDeleteQuiz(inspectQuiz.id)}
                    className="inline-flex items-center gap-1.5 h-9 px-3 rounded-[var(--radius-control)] text-xs font-semibold text-surface bg-error hover:bg-error/90 transition-colors cursor-pointer disabled:opacity-60"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{deletingId === inspectQuiz.id ? 'Deleting…' : 'Confirm delete quiz'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={deletingId === inspectQuiz.id}
                    onClick={() => setConfirmDeleteId(null)}
                    className="h-9 px-3 rounded-[var(--radius-control)] text-xs font-medium text-ink-2 bg-paper hover:bg-paper-3 border border-rule-2 transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDeleteId(inspectQuiz.id)}
                  className="inline-flex items-center gap-1.5 h-9 px-3 rounded-[var(--radius-control)] text-xs font-semibold text-error bg-error-soft hover:bg-error/15 border border-error/25 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete quiz</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setInspectQuiz(null)}
                className="h-9 px-4 rounded-[var(--radius-control)] text-xs font-semibold text-ink-2 hover:bg-paper-3 transition-colors cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
