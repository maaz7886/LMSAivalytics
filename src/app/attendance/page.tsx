'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AppShell } from '@/components/layout/AppShell';
import { useAuth } from '@/context/AuthContext';
import { useAttendance } from '@/context/AttendanceContext';
import { AdminAttendanceModal } from '@/components/admin/AdminAttendanceModal';
import { SessionItem, AttendanceStatus } from '@/types';
import { useEnrollment } from '@/context/EnrollmentContext';
import {
  UserCheck,
  Calendar,
  Clock,
  Video,
  ExternalLink,
  Plus,
  Search,
  Filter,
  Users,
  CheckCircle2,
  XCircle,
  AlertCircle,
  AlertTriangle,
  TrendingUp,
  Award,
  BookOpen,
  ChevronRight,
  ShieldCheck,
  X,
  Eye,
  Trash2,
} from 'lucide-react';

export default function AttendancePage() {
  const { user, role } = useAuth();
  const { students: enrolledStudents } = useEnrollment();
  const {
    sessions,
    attendances,
    addSession,
    createLecture,
    deleteSession,
    getSessionAttendance,
    getStudentAttendance,
    overallInstitutionAttendance,
  } = useAttendance();

  const cohortStudents = React.useMemo(() => {
    return enrolledStudents.map((s) => ({
      studentId: s.id,
      studentName: s.fullName,
      studentEmail: s.email,
    }));
  }, [enrolledStudents]);

  const isAdmin = role === 'admin' || user?.role === 'admin';
  const router = useRouter();

  // Guard: Redirect non-admins to Dashboard
  useEffect(() => {
    if (user && !isAdmin) {
      router.replace('/');
    }
  }, [user, isAdmin, router]);

  // Navigation sub-tab: 'sessions' | 'students'
  const [activeTab, setActiveTab] = useState<'sessions' | 'students'>('sessions');

  // Search & Filter state
  const [search, setSearch] = useState('');
  const [courseFilter, setCourseFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  // Modals state
  const [selectedAttendanceSession, setSelectedAttendanceSession] =
    useState<SessionItem | null>(null);
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);
  const [selectedStudentForHistory, setSelectedStudentForHistory] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Delete Session state
  const [sessionToDelete, setSessionToDelete] = useState<SessionItem | null>(null);
  const [isDeletingSession, setIsDeletingSession] = useState(false);

  const handleConfirmDelete = async () => {
    if (!sessionToDelete) return;
    try {
      setIsDeletingSession(true);
      await deleteSession(sessionToDelete.id);
      showToast(`Session "${sessionToDelete.title}" deleted from all platform rosters.`);
      if (selectedAttendanceSession?.id === sessionToDelete.id) {
        setSelectedAttendanceSession(null);
      }
      setSessionToDelete(null);
    } catch (err) {
      console.error('Error deleting session:', err);
      showToast('Failed to delete session. Please try again.');
    } finally {
      setIsDeletingSession(false);
    }
  };

  // Handle redirection from Dashboard (?action=schedule or ?session=sess_1)
  const initialUrlHandled = useRef(false);

  useEffect(() => {
    if (typeof window === 'undefined' || initialUrlHandled.current) return;
    const params = new URLSearchParams(window.location.search);
    const action = params.get('action');
    const sessionId = params.get('session');

    if (action === 'schedule') {
      setIsScheduleModalOpen(true);
      initialUrlHandled.current = true;
      window.history.replaceState({}, '', '/attendance');
    } else if (sessionId && sessions.length > 0) {
      const foundSession = sessions.find((s) => s.id === sessionId);
      if (foundSession) {
        setSelectedAttendanceSession(foundSession);
        setActiveTab('sessions');
        initialUrlHandled.current = true;
        window.history.replaceState({}, '', '/attendance');
      }
    }
  }, [sessions]);

  // New Event Schedule Form State
  const [newTitle, setNewTitle] = useState('');
  const [newCourse, setNewCourse] = useState('AI-Native Project Management');
  const [newType, setNewType] = useState<'LIVE' | 'RECORDING'>('LIVE');
  const [newDate, setNewDate] = useState('Today');
  const [newTime, setNewTime] = useState('11:00 AM - 12:30 PM');
  const [newInstructor, setNewInstructor] = useState('Admin Faculty');
  const [newMeetingUrl, setNewMeetingUrl] = useState('https://meet.google.com/jye-igap-skb');

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  const handleScheduleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    const newSession = await createLecture({
      title: newTitle.trim(),
      course: newCourse,
      instructor: newInstructor,
      meetingUrl: newMeetingUrl || 'https://meet.google.com/jye-igap-skb',
      isLiveNow: newDate === 'Today' || newDate.toLowerCase().includes('now'),
      durationMinutes: 90,
    });

    setNewTitle('');
    setIsScheduleModalOpen(false);
    showToast(`Lecture "${newSession.title}" launched & broadcasted to students!`);
  };

  // Filtered Sessions
  const filteredSessions = sessions.filter((s) => {
    const matchesSearch =
      s.title.toLowerCase().includes(search.toLowerCase()) ||
      s.course.toLowerCase().includes(search.toLowerCase()) ||
      (s.instructor && s.instructor.toLowerCase().includes(search.toLowerCase()));

    const matchesCourse = courseFilter === 'All' || s.course.includes(courseFilter);
    const matchesStatus =
      statusFilter === 'All' ||
      (statusFilter === 'Live' && s.status === 'In Progress') ||
      (statusFilter === 'Upcoming' && s.status === 'Upcoming') ||
      (statusFilter === 'Closed' && s.status === 'Closed');

    return matchesSearch && matchesCourse && matchesStatus;
  });

  // Filtered Students
  const filteredStudents = cohortStudents.filter((std) => {
    return (
      std.studentName.toLowerCase().includes(search.toLowerCase()) ||
      std.studentEmail.toLowerCase().includes(search.toLowerCase())
    );
  });

  // Calculate institution summary stats
  const totalSessionsCount = sessions.length;
  const totalEnrolledCount = cohortStudents.length;
  const markedSessionsCount = Object.values(attendances).length;

  if (!isAdmin) {
    return (
      <AppShell>
        <div className="flex flex-col items-center justify-center min-h-[55dvh] text-center p-6">
          <div className="w-12 h-12 rounded-[var(--radius-card)] bg-warning-soft text-warning flex items-center justify-center mb-3 border border-warning/25">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-semibold text-ink">Access restricted</h2>
          <p className="text-xs text-muted mt-1 max-w-sm">
            Attendance rosters and cohort tracking are restricted to faculty and administrators. Redirecting…
          </p>
          <Link
            href="/"
            className="mt-4 h-9 px-4 inline-flex items-center rounded-[var(--radius-control)] text-xs font-semibold text-brand-dark-ink bg-brand-dark hover:bg-brand-dark-soft transition-colors"
          >
            Return to dashboard
          </Link>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="space-y-6 max-w-7xl mx-auto pb-14">
        {toastMessage && (
          <div className="fixed bottom-6 right-6 z-[60] frosted-glass-dark text-brand-dark-ink px-4 py-3 rounded-[var(--radius-control)] shadow-lg flex items-center gap-3">
            <CheckCircle2 className="w-4 h-4 text-brand-mint shrink-0" />
            <span className="text-xs font-medium">{toastMessage}</span>
          </div>
        )}

        {/* Header */}
        <div className="forest-nano rounded-[var(--radius-card)] px-6 py-5 border border-brand-dark-border text-brand-dark-ink flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5 mb-1.5 flex-wrap">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-brand-mint text-brand-dark">
                <UserCheck className="w-3.5 h-3.5" />
                Live lecture attendance
              </span>
              <span className="text-xs text-brand-dark-ink/70">AI-Native Program</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-brand-dark-ink">
              Session Attendance &amp; Cohort Rosters
            </h1>
            <p className="text-xs sm:text-sm text-brand-dark-ink/75 mt-1 max-w-2xl">
              Track participation rates across live lectures, update session rosters, and review cohort streaks.
            </p>
          </div>

          {isAdmin && (
            <button
              type="button"
              onClick={() => setIsScheduleModalOpen(true)}
              className="inline-flex items-center gap-2 h-9 px-4 rounded-[var(--radius-control)] text-xs font-semibold text-brand-dark bg-brand-mint hover:bg-brand-mint-hover transition-colors cursor-pointer shrink-0 self-start md:self-auto whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>Schedule session</span>
            </button>
          )}
        </div>

        {/* Unified 4-Column KPI Strip */}
        <div className="bg-surface rounded-[var(--radius-card)] border border-rule grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-rule overflow-hidden">
          <div className="p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-ink-2">Institution attendance</span>
              <TrendingUp className="w-4 h-4 text-brand-mint-text" />
            </div>
            <div className="mt-2.5">
              <div className="flex items-baseline gap-2">
                <span className="text-2xl sm:text-3xl font-semibold text-ink font-mono num">
                  {overallInstitutionAttendance}%
                </span>
                <span className="text-xs font-medium text-brand-mint-text num">
                  Target: 80%
                </span>
              </div>
              <div className="w-full bg-paper-3 rounded-full h-1.5 mt-2.5 overflow-hidden">
                <div
                  className="bg-brand-mint h-full rounded-full"
                  style={{ width: `${overallInstitutionAttendance}%` }}
                />
              </div>
            </div>
          </div>

          <div className="p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-ink-2">Lecture sessions</span>
              <Calendar className="w-4 h-4 text-muted" />
            </div>
            <div className="mt-2.5 flex items-baseline gap-2">
              <span className="text-2xl sm:text-3xl font-semibold text-ink font-mono num">
                {totalSessionsCount}
              </span>
              <span className="text-xs text-muted">sessions</span>
            </div>
            <p className="text-xs text-muted mt-1 num">
              {markedSessionsCount} rosters verified
            </p>
          </div>

          <div className="p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-ink-2">Active cohort</span>
              <Users className="w-4 h-4 text-muted" />
            </div>
            <div className="mt-2.5 flex items-baseline gap-2">
              <span className="text-2xl sm:text-3xl font-semibold text-ink font-mono num">
                {totalEnrolledCount}
              </span>
              <span className="text-xs text-muted">enrolled</span>
            </div>
            <p className="text-xs text-muted mt-1">AI-Native PM Flagship</p>
          </div>

          <div className="p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-ink-2">Average present</span>
              <Award className="w-4 h-4 text-brand-mint-text" />
            </div>
            <div className="mt-2.5 flex items-baseline gap-2 num">
              <span className="text-2xl sm:text-3xl font-semibold text-ink font-mono">
                {((overallInstitutionAttendance / 100) * totalEnrolledCount).toFixed(1)}
              </span>
              <span className="text-xs text-muted">/ {totalEnrolledCount} avg</span>
            </div>
            <p className="text-xs text-brand-mint-text font-medium mt-1">
              Cohort participation
            </p>
          </div>
        </div>

        {/* Tab Switcher & Search Bar */}
        <div className="bg-surface rounded-[var(--radius-card)] p-4 border border-rule flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="inline-flex p-1 bg-paper-3 rounded-[var(--radius-control)] self-start md:self-center">
            <button
              type="button"
              onClick={() => setActiveTab('sessions')}
              className={`inline-flex items-center gap-2 h-8 px-3.5 rounded-[6px] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'sessions'
                  ? 'bg-surface text-ink'
                  : 'text-ink-2 hover:text-ink'
              }`}
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>Session rosters ({filteredSessions.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('students')}
              className={`inline-flex items-center gap-2 h-8 px-3.5 rounded-[6px] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'students'
                  ? 'bg-surface text-ink'
                  : 'text-ink-2 hover:text-ink'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Student cohort ({filteredStudents.length})</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                placeholder={
                  activeTab === 'sessions' ? 'Search sessions, instructors…' : 'Search student names…'
                }
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full h-9 text-xs pl-8 pr-3 rounded-[var(--radius-control)] border border-rule-2 bg-paper text-ink placeholder:text-muted field-input"
                aria-label="Search attendance records"
              />
            </div>

            {activeTab === 'sessions' && (
              <>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="h-9 text-xs px-3 rounded-[var(--radius-control)] border border-rule-2 bg-paper text-ink font-medium field-input"
                  aria-label="Filter by session status"
                >
                  <option value="All">All statuses</option>
                  <option value="Live">Live now</option>
                  <option value="Upcoming">Upcoming</option>
                  <option value="Closed">Closed</option>
                </select>

                <select
                  value={courseFilter}
                  onChange={(e) => setCourseFilter(e.target.value)}
                  className="h-9 text-xs px-3 rounded-[var(--radius-control)] border border-rule-2 bg-paper text-ink font-medium field-input"
                  aria-label="Filter by module"
                >
                  <option value="All">All modules</option>
                  <option value="AI-Native Project Management">AI-Native Project Management (AINPM-101)</option>
                  <option value="Module 1">Module 1: AI Foundations</option>
                  <option value="Module 2">Module 2: AI Agents &amp; Orchestration</option>
                  <option value="Module 3">Module 3: AI-Native Project Management</option>
                </select>
              </>
            )}
          </div>
        </div>

        {/* Tab 1: Session Rosters View */}
        {activeTab === 'sessions' && (
          <div className="space-y-4">
            {filteredSessions.length === 0 ? (
              <div className="bg-surface rounded-[var(--radius-card)] p-12 text-center border border-rule">
                <UserCheck className="w-10 h-10 text-muted mx-auto mb-3 opacity-60" />
                <h3 className="text-base font-semibold text-ink">No lecture sessions found</h3>
                <p className="text-xs text-muted mt-1 max-w-sm mx-auto">
                  Adjust search filters or schedule a new lecture session.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
                {filteredSessions.map((session) => {
                  const isLive = session.status === 'In Progress';
                  const attendance = getSessionAttendance(session.id);
                  const hasAttendance = attendance && attendance.totalEnrolled > 0;

                  return (
                    <div
                      key={session.id}
                      className="bg-surface rounded-[var(--radius-card)] border border-rule card-hover p-5 flex flex-col justify-between gap-4 group"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-2.5">
                          <span className="text-xs font-medium text-brand-mint-text bg-brand-mint-light px-2.5 py-0.5 rounded-full">
                            {session.course}
                          </span>

                          {isLive ? (
                            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-brand-mint text-brand-dark">
                              Live now
                            </span>
                          ) : (
                            <span className="text-[11px] font-medium text-muted bg-paper-3 px-2.5 py-0.5 rounded-full">
                              {session.status}
                            </span>
                          )}
                        </div>

                        <h3 className="text-sm font-semibold text-ink group-hover:text-brand-mint-text transition-colors">
                          {session.title}
                        </h3>

                        <div className="flex items-center gap-4 text-xs text-muted mt-2 num">
                          <span className="flex items-center gap-1.5">
                            <Clock className="w-3.5 h-3.5" />
                            {session.date} at {session.time}
                          </span>
                          {session.instructor && (
                            <span className="text-ink-2">
                              {session.instructor}
                            </span>
                          )}
                        </div>

                        <div className="mt-4 p-3.5 rounded-[var(--radius-control)] bg-paper border border-rule">
                          <div className="flex items-center justify-between text-xs mb-1.5">
                            <span className="font-semibold text-ink-2 flex items-center gap-1.5">
                              <UserCheck className="w-3.5 h-3.5 text-brand-mint-text" />
                              Cohort attendance
                            </span>
                            <span className="font-mono font-semibold text-brand-mint-text num">
                              {attendance.presentCount + attendance.lateCount} / {attendance.totalEnrolled} ({attendance.attendanceRate}%)
                            </span>
                          </div>

                          <div className="w-full bg-paper-3 rounded-full h-2 overflow-hidden flex">
                            <div
                              className="bg-brand-mint h-full"
                              style={{
                                width: `${attendance.totalEnrolled > 0 ? ((attendance.presentCount + attendance.lateCount) / attendance.totalEnrolled) * 100 : 0}%`,
                              }}
                            />
                            <div
                              className="bg-error h-full"
                              style={{
                                width: `${attendance.totalEnrolled > 0 ? (attendance.absentCount / attendance.totalEnrolled) * 100 : 0}%`,
                              }}
                            />
                          </div>

                          <div className="flex items-center justify-between text-[11px] text-muted mt-2 num flex-wrap gap-2">
                            <div className="flex items-center gap-3">
                              <span>{attendance.presentCount} present</span>
                              <span>{attendance.lateCount} late</span>
                              <span>{attendance.absentCount} absent</span>
                            </div>
                            <span>Updated: {attendance.lastUpdated || 'Initial'}</span>
                          </div>
                        </div>
                      </div>

                      <div className="pt-3 border-t border-rule flex items-center justify-between gap-2.5">
                        <button
                          type="button"
                          onClick={() => setSelectedAttendanceSession(session)}
                          className="flex-1 h-9 inline-flex items-center justify-center gap-2 px-4 rounded-[var(--radius-control)] text-xs font-semibold text-brand-dark bg-brand-mint hover:bg-brand-mint-hover transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <UserCheck className="w-4 h-4" />
                          <span>{hasAttendance ? 'Update roster' : 'Mark attendance'}</span>
                        </button>

                        {session.meetingUrl && (
                          <a
                            href={session.meetingUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="h-9 px-2.5 inline-flex items-center justify-center rounded-[var(--radius-control)] text-muted hover:text-ink hover:bg-paper-3 transition-colors border border-rule-2"
                            title="Open virtual lecture room"
                            aria-label="Open virtual lecture room"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </a>
                        )}

                        {isAdmin && (
                          <button
                            type="button"
                            onClick={() => setSessionToDelete(session)}
                            className="h-9 px-2.5 inline-flex items-center justify-center rounded-[var(--radius-control)] text-error hover:bg-error-soft transition-colors border border-error/25 shrink-0 cursor-pointer"
                            title="Delete session"
                            aria-label="Delete session"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Tab 2: Student Cohort View */}
        {activeTab === 'students' && (
          <div className="bg-surface rounded-[var(--radius-card)] border border-rule overflow-hidden">
            <div className="px-6 py-4 border-b border-rule flex items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold text-ink">Enrolled cohort attendance</h3>
                <p className="text-xs text-muted mt-0.5">
                  Individual student attendance rates and participation streaks
                </p>
              </div>
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-brand-mint-light text-brand-mint-text num whitespace-nowrap">
                {cohortStudents.length} learners
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-rule bg-paper text-muted font-medium text-xs">
                    <th className="py-3 px-6">Student</th>
                    <th className="py-3 px-6">Email</th>
                    <th className="py-3 px-6">Attended</th>
                    <th className="py-3 px-6">Missed</th>
                    <th className="py-3 px-6">Attendance rate</th>
                    <th className="py-3 px-6 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-rule">
                  {filteredStudents.map((std) => {
                    const stats = getStudentAttendance(std.studentEmail);
                    const initials = std.studentName
                      .split(' ')
                      .map((n) => n[0])
                      .join('')
                      .slice(0, 2);

                    const isGood = stats.percentage >= 80;
                    const isModerate = stats.percentage >= 60 && stats.percentage < 80;

                    return (
                      <tr key={std.studentEmail} className="hover:bg-paper/70 transition-colors">
                        <td className="py-3.5 px-6">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-[8px] bg-brand-mint-light text-brand-mint-text font-semibold flex items-center justify-center shrink-0">
                              {initials}
                            </div>
                            <span className="font-semibold text-ink text-xs sm:text-sm">
                              {std.studentName}
                            </span>
                          </div>
                        </td>

                        <td className="py-3.5 px-6 font-mono text-ink-2 text-xs">
                          {std.studentEmail}
                        </td>

                        <td className="py-3.5 px-6">
                          <span className="font-semibold text-brand-mint-text bg-brand-mint-light px-2.5 py-0.5 rounded-[6px] font-mono num">
                            {stats.attendedSessions} of {stats.totalSessions}
                          </span>
                        </td>

                        <td className="py-3.5 px-6 text-muted num">
                          {stats.missedSessions} missed
                        </td>

                        <td className="py-3.5 px-6">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-xs font-semibold font-mono num ${
                              isGood
                                ? 'bg-brand-mint-light text-brand-mint-text'
                                : isModerate
                                ? 'bg-warning-soft text-warning'
                                : 'bg-error-soft text-error'
                            }`}
                          >
                            {stats.percentage}%
                          </span>
                        </td>

                        <td className="py-3.5 px-6 text-right">
                          <button
                            type="button"
                            onClick={() => setSelectedStudentForHistory(std.studentEmail)}
                            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-[var(--radius-control)] text-xs font-medium bg-paper-3 text-ink hover:bg-rule transition-colors cursor-pointer whitespace-nowrap"
                          >
                            <Eye className="w-3.5 h-3.5 text-muted" />
                            <span>Breakdown</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Schedule Event Modal */}
        {isScheduleModalOpen && (
          <div
            className="fixed inset-0 z-50 bg-brand-dark/55 flex items-center justify-center p-4"
            onClick={() => setIsScheduleModalOpen(false)}
          >
            <div
              className="bg-surface rounded-[var(--radius-card)] max-w-md w-full p-6 shadow-lg border border-rule-2"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between pb-3 border-b border-rule">
                <div className="flex items-center gap-2.5">
                  <Calendar className="w-5 h-5 text-brand-mint-text shrink-0" />
                  <div>
                    <h3 className="text-base font-semibold text-ink">Schedule lecture session</h3>
                    <p className="text-xs text-muted">Creates lecture and initializes attendance roster</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsScheduleModalOpen(false)}
                  className="text-muted hover:text-ink p-1.5 rounded-[8px] hover:bg-paper-3 transition-colors cursor-pointer"
                  aria-label="Close modal"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleScheduleSubmit} className="mt-4 space-y-3.5">
                <div>
                  <label htmlFor="att-new-title" className="block text-xs font-medium text-ink-2 mb-1">
                    Session title *
                  </label>
                  <input
                    id="att-new-title"
                    type="text"
                    required
                    placeholder="Session 3: Neural Vector Embeddings"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    className="w-full h-9 text-xs px-3 rounded-[var(--radius-control)] border border-rule-2 bg-surface text-ink field-input"
                  />
                </div>

                <div>
                  <label htmlFor="att-new-course" className="block text-xs font-medium text-ink-2 mb-1">
                    Course cohort
                  </label>
                  <select
                    id="att-new-course"
                    value={newCourse}
                    onChange={(e) => setNewCourse(e.target.value)}
                    className="w-full h-9 text-xs px-2.5 rounded-[var(--radius-control)] border border-rule-2 bg-surface text-ink field-input"
                  >
                    <option value="AI-Native Project Management">AI-Native Project Management (Flagship)</option>
                    <option value="Module 1: AI Foundations">Module 1: AI Foundations</option>
                    <option value="Module 2: AI Agents & Orchestration">Module 2: AI Agents &amp; Orchestration</option>
                    <option value="Module 3: AI-Native Project Management">Module 3: AI-Native Project Management</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="att-new-date" className="block text-xs font-medium text-ink-2 mb-1">Date</label>
                    <input
                      id="att-new-date"
                      type="text"
                      required
                      placeholder="Oct 20, 2026"
                      value={newDate}
                      onChange={(e) => setNewDate(e.target.value)}
                      className="w-full h-9 text-xs px-3 rounded-[var(--radius-control)] border border-rule-2 bg-surface text-ink field-input"
                    />
                  </div>

                  <div>
                    <label htmlFor="att-new-time" className="block text-xs font-medium text-ink-2 mb-1">Time</label>
                    <input
                      id="att-new-time"
                      type="text"
                      required
                      placeholder="11:00 AM - 12:30 PM"
                      value={newTime}
                      onChange={(e) => setNewTime(e.target.value)}
                      className="w-full h-9 text-xs px-3 rounded-[var(--radius-control)] border border-rule-2 bg-surface text-ink field-input"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="att-new-url" className="block text-xs font-medium text-ink-2 mb-1">
                    Virtual meeting link
                  </label>
                  <input
                    id="att-new-url"
                    type="url"
                    placeholder="https://meet.aivalytics.com/session-…"
                    value={newMeetingUrl}
                    onChange={(e) => setNewMeetingUrl(e.target.value)}
                    className="w-full h-9 text-xs px-3 rounded-[var(--radius-control)] border border-rule-2 bg-surface text-ink field-input"
                  />
                </div>

                <div className="pt-2 flex gap-2">
                  <button
                    type="button"
                    onClick={() => setIsScheduleModalOpen(false)}
                    className="flex-1 h-9 border border-rule-2 text-ink-2 rounded-[var(--radius-control)] text-xs hover:bg-paper-3 transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 h-9 bg-brand-mint hover:bg-brand-mint-hover text-brand-dark font-semibold rounded-[var(--radius-control)] text-xs transition-colors cursor-pointer"
                  >
                    Confirm &amp; publish
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Student History Breakdown Modal */}
        {selectedStudentForHistory && (
          <div
            className="fixed inset-0 z-50 bg-brand-dark/55 flex items-center justify-center p-4"
            onClick={() => setSelectedStudentForHistory(null)}
          >
            <div
              className="bg-surface rounded-[var(--radius-card)] max-w-lg w-full p-6 shadow-lg border border-rule-2 max-h-[85dvh] flex flex-col"
              onClick={(e) => e.stopPropagation()}
            >
              {(() => {
                const std = cohortStudents.find(
                  (s) => s.studentEmail === selectedStudentForHistory
                );
                const stats = getStudentAttendance(selectedStudentForHistory);

                return (
                  <>
                    <div className="flex items-center justify-between pb-3 border-b border-rule">
                      <div>
                        <h3 className="text-base font-semibold text-ink">
                          {std?.studentName || 'Student'} attendance breakdown
                        </h3>
                        <p className="text-xs text-muted font-mono">{selectedStudentForHistory}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedStudentForHistory(null)}
                        className="text-muted hover:text-ink p-1.5 rounded-[8px] hover:bg-paper-3 transition-colors cursor-pointer"
                        aria-label="Close breakdown"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="my-4 p-4 rounded-[var(--radius-control)] bg-paper border border-rule flex items-center justify-between">
                      <div>
                        <span className="text-xs text-muted">Overall attendance</span>
                        <p className="text-xl font-semibold text-ink mt-0.5 font-mono num">
                          {stats.percentage}%
                        </p>
                      </div>
                      <div className="text-right text-xs flex items-center gap-3 num">
                        <span className="text-brand-mint-text font-semibold">{stats.attendedSessions} attended</span>
                        <span className="text-error font-semibold">{stats.missedSessions} missed</span>
                      </div>
                    </div>

                    <div className="flex-1 overflow-y-auto divide-y divide-rule border border-rule rounded-[var(--radius-control)]">
                      {stats.sessionDetails.map((s, idx) => (
                        <div key={idx} className="p-3.5 flex items-center justify-between text-xs gap-3">
                          <div className="min-w-0">
                            <p className="font-semibold text-ink truncate">{s.sessionTitle}</p>
                            <p className="text-xs text-muted num">{s.date}</p>
                          </div>
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold shrink-0 ${
                              s.status === 'PRESENT'
                                ? 'bg-brand-mint-light text-brand-mint-text'
                                : s.status === 'LATE'
                                ? 'bg-warning-soft text-warning'
                                : 'bg-error-soft text-error'
                            }`}
                          >
                            {s.status === 'PRESENT' ? 'Present' : s.status === 'LATE' ? 'Late' : 'Absent'}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="pt-4 mt-3 border-t border-rule text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedStudentForHistory(null)}
                        className="h-9 px-4 rounded-[var(--radius-control)] text-xs font-semibold bg-paper-3 text-ink hover:bg-rule transition-colors cursor-pointer"
                      >
                        Close
                      </button>
                    </div>
                  </>
                );
              })()}
            </div>
          </div>
        )}

        <AdminAttendanceModal
          isOpen={!!selectedAttendanceSession}
          onClose={() => setSelectedAttendanceSession(null)}
          session={selectedAttendanceSession}
          onSuccess={(msg) => showToast(msg)}
          onDelete={(sess) => {
            setSelectedAttendanceSession(null);
            setSessionToDelete(sess);
          }}
        />

        {sessionToDelete && (
          <div
            className="fixed inset-0 z-50 bg-brand-dark/55 flex items-center justify-center p-4"
            onClick={() => !isDeletingSession && setSessionToDelete(null)}
          >
            <div
              className="bg-surface rounded-[var(--radius-card)] max-w-md w-full p-6 shadow-lg border border-error/30"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center gap-3 pb-3 border-b border-rule">
                <AlertTriangle className="w-5 h-5 text-error shrink-0" />
                <div>
                  <h3 className="text-base font-semibold text-ink">Delete lecture session</h3>
                  <p className="text-xs text-muted">Permanently removes session from all rosters</p>
                </div>
              </div>

              <div className="my-4 p-4 rounded-[var(--radius-control)] bg-error-soft border border-error/20">
                <p className="text-xs font-semibold text-ink">
                  {sessionToDelete.title}
                </p>
                <div className="flex items-center gap-3 text-xs text-ink-2 mt-1 num">
                  <span>{sessionToDelete.course}</span>
                  <span>{sessionToDelete.date}</span>
                </div>
                <p className="text-xs text-error mt-2 font-medium">
                  This action cannot be undone. All associated attendance records will also be deleted.
                </p>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  disabled={isDeletingSession}
                  onClick={() => setSessionToDelete(null)}
                  className="h-9 px-4 rounded-[var(--radius-control)] border border-rule-2 text-ink-2 hover:bg-paper-3 text-xs font-semibold transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isDeletingSession}
                  onClick={handleConfirmDelete}
                  className="h-9 px-4 rounded-[var(--radius-control)] bg-error hover:bg-error/90 text-surface text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{isDeletingSession ? 'Deleting…' : 'Delete permanently'}</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
