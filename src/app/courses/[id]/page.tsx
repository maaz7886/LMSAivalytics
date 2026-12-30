'use client';

import React, { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { AppShell } from '@/components/layout/AppShell';
import { useCourses } from '@/context/CourseContext';
import { getVideoEmbedInfo, isHttpUrl } from '@/lib/videoUtils';
import { LessonVideoPlayer } from '@/components/courses/LessonVideoPlayer';
import {
  ArrowLeft,
  CheckCircle,
  Circle,
  FileText,
  Download,
  Check,
  Send,
  Video,
  ExternalLink,
} from 'lucide-react';

export default function CourseDetailPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const {
    activeCourse,
    modules,
    isLessonCompleted,
    toggleLessonComplete,
    courseProgress,
    completedLessonsCount,
    totalLessons,
  } = useCourses();

  const allSubmodules = modules.flatMap((m) => m.submodules);
  const initialLessonParam = searchParams.get('lesson');

  const [activeLessonId, setActiveLessonId] = useState<string>(
    initialLessonParam || allSubmodules[0]?.id || 'sub_1_1'
  );
  const [activeTab, setActiveTab] = useState<'overview' | 'notes' | 'resources' | 'discussion'>('overview');
  const [questionText, setQuestionText] = useState('');
  const [qaFeedback, setQaFeedback] = useState<string | null>(null);

  useEffect(() => {
    const lessonParam = searchParams.get('lesson');
    if (lessonParam) {
      const matched = allSubmodules.find(
        (s) => s.id === lessonParam || s.subpartCode === lessonParam
      );
      if (matched) {
        setActiveLessonId(matched.id);
      }
    }
  }, [searchParams, allSubmodules]);

  const currentLesson =
    allSubmodules.find(
      (l) => l.id === activeLessonId || l.subpartCode === activeLessonId
    ) || allSubmodules[0];

  const currentParentModule = modules.find((m) =>
    m.submodules.some((s) => s.id === currentLesson?.id)
  );

  const isBunnyLesson = currentLesson?.videoProvider === 'bunny';
  const videoEmbedInfo = getVideoEmbedInfo(currentLesson?.videoUrl);
  const showPlayerMetaBar = isBunnyLesson || videoEmbedInfo.isValid;
  const isCompleted = currentLesson ? isLessonCompleted(currentLesson.id) : false;

  const handleToggleComplete = () => {
    if (currentLesson) {
      toggleLessonComplete(currentLesson.id);
    }
  };

  const handleSendQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!questionText.trim()) return;
    setQaFeedback('Your question was submitted to faculty. Check your notifications for replies.');
    setQuestionText('');
    setTimeout(() => setQaFeedback(null), 5000);
  };

  return (
    <AppShell>
      <div className="space-y-6 max-w-7xl mx-auto pb-12">
        {/* Navigation & Progress */}
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <button
            type="button"
            onClick={() => router.push('/courses')}
            className="inline-flex items-center gap-2 text-xs font-semibold text-ink-2 hover:text-ink transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to curriculum</span>
          </button>

          <div className="flex items-center gap-2.5">
            <span className="text-xs font-mono font-semibold px-2.5 py-0.5 rounded-[6px] bg-brand-mint-light text-brand-mint-text">
              {activeCourse.code}
            </span>
            <span className="text-xs text-muted num">
              {courseProgress}% completed
            </span>
          </div>
        </div>

        {/* Course Title Header */}
        <div className="forest-nano rounded-[var(--radius-card)] px-6 py-5 border border-brand-dark-border text-brand-dark-ink flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-brand-mint flex-wrap">
              <span>Module {currentParentModule?.moduleNumber || 1}: {currentParentModule?.title}</span>
              <span className="text-brand-dark-ink/60">Part {currentLesson?.subpartCode}</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-semibold text-brand-dark-ink mt-1">
              {currentLesson?.title}
            </h1>
            <p className="text-xs sm:text-sm text-brand-dark-ink/75 mt-1">
              Instructor: <span className="font-medium text-brand-dark-ink">{activeCourse.instructor}</span> ({activeCourse.instructorRole})
            </p>
          </div>

          <button
            type="button"
            onClick={handleToggleComplete}
            className={`inline-flex items-center gap-2 h-9 px-4 rounded-[var(--radius-control)] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              isCompleted
                ? 'bg-brand-mint text-brand-dark hover:bg-brand-mint-hover'
                : 'frosted-glass-dark text-brand-dark-ink hover:border-brand-mint/45'
            }`}
          >
            {isCompleted ? (
              <>
                <Check className="w-4 h-4 stroke-[2.5]" />
                <span>Completed</span>
              </>
            ) : (
              <>
                <Circle className="w-4 h-4" />
                <span>Mark complete</span>
              </>
            )}
          </button>
        </div>

        {/* Classroom Grid: Video Player + Curriculum Sidebar */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-4">
            <div className="space-y-2.5">
              <LessonVideoPlayer
                lessonId={currentLesson?.id || ''}
                title={currentLesson?.title || 'Lesson Video'}
                subpartCode={currentLesson?.subpartCode}
                moduleNumber={currentParentModule?.moduleNumber || 1}
                duration={currentLesson?.duration || '45m'}
                videoProvider={currentLesson?.videoProvider}
                videoUrl={currentLesson?.videoUrl}
                bunnyLibraryId={currentLesson?.bunnyLibraryId}
                bunnyVideoId={currentLesson?.bunnyVideoId}
                isCompleted={isCompleted}
                onToggleComplete={handleToggleComplete}
                onOpenCurriculumEditor={() => router.push('/courses')}
              />

              {showPlayerMetaBar && (
                <div className="bg-surface rounded-[var(--radius-control)] border border-rule px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2.5">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-brand-mint-light text-brand-mint-text">
                      <Video className="w-3.5 h-3.5" />
                      {isBunnyLesson
                        ? 'Bunny Stream'
                        : videoEmbedInfo.provider === 'youtube'
                        ? 'YouTube HD'
                        : videoEmbedInfo.provider}
                    </span>
                    <span className="text-muted text-xs hidden sm:inline num">
                      {currentLesson?.duration || '45m'}
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    {!isBunnyLesson &&
                      videoEmbedInfo.videoId &&
                      videoEmbedInfo.provider === 'youtube' && (
                        <a
                          href={`https://www.youtube.com/watch?v=${videoEmbedInfo.videoId}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-medium text-ink-2 hover:text-ink transition-colors"
                        >
                          <span>Open in YouTube</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}

                    <button
                      type="button"
                      onClick={handleToggleComplete}
                      className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-[var(--radius-control)] text-xs font-semibold transition-colors cursor-pointer ${
                        isCompleted
                          ? 'bg-brand-mint-light text-brand-mint-text border border-brand-mint/30'
                          : 'bg-brand-dark text-brand-dark-ink hover:bg-brand-dark-soft'
                      }`}
                    >
                      {isCompleted ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Completed</span>
                        </>
                      ) : (
                        <>
                          <Circle className="w-3.5 h-3.5" />
                          <span>Mark complete</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Content Tabs */}
            <div className="bg-surface rounded-[var(--radius-card)] border border-rule p-6">
              <div className="flex border-b border-rule gap-6 text-xs sm:text-sm font-medium mb-5 overflow-x-auto">
                {[
                  { id: 'overview', label: 'Overview' },
                  { id: 'notes', label: 'Lecture notes' },
                  { id: 'resources', label: 'Downloads' },
                  { id: 'discussion', label: 'Faculty Q&A' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id as typeof activeTab)}
                    className={`pb-3 transition-colors relative cursor-pointer whitespace-nowrap ${
                      activeTab === tab.id
                        ? 'text-brand-mint-text font-semibold'
                        : 'text-muted hover:text-ink'
                    }`}
                  >
                    {tab.label}
                    {activeTab === tab.id && (
                      <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-brand-mint-text rounded-full" />
                    )}
                  </button>
                ))}
              </div>

              {activeTab === 'overview' && (
                <div className="space-y-4 text-xs sm:text-sm text-ink-2 leading-relaxed">
                  <div className="space-y-1.5">
                    <h3 className="font-semibold text-ink text-sm">
                      About this syllabus unit
                    </h3>
                    <p>{currentLesson?.description}</p>
                  </div>

                  {currentLesson?.takeaways && currentLesson.takeaways.length > 0 && (
                    <div className="p-4 bg-paper rounded-[var(--radius-control)] border border-rule space-y-2">
                      <h4 className="font-semibold text-ink text-xs">
                        Key framework takeaways
                      </h4>
                      <ul className="space-y-1.5">
                        {currentLesson.takeaways.map((takeaway, idx) => (
                          <li key={idx} className="flex items-start gap-2 text-xs text-ink-2">
                            <Check className="w-3.5 h-3.5 text-brand-mint-text shrink-0 mt-0.5" />
                            <span>{takeaway}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div className="p-4 rounded-[var(--radius-control)] bg-brand-mint-light border border-brand-mint/25 text-brand-mint-text text-xs font-medium italic">
                    &ldquo;Great AI systems are built on great context, not great prompts. You don&rsquo;t just learn how execution works. You build and run it.&rdquo;
                  </div>
                </div>
              )}

              {activeTab === 'notes' && (
                <div className="p-4 bg-brand-dark text-brand-dark-ink rounded-[var(--radius-control)] space-y-2 overflow-x-auto">
                  <div className="text-xs text-brand-mint font-semibold">
                    Execution blueprint &amp; standard operating procedure
                  </div>
                  <pre className="text-xs text-brand-dark-ink/85 font-mono whitespace-pre-wrap">
{`# AI-Native Architecture: ${currentLesson?.title}
# Module: ${currentParentModule?.title}

1. Objective:
   - Convert institutional intent into deterministic, machine-actionable instructions.
   - Anchor reasoning models within structured input/output JSON schemas.

2. Execution Protocols:
   - System prompts must isolate role boundaries and tool permissions.
   - Guardrails prevent hallucination escape vectors and enforce schema validation.
   - Continuous evaluation telemetry benchmarks performance against shadow human runs.`}
                  </pre>
                </div>
              )}

              {activeTab === 'resources' && (
                <div className="space-y-3">
                  {currentLesson?.resources && currentLesson.resources.length > 0 ? (
                    currentLesson.resources.map((res, i) => {
                      const targetUrl = (res.url && isHttpUrl(res.url) ? res.url : '') ||
                        (currentLesson?.notesUrl && isHttpUrl(currentLesson.notesUrl)
                          ? currentLesson.notesUrl
                          : '');
                      const hasValidLink = Boolean(targetUrl);
                      const isDriveLink =
                        hasValidLink && /drive\.google\.com|docs\.google\.com/i.test(targetUrl);

                      return (
                        <div
                          key={i}
                          className="flex items-center justify-between p-3.5 rounded-[var(--radius-control)] border border-rule hover:bg-paper transition-colors gap-3"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <FileText className="w-4 h-4 text-muted shrink-0" />
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-ink truncate">{res.name}</p>
                              <p className="text-xs text-muted num">
                                {hasValidLink
                                  ? isDriveLink
                                    ? 'View & download on Google Drive'
                                    : `${res.size || '2.4 MB'} downloadable artifact`
                                  : 'Notes link not uploaded yet'}
                              </p>
                            </div>
                          </div>

                          {hasValidLink ? (
                            <a
                              href={targetUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-[var(--radius-control)] text-xs font-semibold text-ink-2 bg-surface border border-rule-2 hover:bg-paper-3 transition-colors shrink-0 whitespace-nowrap"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>Download</span>
                            </a>
                          ) : (
                            <button
                              type="button"
                              disabled
                              title="Faculty has not uploaded a Google Drive link for this lecture yet"
                              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-[var(--radius-control)] text-xs font-semibold text-muted bg-paper-2 border border-rule cursor-not-allowed opacity-70 shrink-0 whitespace-nowrap"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>Download</span>
                            </button>
                          )}
                        </div>
                      );
                    })
                  ) : (
                    <div className="p-6 text-center text-muted text-xs">
                      All core frameworks are integrated in the overview.
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'discussion' && (
                <div className="space-y-4">
                  {qaFeedback && (
                    <div className="p-3 bg-brand-mint-light text-brand-mint-text rounded-[var(--radius-control)] text-xs font-medium border border-brand-mint/30 flex items-center gap-2">
                      <CheckCircle className="w-4 h-4 shrink-0" />
                      <span>{qaFeedback}</span>
                    </div>
                  )}

                  <form onSubmit={handleSendQuestion} className="space-y-3">
                    <textarea
                      rows={3}
                      value={questionText}
                      onChange={(e) => setQuestionText(e.target.value)}
                      placeholder="Ask faculty a question about this lesson or framework…"
                      className="w-full text-xs p-3 rounded-[var(--radius-control)] border border-rule-2 bg-surface text-ink placeholder:text-muted field-input"
                    />
                    <div className="flex justify-end">
                      <button
                        type="submit"
                        className="inline-flex items-center gap-1.5 h-9 px-4 rounded-[var(--radius-control)] text-xs font-semibold text-brand-dark-ink bg-brand-dark hover:bg-brand-dark-soft transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <Send className="w-3.5 h-3.5 text-brand-mint" />
                        <span>Submit question</span>
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </div>
          </div>

          {/* Curriculum Sidebar */}
          <div className="space-y-4">
            <div className="bg-surface rounded-[var(--radius-card)] border border-rule p-5">
              <div className="flex items-center justify-between pb-3 border-b border-rule">
                <div>
                  <h3 className="font-semibold text-sm text-ink">Program syllabus</h3>
                  <p className="text-xs text-muted num">
                    {completedLessonsCount} / {totalLessons} units complete
                  </p>
                </div>
                <span className="text-xs font-mono font-semibold text-brand-mint-text bg-brand-mint-light px-2.5 py-0.5 rounded-full num">
                  {courseProgress}%
                </span>
              </div>

              <div className="mt-4 space-y-4 max-h-[640px] overflow-y-auto pr-1">
                {modules.map((mod) => (
                  <div key={mod.id} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-semibold text-ink-2 bg-paper px-2.5 py-1.5 rounded-[6px] border border-rule gap-2">
                      <span className="truncate">Module {mod.moduleNumber}: {mod.title}</span>
                      <span className="text-[11px] text-muted shrink-0">{mod.weeks}</span>
                    </div>

                    <div className="space-y-1">
                      {mod.submodules.map((lesson) => {
                        const isActive = lesson.id === activeLessonId;
                        const isDone = isLessonCompleted(lesson.id);

                        return (
                          <button
                            key={lesson.id}
                            type="button"
                            onClick={() => {
                              setActiveLessonId(lesson.id);
                              router.replace(`/courses/${activeCourse.id}?lesson=${lesson.id}`);
                            }}
                            className={`w-full text-left p-2.5 rounded-[var(--radius-control)] text-xs transition-colors flex items-center justify-between gap-2 cursor-pointer ${
                              isActive
                                ? 'bg-brand-dark text-brand-dark-ink font-semibold'
                                : 'hover:bg-paper text-ink-2'
                            }`}
                          >
                            <div className="flex items-center gap-2 truncate">
                              {isDone ? (
                                <CheckCircle
                                  className={`w-3.5 h-3.5 shrink-0 ${
                                    isActive ? 'text-brand-mint' : 'text-brand-mint-text'
                                  }`}
                                />
                              ) : (
                                <Circle
                                  className={`w-3.5 h-3.5 shrink-0 ${
                                    isActive ? 'text-brand-dark-ink/60' : 'text-muted'
                                  }`}
                                />
                              )}
                              <span className="truncate">
                                {lesson.subpartCode} {lesson.title}
                              </span>
                            </div>

                            <span className="text-[11px] font-mono text-muted shrink-0 num">
                              {lesson.duration}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
