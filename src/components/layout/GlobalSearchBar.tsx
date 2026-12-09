'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import {
  Search,
  LayoutDashboard,
  BookOpen,
  FileCheck,
  Award,
  Ticket,
  BarChart2,
  Calendar,
  CheckCircle2,
  User,
  ShieldCheck,
  Sparkles,
  FolderKanban,
  RefreshCw,
  ArrowRight,
  CornerDownLeft,
  X,
  Compass,
  Zap,
  UserCheck,
  Users,
  Video,
  UserPlus,
  BellRing,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { UserRole } from '@/types';

export interface SearchItem {
  id: string;
  title: string;
  description: string;
  category: 'Pages' | 'Courses' | 'Assessments' | 'Actions';
  href?: string;
  keywords: string[];
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
  badgeColor?: string;
  action?: () => void;
  recommended?: boolean;
  allowedRoles: UserRole[];
}

export const GlobalSearchBar: React.FC = () => {
  const router = useRouter();
  const { user } = useAuth();
  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const currentRole: UserRole = user?.role === 'admin' ? 'admin' : 'learner';

  // Comprehensive Search Registry with Strict Role Tagging
  const allSearchItems: SearchItem[] = useMemo(() => [
    // ==========================================
    // 1. LEARNER-EXCLUSIVE PAGES & ACTIONS
    // ==========================================
    {
      id: 'page_dashboard_learner',
      title: 'Learner Dashboard Overview',
      description: 'Your learning metrics, live lectures, weekly activity & attendance stack',
      category: 'Pages',
      href: '/',
      keywords: ['dashboard', 'home', 'overview', 'metrics', 'sessions', 'attendance', 'student'],
      icon: LayoutDashboard,
      badge: 'Learner',
      badgeColor: 'bg-brand-mint-light text-brand-mint-text border-brand-mint/25',
      recommended: true,
      allowedRoles: ['learner'],
    },
    {
      id: 'page_assessments_learner',
      title: 'Assessments & Project Submissions',
      description: 'Submit guided project deliverables, milestone files and view grades',
      category: 'Pages',
      href: '/assessments',
      keywords: ['assessments', 'projects', 'submissions', 'homework', 'deliverables', 'milestones', 'upload'],
      icon: FileCheck,
      badge: 'Deliverables',
      badgeColor: 'bg-brand-mint-light text-brand-mint-text border-brand-mint/25',
      recommended: true,
      allowedRoles: ['learner'],
    },
    {
      id: 'page_quizzes_learner',
      title: 'Timed Quizzes & Knowledge Checks',
      description: 'Take module quizzes, timed comprehension tests and review scored attempts',
      category: 'Pages',
      href: '/assessments?tab=quizzes',
      keywords: ['quiz', 'quizzes', 'tests', 'knowledge checks', 'exam', 'multiple choice', 'scores'],
      icon: Award,
      badge: 'Quizzes',
      badgeColor: 'bg-warning-soft text-warning border-warning/25',
      recommended: true,
      allowedRoles: ['learner'],
    },
    {
      id: 'page_support_learner',
      title: 'Learner Support & Academic Helpdesk',
      description: 'Submit inquiries, contact faculty and track real-time resolution remarks',
      category: 'Pages',
      href: '/support',
      keywords: ['support', 'help', 'tickets', 'issues', 'assistance', 'inquiry', 'helpdesk', 'resolution'],
      icon: Ticket,
      badge: 'Help Desk',
      badgeColor: 'bg-paper-3 text-ink-2 border-rule',
      recommended: true,
      allowedRoles: ['learner'],
    },
    {
      id: 'page_profile_learner',
      title: 'My Profile & Academic Credentials',
      description: 'Student identity, enrolled cohort, attendance, and verified certificates',
      category: 'Pages',
      href: '/profile',
      keywords: ['profile', 'account', 'student id', 'bio', 'credentials', 'certifications', 'settings'],
      icon: User,
      badge: 'Profile',
      badgeColor: 'bg-paper-3 text-ink-2 border-rule',
      recommended: false,
      allowedRoles: ['learner'],
    },
    {
      id: 'page_student_attendance',
      title: 'My Attendance & Lecture Reflections',
      description: 'Review your live lecture attendance record and submitted reflection notes',
      category: 'Pages',
      href: '/',
      keywords: ['attendance', 'reflections', 'present', 'absent', 'sessions', 'lecture notes', 'reflection stack'],
      icon: CheckCircle2,
      badge: 'Attendance',
      badgeColor: 'bg-brand-mint-light text-brand-mint-text border-brand-mint/25',
      recommended: false,
      allowedRoles: ['learner'],
    },
    {
      id: 'action_new_ticket',
      title: 'Raise New Support Ticket',
      description: 'Submit an academic, technical, or portal inquiry directly to faculty',
      category: 'Actions',
      href: '/support?action=new',
      keywords: ['new ticket', 'create ticket', 'raise ticket', 'contact faculty', 'help', 'report issue', 'bug'],
      icon: Ticket,
      badge: 'Action',
      badgeColor: 'bg-brand-dark text-brand-dark-ink border-transparent',
      recommended: true,
      allowedRoles: ['learner'],
    },
    {
      id: 'action_take_quiz',
      title: 'Start Module Quiz / Test',
      description: 'Launch immediate knowledge check questions and check scores',
      category: 'Actions',
      href: '/assessments?tab=quizzes',
      keywords: ['take quiz', 'start test', 'test', 'exam', 'quiz'],
      icon: Award,
      badge: 'Action',
      badgeColor: 'bg-warning-soft text-warning border-warning/25',
      recommended: false,
      allowedRoles: ['learner'],
    },
    {
      id: 'assess_mod1',
      title: 'Module 1: AI Foundations',
      description: 'Weeks 1–4 • LLM reasoning, tokens, context engineering and SOP design',
      category: 'Assessments',
      href: '/assessments',
      keywords: ['module 1', 'foundations', 'tokens', 'reasoning', 'sop', 'prompting', 'ctid'],
      icon: FolderKanban,
      badge: 'Module 1',
      badgeColor: 'bg-brand-mint-light text-brand-mint-text border-brand-mint/25',
      recommended: true,
      allowedRoles: ['learner'],
    },
    {
      id: 'assess_sub1_1',
      title: 'Context Engineering & SOP Blueprint (Subpart 1.1)',
      description: 'Due Oct 12 • Machine-readable SOPs with CTID & CO-STAR frameworks',
      category: 'Assessments',
      href: '/assessments',
      keywords: ['1.1', 'sop blueprint', 'context engineering', 'ctid', 'co-star', 'deliverable', 'blueprint'],
      icon: FileCheck,
      badge: 'Deliverable',
      badgeColor: 'bg-warning-soft text-warning border-warning/25',
      recommended: false,
      allowedRoles: ['learner'],
    },
    {
      id: 'assess_sub1_2',
      title: 'Production AI Agent Architecture (Subpart 1.2)',
      description: 'Due Oct 19 • Single-agent systems, role prompting & structured JSON',
      category: 'Assessments',
      href: '/assessments',
      keywords: ['1.2', 'agent architecture', 'system prompts', 'json output', 'deliverable', 'single agent'],
      icon: FileCheck,
      badge: 'Deliverable',
      badgeColor: 'bg-warning-soft text-warning border-warning/25',
      recommended: false,
      allowedRoles: ['learner'],
    },
    {
      id: 'assess_quiz_mod1',
      title: 'AI Foundations Milestone Quiz',
      description: '10 Questions • 15 Minutes • Evaluates prompt engineering and tokenization',
      category: 'Assessments',
      href: '/assessments?tab=quizzes',
      keywords: ['quiz 1', 'knowledge check', 'ai foundations quiz', 'test', 'exam'],
      icon: Award,
      badge: 'Timed Quiz',
      badgeColor: 'bg-error-soft text-error border-error/25',
      recommended: false,
      allowedRoles: ['learner'],
    },

    // ==========================================
    // 2. ADMIN-EXCLUSIVE PAGES & ACTIONS (Secured)
    // ==========================================
    {
      id: 'page_admin_dashboard',
      title: 'Faculty & Admin Dashboard',
      description: 'Institution analytics, lecture management, faculty tasks & broadcast center',
      category: 'Pages',
      href: '/',
      keywords: ['dashboard', 'admin', 'faculty', 'overview', 'governance', 'institution', 'management'],
      icon: LayoutDashboard,
      badge: 'Admin Console',
      badgeColor: 'bg-paper-3 text-ink-2 border-rule',
      recommended: true,
      allowedRoles: ['admin'],
    },
    {
      id: 'page_attendance_admin',
      title: 'Session Attendance & Cohort Rosters',
      description: 'Administrative attendance console: mark rosters, view presence rates & schedule lectures',
      category: 'Pages',
      href: '/attendance',
      keywords: ['attendance', 'roster', 'students', 'mark attendance', 'cohort', 'present', 'absent', 'late', 'sessions'],
      icon: UserCheck,
      badge: 'Admin Console',
      badgeColor: 'bg-brand-mint-light text-brand-mint-text border-brand-mint/25',
      recommended: true,
      allowedRoles: ['admin'],
    },
    {
      id: 'page_enrollment_admin',
      title: 'Student Enrollment & Cohort Directory',
      description: 'Admissions management, active student directory, CSV roster import & exports',
      category: 'Pages',
      href: '/enrollment',
      keywords: ['enrollment', 'students', 'admissions', 'csv', 'import', 'roster', 'cohort directory', 'users'],
      icon: Users,
      badge: 'Admin Roster',
      badgeColor: 'bg-paper-3 text-ink-2 border-rule',
      recommended: true,
      allowedRoles: ['admin'],
    },
    {
      id: 'page_assessments_admin',
      title: 'Assessment & Project Review Desk',
      description: 'Evaluate student project deliverables, assign grades, audit quiz statistics',
      category: 'Pages',
      href: '/assessments',
      keywords: ['assessments', 'grading', 'review', 'submissions', 'faculty audit', 'rubric', 'evaluation', 'review desk'],
      icon: FileCheck,
      badge: 'Admin Review',
      badgeColor: 'bg-warning-soft text-warning border-warning/25',
      recommended: true,
      allowedRoles: ['admin'],
    },
    {
      id: 'page_support_admin',
      title: 'Faculty Support Resolution Center',
      description: 'Manage open student tickets across cohorts, submit remarks & resolve issues',
      category: 'Pages',
      href: '/support',
      keywords: ['support', 'tickets', 'resolution', 'helpdesk', 'under review', 'faculty remarks', 'closed', 'console'],
      icon: Ticket,
      badge: 'Resolution Desk',
      badgeColor: 'bg-error-soft text-error border-error/25',
      recommended: true,
      allowedRoles: ['admin'],
    },
    {
      id: 'action_schedule_lecture',
      title: 'Schedule New Lecture Session',
      description: 'Schedule live lecture with Google Meet link, set cohort duration & publish',
      category: 'Actions',
      href: '/attendance?action=schedule',
      keywords: ['schedule lecture', 'new session', 'google meet', 'create class', 'live lecture', 'calendar'],
      icon: Video,
      badge: 'Admin Action',
      badgeColor: 'bg-brand-dark text-brand-dark-ink border-transparent',
      recommended: true,
      allowedRoles: ['admin'],
    },
    {
      id: 'action_import_csv',
      title: 'Bulk Import Students via CSV',
      description: 'Upload learner roster CSV file to automatically register cohort students',
      category: 'Actions',
      href: '/enrollment?action=import',
      keywords: ['import students', 'csv upload', 'bulk admission', 'roster upload', 'enrollment'],
      icon: UserPlus,
      badge: 'Admin Action',
      badgeColor: 'bg-paper-3 text-ink-2 border-rule',
      recommended: true,
      allowedRoles: ['admin'],
    },
    {
      id: 'action_upload_quiz_bank',
      title: 'Upload CSV Quiz Question Bank',
      description: 'Upload structured questions and publish automated milestone tests',
      category: 'Actions',
      href: '/assessments?tab=quizzes',
      keywords: ['quiz upload', 'csv questions', 'question bank', 'new quiz', 'create test'],
      icon: Award,
      badge: 'Admin Action',
      badgeColor: 'bg-warning-soft text-warning border-warning/25',
      recommended: false,
      allowedRoles: ['admin'],
    },
    {
      id: 'action_compose_broadcast',
      title: 'Compose System Announcement',
      description: 'Publish high-priority broadcast notification to all students or specific courses',
      category: 'Actions',
      href: '/',
      keywords: ['broadcast', 'announcement', 'bulletin', 'notify students', 'alert', 'message'],
      icon: BellRing,
      badge: 'Admin Action',
      badgeColor: 'bg-paper-3 text-ink-2 border-rule',
      recommended: true,
      allowedRoles: ['admin'],
    },

    // ==========================================
    // 3. SHARED ACADEMIC RESOURCES (Learner & Admin)
    // ==========================================
    {
      id: 'page_courses',
      title: 'Courses & Curriculum',
      description: currentRole === 'admin' 
        ? 'Curriculum module oversight, course syllabi and enrolled cohorts'
        : 'Your enrolled courses, active modules, syllabus and study materials',
      category: 'Pages',
      href: '/courses',
      keywords: ['courses', 'curriculum', 'classes', 'syllabus', 'modules', 'study', 'lessons'],
      icon: BookOpen,
      badge: 'Academic',
      badgeColor: 'bg-paper-3 text-ink-2 border-rule',
      recommended: true,
      allowedRoles: ['learner', 'admin'],
    },
    {
      id: 'page_performance',
      title: 'Performance & Progress Analytics',
      description: currentRole === 'admin'
        ? 'Institutional cohort completion averages, study velocity & grade audits'
        : 'Your module progress, weekly study activity, and course completion rates',
      category: 'Pages',
      href: '/performance',
      keywords: ['performance', 'grades', 'progress', 'analytics', 'completion', 'activity', 'hours'],
      icon: BarChart2,
      badge: 'Analytics',
      badgeColor: 'bg-brand-mint-light text-brand-mint-text border-brand-mint/25',
      recommended: true,
      allowedRoles: ['learner', 'admin'],
    },
    {
      id: 'page_events',
      title: 'Events & Live Seminars',
      description: 'Calendar of live lectures, faculty office hours, and guest webinars',
      category: 'Pages',
      href: '/events',
      keywords: ['events', 'seminars', 'calendar', 'schedule', 'webinars', 'live', 'office hours', 'classes'],
      icon: Calendar,
      badge: 'Live',
      badgeColor: 'bg-error-soft text-error border-error/25',
      recommended: true,
      allowedRoles: ['learner', 'admin'],
    },
    {
      id: 'course_flagship',
      title: 'AI-Native Project Management (AINPM-101)',
      description: '3-Month Executive Program • Learn. Build. Execute. • 4 Certifications',
      category: 'Courses',
      href: '/courses',
      keywords: ['ainpm-101', 'ai-native', 'project management', 'flagship', 'course', 'program', 'executive'],
      icon: BookOpen,
      badge: 'Course',
      badgeColor: 'bg-brand-mint-light text-brand-mint-text border-brand-mint/25',
      recommended: true,
      allowedRoles: ['learner', 'admin'],
    },
    {
      id: 'module_1',
      title: 'Module 1: AI Foundations (Weeks 1–4)',
      description: 'LLM reasoning, token constraints, CTID & CO-STAR frameworks, SOP engineering',
      category: 'Courses',
      href: '/courses/course_ainpm_101?lesson=sub_1_1',
      keywords: ['ai foundations', 'module 1', 'ctid', 'co-star', 'sop engineering', 'tokens', 'prompts'],
      icon: Sparkles,
      badge: 'Module',
      badgeColor: 'bg-brand-mint-light text-brand-mint-text border-brand-mint/25',
      recommended: true,
      allowedRoles: ['learner', 'admin'],
    },
    {
      id: 'module_2',
      title: 'Module 2: AI Agents & Orchestration (Weeks 5–8)',
      description: 'n8n automations, vector RAG, memory, multi-agent systems, business pipelines',
      category: 'Courses',
      href: '/courses/course_ainpm_101?lesson=sub_2_1',
      keywords: ['ai agents', 'orchestration', 'module 2', 'n8n', 'rag', 'multi-agent', 'webhooks'],
      icon: Sparkles,
      badge: 'Module',
      badgeColor: 'bg-paper-3 text-ink-2 border-rule',
      recommended: true,
      allowedRoles: ['learner', 'admin'],
    },
    {
      id: 'module_3',
      title: 'Module 3: AI-Native Project Management (Weeks 9–12)',
      description: 'Narrow-First playbook, Tiered Autonomy, LLM-as-a-Judge, WBS for AI teams',
      category: 'Courses',
      href: '/courses/course_ainpm_101?lesson=sub_3_1',
      keywords: ['tiered autonomy', 'module 3', 'wbs', 'shadow mode', 'gtm execution', 'pm architect'],
      icon: Sparkles,
      badge: 'Module',
      badgeColor: 'bg-paper-3 text-ink-2 border-rule',
      recommended: true,
      allowedRoles: ['learner', 'admin'],
    },
    {
      id: 'course_lecture_transformers',
      title: 'Deep Neural Optimization & Transformers',
      description: 'Session 4 • Gradient accumulation, batch sizing, attention masking',
      category: 'Courses',
      href: '/courses',
      keywords: ['neural', 'optimization', 'transformers', 'session 4', 'deep neural', 'gradient', 'attention'],
      icon: Sparkles,
      badge: 'Lecture',
      badgeColor: 'bg-brand-mint-light text-brand-mint-text border-brand-mint/25',
      recommended: false,
      allowedRoles: ['learner', 'admin'],
    },
    {
      id: 'action_join_live',
      title: 'Join Scheduled Live Class',
      description: 'Open schedule and join active Google Meet classroom session',
      category: 'Actions',
      href: '/events',
      keywords: ['join live', 'live class', 'meet', 'gmeet', 'webinar', 'stream', 'call'],
      icon: Calendar,
      badge: 'Action',
      badgeColor: 'bg-brand-mint-light text-brand-mint-text border-brand-mint/25',
      recommended: false,
      allowedRoles: ['learner', 'admin'],
    },
  ], [currentRole]);

  // STRICT Role-Based Filter: Only items permitted for the current user's role can ever be returned
  const roleAuthorizedItems = useMemo(() => {
    return allSearchItems.filter((item) => item.allowedRoles.includes(currentRole));
  }, [allSearchItems, currentRole]);

  // Search Results & Recommendations Filtered Strictly by User Role
  const displayedItems = useMemo(() => {
    const cleanQuery = query.trim().toLowerCase();
    if (!cleanQuery) {
      // Recommendations when query is empty: only role-authorized items marked recommended
      return roleAuthorizedItems.filter((item) => item.recommended);
    }

    return roleAuthorizedItems.filter((item) => {
      const matchTitle = item.title.toLowerCase().includes(cleanQuery);
      const matchDesc = item.description.toLowerCase().includes(cleanQuery);
      const matchCategory = item.category.toLowerCase().includes(cleanQuery);
      const matchKeywords = item.keywords.some((kw) => kw.toLowerCase().includes(cleanQuery));
      return matchTitle || matchDesc || matchCategory || matchKeywords;
    });
  }, [query, roleAuthorizedItems]);

  // Keep selected index within valid range
  useEffect(() => {
    setSelectedIndex(0);
  }, [displayedItems]);

  // Global Keyboard Shortcuts (⌘K / Ctrl+K and Esc)
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
        setIsOpen(true);
      }
    };

    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, []);

  // Click outside listener
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Execution / Routing Handler with Strict Permission Guard
  const handleSelect = (item: SearchItem) => {
    // Security check: ensure item is strictly permitted for current user role
    if (!item.allowedRoles.includes(currentRole)) {
      console.warn(`[Security Guard] Access denied to restricted item: ${item.id} for role: ${currentRole}`);
      return;
    }

    setIsOpen(false);
    setQuery('');

    if (item.action) {
      item.action();
      return;
    }

    if (item.href) {
      router.push(item.href);
    }
  };

  // Keyboard navigation inside input
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen) {
      if (e.key === 'ArrowDown' || e.key === 'Enter') {
        setIsOpen(true);
      }
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % (displayedItems.length || 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev - 1 + (displayedItems.length || 1)) % (displayedItems.length || 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (displayedItems.length > 0) {
        const itemToRoute = displayedItems[selectedIndex] || displayedItems[0];
        handleSelect(itemToRoute);
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setIsOpen(false);
      inputRef.current?.blur();
    }
  };

  return (
    <div ref={containerRef} className="relative w-full">
      {/* Search Input Box */}
      <div className="relative w-full flex items-center">
        <Search className="w-4 h-4 text-brand-dark-ink/65 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none z-10" />
        <input
          ref={inputRef}
          type="text"
          placeholder={
            currentRole === 'admin'
              ? 'Search admin portal, rosters, tools… (⌘K)'
              : 'Search pages, courses, actions… (⌘K)'
          }
          value={query}
          onFocus={() => setIsOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            if (!isOpen) setIsOpen(true);
          }}
          onKeyDown={handleKeyDown}
          className="w-full h-9 frosted-glass-dark text-xs sm:text-sm text-brand-dark-ink placeholder:text-brand-dark-ink/60 rounded-[var(--radius-control)] pl-9 pr-14 field-input transition-colors"
          aria-label="Global navigation and site search"
        />

        {/* Right side controls: Clear or ⌘K badge */}
        <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-1 z-10">
          {query ? (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                inputRef.current?.focus();
              }}
              className="p-1 text-brand-dark-ink/70 hover:text-brand-dark-ink rounded-[6px] transition-colors cursor-pointer"
              title="Clear search"
              aria-label="Clear search"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          ) : (
            <kbd className="hidden sm:inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[11px] font-mono font-medium text-brand-dark-ink/75 bg-brand-dark border border-brand-dark-border rounded-[4px] pointer-events-none">
              <span className="text-xs">⌘</span>K
            </kbd>
          )}
        </div>
      </div>

      {/* Autocomplete & Recommendations Dropdown */}
      {isOpen && (
        <div className="absolute top-full left-0 mt-2 w-full min-w-[300px] sm:min-w-[460px] md:min-w-[520px] max-w-xl frosted-glass text-ink rounded-[var(--radius-card)] shadow-md z-50 overflow-hidden">
          {/* Header ribbon */}
          <div className="px-4 py-2.5 bg-paper border-b border-rule flex items-center justify-between text-xs text-muted">
            <div className="flex items-center gap-1.5 font-medium">
              {!query.trim() ? (
                <>
                  <Compass className="w-3.5 h-3.5 text-brand-mint-text" />
                  <span className="text-ink-2 font-semibold">
                    {currentRole === 'admin' ? 'Faculty Tools & Management' : 'Quick Navigation'}
                  </span>
                </>
              ) : (
                <>
                  <Zap className="w-3.5 h-3.5 text-brand-mint-text" />
                  <span>
                    Search Results ({displayedItems.length})
                  </span>
                </>
              )}
            </div>
            <span className="text-[11px] font-medium text-muted">
              {currentRole === 'admin' ? 'Faculty Admin' : 'Learner'}
            </span>
          </div>

          {/* Items List */}
          <div ref={listRef} className="max-h-[360px] overflow-y-auto p-2 space-y-1">
            {displayedItems.length > 0 ? (
              displayedItems.map((item, idx) => {
                const Icon = item.icon;
                const isSelected = idx === selectedIndex;

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelect(item)}
                    onMouseEnter={() => setSelectedIndex(idx)}
                    className={`w-full text-left p-2.5 rounded-[var(--radius-control)] transition-colors flex items-start gap-3 cursor-pointer group ${
                      isSelected
                        ? 'bg-brand-mint-light text-ink border border-brand-mint/30'
                        : 'hover:bg-paper text-ink-2 border border-transparent'
                    }`}
                  >
                    <div
                      className={`w-8 h-8 rounded-[8px] flex items-center justify-center shrink-0 transition-colors mt-0.5 ${
                        isSelected
                          ? 'bg-surface text-brand-mint-text'
                          : 'bg-paper-3 text-muted group-hover:bg-surface group-hover:text-ink'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs sm:text-sm font-semibold truncate text-ink">
                          {item.title}
                        </span>
                        {item.badge && (
                          <span
                            className={`text-[11px] font-medium px-2 py-0.5 rounded-full border shrink-0 ${
                              item.badgeColor || 'bg-paper-3 text-ink-2 border-rule'
                            }`}
                          >
                            {item.badge}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-muted truncate mt-0.5">
                        {item.description}
                      </p>
                    </div>

                    <div className="shrink-0 flex items-center self-center text-muted group-hover:text-brand-mint-text transition-colors pl-2">
                      {isSelected ? (
                        <div className="flex items-center gap-1 text-[11px] font-mono text-brand-mint-text bg-surface px-1.5 py-0.5 rounded border border-brand-mint/30">
                          <span>Enter</span>
                          <CornerDownLeft className="w-3 h-3" />
                        </div>
                      ) : (
                        <ArrowRight className="w-4 h-4 opacity-50 group-hover:opacity-100 transition-opacity" />
                      )}
                    </div>
                  </button>
                );
              })
            ) : (
              <div className="py-8 px-4 text-center">
                <Search className="w-7 h-7 text-muted mx-auto mb-2 opacity-60" />
                <p className="text-sm font-medium text-ink">
                  No matching results for &ldquo;{query}&rdquo;
                </p>
                <p className="text-xs text-muted mt-1 max-w-xs mx-auto">
                  {currentRole === 'admin'
                    ? 'Try searching for rosters, enrollment, grading, or broadcasts.'
                    : 'Try searching for courses, assignments, quizzes, or support.'}
                </p>
              </div>
            )}
          </div>

          {/* Footer Guide */}
          <div className="bg-paper px-4 py-2 border-t border-rule flex items-center justify-between text-[11px] text-muted">
            <div className="flex items-center gap-3">
              <span className="flex items-center gap-1">
                <kbd className="px-1.5 py-0.5 bg-surface border border-rule rounded text-[11px] font-mono">↑</kbd>
                <kbd className="px-1.5 py-0.5 bg-surface border border-rule rounded text-[11px] font-mono">↓</kbd>
                <span>Navigate</span>
              </span>
              <span className="flex items-center gap-1">
                <kbd className="px-1.5 py-0.5 bg-surface border border-rule rounded text-[11px] font-mono">↵</kbd>
                <span>Open</span>
              </span>
              <span className="flex items-center gap-1">
                <kbd className="px-1.5 py-0.5 bg-surface border border-rule rounded text-[11px] font-mono">Esc</kbd>
                <span>Close</span>
              </span>
            </div>
            <span className="font-medium text-muted hidden sm:inline">Role-scoped navigation</span>
          </div>
        </div>
      )}
    </div>
  );
};
