'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AppShell } from '@/components/layout/AppShell';
import { useAuth } from '@/context/AuthContext';
import { useEnrollment } from '@/context/EnrollmentContext';
import { CsvUserImportModal } from '@/components/admin/CsvUserImportModal';
import { ImportedStudent } from '@/types';
import {
  Users,
  Search,
  Upload,
  Download,
  Trash2,
  CheckCircle2,
  Clock,
  GraduationCap,
  ShieldCheck,
  BookOpen,
  UserPlus,
  Check,
  Copy,
} from 'lucide-react';

export default function EnrollmentPage() {
  const { user } = useAuth();
  const router = useRouter();
  const {
    students,
    totalEnrolled,
    activeCount,
    pendingCount,
    importStudents,
    deleteStudent,
    toggleStudentStatus,
    exportStudentsToCsv,
  } = useEnrollment();

  const isAdmin = user?.role === 'admin';

  useEffect(() => {
    if (user && !isAdmin) {
      router.replace('/');
    }
  }, [user, isAdmin, router]);

  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [selectedCourse, setSelectedCourse] = useState('All');
  const [selectedStatus, setSelectedStatus] = useState<'All' | 'Active' | 'Pending'>('All');

  const initialUrlHandled = useRef(false);
  useEffect(() => {
    if (typeof window === 'undefined' || initialUrlHandled.current) return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('action') === 'import') {
      setIsImportModalOpen(true);
      initialUrlHandled.current = true;
      window.history.replaceState({}, '', '/enrollment');
    }
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  const handleCopyPassword = (pwd: string, name: string) => {
    if (typeof window !== 'undefined') {
      navigator.clipboard.writeText(pwd);
      showToast(`Copied password for ${name} to clipboard.`);
    }
  };

  const handleImportSuccess = async (newStudents: ImportedStudent[]) => {
    await importStudents(newStudents);
    showToast(`Successfully registered and enrolled ${newStudents.length} students.`);
  };

  const handleDelete = async (id: string, name: string) => {
    if (
      confirm(
        `Are you sure you want to permanently delete ${name}'s user account and enrollment records?`
      )
    ) {
      const res = await deleteStudent(id);
      if (res.success) {
        showToast(`Deleted user account and enrollment for ${name}.`);
      } else {
        showToast(res.error || `Could not delete account for ${name}.`);
      }
    }
  };

  const handleToggle = (id: string, name: string) => {
    toggleStudentStatus(id);
    showToast(`Updated enrollment status for ${name}.`);
  };

  const filteredStudents = students.filter((s) => {
    const matchesSearch =
      s.fullName.toLowerCase().includes(search.toLowerCase()) ||
      s.email.toLowerCase().includes(search.toLowerCase()) ||
      s.courseCode.toLowerCase().includes(search.toLowerCase()) ||
      s.courseName.toLowerCase().includes(search.toLowerCase()) ||
      s.id.toLowerCase().includes(search.toLowerCase());

    const matchesCourse = selectedCourse === 'All' || s.courseCode === selectedCourse;
    const matchesStatus = selectedStatus === 'All' || s.status === selectedStatus;

    return matchesSearch && matchesCourse && matchesStatus;
  });

  if (!isAdmin) {
    return (
      <AppShell>
        <div className="flex flex-col items-center justify-center min-h-[55dvh] text-center p-6">
          <div className="w-12 h-12 rounded-[var(--radius-card)] bg-warning-soft text-warning flex items-center justify-center mb-3 border border-warning/25">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-semibold text-ink">Access restricted</h2>
          <p className="text-xs text-muted mt-1 max-w-sm">
            Enrollment and admissions management is restricted to faculty and administrators. Redirecting…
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
      <div className="space-y-6 max-w-7xl mx-auto pb-16">
        {toastMessage && (
          <div className="fixed bottom-6 right-6 z-[60] frosted-glass-dark text-brand-dark-ink px-4 py-3 rounded-[var(--radius-control)] shadow-lg flex items-center gap-3">
            <CheckCircle2 className="w-4 h-4 text-brand-mint shrink-0" />
            <span className="text-xs font-medium">{toastMessage}</span>
          </div>
        )}

        {/* Header & Action Bar */}
        <div className="forest-nano rounded-[var(--radius-card)] px-6 py-5 border border-brand-dark-border text-brand-dark-ink flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5 mb-1.5 flex-wrap">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-brand-mint text-brand-dark">
                <Users className="w-3.5 h-3.5" />
                Cohort enrollment &amp; admissions
              </span>
              <span className="text-xs text-brand-dark-ink/70">Fall 2026 term</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-brand-dark-ink">
              Student Enrollment &amp; Cohort Directory
            </h1>
            <p className="text-xs sm:text-sm text-brand-dark-ink/75 mt-1 max-w-2xl">
              Manage admitted students, bulk enroll learners via CSV, and maintain cohort rosters.
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
            <button
              onClick={exportStudentsToCsv}
              type="button"
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-[var(--radius-control)] text-xs font-semibold text-brand-dark-ink frosted-glass-dark hover:border-brand-mint/45 transition-colors cursor-pointer whitespace-nowrap"
              title="Download current roster as CSV"
            >
              <Download className="w-3.5 h-3.5 text-brand-mint" />
              <span>Export CSV</span>
            </button>

            <button
              onClick={() => setIsImportModalOpen(true)}
              type="button"
              className="inline-flex items-center gap-2 h-9 px-4 rounded-[var(--radius-control)] text-xs font-semibold text-brand-dark bg-brand-mint hover:bg-brand-mint-hover transition-colors cursor-pointer whitespace-nowrap"
            >
              <UserPlus className="w-4 h-4" />
              <span>Bulk enroll via CSV</span>
            </button>
          </div>
        </div>

        {/* Unified 4-Column KPI Strip */}
        <div className="bg-surface rounded-[var(--radius-card)] border border-rule grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-rule overflow-hidden">
          <div className="p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-ink-2">Total enrolled</span>
              <Users className="w-4 h-4 text-muted" />
            </div>
            <div className="mt-2.5 flex items-baseline gap-2">
              <span className="text-2xl sm:text-3xl font-semibold text-ink font-mono num">
                {totalEnrolled}
              </span>
              <span className="text-xs font-medium text-brand-mint-text num">
                +{students.length} in directory
              </span>
            </div>
            <p className="text-xs text-muted mt-1">Across active cohorts</p>
          </div>

          <div className="p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-ink-2">Active learners</span>
              <CheckCircle2 className="w-4 h-4 text-brand-mint-text" />
            </div>
            <div className="mt-2.5 flex items-baseline gap-2">
              <span className="text-2xl sm:text-3xl font-semibold text-ink font-mono num">
                {activeCount}
              </span>
              <span className="text-xs font-medium text-brand-mint-text">Good standing</span>
            </div>
            <p className="text-xs text-muted mt-1">Full access to seminars &amp; tests</p>
          </div>

          <div className="p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-ink-2">Pending activation</span>
              <Clock className="w-4 h-4 text-warning" />
            </div>
            <div className="mt-2.5 flex items-baseline gap-2">
              <span className="text-2xl sm:text-3xl font-semibold text-ink font-mono num">
                {pendingCount}
              </span>
              <span className="text-xs font-medium text-warning">Awaiting sign-in</span>
            </div>
            <p className="text-xs text-muted mt-1">Invitation sent via email</p>
          </div>

          <div className="p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-ink-2">Active program</span>
              <BookOpen className="w-4 h-4 text-muted" />
            </div>
            <div className="mt-2.5 flex items-baseline gap-2">
              <span className="text-2xl sm:text-3xl font-semibold text-ink">Flagship</span>
              <span className="text-xs font-medium text-muted">Fall 2026</span>
            </div>
            <p className="text-xs text-muted mt-1">AINPM-101, 3 modules, 18 lessons</p>
          </div>
        </div>

        {/* Main Enrollment Directory Table */}
        <div className="bg-surface rounded-[var(--radius-card)] border border-rule overflow-hidden">
          <div className="px-6 py-4 border-b border-rule flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2.5">
                <h3 className="text-base font-semibold text-ink">Enrolled student directory</h3>
                <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-brand-mint-light text-brand-mint-text num">
                  {filteredStudents.length} students
                </span>
              </div>
              <p className="text-xs text-muted mt-0.5">
                Inspect student records, course allocations, and active roster status.
              </p>
            </div>

            <div className="flex items-center gap-2.5 flex-wrap">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Search name, email, ID…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="h-9 text-xs pl-8 pr-3 bg-paper rounded-[var(--radius-control)] border border-rule-2 text-ink placeholder:text-muted field-input w-48 sm:w-60"
                  aria-label="Search enrolled students"
                />
              </div>

              <select
                value={selectedCourse}
                onChange={(e) => setSelectedCourse(e.target.value)}
                className="h-9 text-xs px-3 bg-paper rounded-[var(--radius-control)] border border-rule-2 text-ink field-input"
                aria-label="Filter by course"
              >
                <option value="All">All courses</option>
                <option value="AINPM-101">AINPM-101 (AI-Native PM)</option>
              </select>

              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value as 'All' | 'Active' | 'Pending')}
                className="h-9 text-xs px-3 bg-paper rounded-[var(--radius-control)] border border-rule-2 text-ink field-input"
                aria-label="Filter by status"
              >
                <option value="All">All statuses</option>
                <option value="Active">Active only</option>
                <option value="Pending">Pending only</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-rule bg-paper text-xs font-medium text-muted">
                  <th className="py-3 px-6">Student</th>
                  <th className="py-3 px-6">Student ID</th>
                  <th className="py-3 px-6">Login password</th>
                  <th className="py-3 px-6">Course</th>
                  <th className="py-3 px-6">Term</th>
                  <th className="py-3 px-6">Enrolled date</th>
                  <th className="py-3 px-6">Status</th>
                  <th className="py-3 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-rule text-xs">
                {filteredStudents.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center">
                      <div className="flex flex-col items-center justify-center gap-2">
                        <Users className="w-7 h-7 text-muted opacity-50" />
                        <p className="text-sm font-semibold text-ink">No student enrollment records found</p>
                        <p className="text-xs text-muted">
                          Adjust search filters or upload a cohort roster via CSV.
                        </p>
                        <button
                          type="button"
                          onClick={() => setIsImportModalOpen(true)}
                          className="mt-2 inline-flex items-center gap-1.5 h-8 px-3 rounded-[var(--radius-control)] text-xs font-semibold bg-brand-dark text-brand-dark-ink hover:bg-brand-dark-soft transition-colors cursor-pointer"
                        >
                          <Upload className="w-3.5 h-3.5 text-brand-mint" />
                          <span>Import students</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredStudents.map((student, index) => {
                    const isActive = student.status === 'Active';
                    const initials = student.fullName
                      .split(' ')
                      .map((n) => n[0])
                      .join('')
                      .toUpperCase()
                      .slice(0, 2);

                    return (
                      <tr key={`${student.id}_${index}`} className="hover:bg-paper/70 transition-colors">
                        <td className="py-3.5 px-6">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-brand-dark text-brand-mint flex items-center justify-center font-semibold text-xs shrink-0">
                              {initials}
                            </div>
                            <div className="min-w-0">
                              <p className="font-semibold text-ink truncate">{student.fullName}</p>
                              <p className="text-[11px] text-muted truncate">{student.email}</p>
                            </div>
                          </div>
                        </td>

                        <td className="py-3.5 px-6 font-mono text-[11px] text-muted num">
                          {student.id.toUpperCase()}
                        </td>

                        <td className="py-3.5 px-6">
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono text-[11px] bg-paper-3 text-ink px-2 py-0.5 rounded border border-rule">
                              {student.password || 'password123'}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleCopyPassword(student.password || 'password123', student.fullName)}
                              className="p-1 rounded-[6px] text-muted hover:text-ink hover:bg-paper-3 transition-colors cursor-pointer"
                              title="Copy student password"
                              aria-label={`Copy password for ${student.fullName}`}
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>

                        <td className="py-3.5 px-6">
                          <div className="flex flex-col gap-0.5">
                            <span className="inline-flex items-center gap-1 text-[11px] font-mono font-semibold text-brand-mint-text bg-brand-mint-light px-2 py-0.5 rounded-[6px] w-fit">
                              <GraduationCap className="w-3 h-3" />
                              {student.courseCode}
                            </span>
                            <span className="text-[11px] text-muted truncate max-w-[200px]">
                              {student.courseName}
                            </span>
                          </div>
                        </td>

                        <td className="py-3.5 px-6 font-medium text-ink-2">
                          {student.term}
                        </td>

                        <td className="py-3.5 px-6 text-muted font-mono text-[11px] num">
                          {student.enrolledAt}
                        </td>

                        <td className="py-3.5 px-6">
                          <button
                            type="button"
                            onClick={() => handleToggle(student.id, student.fullName)}
                            className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full transition-colors cursor-pointer whitespace-nowrap ${
                              isActive
                                ? 'bg-brand-mint-light text-brand-mint-text hover:bg-brand-mint/20'
                                : 'bg-warning-soft text-warning hover:bg-warning/20'
                            }`}
                            title="Click to toggle status"
                          >
                            {isActive ? (
                              <>
                                <CheckCircle2 className="w-3 h-3" />
                                <span>Active</span>
                              </>
                            ) : (
                              <>
                                <Clock className="w-3 h-3" />
                                <span>Pending</span>
                              </>
                            )}
                          </button>
                        </td>

                        <td className="py-3.5 px-6 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              onClick={() => handleToggle(student.id, student.fullName)}
                              type="button"
                              className="p-1.5 rounded-[6px] text-muted hover:text-ink hover:bg-paper-3 transition-colors cursor-pointer"
                              title={isActive ? 'Mark as Pending' : 'Mark as Active'}
                              aria-label={isActive ? 'Mark as Pending' : 'Mark as Active'}
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>

                            <button
                              onClick={() => handleDelete(student.id, student.fullName)}
                              type="button"
                              className="p-1.5 rounded-[6px] text-muted hover:text-error hover:bg-error-soft transition-colors cursor-pointer"
                              title="Delete student record"
                              aria-label={`Delete ${student.fullName}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <div className="px-6 py-3 bg-paper border-t border-rule flex items-center justify-between text-xs text-muted flex-wrap gap-2">
            <span className="num">
              Showing {filteredStudents.length} of {students.length} directory records ({totalEnrolled} cohort capacity)
            </span>
            <span>CSV roster import</span>
          </div>
        </div>

        <CsvUserImportModal
          isOpen={isImportModalOpen}
          onClose={() => setIsImportModalOpen(false)}
          onImportStudents={handleImportSuccess}
        />
      </div>
    </AppShell>
  );
}
