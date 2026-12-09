'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { useAttendance } from '@/context/AttendanceContext';
import { useEnrollment } from '@/context/EnrollmentContext';
import { MetricCard } from '@/components/dashboard/MetricCard';
import { AdminTaskCard } from '@/components/admin/AdminTaskCard';
import { AdminUpcomingEventsCard } from '@/components/admin/AdminUpcomingEventsCard';
import { BroadcastCenterModal } from '@/components/admin/BroadcastCenterModal';
import { AdminEngagementChart } from '@/components/admin/AdminEngagementChart';
import { AdminQuizStatsCard } from '@/components/admin/AdminQuizStatsCard';
import { CsvQuizUploadModal } from '@/components/admin/CsvQuizUploadModal';
import { CreateLectureModal } from '@/components/admin/CreateLectureModal';
import { useNotifications } from '@/context/NotificationContext';
import { useSupportTickets } from '@/context/SupportTicketContext';
import {
  initialAdminMetrics,
  initialAdminTasks,
} from '@/data/adminMockData';
import { AdminTask, BroadcastNotification, SessionItem } from '@/types';
import {
  BellRing,
  UserPlus,
  Calendar,
  ChevronDown,
  CheckCircle2,
  Video,
} from 'lucide-react';

export const AdminDashboard: React.FC = () => {
  const { user } = useAuth();
  const { sessions, addSession, overallInstitutionAttendance } = useAttendance();
  const { totalEnrolled, students } = useEnrollment();
  const { broadcasts, sendBroadcast } = useNotifications();
  const { openTicketsCount, underReviewCount } = useSupportTickets();

  const [tasks, setTasks] = useState<AdminTask[]>(initialAdminTasks);
  const [isBroadcastModalOpen, setIsBroadcastModalOpen] = useState(false);
  const [isQuizModalOpen, setIsQuizModalOpen] = useState(false);
  const [isLectureModalOpen, setIsLectureModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [selectedRange, setSelectedRange] = useState('Aug 1 - Aug 31, 2026');
  const [showDatePicker, setShowDatePicker] = useState(false);

  const dateRanges = [
    'Aug 1 - Aug 31, 2026',
    'Jul 1 - Jul 31, 2026',
    'Current Semester (Fall 2026)',
    'Academic Year 2026',
  ];

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 4000);
  };

  const handleAddTask = (newTaskData: Omit<AdminTask, 'id' | 'createdAt'>) => {
    const newTask: AdminTask = {
      ...newTaskData,
      id: `task_${Date.now()}`,
      createdAt: 'Just now',
    };
    setTasks((prev) => [newTask, ...prev]);
    showToast(`Task "${newTask.title.slice(0, 30)}…" created.`);
  };

  const handleToggleTask = (id: string) => {
    setTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t))
    );
  };

  const handleDeleteTask = (id: string) => {
    const taskToDelete = tasks.find((t) => t.id === id);
    setTasks((prev) => prev.filter((t) => t.id !== id));
    if (taskToDelete) {
      showToast('Task removed.');
    }
  };

  const handleAddEvent = async (newEventData: Omit<SessionItem, 'id'>) => {
    const newEvent = await addSession(newEventData);
    showToast(`Session "${newEvent.title}" scheduled & attendance roster created.`);
  };

  const handleSendBroadcast = (
    newBcData: Omit<BroadcastNotification, 'id' | 'sentAt' | 'readCount'>
  ) => {
    const newBroadcast = sendBroadcast(newBcData);
    showToast(
      `Broadcast "${newBroadcast.title.slice(0, 28)}…" sent to ${newBroadcast.totalTargetCount} learners.`
    );
  };

  const dynamicMetrics = initialAdminMetrics.map((metric) => {
    if (metric.id === 'total_students') {
      return {
        ...metric,
        value: totalEnrolled,
        changeText: `+${students.length} in directory`,
      };
    }
    if (metric.id === 'avg_attendance') {
      return {
        ...metric,
        value: `${overallInstitutionAttendance}%`,
        changeText: `Across ${sessions.length} live sessions`,
      };
    }
    if (metric.id === 'pending_tickets') {
      const totalPending = openTicketsCount + underReviewCount;
      return {
        ...metric,
        value: totalPending,
        changeText: `${openTicketsCount} open, ${underReviewCount} under review`,
        changeType: (totalPending > 0 ? 'alert' : 'positive') as 'alert' | 'positive',
      };
    }
    return metric;
  });

  const adminName = user?.name || 'Admin Faculty';

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-brand-dark text-brand-dark-ink px-4 py-3 rounded-[var(--radius-control)] shadow-lg flex items-center gap-3">
          <CheckCircle2 className="w-4 h-4 text-brand-mint shrink-0" />
          <span className="text-xs font-medium">{toastMessage}</span>
        </div>
      )}

      {/* Header & Global Action Toolbar */}
      <div className="forest-nano rounded-[var(--radius-card)] px-6 py-5 border border-brand-dark-border text-brand-dark-ink flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-brand-dark-ink">
            Institutional Control Center
          </h1>
          <p className="text-xs sm:text-sm text-brand-dark-ink/75 mt-1">
            Term: Fall 2026. Signed in as <span className="font-medium text-brand-mint">{adminName}</span>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setIsLectureModalOpen(true)}
            id="admin-create-lecture-btn"
            className="inline-flex items-center gap-2 h-9 px-3.5 rounded-[var(--radius-control)] text-xs font-semibold text-brand-dark-ink frosted-glass-dark hover:border-brand-mint/45 transition-colors cursor-pointer whitespace-nowrap"
            title="Launch and broadcast new live Google Meet classroom"
          >
            <Video className="w-3.5 h-3.5 text-brand-mint" />
            <span>Create Live Lecture</span>
          </button>

          <button
            type="button"
            onClick={() => setIsBroadcastModalOpen(true)}
            id="admin-push-broadcast-btn"
            className="inline-flex items-center gap-2 h-9 px-3.5 rounded-[var(--radius-control)] text-xs font-semibold text-brand-dark bg-brand-mint hover:bg-brand-mint-hover transition-colors cursor-pointer whitespace-nowrap"
          >
            <BellRing className="w-3.5 h-3.5" />
            <span>Broadcast Notice</span>
          </button>

          <Link
            href="/enrollment"
            id="admin-enrollment-btn"
            className="inline-flex items-center gap-2 h-9 px-3.5 rounded-[var(--radius-control)] text-xs font-medium text-brand-dark-ink frosted-glass-dark hover:border-brand-mint/45 transition-colors whitespace-nowrap"
            title="View Student Enrollment & Cohort Directory"
          >
            <UserPlus className="w-3.5 h-3.5 text-brand-mint" />
            <span>Enrollment</span>
          </Link>

          <div className="relative">
            <button
              type="button"
              onClick={() => setShowDatePicker(!showDatePicker)}
              className="inline-flex items-center gap-2 h-9 px-3 rounded-[var(--radius-control)] text-xs font-medium text-brand-dark-ink frosted-glass-dark hover:border-brand-mint/45 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Calendar className="w-3.5 h-3.5 text-brand-mint" />
              <span className="hidden sm:inline num">{selectedRange}</span>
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
                    className={`w-full text-left px-3 py-2 text-xs rounded-[6px] transition-colors cursor-pointer ${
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
      </div>

      {/* Unified KPI Ledger Strip */}
      <div className="bg-surface rounded-[var(--radius-card)] border border-rule grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-rule overflow-hidden">
        {dynamicMetrics.map((card) => (
          <MetricCard
            key={card.id}
            data={card}
            grouped
            href={card.id === 'pending_tickets' ? '/support' : card.id === 'total_students' ? '/enrollment' : undefined}
          />
        ))}
      </div>

      {/* Side-by-Side: Upcoming Events & Task Management */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <AdminUpcomingEventsCard
          events={sessions}
          onAddEvent={handleAddEvent}
          onOpenCreateModal={() => setIsLectureModalOpen(true)}
        />

        <AdminTaskCard
          tasks={tasks}
          onAddTask={handleAddTask}
          onToggleTask={handleToggleTask}
          onDeleteTask={handleDeleteTask}
        />
      </div>

      {/* Examination & Quiz Performance Stats & Management */}
      <div id="quiz-management-section">
        <AdminQuizStatsCard
          onOpenCreateModal={() => setIsQuizModalOpen(true)}
        />
      </div>

      {/* Institutional Engagement & Quiz Completion Trends */}
      <AdminEngagementChart />

      <BroadcastCenterModal
        isOpen={isBroadcastModalOpen}
        onClose={() => setIsBroadcastModalOpen(false)}
        broadcasts={broadcasts}
        onSendBroadcast={handleSendBroadcast}
      />

      <CsvQuizUploadModal
        isOpen={isQuizModalOpen}
        onClose={() => setIsQuizModalOpen(false)}
        onSuccess={() => showToast('New assessment created and published to students!')}
      />

      <CreateLectureModal
        isOpen={isLectureModalOpen}
        onClose={() => setIsLectureModalOpen(false)}
        onSuccess={(lectureTitle) => showToast(`Live lecture "${lectureTitle}" launched & broadcasted to all students!`)}
      />
    </div>
  );
};
