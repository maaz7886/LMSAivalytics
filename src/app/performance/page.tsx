'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { AppShell } from '@/components/layout/AppShell';
import { useAuth } from '@/context/AuthContext';
import { useTests } from '@/context/TestContext';
import { useProjectSubmissions } from '@/context/ProjectSubmissionsContext';
import { useAttendance } from '@/context/AttendanceContext';
import { useCourses } from '@/context/CourseContext';
import { buildStudentCertificates } from '@/data/certificatesData';
import { CertificateModal } from '@/components/profile/CertificateModal';
import { CertificateItem } from '@/types';
import { Award, CheckCircle, Eye, ArrowRight } from 'lucide-react';

function roundOneDecimal(value: number): number {
  return Math.round(value * 10) / 10;
}

export default function PerformancePage() {
  const { user, role } = useAuth();
  const { quizzes, attempts, stats: testStats, getAttemptsByStudent } = useTests();
  const { modules: projectModules, submissions, getSubmissionsByStudent } = useProjectSubmissions();
  const { getStudentAttendance, overallInstitutionAttendance, sessions } = useAttendance();
  const {
    modules: curriculumModules,
    isLessonCompleted,
    courseProgress,
    completedLessonsCount,
    totalLessons,
  } = useCourses();

  const [selectedCertificate, setSelectedCertificate] = useState<CertificateItem | null>(null);
  const [isCertificateModalOpen, setIsCertificateModalOpen] = useState(false);

  const isAdmin = role === 'admin' || user?.role === 'admin';
  const studentEmail = user?.email || '';

  const dynamicCertificates = useMemo(
    () =>
      buildStudentCertificates({
        modules: curriculumModules,
        isLessonCompleted,
        userId: user?.id,
      }),
    [curriculumModules, isLessonCompleted, user?.id]
  );

  const totalCertificatesCount = dynamicCertificates.length;
  const issuedCertificatesCount = dynamicCertificates.filter((c) => c.status === 'Issued').length;
  const certificateCompletionPercent =
    totalCertificatesCount > 0
      ? Math.round((issuedCertificatesCount / totalCertificatesCount) * 100)
      : 0;
  const pendingCertificatesCount = totalCertificatesCount - issuedCertificatesCount;

  // Real quiz metrics
  const relevantAttempts = useMemo(() => {
    return isAdmin ? attempts : getAttemptsByStudent(studentEmail);
  }, [isAdmin, attempts, getAttemptsByStudent, studentEmail]);

  const publishedQuizzesCount = useMemo(
    () => quizzes.filter((q) => q.status === 'Published').length,
    [quizzes]
  );

  const avgQuizScore = useMemo(() => {
    if (isAdmin) return testStats.avgScore;
    if (relevantAttempts.length === 0) return 0;
    const sum = relevantAttempts.reduce((acc, a) => acc + a.score, 0);
    return roundOneDecimal(sum / relevantAttempts.length);
  }, [isAdmin, testStats.avgScore, relevantAttempts]);

  const passedAttemptsCount = useMemo(
    () => relevantAttempts.filter((a) => a.passed).length,
    [relevantAttempts]
  );

  // Real attendance metrics
  const studentAttendance = useMemo(
    () => getStudentAttendance(studentEmail),
    [getStudentAttendance, studentEmail]
  );

  const attendancePercentage = isAdmin
    ? overallInstitutionAttendance
    : studentAttendance.percentage;

  // Real project submissions
  const relevantSubmissions = useMemo(() => {
    return isAdmin ? submissions : getSubmissionsByStudent(studentEmail);
  }, [isAdmin, submissions, getSubmissionsByStudent, studentEmail]);

  // Real per-module grade & evaluation breakdown
  const moduleRows = useMemo(() => {
    return curriculumModules.map((mod, idx) => {
      const modNumber = idx + 1;
      const lessonsTotal = mod.submodules.length;
      const lessonsDone = mod.submodules.filter((s) => isLessonCompleted(s.id)).length;
      const lessonPct = lessonsTotal > 0 ? Math.round((lessonsDone / lessonsTotal) * 100) : 0;

      // Match module quiz (by mod_N id convention or title tokens)
      const normalizedTitle = mod.title.toLowerCase();
      const matchedQuiz =
        quizzes.find((q) => q.id === `quiz_mod_${modNumber}`) ||
        quizzes.find((q) => q.title.toLowerCase().includes(normalizedTitle));

      const modQuizAttempts = matchedQuiz
        ? relevantAttempts.filter((a) => a.quizId === matchedQuiz.id)
        : [];

      let quizDisplay = matchedQuiz ? 'Not attempted' : 'No quiz';
      let quizNumeric: number | null = null;
      if (modQuizAttempts.length > 0) {
        quizNumeric = isAdmin
          ? roundOneDecimal(
              modQuizAttempts.reduce((acc, a) => acc + a.score, 0) / modQuizAttempts.length
            )
          : Math.max(...modQuizAttempts.map((a) => a.score));
        quizDisplay = `${quizNumeric}%`;
      }

      // Match project module
      const matchedProjectMod =
        projectModules.find((p) => p.id === mod.id || p.moduleNumber === modNumber) ||
        projectModules.find((p) => p.title.toLowerCase() === normalizedTitle);

      const modSubmissions = matchedProjectMod
        ? relevantSubmissions.filter((s) => s.moduleId === matchedProjectMod.id)
        : [];

      const scoredSubs = modSubmissions.filter(
        (s) => typeof s.score === 'number' && s.maxPoints > 0
      );

      let projectDisplay = matchedProjectMod ? 'Not submitted' : '—';
      let projectNumeric: number | null = null;
      if (scoredSubs.length > 0) {
        projectNumeric = roundOneDecimal(
          scoredSubs.reduce((acc, s) => acc + ((s.score ?? 0) / s.maxPoints) * 100, 0) /
            scoredSubs.length
        );
        projectDisplay = `${projectNumeric}%`;
      } else if (modSubmissions.length > 0) {
        const latestStatus = modSubmissions[0].status;
        if (latestStatus === 'APPROVED' || latestStatus === 'EXCELLENT') {
          projectDisplay = 'Approved';
        } else if (latestStatus === 'REVISION_REQUESTED') {
          projectDisplay = 'Revision needed';
        } else {
          projectDisplay = 'In review';
        }
      }

      const numericParts = [quizNumeric, projectNumeric].filter(
        (v): v is number => typeof v === 'number'
      );

      let overallDisplay = 'Not started';
      let overallHighlight = false;
      if (numericParts.length > 0) {
        const avg = roundOneDecimal(
          numericParts.reduce((a, b) => a + b, 0) / numericParts.length
        );
        overallDisplay = `${avg}%`;
        overallHighlight = avg >= 70;
      } else if (lessonsDone > 0 && lessonsDone === lessonsTotal) {
        overallDisplay = 'Lessons complete';
        overallHighlight = true;
      } else if (lessonsDone > 0 || modSubmissions.length > 0) {
        overallDisplay = 'In progress';
      }

      return {
        id: mod.id,
        title: `Module ${modNumber}: ${mod.title}`,
        lessonsDisplay: `${lessonsDone}/${lessonsTotal} (${lessonPct}%)`,
        quizDisplay,
        projectDisplay,
        overallDisplay,
        overallHighlight,
      };
    });
  }, [
    curriculumModules,
    isLessonCompleted,
    quizzes,
    relevantAttempts,
    isAdmin,
    projectModules,
    relevantSubmissions,
  ]);

  // Real standing label derived from evaluated quiz & project scores
  const standingLabel = useMemo(() => {
    if (isAdmin) return `Cohort overview (${attempts.length} quiz attempts)`;
    const scoredProjectPcts = relevantSubmissions
      .filter((s) => typeof s.score === 'number' && s.maxPoints > 0)
      .map((s) => ((s.score ?? 0) / s.maxPoints) * 100);
    const allScores = [...relevantAttempts.map((a) => a.score), ...scoredProjectPcts];
    if (allScores.length === 0) {
      return `Course progress: ${courseProgress}% (${completedLessonsCount}/${totalLessons} lessons)`;
    }
    const overallAvg = allScores.reduce((a, b) => a + b, 0) / allScores.length;
    if (overallAvg >= 85) return 'Academic standing: Distinction';
    if (overallAvg >= 70) return 'Academic standing: Good Standing';
    return 'Academic standing: Needs Review';
  }, [
    isAdmin,
    attempts.length,
    relevantSubmissions,
    relevantAttempts,
    courseProgress,
    completedLessonsCount,
    totalLessons,
  ]);

  const handleOpenCertificate = (cert: CertificateItem) => {
    setSelectedCertificate(cert);
    setIsCertificateModalOpen(true);
  };

  return (
    <AppShell>
      <div className="space-y-6 max-w-7xl mx-auto pb-12">
        {/* Header */}
        <div className="forest-nano rounded-[var(--radius-card)] px-6 py-5 border border-brand-dark-border text-brand-dark-ink flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-brand-dark-ink">
              Performance &amp; Credentials
            </h1>
            <p className="text-xs sm:text-sm text-brand-dark-ink/75 mt-1">
              {isAdmin
                ? 'Cohort-wide quiz results, live session attendance, and credential progress.'
                : 'Your live evaluation breakdown, attendance rate, and completion credentials.'}
            </p>
          </div>

          <span className="text-xs font-semibold px-3 py-1.5 rounded-full bg-brand-mint text-brand-dark inline-flex items-center gap-1.5 self-start sm:self-center">
            <CheckCircle className="w-3.5 h-3.5" />
            <span>{standingLabel}</span>
          </span>
        </div>

        {/* Summary KPI Strip */}
        <div className="bg-surface rounded-[var(--radius-card)] border border-rule grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-rule overflow-hidden">
          <div className="p-5">
            <span className="text-xs font-medium text-ink-2">
              {isAdmin ? 'Cohort quiz average' : 'Average quiz score'}
            </span>
            <div className="mt-2 flex items-baseline gap-2.5">
              <span className="text-3xl font-semibold text-ink font-mono num">
                {relevantAttempts.length > 0 ? `${avgQuizScore}%` : '0%'}
              </span>
              <span
                className={`text-xs font-semibold num ${
                  relevantAttempts.length === 0 ? 'text-muted' : 'text-brand-mint-text'
                }`}
              >
                {relevantAttempts.length === 0
                  ? 'No attempts yet'
                  : `${passedAttemptsCount}/${relevantAttempts.length} passed`}
              </span>
            </div>
            <p className="text-xs text-muted mt-1 num">
              {relevantAttempts.length} attempt{relevantAttempts.length === 1 ? '' : 's'} across{' '}
              {publishedQuizzesCount} published quiz{publishedQuizzesCount === 1 ? '' : 'zes'}
            </p>
          </div>

          <div className="p-5">
            <span className="text-xs font-medium text-ink-2">
              {isAdmin ? 'Cohort seminar attendance' : 'Live seminar attendance'}
            </span>
            <div className="mt-2 flex items-baseline gap-2.5">
              <span className="text-3xl font-semibold text-ink font-mono num">
                {attendancePercentage}%
              </span>
              <span
                className={`text-xs font-semibold ${
                  (isAdmin ? sessions.length : studentAttendance.totalSessions) === 0
                    ? 'text-muted'
                    : attendancePercentage >= 75
                    ? 'text-brand-mint-text'
                    : 'text-warning'
                }`}
              >
                {(isAdmin ? sessions.length : studentAttendance.totalSessions) === 0
                  ? 'No sessions recorded'
                  : attendancePercentage >= 75
                  ? 'On track'
                  : 'Below 75%'}
              </span>
            </div>
            <p className="text-xs text-muted mt-1 num">
              {isAdmin
                ? `Across ${sessions.length} scheduled session${sessions.length === 1 ? '' : 's'}`
                : `${studentAttendance.attendedSessions} of ${studentAttendance.totalSessions} sessions attended (75% target)`}
            </p>
          </div>

          <div className="p-5">
            <span className="text-xs font-medium text-ink-2">Program certificates</span>
            <div className="mt-2 flex items-baseline gap-2.5">
              <span className="text-3xl font-semibold text-ink font-mono num">
                {issuedCertificatesCount} / {totalCertificatesCount}
              </span>
              <span className="text-xs font-semibold text-brand-mint-text num">
                {certificateCompletionPercent}% completed
              </span>
            </div>
            <p className="text-xs text-muted mt-1 num">
              {pendingCertificatesCount} certification{pendingCertificatesCount === 1 ? '' : 's'} in active study
            </p>
          </div>
        </div>

        {/* Course Grades Breakdown */}
        <div className="bg-surface rounded-[var(--radius-card)] border border-rule overflow-hidden">
          <div className="px-6 py-4 border-b border-rule flex items-center justify-between gap-2">
            <h3 className="text-base font-semibold text-ink">
              Module &amp; evaluation breakdown
            </h3>
            <span className="text-xs text-muted font-medium">
              Term: {user?.term || 'Fall 2026'}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-rule text-xs font-medium text-muted bg-paper">
                  <th className="py-3 px-6">Module</th>
                  <th className="py-3 px-6">Lessons</th>
                  <th className="py-3 px-6">Milestone quiz</th>
                  <th className="py-3 px-6">Project rubric</th>
                  <th className="py-3 px-6 text-right">Overall</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-rule">
                {moduleRows.map((item) => (
                  <tr key={item.id} className="hover:bg-paper/70 transition-colors">
                    <td className="py-3.5 px-6 font-semibold text-ink">{item.title}</td>
                    <td className="py-3.5 px-6 font-mono text-ink-2 num">{item.lessonsDisplay}</td>
                    <td className="py-3.5 px-6 font-mono text-ink-2 num">{item.quizDisplay}</td>
                    <td className="py-3.5 px-6 font-mono text-muted num">{item.projectDisplay}</td>
                    <td
                      className={`py-3.5 px-6 font-mono font-semibold text-right num ${
                        item.overallHighlight ? 'text-brand-mint-text' : 'text-muted'
                      }`}
                    >
                      {item.overallDisplay}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Certificates & Verified Badges */}
        <div className="bg-surface rounded-[var(--radius-card)] border border-rule p-6">
          <div className="flex items-center justify-between mb-4 gap-3">
            <div>
              <h3 className="text-base font-semibold text-ink">
                Issued certificates &amp; verification
              </h3>
              <p className="text-xs text-muted mt-0.5">
                Live credential status derived from your completed curriculum modules.
              </p>
            </div>
            <Link
              href="/profile"
              className="inline-flex items-center gap-1 text-xs font-semibold text-brand-mint-text hover:underline whitespace-nowrap"
            >
              <span>Full details in Profile</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-1">
            {dynamicCertificates.map((cert) => (
              <div
                key={cert.id}
                className="p-5 rounded-[var(--radius-control)] border border-rule bg-paper flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-2.5 gap-2">
                    <span
                      className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                        cert.status === 'Issued'
                          ? 'bg-brand-mint-light text-brand-mint-text'
                          : 'bg-paper-3 text-muted'
                      }`}
                    >
                      {cert.status === 'Issued' ? 'Issued' : 'In progress'}
                    </span>
                    <span className="text-xs font-mono text-muted num">{cert.grade}</span>
                  </div>

                  <h4 className="text-sm font-semibold text-ink leading-snug">{cert.title}</h4>
                  {cert.certificationLabel && (
                    <p className="text-[11px] font-medium text-brand-mint-text mt-1 leading-snug">
                      {cert.certificationLabel}
                    </p>
                  )}
                  <p className="text-xs font-mono text-muted mt-1 num">ID: {cert.credentialId}</p>
                  {cert.outcome && (
                    <p className="text-[11px] text-ink-2 mt-2 leading-relaxed">
                      <span className="font-semibold text-ink">Outcome:</span> {cert.outcome}
                    </p>
                  )}
                </div>

                <div className="mt-4 pt-3 border-t border-rule flex items-center justify-between">
                  <span className="text-xs text-muted">{cert.issueDate}</span>
                  {cert.status === 'Issued' ? (
                    <button
                      type="button"
                      onClick={() => handleOpenCertificate(cert)}
                      className="text-xs font-semibold text-brand-mint-text hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>View certificate</span>
                    </button>
                  ) : (
                    <Link
                      href="/courses"
                      className="text-xs font-medium text-muted hover:text-ink flex items-center gap-1"
                    >
                      <Award className="w-3.5 h-3.5" />
                      <span>Continue track</span>
                    </Link>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        <CertificateModal
          isOpen={isCertificateModalOpen}
          onClose={() => setIsCertificateModalOpen(false)}
          certificate={selectedCertificate}
          user={user}
        />
      </div>
    </AppShell>
  );
}
