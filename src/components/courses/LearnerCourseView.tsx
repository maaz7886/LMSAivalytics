'use client';

import React, { useState } from 'react';
import { useCourses } from '@/context/CourseContext';
import Link from 'next/link';
import {
  Play,
  Clock,
  Award,
  ArrowRight,
  Layers,
  ChevronDown,
  ChevronUp,
  ShieldCheck,
  Check,
  Compass,
} from 'lucide-react';

export const LearnerCourseView: React.FC = () => {
  const {
    activeCourse,
    modules,
    courseProgress,
    totalLessons,
    completedLessonsCount,
    isLessonCompleted,
  } = useCourses();

  const [expandedModuleIds, setExpandedModuleIds] = useState<string[]>([modules[0]?.id || 'mod_1']);

  const toggleModuleExpand = (modId: string) => {
    setExpandedModuleIds((prev) =>
      prev.includes(modId) ? prev.filter((id) => id !== modId) : [...prev, modId]
    );
  };

  const allSubmodules = modules.flatMap((m) => m.submodules);
  const nextLesson = allSubmodules.find((s) => !isLessonCompleted(s.id)) || allSubmodules[0];

  return (
    <div className="space-y-6">
      {/* Program Overview Banner */}
      <div className="forest-nano text-brand-dark-ink rounded-[var(--radius-card)] p-6 sm:p-8 border border-brand-dark-border border-l-4 border-l-brand-mint">
        <div className="space-y-6">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-brand-mint text-brand-dark font-mono">
              {activeCourse.code}
            </span>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-medium frosted-glass-dark text-brand-dark-ink/85">
              3-month executive curriculum
            </span>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-medium frosted-glass-dark text-brand-mint">
              4 certifications
            </span>
          </div>

          <div className="max-w-3xl space-y-2">
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-brand-dark-ink leading-tight">
              {activeCourse.title}
            </h1>
            <p className="text-xs sm:text-sm text-brand-dark-ink/75 leading-relaxed">
              &ldquo;This is not just a course. This is an AI-native execution system. You don&rsquo;t just learn how execution works. You build and run it.&rdquo;
            </p>
          </div>

          <div className="frosted-glass-dark rounded-[var(--radius-control)] p-4 sm:p-5 max-w-3xl space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 font-medium text-brand-dark-ink">
                <span>Program progress</span>
                <span className="text-brand-mint font-semibold text-sm font-mono num">{courseProgress}%</span>
              </div>
              <div className="text-brand-dark-ink/70 text-xs num">
                {completedLessonsCount} of {totalLessons} syllabus units completed
              </div>
            </div>

            <div className="w-full h-2 bg-brand-dark rounded-full overflow-hidden">
              <div
                className="h-full bg-brand-mint rounded-full"
                style={{ width: `${courseProgress}%` }}
              />
            </div>

            {nextLesson && (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2.5 text-xs border-t border-brand-dark-ink/10">
                <div className="flex items-center gap-2 min-w-0">
                  <Play className="w-3.5 h-3.5 text-brand-mint shrink-0" />
                  <span className="text-brand-dark-ink/80 truncate">
                    Next: <strong className="text-brand-dark-ink font-medium">Part {nextLesson.subpartCode}: {nextLesson.title}</strong>
                  </span>
                </div>

                <Link
                  href={`/courses/${activeCourse.id}?lesson=${nextLesson.id}`}
                  className="inline-flex items-center gap-1.5 h-9 px-4 rounded-[var(--radius-control)] text-xs font-semibold text-brand-dark bg-brand-mint hover:bg-brand-mint-hover transition-colors self-start sm:self-auto shrink-0 whitespace-nowrap"
                >
                  <span>Resume learning</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 3 Program Modules Breakdown */}
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3 px-1">
          <div>
            <h2 className="text-lg font-semibold text-ink">Curriculum syllabus &amp; modules</h2>
            <p className="text-xs text-muted">
              Master the execution stack across 4 core certifications
            </p>
          </div>
          <span className="text-xs font-medium text-brand-mint-text bg-brand-mint-light px-3 py-1 rounded-full num whitespace-nowrap">
            {modules.length} modules, {totalLessons} lessons
          </span>
        </div>

        <div className="space-y-4">
          {modules.map((module) => {
            const isExpanded = expandedModuleIds.includes(module.id);
            const modCompletedCount = module.submodules.filter((s) =>
              isLessonCompleted(s.id)
            ).length;
            const modPercentage =
              module.submodules.length > 0
                ? Math.round((modCompletedCount / module.submodules.length) * 100)
                : 0;

            return (
              <div
                key={module.id}
                className="bg-surface rounded-[var(--radius-card)] border border-rule overflow-hidden"
              >
                <div
                  onClick={() => toggleModuleExpand(module.id)}
                  className="p-5 sm:p-6 cursor-pointer flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-paper/70 transition-colors select-none"
                >
                  <div className="space-y-1.5 max-w-3xl">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold text-brand-mint-text bg-brand-mint-light px-2.5 py-0.5 rounded-[6px]">
                        Module {module.moduleNumber} ({module.weeks})
                      </span>
                      {module.certificationName && (
                        <span className="text-xs text-muted flex items-center gap-1">
                          <Award className="w-3.5 h-3.5 text-warning" />
                          {module.certificationName}
                        </span>
                      )}
                    </div>

                    <h3 className="text-base font-semibold text-ink">{module.title}</h3>
                    <p className="text-xs text-muted leading-relaxed">{module.subtitle}</p>
                  </div>

                  <div className="flex items-center gap-3 self-start md:self-center shrink-0">
                    <div className="text-right">
                      <div className="text-xs font-semibold font-mono text-ink num">
                        {modCompletedCount}/{module.submodules.length} completed
                      </div>
                      <div className="w-24 h-1.5 bg-paper-3 rounded-full overflow-hidden mt-1">
                        <div
                          className="h-full bg-brand-mint-text rounded-full"
                          style={{ width: `${modPercentage}%` }}
                        />
                      </div>
                    </div>

                    <div className="p-1.5 rounded-[8px] bg-paper-3 text-muted hover:text-ink">
                      {isExpanded ? (
                        <ChevronUp className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                    </div>
                  </div>
                </div>

                {isExpanded && (
                  <div className="border-t border-rule divide-y divide-rule bg-paper">
                    {module.submodules.map((subpart) => {
                      const completed = isLessonCompleted(subpart.id);

                      return (
                        <div
                          key={subpart.id}
                          className="p-4 sm:p-5 flex flex-col md:flex-row md:items-start justify-between gap-3 hover:bg-surface transition-colors"
                        >
                          <div className="space-y-1 max-w-2xl">
                            <div className="flex items-center gap-2 flex-wrap">
                              {completed ? (
                                <div className="w-5 h-5 rounded-full bg-brand-mint-light flex items-center justify-center text-brand-mint-text shrink-0">
                                  <Check className="w-3 h-3 stroke-[3]" />
                                </div>
                              ) : (
                                <div className="w-5 h-5 rounded-full bg-paper-3 flex items-center justify-center text-muted shrink-0">
                                  <Clock className="w-3 h-3" />
                                </div>
                              )}

                              <span className="font-mono text-xs font-semibold text-muted num">
                                Part {subpart.subpartCode}
                              </span>

                              <h4 className="text-sm font-semibold text-ink">
                                {subpart.title}
                              </h4>

                              <span className="text-xs font-mono text-muted num">
                                {subpart.duration}
                              </span>
                            </div>

                            <p className="text-xs text-ink-2 pl-7 leading-relaxed">
                              {subpart.description}
                            </p>

                            {subpart.takeaways && subpart.takeaways.length > 0 && (
                              <div className="flex flex-wrap items-center gap-1.5 pl-7 pt-1">
                                {subpart.takeaways.slice(0, 3).map((t, idx) => (
                                  <span
                                    key={idx}
                                    className="text-[11px] text-ink-2 bg-surface px-2 py-0.5 rounded-[4px] border border-rule"
                                  >
                                    {t}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>

                          <Link
                            href={`/courses/${activeCourse.id}?lesson=${subpart.id}`}
                            className={`inline-flex items-center gap-1.5 h-8 px-3.5 rounded-[var(--radius-control)] text-xs font-semibold transition-colors self-start md:self-center shrink-0 whitespace-nowrap ${
                              completed
                                ? 'bg-brand-mint-light text-brand-mint-text hover:bg-brand-mint/20 border border-brand-mint/30'
                                : 'bg-brand-dark text-brand-dark-ink hover:bg-brand-dark-soft'
                            }`}
                          >
                            <Play className="w-3 h-3" />
                            <span>{completed ? 'Review' : 'Start'}</span>
                          </Link>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Program Outcomes & Executive Support */}
      <div className="bg-surface rounded-[var(--radius-card)] border border-rule overflow-hidden">
        <div className="px-6 py-4 border-b border-rule">
          <h3 className="text-sm font-semibold text-ink">
            Program outcomes &amp; support
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-rule">
          <div className="p-5 space-y-1.5">
            <Award className="w-4 h-4 text-brand-mint-text" />
            <h4 className="text-xs font-semibold text-ink">4 professional certifications</h4>
            <p className="text-xs text-muted leading-relaxed">
              Earn verified proof-of-work in AI Foundations, Multi-Agent Systems, AI-Native PM Delivery, and AI-Native Product Management.
            </p>
          </div>

          <div className="p-5 space-y-1.5">
            <Compass className="w-4 h-4 text-brand-mint-text" />
            <h4 className="text-xs font-semibold text-ink">Live cohort learning</h4>
            <p className="text-xs text-muted leading-relaxed">
              Structured sessions, practical assignments, and weekly interactive labs.
            </p>
          </div>

          <div className="p-5 space-y-1.5">
            <Layers className="w-4 h-4 text-brand-mint-text" />
            <h4 className="text-xs font-semibold text-ink">Real-world projects</h4>
            <p className="text-xs text-muted leading-relaxed">
              Build autonomous agents, n8n workflows, and GTM execution delivery systems.
            </p>
          </div>

          <div className="p-5 space-y-1.5">
            <ShieldCheck className="w-4 h-4 text-brand-mint-text" />
            <h4 className="text-xs font-semibold text-ink">Job-readiness &amp; portfolio</h4>
            <p className="text-xs text-muted leading-relaxed">
              Position yourself for modern AI-Native Project Manager and Operations Lead roles.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
