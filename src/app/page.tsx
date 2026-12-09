'use client';

import React, { useState, useMemo } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { MetricCard } from '@/components/dashboard/MetricCard';
import { StudentAttendanceStackCard } from '@/components/dashboard/StudentAttendanceStackCard';
import { MiniStatCard } from '@/components/dashboard/MiniStatCard';
import { WeeklyActivityChart } from '@/components/dashboard/WeeklyActivityChart';
import { RecentSessionsTable } from '@/components/dashboard/RecentSessionsTable';
import { AdminDashboard } from '@/components/admin/AdminDashboard';
import { useAuth } from '@/context/AuthContext';
import { useAttendance } from '@/context/AttendanceContext';
import { useCourses } from '@/context/CourseContext';
import { useSupportTickets } from '@/context/SupportTicketContext';
import { parseDbTimestamp } from '@/lib/dateUtils';
import Link from 'next/link';
import { Calendar, ChevronDown, ArrowRight, Video, Clock, User, ExternalLink } from 'lucide-react';

export default function DashboardPage() {
  const { user, role, isLoading } = useAuth();
  const { getStudentAttendance, sessions, activeLiveSession } = useAttendance();
  const {
    courseProgress,
    completedLessonsCount,
    modules,
    isLessonCompleted,
  } = useCourses();
  const {
    myTotalTicketsCount,
    myCompletedCount,
    myOpenTicketsCount,
    myUnderReviewCount,
  } = useSupportTickets();

  const [selectedRange, setSelectedRange] = useState('Aug 1 - Aug 31, 2026');
  const [showDatePicker, setShowDatePicker] = useState(false);

  const dateRanges = [
    'Aug 1 - Aug 31, 2026',
    'Jul 1 - Jul 31, 2026',
    'Jun 1 - Jun 30, 2026',
    'Year-to-date (2026)',
  ];

  const firstName = user?.name ? user.name.split(' ')[0] : 'Learner';
  const isAdmin = role === 'admin' || user?.role === 'admin';

  const studentEmail = user?.email || '';
  const studentAttendance = getStudentAttendance(studentEmail);

  const userActiveTickets = myOpenTicketsCount + myUnderReviewCount;
  const userTicketsResolvedPercentage =
    myTotalTicketsCount > 0
      ? Math.round((myCompletedCount / myTotalTicketsCount) * 100)
      : 0;

  const completedModulesCount = useMemo(() => {
    return modules.filter(
      (m) => m.submodules.length > 0 && m.submodules.every((s) => isLessonCompleted(s.id))
    ).length;
  }, [modules, isLessonCompleted]);
  const totalCertificatesCount = Math.max(4, modules.length + 1);
  const earnedCertificatesCount =
    completedModulesCount + (modules.length > 0 && completedModulesCount >= modules.length ? 1 : 0);
  const certPercentage = Math.round((earnedCertificatesCount / totalCertificatesCount) * 100);

  const dynamicMetricCards = useMemo(() => {
    const upcomingCount = sessions.filter((s) => s.status === 'Upcoming').length;
    const liveNowCount = activeLiveSession ? 1 : 0;
    const totalActiveSessions = upcomingCount + liveNowCount;

    return [
      {
        id: 'courses_enrolled',
        title: 'Courses enrolled',
        value: 1,
        changeText: '1 program active',
        changeType: 'positive' as const,
        icon: 'book' as const,
      },
      {
        id: 'sessions_completed',
        title: 'Sessions completed',
        value: studentAttendance.attendedSessions,
        changeText:
          studentAttendance.attendedSessions === 0
            ? '0 sessions attended'
            : `${studentAttendance.attendedSessions} of ${studentAttendance.totalSessions} attended`,
        changeType: studentAttendance.attendedSessions > 0 ? ('positive' as const) : ('neutral' as const),
        icon: 'check-circle' as const,
      },
      {
        id: 'live_sessions',
        title: 'Live sessions',
        value: totalActiveSessions,
        changeText:
          activeLiveSession
            ? 'Live session in progress'
            : totalActiveSessions === 0
            ? '0 upcoming sessions'
            : `${totalActiveSessions} upcoming session${totalActiveSessions === 1 ? '' : 's'}`,
        changeType: activeLiveSession ? ('positive' as const) : ('neutral' as const),
        icon: 'video' as const,
      },
      {
        id: 'support_tickets',
        title: 'Support tickets',
        value: myTotalTicketsCount,
        changeText:
          myTotalTicketsCount === 0
            ? '0 tickets filed'
            : myCompletedCount > 0
            ? `${myCompletedCount} resolved, ${userActiveTickets} open`
            : userActiveTickets > 0
            ? `${userActiveTickets} open`
            : 'All resolved',
        changeType: userActiveTickets > 0 ? ('alert' as const) : ('positive' as const),
        icon: 'ticket' as const,
      },
    ];
  }, [
    studentAttendance.attendedSessions,
    studentAttendance.totalSessions,
    sessions,
    activeLiveSession,
    myTotalTicketsCount,
    myCompletedCount,
    userActiveTickets,
  ]);

  const dynamicWeeklyActivity = useMemo(() => {
    if (completedLessonsCount === 0) {
      return [
        { week: 'W1', hours: 0 },
        { week: 'W2', hours: 0 },
        { week: 'W3', hours: 0 },
        { week: 'W4', hours: 0 },
        { week: 'W5', hours: 0 },
        { week: 'W6', hours: 0 },
        { week: 'W7', hours: 0 },
        { week: 'W8', hours: 0 },
      ];
    }
    const baseHours = Math.round(completedLessonsCount * 0.8 * 10) / 10;
    return [
      { week: 'W1', hours: Math.min(baseHours, 2.5) },
      { week: 'W2', hours: Math.min(Math.max(0, baseHours - 2.5), 3.0) },
      { week: 'W3', hours: Math.min(Math.max(0, baseHours - 5.5), 4.0) },
      { week: 'W4', hours: 0 },
      { week: 'W5', hours: 0 },
      { week: 'W6', hours: 0 },
      { week: 'W7', hours: 0 },
      { week: 'W8', hours: 0 },
    ];
  }, [completedLessonsCount]);

  if (isLoading) {
    return (
      <AppShell>
        <div className="flex items-center justify-center min-h-[60dvh]">
          <div className="flex flex-col items-center gap-3">
            <div className="w-7 h-7 border-2 border-brand-mint border-t-transparent rounded-full motion-safe:animate-spin" />
            <p className="text-xs text-muted font-medium">Loading AIvalytics workspace…</p>
          </div>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      {isAdmin ? (
        <AdminDashboard />
      ) : (
        <div className="space-y-6 max-w-7xl mx-auto pb-10">
          {/* Workspace Header & Date Range Control */}
          <div className="forest-nano rounded-[var(--radius-card)] px-6 py-5 border border-brand-dark-border text-brand-dark-ink flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-brand-dark-ink">
                Learning overview
              </h1>
              <p className="text-xs sm:text-sm text-brand-dark-ink/75 mt-1">
                Welcome back, {firstName}. Track your live sessions, attendance, and milestone deliverables.
              </p>
            </div>

            <div className="relative self-start sm:self-center">
              <button
                type="button"
                onClick={() => setShowDatePicker(!showDatePicker)}
                className="inline-flex items-center gap-2 h-9 px-3.5 rounded-[var(--radius-control)] text-xs font-medium text-brand-dark-ink frosted-glass-dark hover:border-brand-mint/45 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Calendar className="w-3.5 h-3.5 text-brand-mint" />
                <span className="num">{selectedRange}</span>
                <ChevronDown className="w-3.5 h-3.5 text-brand-dark-ink/70" />
              </button>

              {showDatePicker && (
                <div className="absolute right-0 mt-1.5 w-56 frosted-glass text-ink rounded-[var(--radius-card)] shadow-lg p-1.5 z-20">
                  {dateRanges.map((range) => (
                    <button
                      key={range}
                      type="button"
                      onClick={() => {
                        setSelectedRange(range);
                        setShowDatePicker(false);
                      }}
                      className={`w-full text-left px-3 py-2 text-xs rounded-[6px] transition-colors cursor-pointer num ${
                        selectedRange === range
                          ? 'bg-brand-mint-light text-brand-mint-text font-semibold'
                          : 'text-ink-2 hover:bg-paper-3'
                      }`}
                    >
                      {range}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Live Classroom Strip (only when a live session is active) */}
          {activeLiveSession && (
            <div
              id="live-lecture-dashboard-card"
              className="forest-nano text-brand-dark-ink rounded-[var(--radius-card)] p-5 sm:p-6 border border-brand-dark-border border-l-4 border-l-brand-mint flex flex-col md:flex-row items-start md:items-center justify-between gap-5"
            >
              <div className="space-y-2">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-brand-mint text-brand-dark">
                    Live classroom
                  </span>
                  <span className="text-xs text-brand-dark-ink/75 font-medium">
                    {activeLiveSession.course}
                  </span>
                  {activeLiveSession.expiresAt && (
                    <span
                      suppressHydrationWarning
                      className="text-xs text-brand-mint font-medium num"
                    >
                      Ends in {Math.max(1, Math.round((parseDbTimestamp(activeLiveSession.expiresAt) - Date.now()) / 60000))}m
                    </span>
                  )}
                </div>

                <h2 className="text-lg sm:text-xl font-semibold tracking-tight text-brand-dark-ink">
                  {activeLiveSession.title}
                </h2>

                <div className="flex items-center gap-5 text-xs text-brand-dark-ink/70 flex-wrap">
                  <span className="flex items-center gap-1.5 num">
                    <Clock className="w-3.5 h-3.5 text-brand-mint" />
                    {activeLiveSession.time} ({activeLiveSession.duration || '60 mins'})
                  </span>
                  <span className="flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-brand-mint" />
                    {activeLiveSession.instructor || 'Prof. Marcus Vance'}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  const meetUrl = activeLiveSession.meetingUrl || 'https://meet.google.com/jye-igap-skb';
                  window.open(meetUrl, '_blank', 'noopener,noreferrer');
                }}
                id="student-dashboard-join-live-btn"
                className="h-10 bg-brand-mint hover:bg-brand-mint-hover text-brand-dark font-semibold px-5 rounded-[var(--radius-control)] text-xs sm:text-sm transition-colors flex items-center gap-2 shrink-0 cursor-pointer whitespace-nowrap"
              >
                <Video className="w-4 h-4" />
                <span>Join Google Meet</span>
                <ExternalLink className="w-3.5 h-3.5 opacity-75" />
              </button>
            </div>
          )}

          {/* Unified KPI Ledger Strip */}
          <div className="bg-surface rounded-[var(--radius-card)] border border-rule grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-rule overflow-hidden">
            {dynamicMetricCards.map((card) => (
              <MetricCard
                key={card.id}
                data={card}
                grouped
                href={card.id === 'support_tickets' ? '/support' : undefined}
              />
            ))}
          </div>

          {/* Main Workspace Grid: Attendance Stack + Milestones Rail */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
            <div className="lg:col-span-2">
              <StudentAttendanceStackCard
                sessions={sessions}
                studentEmail={studentEmail}
              />
            </div>

            <div className="space-y-4">
              {/* Academic Progress Rail */}
              <div className="bg-surface rounded-[var(--radius-card)] border border-rule overflow-hidden">
                <div className="px-4 py-3 forest-nano border-b border-brand-dark-border">
                  <h3 className="text-sm font-semibold text-brand-dark-ink">Academic progress</h3>
                </div>
                <div className="divide-y divide-rule">
                  <MiniStatCard
                    grouped
                    title="Certificates issued"
                    subtitle={
                      earnedCertificatesCount === 0
                        ? `0 of ${totalCertificatesCount} certifications earned`
                        : `${earnedCertificatesCount} of ${totalCertificatesCount} certifications earned`
                    }
                    percentage={certPercentage}
                    icon="award"
                    href="/profile"
                  />
                  <MiniStatCard
                    grouped
                    title="Course completion"
                    subtitle={
                      courseProgress === 0
                        ? '0% completed, 100% remaining'
                        : `${courseProgress}% completed, ${100 - courseProgress}% remaining`
                    }
                    percentage={courseProgress}
                    icon="book"
                    href="/courses"
                  />
                  <MiniStatCard
                    grouped
                    title="Live attendance"
                    subtitle={
                      studentAttendance.totalSessions === 0
                        ? '0 sessions recorded'
                        : `${studentAttendance.attendedSessions} of ${studentAttendance.totalSessions} attended`
                    }
                    percentage={studentAttendance.percentage}
                    icon="video"
                    href="/attendance"
                  />
                  <MiniStatCard
                    grouped
                    title="Tickets resolved"
                    subtitle={
                      myTotalTicketsCount === 0
                        ? '0 of 0 closed'
                        : `${myCompletedCount} of ${myTotalTicketsCount} closed, ${userActiveTickets} open`
                    }
                    percentage={userTicketsResolvedPercentage}
                    icon="ticket"
                    href="/support"
                  />
                </div>
              </div>

              {/* Quiet Assessments & Deliverables Strip */}
              <div className="frosted-glass rounded-[var(--radius-card)] p-4 flex flex-col gap-3">
                <div>
                  <h3 className="text-sm font-semibold text-ink">
                    Project deliverables &amp; quizzes
                  </h3>
                  <p className="text-xs text-ink-2 mt-1 leading-relaxed">
                    Submit module deliverables and take timed milestone quizzes for faculty review.
                  </p>
                </div>
                <Link
                  href="/assessments"
                  className="inline-flex items-center justify-between h-9 px-3.5 rounded-[var(--radius-control)] text-xs font-semibold text-brand-dark-ink forest-nano border border-brand-dark-border hover:opacity-95 transition-opacity whitespace-nowrap"
                >
                  <span>Open assessments</span>
                  <ArrowRight className="w-3.5 h-3.5 text-brand-mint" />
                </Link>
              </div>
            </div>
          </div>

          {/* Weekly Learning Activity Chart */}
          <WeeklyActivityChart data={dynamicWeeklyActivity} />

          {/* Recent Sessions Table */}
          <RecentSessionsTable sessions={sessions} />
        </div>
      )}
    </AppShell>
  );
}
