'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AppShell } from '@/components/layout/AppShell';
import { useAuth } from '@/context/AuthContext';
import { useAttendance } from '@/context/AttendanceContext';
import { useCourses } from '@/context/CourseContext';
import { useEnrollment } from '@/context/EnrollmentContext';
import { mockCertificates } from '@/data/mockData';
import { buildCertification04Item } from '@/data/certificatesData';
import { CertificateItem } from '@/types';
import { CertificateModal } from '@/components/profile/CertificateModal';
import { EditProfileModal } from '@/components/profile/EditProfileModal';
import {
  Mail,
  Phone,
  MapPin,
  Calendar,
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  ShieldCheck,
  Download,
  Edit3,
  Share2,
  ArrowRight,
  Eye,
  Layers,
  GraduationCap,
} from 'lucide-react';

export default function ProfilePage() {
  const { user } = useAuth();
  const { getStudentAttendance } = useAttendance();
  const {
    courses,
    courseProgress,
    totalLessons,
    completedLessonsCount,
    modules,
    isLessonCompleted,
  } = useCourses();
  const { students } = useEnrollment();
  const router = useRouter();

  const isAdmin = user?.role === 'admin';

  // Modal states
  const [selectedCertificate, setSelectedCertificate] = useState<CertificateItem | null>(null);
  const [isCertificateModalOpen, setIsCertificateModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Filters
  const [certStatusFilter, setCertStatusFilter] = useState<'All' | 'Issued' | 'Pending'>('All');

  const studentEmail = user?.email || '';
  const attendanceStats = getStudentAttendance(studentEmail);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  const handleOpenCertificate = (cert: CertificateItem) => {
    setSelectedCertificate(cert);
    setIsCertificateModalOpen(true);
  };

  const handleShareProfile = () => {
    if (typeof window !== 'undefined') {
      const url = window.location.href;
      navigator.clipboard.writeText(url);
      showToast('Profile verification link copied to clipboard!');
    }
  };

  // Dynamic user credentials based on real curriculum completion
  const dynamicCertificates: CertificateItem[] = React.useMemo(() => {
    const mod1Completed =
      modules[0] &&
      modules[0].submodules.length > 0 &&
      modules[0].submodules.every((s) => isLessonCompleted(s.id));
    const mod2Completed =
      modules[1] &&
      modules[1].submodules.length > 0 &&
      modules[1].submodules.every((s) => isLessonCompleted(s.id));
    const mod3Completed =
      modules[2] &&
      modules[2].submodules.length > 0 &&
      modules[2].submodules.every((s) => isLessonCompleted(s.id));
    const allCoreCompleted = Boolean(mod1Completed && mod2Completed && mod3Completed);

    const studentSuffix = user?.id ? user.id.slice(0, 4).toUpperCase() : 'STD';

    return [
      {
        id: 'cert_1',
        title: 'AI Foundations Certified',
        issueDate: mod1Completed ? 'Recently Issued' : 'Target: Month 1',
        credentialId: mod1Completed
          ? `AIV-CERT-2026-FND-${studentSuffix}`
          : 'AIV-CERT-2026-FND-PENDING',
        status: mod1Completed ? 'Issued' : 'Pending',
        grade: mod1Completed ? '100% (Distinction)' : 'In Progress',
        program: 'AI-Native Project Management Program',
        issuer: 'AIvalytics Senate & Curriculum Board',
        description:
          'Verified mastery in modern LLM reasoning, tokens, context windows, CTID & CO-STAR frameworks, SOP engineering, and single-agent architecture.',
        skills: ['Context Engineering', 'CTID Framework', 'SOP Engineering', 'AI Builder Stack', 'Agent Architecture'],
      },
      {
        id: 'cert_2',
        title: 'AI Agents & Orchestration Certified',
        issueDate: mod2Completed ? 'Recently Issued' : 'Target: Month 2',
        credentialId: mod2Completed
          ? `AIV-CERT-2026-AGN-${studentSuffix}`
          : 'AIV-CERT-2026-AGN-PENDING',
        status: mod2Completed ? 'Issued' : 'Pending',
        grade: mod2Completed ? '100% (Distinction)' : 'In Progress',
        program: 'AI-Native Project Management Program',
        issuer: 'AIvalytics Senate & Curriculum Board',
        description:
          'Design and deployment of multi-agent business automation topologies, webhook error boundaries, n8n production workflows, and enterprise RAG pipelines.',
        skills: ['Multi-Agent Systems', 'n8n Orchestration', 'RAG Architecture', 'Webhooks', 'Memory Systems'],
      },
      {
        id: 'cert_3',
        title: 'AI-Native Project Management Certified (Executive Capstone)',
        issueDate: mod3Completed ? 'Recently Issued' : 'Target: Month 3',
        credentialId: mod3Completed
          ? `AIV-CERT-2026-NPM-${studentSuffix}`
          : 'AIV-CERT-2026-NPM-PENDING',
        status: mod3Completed ? 'Issued' : 'Pending',
        grade: mod3Completed ? '100% (Distinction)' : 'In Progress',
        program: 'AI-Native Project Management Program',
        issuer: 'AIvalytics Senate & Curriculum Board',
        description:
          'Execution leadership, Tiered Autonomy Framework, Narrow-First Playbook, LLM-as-a-Judge validation, and live defense of production AI-native project.',
        skills: ['Tiered Autonomy', 'Narrow-First Playbook', 'LLM-as-a-Judge', 'Delivery Governance', 'GTM Execution'],
      },
      buildCertification04Item({
        issued: allCoreCompleted,
        credentialId: allCoreCompleted
          ? `AIV-CERT-2026-PM-${studentSuffix}`
          : 'AIV-CERT-2026-PM-PENDING',
        issueDate: allCoreCompleted ? 'Recently Issued' : 'Target: Graduation',
        grade: allCoreCompleted ? '100% (Distinction)' : 'In Progress',
      }),
    ];
  }, [modules, isLessonCompleted, user]);

  // Filtered certificates
  const filteredCertificates = dynamicCertificates.filter((cert) => {
    if (certStatusFilter === 'All') return true;
    return cert.status === certStatusFilter;
  });

  // Overall completed courses
  const totalCourses = courses.length;
  const issuedCertsCount = dynamicCertificates.filter((c) => c.status === 'Issued').length;
  const inProgressCertsCount = dynamicCertificates.filter((c) => c.status === 'Pending').length;

  return (
    <AppShell>
      <div className="space-y-8 max-w-7xl mx-auto pb-16">
        {toastMessage && (
          <div className="fixed bottom-6 right-6 z-[60] frosted-glass-dark text-brand-dark-ink px-4 py-3 rounded-[var(--radius-control)] shadow-lg flex items-center gap-3">
            <CheckCircle2 className="w-4 h-4 text-brand-mint shrink-0" />
            <span className="text-xs font-medium">{toastMessage}</span>
          </div>
        )}

        {/* Header & Breadcrumb */}
        <div className="forest-nano rounded-[var(--radius-card)] px-6 py-5 border border-brand-dark-border text-brand-dark-ink flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs text-brand-dark-ink/70 mb-1">
              <Link href="/" className="hover:text-brand-mint transition-colors">
                Dashboard
              </Link>
              <span>/</span>
              <span className="text-brand-mint font-medium">Profile &amp; credentials</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-brand-dark-ink">
              {isAdmin ? 'Faculty Administrator Profile' : 'Student Profile & Academic Standing'}
            </h1>
            <p className="text-xs sm:text-sm text-brand-dark-ink/75 mt-1">
              {isAdmin
                ? 'Manage institutional faculty credentials and administrator account details.'
                : 'Manage your academic record, enrolled syllabus, and verified certifications.'}
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={handleShareProfile}
              type="button"
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-[var(--radius-control)] text-xs font-semibold text-brand-dark-ink frosted-glass-dark hover:border-brand-mint/45 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Share2 className="w-3.5 h-3.5 text-brand-mint" />
              <span>Share profile</span>
            </button>

            <button
              onClick={() => setIsEditModalOpen(true)}
              type="button"
              className="inline-flex items-center gap-1.5 h-9 px-4 rounded-[var(--radius-control)] text-xs font-semibold text-brand-dark bg-brand-mint hover:bg-brand-mint-hover transition-colors cursor-pointer whitespace-nowrap"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Edit details</span>
            </button>
          </div>
        </div>

        {/* Profile Identity & Standing */}
        <div className="bg-surface rounded-[var(--radius-card)] border border-rule overflow-hidden">
          <div className="p-6 sm:p-8 flex flex-col lg:flex-row lg:items-start justify-between gap-6 sm:gap-8">
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5 flex-1 min-w-0">
              <div className="w-20 h-20 rounded-[var(--radius-card)] bg-brand-dark text-brand-mint flex items-center justify-center font-semibold text-2xl shrink-0">
                {user?.initials || (isAdmin ? 'AF' : 'LM')}
              </div>

              <div className="space-y-1.5 min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-xl sm:text-2xl font-semibold text-ink tracking-tight">
                    {user?.name || (isAdmin ? 'Admin Faculty' : 'Learner')}
                  </h2>

                  {isAdmin ? (
                    <span className="inline-flex items-center gap-1 text-xs font-medium px-2.5 py-0.5 rounded-full bg-brand-dark text-brand-mint">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>Faculty administrator</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs font-medium px-2.5 py-0.5 rounded-full bg-brand-mint-light text-brand-mint-text">
                      <GraduationCap className="w-3.5 h-3.5" />
                      <span>Learner account</span>
                    </span>
                  )}

                  {user?.studentId && (
                    <span className="text-xs font-mono text-ink-2 bg-paper-3 px-2.5 py-0.5 rounded-[6px] num">
                      ID: {user.studentId}
                    </span>
                  )}

                  {user?.department && (
                    <span className="text-xs font-medium text-ink-2 bg-paper-3 px-2.5 py-0.5 rounded-[6px]">
                      {user.department}
                    </span>
                  )}
                </div>

                {user?.headline && (
                  <p className="text-sm font-medium text-ink-2 leading-snug">
                    {user.headline}
                  </p>
                )}

                {user?.bio && (
                  <p className="text-xs text-muted max-w-2xl leading-relaxed pt-1">
                    {user.bio}
                  </p>
                )}
              </div>
            </div>

            <div className="bg-paper rounded-[var(--radius-control)] p-4 border border-rule shrink-0 w-full lg:w-80 space-y-2.5">
              {user?.email && (
                <div className="flex items-center gap-2.5 text-xs text-ink-2">
                  <Mail className="w-4 h-4 text-muted shrink-0" />
                  <span className="truncate">{user.email}</span>
                  <span className="text-[11px] font-semibold text-brand-mint-text bg-brand-mint-light px-2 py-0.5 rounded-full ml-auto shrink-0">
                    Verified
                  </span>
                </div>
              )}

              {user?.phone && (
                <div className="flex items-center gap-2.5 text-xs text-ink-2 num">
                  <Phone className="w-4 h-4 text-muted shrink-0" />
                  <span>{user.phone}</span>
                </div>
              )}

              {user?.location && (
                <div className="flex items-center gap-2.5 text-xs text-ink-2">
                  <MapPin className="w-4 h-4 text-muted shrink-0" />
                  <span>{user.location}</span>
                </div>
              )}

              {user?.joinedDate && (
                <div className="flex items-center gap-2.5 text-xs text-ink-2 num">
                  <Calendar className="w-4 h-4 text-muted shrink-0" />
                  <span>{isAdmin ? 'Joined:' : 'Enrolled:'} {user.joinedDate}</span>
                </div>
              )}

              {(user?.cohort || user?.term) && (
                <div className="pt-2 border-t border-rule flex items-center justify-between text-xs text-muted">
                  <span>{isAdmin ? 'Board' : 'Cohort'}</span>
                  <span className="font-semibold text-ink">{user.cohort || user.term}</span>
                </div>
              )}
            </div>
          </div>

          {/* Hairline-divided highlights strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-rule border-t border-rule bg-paper">
            {isAdmin ? (
              <>
                <div className="p-5">
                  <span className="text-xs font-medium text-muted flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-brand-mint-text" />
                    Administrative clearance
                  </span>
                  <div className="mt-1.5 flex items-baseline gap-2">
                    <span className="text-lg font-semibold text-ink">Faculty Director</span>
                    <span className="text-xs text-brand-mint-text font-medium">Full access</span>
                  </div>
                </div>

                <div className="p-5">
                  <span className="text-xs font-medium text-muted flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5 text-brand-mint-text" />
                    Curriculum lead
                  </span>
                  <div className="mt-1.5 flex items-baseline gap-2">
                    <span className="text-lg font-semibold text-ink font-mono">AINPM-101</span>
                    <span className="text-xs text-muted">Flagship program</span>
                  </div>
                </div>

                <div className="p-5">
                  <span className="text-xs font-medium text-muted flex items-center gap-1.5">
                    <Award className="w-3.5 h-3.5 text-brand-mint-text" />
                    Institutional capacity
                  </span>
                  <div className="mt-1.5 flex items-baseline gap-2">
                    <span className="text-lg font-semibold text-ink num">{students.length} enrolled</span>
                    <span className="text-xs text-muted">learners</span>
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="p-5">
                  <span className="text-xs font-medium text-muted flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-brand-mint-text" />
                    Live attendance
                  </span>
                  <div className="mt-1.5 flex items-baseline gap-2 num">
                    <span className="text-xl font-semibold text-ink font-mono">
                      {attendanceStats.percentage}%
                    </span>
                    <span className="text-xs text-muted">
                      ({attendanceStats.attendedSessions}/{attendanceStats.totalSessions} sessions)
                    </span>
                  </div>
                </div>

                <div className="p-5">
                  <span className="text-xs font-medium text-muted flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5 text-brand-mint-text" />
                    Enrolled program
                  </span>
                  <div className="mt-1.5 flex items-baseline gap-2">
                    <span className="text-xl font-semibold text-ink num">{totalCourses} course</span>
                    <span className="text-xs text-brand-mint-text font-medium">Active</span>
                  </div>
                </div>

                <div className="p-5">
                  <span className="text-xs font-medium text-muted flex items-center gap-1.5">
                    <Award className="w-3.5 h-3.5 text-brand-mint-text" />
                    Certifications
                  </span>
                  <div className="mt-1.5 flex items-baseline gap-2 num">
                    <span className="text-xl font-semibold text-ink">
                      {issuedCertsCount} earned
                    </span>
                    <span className="text-xs text-muted">
                      ({inProgressCertsCount} in progress)
                    </span>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Enrolled Program & Syllabus */}
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-ink">
                Enrolled program &amp; syllabus
              </h2>
              <p className="text-xs text-muted">
                Track curriculum completion milestones, instructors, and upcoming topics.
              </p>
            </div>
            <span className="text-xs font-medium px-2.5 py-0.5 rounded-full bg-paper-3 text-ink-2 self-start sm:self-center num">
              {courses.length} program
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {courses.map((course) => {
              const displayProgress = courses.length === 1 ? courseProgress : (course.progress ?? 0);
              const displayCompletedLessons = courses.length === 1 ? completedLessonsCount : (course.completedLessons ?? 0);
              const displayTotalLessons = courses.length === 1 ? totalLessons : (course.totalLessons ?? 0);
              const displayCompletedModules = modules.filter((m) => m.submodules.length > 0 && m.submodules.every((s) => s.isCompleted)).length;
              const displayTotalModules = modules.length || course.totalModules || 3;

              return (
                <div
                  key={course.id}
                  className="bg-surface rounded-[var(--radius-card)] p-5 border border-rule card-hover flex flex-col justify-between group"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-mono font-semibold text-brand-mint-text bg-brand-mint-light px-2.5 py-0.5 rounded-[6px]">
                        {course.code}
                      </span>
                      <span className="text-[11px] font-medium text-muted bg-paper-3 px-2 py-0.5 rounded-[6px]">
                        {course.category}
                      </span>
                    </div>

                    <h3 className="text-base font-semibold text-ink group-hover:text-brand-mint-text transition-colors leading-snug">
                      {course.title}
                    </h3>

                    <div className="flex items-center gap-2.5 pt-1 text-xs text-ink-2">
                      <div className="w-7 h-7 rounded-full bg-paper-3 text-ink font-semibold text-[11px] flex items-center justify-center shrink-0">
                        {(course.instructor || 'AF').split(' ').map((n) => n[0]).join('').slice(0, 2)}
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-ink truncate">{course.instructor || 'Admin Faculty'}</p>
                        <p className="text-[11px] text-muted truncate">{course.instructorRole || 'Curriculum Lead'}</p>
                      </div>
                    </div>

                    <div className="pt-2">
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <span className="font-medium text-muted">Curriculum progress</span>
                        <span className="font-semibold text-ink font-mono num">{displayProgress}%</span>
                      </div>
                      <div className="w-full bg-paper-3 rounded-full h-2 overflow-hidden">
                        <div
                          className="bg-brand-mint h-full rounded-full"
                          style={{ width: `${displayProgress}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-muted mt-1.5 num">
                        <span>{displayCompletedModules} / {displayTotalModules} modules</span>
                        <span>{displayCompletedLessons} / {displayTotalLessons} lessons</span>
                      </div>
                    </div>

                    {course.nextLesson && (
                      <div className="bg-paper rounded-[var(--radius-control)] p-3 border border-rule text-xs text-ink-2 flex items-start gap-2">
                        <Clock className="w-3.5 h-3.5 text-brand-mint-text mt-0.5 shrink-0" />
                        <div className="min-w-0">
                          <span className="font-semibold text-ink block truncate">Next up</span>
                          <span className="text-muted truncate block">{course.nextLesson}</span>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="pt-4 mt-4 border-t border-rule flex items-center justify-between">
                    <span className="text-xs font-mono text-muted num">{course.totalHours || '16h 40m'}</span>
                    <Link
                      href="/courses"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-mint-text hover:underline"
                    >
                      <span>Resume course</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Program Certifications & Verified Credentials */}
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2.5">
                <h2 className="text-lg font-semibold text-ink">
                  Program certifications &amp; credentials
                </h2>
                <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-brand-mint-light text-brand-mint-text num">
                  {issuedCertsCount} verified
                </span>
              </div>
              <p className="text-xs text-muted mt-0.5">
                Credentials issued upon completing modules, milestone tests, and guided projects.
              </p>
            </div>

            <div className="flex items-center gap-1 p-1 bg-paper-3 rounded-[var(--radius-control)] self-start sm:self-center">
              {(['All', 'Issued', 'Pending'] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setCertStatusFilter(status)}
                  className={`h-8 px-3 rounded-[6px] text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                    certStatusFilter === status
                      ? 'bg-brand-dark text-brand-dark-ink'
                      : 'text-ink-2 hover:text-ink'
                  }`}
                >
                  {status === 'All'
                    ? `All (${dynamicCertificates.length})`
                    : status === 'Issued'
                    ? `Issued (${issuedCertsCount})`
                    : `In progress (${inProgressCertsCount})`}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {filteredCertificates.map((cert) => {
              const isIssued = cert.status === 'Issued';

              return (
                <div
                  key={cert.id}
                  className={`rounded-[var(--radius-card)] p-5 border flex flex-col justify-between transition-colors ${
                    isIssued
                      ? 'bg-surface border-brand-mint/50'
                      : 'bg-surface border-rule'
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                          isIssued
                            ? 'bg-brand-mint-light text-brand-mint-text'
                            : 'bg-warning-soft text-warning'
                        }`}
                      >
                        {isIssued ? (
                          <>
                            <CheckCircle2 className="w-3 h-3" />
                            <span>Issued</span>
                          </>
                        ) : (
                          <>
                            <Clock className="w-3 h-3" />
                            <span>In progress</span>
                          </>
                        )}
                      </span>

                      <span className="text-xs text-muted num">
                        {isIssued ? cert.issueDate : 'Target: Fall 2026'}
                      </span>
                    </div>

                    <div>
                      <h3 className="text-base font-semibold text-ink leading-snug">
                        {cert.title}
                      </h3>
                      {cert.certificationLabel && (
                        <p className="text-xs font-medium text-brand-mint-text mt-1 leading-snug">
                          {cert.certificationLabel}
                        </p>
                      )}
                      <p className="text-[11px] font-mono text-muted mt-1 num">
                        ID: {cert.credentialId}
                      </p>
                    </div>

                    <div className="bg-paper rounded-[var(--radius-control)] px-3 py-2 border border-rule flex items-center justify-between text-xs">
                      <span className="text-muted">Evaluation</span>
                      <span className="font-semibold text-brand-mint-text">{cert.grade}</span>
                    </div>

                    {cert.whatYouLearn ? (
                      <div className="space-y-2.5 text-xs">
                        <div className="bg-paper rounded-[var(--radius-control)] px-3 py-2 border border-rule space-y-1">
                          <span className="font-semibold text-ink">What you learn:</span>{' '}
                          <span className="text-ink-2">{cert.whatYouLearn}</span>
                        </div>

                        {cert.skills && cert.skills.length > 0 && (
                          <div className="space-y-1.5">
                            <span className="font-semibold text-ink block">Key skills:</span>
                            <div className="flex items-center gap-1.5 flex-wrap">
                              {cert.skills.map((skill) => (
                                <span
                                  key={skill}
                                  className="text-[11px] font-medium bg-paper text-ink-2 px-2 py-0.5 rounded-[4px] border border-rule"
                                >
                                  {skill}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}

                        {cert.tools && cert.tools.length > 0 && (
                          <div className="space-y-1.5 pt-0.5">
                            <span className="font-semibold text-ink block">Tools:</span>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                              {cert.tools.map((group) => (
                                <div
                                  key={group.label}
                                  className="bg-paper rounded-[var(--radius-control)] px-2.5 py-1.5 border border-rule"
                                >
                                  <span className="text-[11px] font-semibold text-ink block">
                                    {group.label}:
                                  </span>
                                  <span className="text-[11px] text-ink-2 leading-snug">
                                    {group.items}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {cert.caseStudies && (
                          <p className="text-ink-2 leading-relaxed">
                            <span className="font-semibold text-ink">Case studies:</span>{' '}
                            {cert.caseStudies}
                          </p>
                        )}

                        {cert.projects && (
                          <p className="text-ink-2 leading-relaxed">
                            <span className="font-semibold text-ink">Projects:</span>{' '}
                            {cert.projects}
                          </p>
                        )}

                        {cert.outcome && (
                          <div className="bg-brand-mint-light/55 rounded-[var(--radius-control)] px-3 py-2 border border-brand-mint/40 text-ink">
                            <span className="font-semibold text-brand-mint-text">Outcome:</span>{' '}
                            <span className="text-ink-2 font-medium">{cert.outcome}</span>
                          </div>
                        )}
                      </div>
                    ) : (
                      <>
                        {cert.description && (
                          <p className="text-xs text-ink-2 leading-relaxed line-clamp-3">
                            {cert.description}
                          </p>
                        )}

                        {cert.skills && cert.skills.length > 0 && (
                          <div className="flex items-center gap-1.5 flex-wrap pt-1">
                            {cert.skills.map((skill) => (
                              <span
                                key={skill}
                                className="text-[11px] font-medium bg-paper text-ink-2 px-2 py-0.5 rounded-[4px] border border-rule"
                              >
                                {skill}
                              </span>
                            ))}
                          </div>
                        )}
                      </>
                    )}
                  </div>

                  <div className="pt-4 mt-4 border-t border-rule flex items-center gap-2">
                    {isIssued ? (
                      <>
                        <button
                          type="button"
                          onClick={() => handleOpenCertificate(cert)}
                          className="flex-1 h-9 inline-flex items-center justify-center gap-1.5 px-3 rounded-[var(--radius-control)] text-xs font-semibold text-brand-dark bg-brand-mint hover:bg-brand-mint-hover transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>View certificate</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleOpenCertificate(cert)}
                          className="h-9 px-3 rounded-[var(--radius-control)] text-ink-2 hover:text-ink hover:bg-paper-3 border border-rule-2 transition-colors cursor-pointer"
                          title="Print or Save PDF"
                          aria-label="Print or save certificate PDF"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </button>
                      </>
                    ) : (
                      <Link
                        href="/assessments"
                        className="w-full h-9 inline-flex items-center justify-center gap-1.5 px-3 rounded-[var(--radius-control)] text-xs font-semibold text-ink-2 bg-paper hover:bg-paper-3 border border-rule-2 transition-colors whitespace-nowrap"
                      >
                        <Layers className="w-3.5 h-3.5 text-muted" />
                        <span>View project rubrics</span>
                      </Link>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <CertificateModal
          isOpen={isCertificateModalOpen}
          onClose={() => setIsCertificateModalOpen(false)}
          certificate={selectedCertificate}
          user={user}
        />

        <EditProfileModal
          isOpen={isEditModalOpen}
          onClose={() => setIsEditModalOpen(false)}
          user={user}
          onSaveSuccess={(msg) => showToast(msg)}
        />
      </div>
    </AppShell>
  );
}
