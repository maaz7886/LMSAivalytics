'use client';

import React, { useState, useEffect } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { useAuth } from '@/context/AuthContext';
import { useTests } from '@/context/TestContext';
import { useProjectSubmissions } from '@/context/ProjectSubmissionsContext';
import { ProjectSubmissionsLearnerView } from '@/components/assessments/ProjectSubmissionsLearnerView';
import { ProjectSubmissionsAdminView } from '@/components/assessments/ProjectSubmissionsAdminView';
import { AdminQuizStatsCard } from '@/components/admin/AdminQuizStatsCard';
import { CsvQuizUploadModal } from '@/components/admin/CsvQuizUploadModal';
import { TestTakingModal } from '@/components/quiz/TestTakingModal';
import { Quiz } from '@/types';
import {
  FolderKanban,
  FileCheck,
  Award,
  Clock,
  CheckCircle2,
  XCircle,
  HelpCircle,
  ArrowRight,
  Search,
} from 'lucide-react';

export default function AssessmentsPage() {
  const { user, role } = useAuth();
  const { quizzes, attempts } = useTests();
  const { stats: projectStats } = useProjectSubmissions();

  const isAdmin = role === 'admin' || user?.role === 'admin';
  const [activeSection, setActiveSection] = useState<'projects' | 'quizzes'>('projects');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('tab') === 'quizzes') {
        setActiveSection('quizzes');
      }
    }
  }, []);

  const [selectedQuizForTest, setSelectedQuizForTest] = useState<Quiz | null>(null);
  const [isCsvQuizModalOpen, setIsCsvQuizModalOpen] = useState(false);
  const [quizFilter, setQuizFilter] = useState<'All' | 'Pending' | 'Completed'>('All');
  const [quizSearch, setQuizSearch] = useState('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  const studentEmail = user?.email || '';
  const myQuizAttempts = studentEmail
    ? attempts.filter(
        (a) => a.studentEmail && a.studentEmail.toLowerCase() === studentEmail.toLowerCase()
      )
    : [];

  const isQuizCompletedByMe = (quizId: string) => {
    return myQuizAttempts.some((a) => a.quizId === quizId);
  };

  const getMyLatestQuizAttempt = (quizId: string) => {
    return myQuizAttempts.find((a) => a.quizId === quizId);
  };

  const filteredQuizzes = quizzes.filter((quiz) => {
    const matchesSearch =
      quiz.title.toLowerCase().includes(quizSearch.toLowerCase()) ||
      quiz.courseCode.toLowerCase().includes(quizSearch.toLowerCase());

    const completed = isQuizCompletedByMe(quiz.id);
    if (quizFilter === 'Pending') return matchesSearch && !completed;
    if (quizFilter === 'Completed') return matchesSearch && completed;
    return matchesSearch;
  });

  return (
    <AppShell>
      <div className="space-y-6 max-w-7xl mx-auto pb-12">
        {toastMessage && (
          <div className="fixed bottom-6 right-6 z-50 bg-brand-dark text-brand-dark-ink px-4 py-3 rounded-[var(--radius-control)] shadow-lg border border-brand-mint/30 flex items-center gap-3">
            <CheckCircle2 className="w-4 h-4 text-brand-mint shrink-0" />
            <span className="text-xs font-medium">{toastMessage}</span>
          </div>
        )}

        {/* Header & Section Switcher */}
        <div className="forest-nano rounded-[var(--radius-card)] px-6 py-5 border border-brand-dark-border text-brand-dark-ink flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5 mb-1.5 flex-wrap">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-brand-mint text-brand-dark">
                <FileCheck className="w-3.5 h-3.5" />
                AI-Native Project Management
              </span>
              <span className="text-xs text-brand-dark-ink/70">4 certifications</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-brand-dark-ink">
              {isAdmin ? 'Assessment & Review Desk' : 'Assessments & Deliverables'}
            </h1>
            <p className="text-xs sm:text-sm text-brand-dark-ink/75 mt-1">
              {isAdmin
                ? 'Configure module subparts, inspect deliverables, and grade learner submissions.'
                : 'Submit guided project deliverables across 3 modules and complete timed milestone quizzes.'}
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 frosted-glass-dark rounded-[var(--radius-control)] self-start md:self-center shrink-0">
            <button
              type="button"
              onClick={() => setActiveSection('projects')}
              id="tab-guided-projects"
              className={`flex items-center gap-2 h-8 px-3 rounded-[6px] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                activeSection === 'projects'
                  ? 'bg-brand-mint text-brand-dark'
                  : 'text-brand-dark-ink/80 hover:text-brand-dark-ink'
              }`}
            >
              <FolderKanban className="w-3.5 h-3.5 text-brand-mint-text" />
              <span>Projects</span>
              <span className="px-1.5 py-0.5 rounded-full text-[11px] bg-brand-mint-light text-brand-mint-text num">
                {projectStats.totalSubparts}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveSection('quizzes')}
              id="tab-milestone-quizzes"
              className={`flex items-center gap-2 h-8 px-3 rounded-[6px] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                activeSection === 'quizzes'
                  ? 'bg-surface text-ink'
                  : 'text-ink-2 hover:text-ink'
              }`}
            >
              <FileCheck className="w-3.5 h-3.5 text-brand-mint-text" />
              <span>Quizzes</span>
              <span className="px-1.5 py-0.5 rounded-full text-[11px] bg-surface text-ink-2 num">
                {quizzes.length}
              </span>
            </button>
          </div>
        </div>

        {/* View 1: Guided Project Submissions */}
        {activeSection === 'projects' && (
          <div>
            {isAdmin ? (
              <ProjectSubmissionsAdminView />
            ) : (
              <ProjectSubmissionsLearnerView />
            )}
          </div>
        )}

        {/* View 2: Timed Milestone Quizzes */}
        {activeSection === 'quizzes' && (
          <div>
            {isAdmin ? (
              <AdminQuizStatsCard
                onOpenCreateModal={() => setIsCsvQuizModalOpen(true)}
              />
            ) : (
              <div className="space-y-6">
                {/* Unified 3-column Quiz Summary Strip */}
                <div className="bg-surface rounded-[var(--radius-card)] border border-rule grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-rule overflow-hidden">
                  <div className="p-5 flex items-center justify-between gap-4">
                    <div>
                      <div className="text-xs text-muted font-medium">Completed quizzes</div>
                      <div className="text-2xl font-semibold font-mono text-ink mt-1 num">
                        {myQuizAttempts.length} of {quizzes.length}
                      </div>
                    </div>
                    <Award className="w-5 h-5 text-brand-mint-text shrink-0" />
                  </div>

                  <div className="p-5 flex items-center justify-between gap-4">
                    <div>
                      <div className="text-xs text-muted font-medium">Average grade</div>
                      <div className="text-2xl font-semibold font-mono text-ink mt-1 num">
                        {myQuizAttempts.length > 0
                          ? `${Math.round(
                              myQuizAttempts.reduce((sum, a) => sum + a.score, 0) /
                                myQuizAttempts.length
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
                        {Math.max(0, quizzes.length - myQuizAttempts.length)}
                      </div>
                    </div>
                    <Clock className="w-5 h-5 text-warning shrink-0" />
                  </div>
                </div>

                {/* Filter & Search */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-1 p-1 bg-paper-3 rounded-[var(--radius-control)] self-start">
                    {(['All', 'Pending', 'Completed'] as const).map((tab) => (
                      <button
                        key={tab}
                        type="button"
                        onClick={() => setQuizFilter(tab)}
                        className={`h-8 px-3.5 rounded-[6px] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                          quizFilter === tab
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
                      placeholder="Search quizzes…"
                      value={quizSearch}
                      onChange={(e) => setQuizSearch(e.target.value)}
                      className="w-full h-9 text-xs pl-8 pr-3 rounded-[var(--radius-control)] bg-surface border border-rule-2 text-ink placeholder:text-muted field-input"
                      aria-label="Search quizzes"
                    />
                  </div>
                </div>

                {/* Quizzes Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {filteredQuizzes.length === 0 ? (
                    <div className="col-span-full bg-surface rounded-[var(--radius-card)] p-12 border border-rule text-center text-muted text-xs">
                      No quizzes found matching this filter.
                    </div>
                  ) : (
                    filteredQuizzes.map((quiz) => {
                      const latestAttempt = getMyLatestQuizAttempt(quiz.id);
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
              </div>
            )}
          </div>
        )}

        <TestTakingModal
          quiz={selectedQuizForTest}
          isOpen={!!selectedQuizForTest}
          onClose={() => setSelectedQuizForTest(null)}
          onCompleted={(att) => {
            showToast(
              `Assessment submitted! Score: ${att.score}% (${att.passed ? 'Passed' : 'Retake'})`
            );
          }}
        />

        {isAdmin && (
          <CsvQuizUploadModal
            isOpen={isCsvQuizModalOpen}
            onClose={() => setIsCsvQuizModalOpen(false)}
            onSuccess={() => showToast('New quiz created and published to students!')}
          />
        )}
      </div>
    </AppShell>
  );
}
