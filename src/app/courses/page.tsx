'use client';

import React, { useState } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { useAuth } from '@/context/AuthContext';
import { useCourses } from '@/context/CourseContext';
import { AdminCurriculumView } from '@/components/courses/AdminCurriculumView';
import { LearnerCourseView } from '@/components/courses/LearnerCourseView';
import { Layers, Eye, Sliders } from 'lucide-react';

export default function CoursesPage() {
  const { user, role } = useAuth();
  const { modules, totalLessons } = useCourses();
  const isAdmin = role === 'admin' || user?.role === 'admin';

  const [adminViewMode, setAdminViewMode] = useState<'builder' | 'preview'>('builder');

  return (
    <AppShell>
      <div className="space-y-6 max-w-7xl mx-auto pb-12">
        {isAdmin && (
          <div className="bg-surface rounded-[var(--radius-card)] px-5 py-3.5 border border-rule flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3 flex-wrap">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-brand-mint-light text-brand-mint-text">
                <Sliders className="w-3.5 h-3.5" />
                Admin console
              </span>
              <span className="text-xs text-muted num">
                {modules.length} modules, {totalLessons} units
              </span>
            </div>

            <div className="flex items-center gap-1 bg-paper-3 p-1 rounded-[var(--radius-control)] self-start sm:self-auto">
              <button
                type="button"
                onClick={() => setAdminViewMode('builder')}
                className={`flex items-center gap-1.5 h-8 px-3 rounded-[6px] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  adminViewMode === 'builder'
                    ? 'bg-surface text-ink'
                    : 'text-ink-2 hover:text-ink'
                }`}
              >
                <Layers className="w-3.5 h-3.5 text-brand-mint-text" />
                <span>Curriculum builder</span>
              </button>

              <button
                type="button"
                onClick={() => setAdminViewMode('preview')}
                className={`flex items-center gap-1.5 h-8 px-3 rounded-[6px] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  adminViewMode === 'preview'
                    ? 'bg-surface text-ink'
                    : 'text-ink-2 hover:text-ink'
                }`}
              >
                <Eye className="w-3.5 h-3.5 text-brand-mint-text" />
                <span>Learner preview</span>
              </button>
            </div>
          </div>
        )}

        {isAdmin ? (
          adminViewMode === 'builder' ? (
            <AdminCurriculumView />
          ) : (
            <LearnerCourseView />
          )
        ) : (
          <LearnerCourseView />
        )}
      </div>
    </AppShell>
  );
}
