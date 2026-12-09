'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { AppShell } from '@/components/layout/AppShell';
import { useAuth } from '@/context/AuthContext';
import { useTests } from '@/context/TestContext';
import { Quiz } from '@/types';
import { TestTakingModal } from '@/components/quiz/TestTakingModal';
import { CsvQuizUploadModal } from '@/components/admin/CsvQuizUploadModal';
import { AdminQuizStatsCard } from '@/components/admin/AdminQuizStatsCard';
import {
  FileCheck,
  Clock,
  Award,
  CheckCircle2,
  XCircle,
  HelpCircle,
  ArrowRight,
  Plus,
  Search,
} from 'lucide-react';

export default function TestsPage() {
  const router = useRouter();
  const { user, role } = useAuth();
  const { quizzes, attempts } = useTests();

  useEffect(() => {
    router.replace('/assessments?tab=quizzes');
  }, [router]);

  const isAdmin = role === 'admin' || user?.role === 'admin';

  const [selectedQuizForTest, setSelectedQuizForTest] = useState<Quiz | null>(null);
  const [isCsvModalOpen, setIsCsvModalOpen] = useState(false);
  const [filter, setFilter] = useState<'All' | 'Pending' | 'Completed'>('All');
  const [search, setSearch] = useState('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  const studentEmail = user?.email || '';
  const myAttempts = studentEmail
    ? attempts.filter(
        (a) => a.studentEmail && a.studentEmail.toLowerCase() === studentEmail.toLowerCase()
      )
    : [];

  const isQuizCompletedByMe = (quizId: string) => {
    return myAttempts.some((a) => a.quizId === quizId);
  };

  const getMyLatestAttempt = (quizId: string) => {
    return myAttempts.find((a) => a.quizId === quizId);
  };

  const filteredQuizzes = quizzes.filter((quiz) => {
    const matchesSearch =
      quiz.title.toLowerCase().includes(search.toLowerCase()) ||
      quiz.courseCode.toLowerCase().includes(search.toLowerCase());

    const completed = isQuizCompletedByMe(quiz.id);
    if (filter === 'Pending') return matchesSearch && !completed;
    if (filter === 'Completed') return matchesSearch && completed;
    return matchesSearch;
  });

  return (
    <AppShell>
      <div className="space-y-6 max-w-7xl mx-auto pb-12">
        {toastMessage && (
          <div className="fixed bottom-6 right-6 z-[60] frosted-glass-dark text-brand-dark-ink px-4 py-3 rounded-[var(--radius-control)] shadow-lg flex items-center gap-3">
            <CheckCircle2 className="w-4 h-4 text-brand-mint shrink-0" />
            <span className="text-xs font-medium">{toastMessage}</span>
          </div>
        )}

        <div className="forest-nano rounded-[var(--radius-card)] px-6 py-5 border border-brand-dark-border text-brand-dark-ink flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5 mb-1.5 flex-wrap">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-brand-mint text-brand-dark">
                <FileCheck className="w-3.5 h-3.5" />
                {isAdmin ? 'Institutional assessments' : 'Learner examinations'}
              </span>
              <span className="text-xs text-brand-dark-ink/70">Term: Fall 2026</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-brand-dark-ink">
              {isAdmin ? 'Assessments & Examination Management' : 'Course Quizzes & Milestone Assessments'}
            </h1>
            <p className="text-xs sm:text-sm text-brand-dark-ink/75 mt-1">
              {isAdmin
                ? 'Create timed tests via CSV, monitor cohort scores, and analyze pass rates.'
                : 'Take timed course evaluations to validate domain mastery.'}
            </p>
          </div>

          {isAdmin && (
            <button
              type="button"
              onClick={() => setIsCsvModalOpen(true)}
              id="admin-upload-quiz-csv-btn"
              className="inline-flex items-center gap-2 h-9 px-4 rounded-[var(--radius-control)] text-xs font-semibold text-brand-dark bg-brand-mint hover:bg-brand-mint-hover transition-colors self-start md:self-auto cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>Create test via CSV</span>
            </button>
          )}
        </div>

        {isAdmin ? (
          <AdminQuizStatsCard onOpenCreateModal={() => setIsCsvModalOpen(true)} />
        ) : (
          <div className="space-y-6">
            <div className="bg-surface rounded-[var(--radius-card)] border border-rule grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-rule overflow-hidden">
              <div className="p-5 flex items-center justify-between gap-4">
                <div>
                  <div className="text-xs text-muted font-medium">Completed quizzes</div>
                  <div className="text-2xl font-semibold font-mono text-ink mt-1 num">
                    {myAttempts.length} of {quizzes.length}
                  </div>
                </div>
                <Award className="w-5 h-5 text-brand-mint-text shrink-0" />
              </div>

              <div className="p-5 flex items-center justify-between gap-4">
                <div>
                  <div className="text-xs text-muted font-medium">Average grade</div>
                  <div className="text-2xl font-semibold font-mono text-ink mt-1 num">
                    {myAttempts.length > 0
                      ? `${Math.round(
                          myAttempts.reduce((sum, a) => sum + a.score, 0) / myAttempts.length
                        )}%`
                      : 'N/A'}
                  </div>
                </div>
                <CheckCircle2 className="w-5 h-5 text-brand-mint-text shrink-0" />
              </div>

              <div className="p-5 flex items-center justify-between gap-4">
                <div>
                  <div className="text-xs text-muted font-medium">Pending assessments</div>
                  <div className="text-2xl font-semibold font-mono text-ink mt-1 num">
                    {Math.max(0, quizzes.length - myAttempts.length)}
                  </div>
                </div>
                <Clock className="w-5 h-5 text-warning shrink-0" />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-1 p-1 bg-paper-3 rounded-[var(--radius-control)] self-start">
                {(['All', 'Pending', 'Completed'] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setFilter(tab)}
                    className={`h-8 px-3.5 rounded-[6px] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      filter === tab
                        ? 'bg-brand-dark text-brand-dark-ink'
                        : 'text-ink-2 hover:text-ink'
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>

              <div className="relative w-full sm:w-72">
                <Search className="w-3.5 h-3.5 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Search by title or course…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full h-9 text-xs pl-8 pr-3 rounded-[var(--radius-control)] bg-surface border border-rule-2 text-ink placeholder:text-muted field-input"
                  aria-label="Search tests"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {filteredQuizzes.length === 0 ? (
                <div className="col-span-full bg-surface rounded-[var(--radius-card)] p-12 border border-rule text-center text-muted text-xs">
                  No quizzes found matching this filter.
                </div>
              ) : (
                filteredQuizzes.map((quiz) => {
                  const latestAttempt = getMyLatestAttempt(quiz.id);
                  const isCompleted = !!latestAttempt;

                  return (
                    <div
                      key={quiz.id}
                      className="bg-surface rounded-[var(--radius-card)] p-6 border border-rule card-hover flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-3">
                          <span className="font-mono px-2.5 py-0.5 rounded-[6px] text-xs font-semibold bg-brand-mint-light text-brand-mint-text">
                            {quiz.courseCode}
                          </span>

                          {isCompleted ? (
                            latestAttempt.passed ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-brand-mint-light text-brand-mint-text num">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Passed ({latestAttempt.score}%)
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-error-soft text-error num">
                                <XCircle className="w-3.5 h-3.5" />
                                Retake ({latestAttempt.score}%)
                              </span>
                            )
                          ) : (
                            <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-warning-soft text-warning">
                              Pending
                            </span>
                          )}
                        </div>

                        <h3 className="text-base font-semibold text-ink leading-snug">
                          {quiz.title}
                        </h3>
                        <p className="text-xs text-muted mt-2 line-clamp-2 leading-relaxed">
                          {quiz.description}
                        </p>

                        <div className="flex flex-wrap items-center gap-4 mt-4 pt-3 border-t border-rule text-xs text-ink-2 num">
                          <span className="inline-flex items-center gap-1.5">
                            <Clock className="w-3.5 h-3.5 text-brand-mint-text" />
                            {quiz.timeLimitMinutes} mins
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <HelpCircle className="w-3.5 h-3.5 text-muted" />
                            {quiz.questions.length} questions
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <Award className="w-3.5 h-3.5 text-warning" />
                            Pass: {quiz.passingPercentage}%
                          </span>
                        </div>
                      </div>

                      <div className="mt-5 pt-4 border-t border-rule flex items-center justify-between gap-3">
                        <span className="text-xs text-muted num">
                          {isCompleted
                            ? `Taken: ${latestAttempt.completedAt.split('•')[0]}`
                            : 'Untimed until started'}
                        </span>

                        <button
                          type="button"
                          onClick={() => setSelectedQuizForTest(quiz)}
                          id={`start-quiz-${quiz.id}`}
                          className={`inline-flex items-center gap-2 h-9 px-4 rounded-[var(--radius-control)] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                            isCompleted
                              ? 'bg-paper-3 text-ink hover:bg-rule'
                              : 'bg-brand-mint text-brand-dark hover:bg-brand-mint-hover'
                          }`}
                        >
                          <span>{isCompleted ? 'Retake test' : 'Start test'}</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {myAttempts.length > 0 && (
              <div className="bg-surface rounded-[var(--radius-card)] border border-rule overflow-hidden mt-8">
                <div className="px-6 py-4 border-b border-rule flex items-center justify-between">
                  <h4 className="text-sm font-semibold text-ink">Your assessment records</h4>
                  <span className="text-xs text-muted num">
                    {myAttempts.length} submissions
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-rule bg-paper text-muted font-medium">
                        <th className="py-3 px-6">Assessment</th>
                        <th className="py-3 px-6">Cohort</th>
                        <th className="py-3 px-6">Score</th>
                        <th className="py-3 px-6">Result</th>
                        <th className="py-3 px-6">Completed at</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-rule">
                      {myAttempts.map((att) => (
                        <tr key={att.id} className="hover:bg-paper/70">
                          <td className="py-3.5 px-6 font-semibold text-ink">
                            {att.quizTitle}
                          </td>
                          <td className="py-3.5 px-6 font-mono text-ink-2">{att.courseCode}</td>
                          <td className="py-3.5 px-6 font-mono font-semibold text-ink num">
                            {att.score}% ({att.pointsScored}/{att.totalPoints} pts)
                          </td>
                          <td className="py-3.5 px-6">
                            {att.passed ? (
                              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-brand-mint-light text-brand-mint-text">
                                Passed
                              </span>
                            ) : (
                              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-error-soft text-error">
                                Retake
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-6 font-mono text-muted text-xs num">
                            {att.completedAt}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        <TestTakingModal
          quiz={selectedQuizForTest}
          isOpen={!!selectedQuizForTest}
          onClose={() => setSelectedQuizForTest(null)}
          onCompleted={(att) => {
            showToast(`Assessment submitted! Score: ${att.score}% (${att.passed ? 'Passed' : 'Retake'})`);
          }}
        />

        <CsvQuizUploadModal
          isOpen={isCsvModalOpen}
          onClose={() => setIsCsvModalOpen(false)}
          onSuccess={() => showToast('New assessment created and published to students!')}
        />
      </div>
    </AppShell>
  );
}
