'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Quiz, StudentQuizAttempt } from '@/types';
import { useAuth } from '@/context/AuthContext';
import { useTests } from '@/context/TestContext';
import {
  Clock,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  HelpCircle,
  ArrowRight,
  ArrowLeft,
  Flag,
  Award,
  ChevronRight,
  RotateCcw,
  X,
} from 'lucide-react';

interface TestTakingModalProps {
  quiz: Quiz | null;
  isOpen: boolean;
  onClose: () => void;
  onCompleted?: (attempt: StudentQuizAttempt) => void;
}

export const TestTakingModal: React.FC<TestTakingModalProps> = ({
  quiz,
  isOpen,
  onClose,
  onCompleted,
}) => {
  const { user } = useAuth();
  const { submitQuizAttempt } = useTests();

  // Test Lifecycle States: 'briefing' | 'active' | 'submitting' | 'results'
  const [stage, setStage] = useState<'briefing' | 'active' | 'results'>('briefing');
  const [currentQIndex, setCurrentQIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [flagged, setFlagged] = useState<Record<string, boolean>>({});
  const [secondsRemaining, setSecondsRemaining] = useState<number>(600);
  const [totalTimeSpent, setTotalTimeSpent] = useState<number>(0);
  const [completedAttempt, setCompletedAttempt] = useState<StudentQuizAttempt | null>(null);
  const [showConfirmSubmit, setShowConfirmSubmit] = useState(false);

  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Initialize or reset when quiz changes
  useEffect(() => {
    if (quiz && isOpen) {
      setStage('briefing');
      setCurrentQIndex(0);
      setAnswers({});
      setFlagged({});
      setCompletedAttempt(null);
      setShowConfirmSubmit(false);
      const totalSeconds = quiz.timeLimitMinutes * 60;
      setSecondsRemaining(totalSeconds);
      setTotalTimeSpent(0);
    }
  }, [quiz, isOpen]);

  // Countdown Timer Hook
  useEffect(() => {
    if (stage === 'active') {
      timerRef.current = setInterval(() => {
        setSecondsRemaining((prev) => {
          if (prev <= 1) {
            clearInterval(timerRef.current!);
            handleFinalSubmit(true); // Auto submit on timer expiry
            return 0;
          }
          return prev - 1;
        });
        setTotalTimeSpent((prev) => prev + 1);
      }, 1000);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [stage]);

  if (!isOpen || !quiz) return null;

  const questions = quiz.questions || [];
  const currentQuestion = questions[currentQIndex];

  // Helper format seconds into MM:SS
  const formatTime = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const remainder = secs % 60;
    return `${mins.toString().padStart(2, '0')}:${remainder.toString().padStart(2, '0')}`;
  };

  const handleStartTest = () => {
    setStage('active');
  };

  const handleSelectOption = (optionKey: string) => {
    if (!currentQuestion) return;
    setAnswers((prev) => ({
      ...prev,
      [currentQuestion.id]: optionKey,
    }));
  };

  const toggleFlag = (qId: string) => {
    setFlagged((prev) => ({
      ...prev,
      [qId]: !prev[qId],
    }));
  };

  const handleFinalSubmit = async (isTimeExpiry: boolean = false) => {
    if (timerRef.current) clearInterval(timerRef.current);

    // Calculate score
    let pointsScored = 0;
    const totalPoints = quiz.totalPoints || questions.length * 5;

    questions.forEach((q) => {
      if (answers[q.id] === q.correctOption) {
        pointsScored += q.points;
      }
    });

    const scorePercentage = Math.round((pointsScored / totalPoints) * 100);
    const passed = scorePercentage >= quiz.passingPercentage;

    const attempt = await submitQuizAttempt({
      quizId: quiz.id,
      quizTitle: quiz.title,
      courseCode: quiz.courseCode,
      studentId: user?.id || 'std_temp',
      studentName: user?.name || 'Student',
      studentEmail: user?.email || '',
      score: scorePercentage,
      pointsScored,
      totalPoints,
      passed,
      answers,
      timeSpentSeconds: totalTimeSpent,
    });

    setCompletedAttempt(attempt);
    setStage('results');
    setShowConfirmSubmit(false);
    if (onCompleted) onCompleted(attempt);
  };

  const answeredCount = Object.keys(answers).length;
  const unansweredCount = questions.length - answeredCount;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-brand-dark/55">
      <div className="bg-surface rounded-[var(--radius-card)] max-w-4xl w-full border border-rule-2 shadow-lg overflow-hidden flex flex-col max-h-[92dvh]">
        {/* Stage 1: Briefing */}
        {stage === 'briefing' && (
          <div className="p-6 sm:p-8 flex flex-col justify-between overflow-y-auto">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-rule">
                <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-semibold bg-brand-mint-light text-brand-mint-text">
                  {quiz.courseCode} assessment
                </span>
                <button
                  type="button"
                  onClick={onClose}
                  className="p-1.5 rounded-[8px] text-muted hover:text-ink hover:bg-paper-3 transition-colors cursor-pointer"
                  aria-label="Close test modal"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="mt-5">
                <h2 className="text-xl sm:text-2xl font-semibold text-ink tracking-tight">
                  {quiz.title}
                </h2>
                <p className="text-xs sm:text-sm text-ink-2 mt-2 leading-relaxed">
                  {quiz.description}
                </p>
              </div>

              <div className="my-6 bg-paper rounded-[var(--radius-control)] border border-rule grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-rule">
                <div className="p-4">
                  <div className="flex items-center gap-1.5 text-muted text-xs font-medium">
                    <Clock className="w-3.5 h-3.5 text-brand-mint-text" />
                    <span>Time limit</span>
                  </div>
                  <p className="text-base font-semibold text-ink mt-1 num">
                    {quiz.timeLimitMinutes} mins
                  </p>
                </div>

                <div className="p-4">
                  <div className="flex items-center gap-1.5 text-muted text-xs font-medium">
                    <HelpCircle className="w-3.5 h-3.5 text-brand-mint-text" />
                    <span>Questions</span>
                  </div>
                  <p className="text-base font-semibold text-ink mt-1 num">
                    {questions.length} items
                  </p>
                </div>

                <div className="p-4">
                  <div className="flex items-center gap-1.5 text-muted text-xs font-medium">
                    <Award className="w-3.5 h-3.5 text-brand-mint-text" />
                    <span>Pass criterion</span>
                  </div>
                  <p className="text-base font-semibold text-ink mt-1 num">
                    {quiz.passingPercentage}%
                  </p>
                </div>

                <div className="p-4">
                  <div className="flex items-center gap-1.5 text-muted text-xs font-medium">
                    <CheckCircle2 className="w-3.5 h-3.5 text-brand-mint-text" />
                    <span>Grading</span>
                  </div>
                  <p className="text-base font-semibold text-ink mt-1">Instant</p>
                </div>
              </div>

              <div className="p-4 rounded-[var(--radius-control)] bg-warning-soft border border-warning/25 text-ink text-xs space-y-1.5">
                <div className="font-semibold flex items-center gap-1.5 text-warning">
                  <AlertTriangle className="w-4 h-4" />
                  <span>Examination integrity rules</span>
                </div>
                <ul className="list-disc list-inside space-y-1 text-ink-2 text-xs leading-relaxed">
                  <li>The countdown timer starts when you click Begin assessment and cannot be paused.</li>
                  <li>Navigate freely between questions using the palette or navigation buttons.</li>
                  <li>When the timer reaches 00:00, your selected answers are submitted automatically.</li>
                </ul>
              </div>
            </div>

            <div className="mt-8 pt-4 border-t border-rule flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={onClose}
                className="h-9 px-4 rounded-[var(--radius-control)] text-xs font-medium text-ink-2 hover:bg-paper-3 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleStartTest}
                id="start-assessment-btn"
                className="h-9 px-5 rounded-[var(--radius-control)] text-xs font-semibold text-brand-dark bg-brand-mint hover:bg-brand-mint-hover transition-colors flex items-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <span>Begin assessment</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Stage 2: Active Test Taking */}
        {stage === 'active' && currentQuestion && (
          <div className="flex flex-col h-full overflow-hidden">
            <div className="px-6 py-4 border-b border-rule bg-paper flex items-center justify-between gap-4">
              <div>
                <span className="text-xs font-medium text-muted">
                  {quiz.title}
                </span>
                <div className="flex items-center gap-2.5 mt-0.5">
                  <span className="text-sm font-semibold text-ink num">
                    Question {currentQIndex + 1} of {questions.length}
                  </span>
                  <span className="text-xs text-muted num">{currentQuestion.points} points</span>
                </div>
              </div>

              <div
                className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-[var(--radius-control)] font-mono text-sm font-semibold transition-colors num border ${
                  secondsRemaining < 120
                    ? 'bg-error-soft text-error border-error/30'
                    : 'bg-surface text-ink border-rule-2'
                }`}
              >
                <Clock
                  className={`w-4 h-4 ${
                    secondsRemaining < 120 ? 'text-error' : 'text-brand-mint-text'
                  }`}
                />
                <span>{formatTime(secondsRemaining)}</span>
              </div>
            </div>

            <div className="p-6 sm:p-8 overflow-y-auto flex-1">
              <div className="max-w-2xl mx-auto space-y-6">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-mono font-semibold text-brand-mint-text bg-brand-mint-light px-2.5 py-0.5 rounded-[6px] num">
                      Item {currentQuestion.questionNumber}
                    </span>
                    <button
                      type="button"
                      onClick={() => toggleFlag(currentQuestion.id)}
                      className={`text-xs flex items-center gap-1.5 h-7 px-2.5 rounded-[6px] border transition-colors cursor-pointer whitespace-nowrap ${
                        flagged[currentQuestion.id]
                          ? 'bg-warning-soft text-warning border-warning/35 font-semibold'
                          : 'text-ink-2 border-rule-2 hover:bg-paper-3'
                      }`}
                    >
                      <Flag className="w-3.5 h-3.5" />
                      <span>{flagged[currentQuestion.id] ? 'Flagged' : 'Flag for review'}</span>
                    </button>
                  </div>
                  <h3 className="text-base sm:text-lg font-semibold text-ink leading-snug">
                    {currentQuestion.questionText}
                  </h3>
                </div>

                <div className="space-y-2.5 pt-2">
                  {(['A', 'B', 'C', 'D'] as const).map((optKey) => {
                    const optText = currentQuestion.options[optKey];
                    if (!optText) return null;
                    const isSelected = answers[currentQuestion.id] === optKey;

                    return (
                      <button
                        key={optKey}
                        type="button"
                        onClick={() => handleSelectOption(optKey)}
                        className={`w-full text-left p-4 rounded-[var(--radius-control)] border transition-colors flex items-start gap-3.5 group cursor-pointer ${
                          isSelected
                            ? 'bg-brand-mint-light border-brand-mint text-ink'
                            : 'bg-surface border-rule-2 hover:bg-paper text-ink-2'
                        }`}
                      >
                        <span
                          className={`w-6 h-6 rounded-[6px] text-xs font-mono font-semibold flex items-center justify-center shrink-0 transition-colors ${
                            isSelected
                              ? 'bg-brand-mint text-brand-dark'
                              : 'bg-paper-3 group-hover:bg-rule text-ink-2'
                          }`}
                        >
                          {optKey}
                        </span>
                        <span className="text-xs sm:text-sm font-medium pt-0.5 leading-relaxed">
                          {optText}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="pt-4 border-t border-rule">
                  <span className="text-xs font-medium text-muted block mb-2">
                    Question palette
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {questions.map((q, idx) => {
                      const isAnswered = !!answers[q.id];
                      const isCurrent = currentQIndex === idx;
                      const isFlg = !!flagged[q.id];

                      let btnStyle = 'bg-surface border-rule-2 text-ink-2 hover:bg-paper-3';
                      if (isCurrent) {
                        btnStyle = 'ring-2 ring-brand-dark border-transparent font-semibold text-ink bg-surface';
                      } else if (isAnswered) {
                        btnStyle = 'bg-brand-mint-light text-brand-mint-text border-brand-mint/35 font-semibold';
                      }

                      return (
                        <button
                          key={q.id}
                          type="button"
                          onClick={() => setCurrentQIndex(idx)}
                          className={`relative w-8 h-8 rounded-[6px] text-xs font-mono border flex items-center justify-center transition-colors cursor-pointer num ${btnStyle}`}
                        >
                          <span>{idx + 1}</span>
                          {isFlg && (
                            <span className="absolute -top-1 -right-1 w-2 h-2 bg-warning rounded-full" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-rule bg-surface flex items-center justify-between">
              <button
                type="button"
                disabled={currentQIndex === 0}
                onClick={() => setCurrentQIndex((prev) => Math.max(0, prev - 1))}
                className="h-9 px-4 rounded-[var(--radius-control)] text-xs font-semibold text-ink-2 border border-rule-2 hover:bg-paper-3 transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Previous</span>
              </button>

              <div className="flex items-center gap-3">
                {currentQIndex < questions.length - 1 ? (
                  <button
                    type="button"
                    onClick={() =>
                      setCurrentQIndex((prev) => Math.min(questions.length - 1, prev + 1))
                    }
                    className="h-9 px-4 rounded-[var(--radius-control)] text-xs font-semibold text-brand-dark bg-brand-mint hover:bg-brand-mint-hover transition-colors flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>Next</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowConfirmSubmit(true)}
                    id="submit-quiz-btn"
                    className="h-9 px-5 rounded-[var(--radius-control)] text-xs font-semibold text-brand-dark-ink bg-brand-dark hover:bg-brand-dark-soft transition-colors flex items-center gap-2 cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4 text-brand-mint" />
                    <span>Submit assessment</span>
                  </button>
                )}
              </div>
            </div>

            {showConfirmSubmit && (
              <div className="absolute inset-0 bg-brand-dark/50 flex items-center justify-center p-4 z-40">
                <div className="bg-surface rounded-[var(--radius-card)] max-w-sm w-full p-6 shadow-lg border border-rule-2 space-y-4">
                  <AlertTriangle className="w-6 h-6 text-warning" />
                  <div>
                    <h4 className="text-sm font-semibold text-ink">
                      Submit assessment now?
                    </h4>
                    <p className="text-xs text-muted mt-1 leading-relaxed num">
                      You have answered <span className="font-semibold text-ink">{answeredCount}</span> of{' '}
                      <span className="font-semibold text-ink">{questions.length}</span> questions.
                      {unansweredCount > 0 && (
                        <span className="text-warning block mt-1 font-medium">
                          {unansweredCount} question(s) remain unanswered.
                        </span>
                      )}
                    </p>
                  </div>
                  <div className="flex items-center justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setShowConfirmSubmit(false)}
                      className="h-9 px-3.5 rounded-[var(--radius-control)] text-xs font-medium text-ink-2 hover:bg-paper-3 cursor-pointer"
                    >
                      Return
                    </button>
                    <button
                      type="button"
                      onClick={() => handleFinalSubmit(false)}
                      id="confirm-submit-quiz-btn"
                      className="h-9 px-4 rounded-[var(--radius-control)] text-xs font-semibold text-brand-dark bg-brand-mint hover:bg-brand-mint-hover cursor-pointer"
                    >
                      Confirm submission
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Stage 3: Results & Explanations */}
        {stage === 'results' && completedAttempt && (
          <div className="p-6 sm:p-8 overflow-y-auto flex flex-col justify-between">
            <div className="space-y-6">
              <div
                className={`p-6 rounded-[var(--radius-card)] border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                  completedAttempt.passed
                    ? 'bg-brand-mint-light border-brand-mint/35'
                    : 'bg-error-soft border-error/30'
                }`}
              >
                <div className="flex items-center gap-4">
                  <div
                    className={`w-14 h-14 rounded-[var(--radius-control)] flex items-center justify-center font-semibold text-xl shrink-0 font-mono num ${
                      completedAttempt.passed
                        ? 'bg-brand-mint text-brand-dark'
                        : 'bg-error text-surface'
                    }`}
                  >
                    {completedAttempt.score}%
                  </div>
                  <div>
                    <span
                      className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold mb-1 ${
                        completedAttempt.passed
                          ? 'bg-surface text-brand-mint-text'
                          : 'bg-surface text-error'
                      }`}
                    >
                      {completedAttempt.passed ? 'Passed' : 'Needs retake'}
                    </span>
                    <h3 className="text-base sm:text-lg font-semibold text-ink">
                      {completedAttempt.passed
                        ? 'You met the passing criterion.'
                        : 'Review the explanations below and try again.'}
                    </h3>
                    <p className="text-xs text-ink-2 mt-0.5 num">
                      Scored {completedAttempt.pointsScored} of {completedAttempt.totalPoints} points (required: {quiz.passingPercentage}%)
                    </p>
                  </div>
                </div>

                <div className="text-left sm:text-right font-mono text-xs text-ink-2 shrink-0 num">
                  <div>Time spent: {formatTime(completedAttempt.timeSpentSeconds)}</div>
                  <div className="text-[11px] text-muted mt-0.5">
                    {completedAttempt.completedAt}
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <h4 className="text-sm font-semibold text-ink">
                  Answer review &amp; explanations
                </h4>

                <div className="space-y-3">
                  {questions.map((q, idx) => {
                    const studentAns = completedAttempt.answers[q.id];
                    const isCorrect = studentAns === q.correctOption;

                    return (
                      <div
                        key={q.id}
                        className={`p-4 rounded-[var(--radius-control)] border text-xs space-y-2.5 ${
                          isCorrect
                            ? 'bg-surface border-rule'
                            : 'bg-error-soft/40 border-error/25'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="font-semibold text-ink">
                            <span className="font-mono text-muted mr-1.5 num">Q{idx + 1}.</span>
                            {q.questionText}
                          </div>
                          <div className="shrink-0 flex items-center gap-1.5">
                            {isCorrect ? (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand-mint-text bg-brand-mint-light px-2.5 py-0.5 rounded-full num">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Correct (+{q.points} pts)
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-error bg-error-soft px-2.5 py-0.5 rounded-full num">
                                <XCircle className="w-3.5 h-3.5" />
                                Incorrect (0 pts)
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-ink-2 pt-1">
                          {(['A', 'B', 'C', 'D'] as const).map((opt) => {
                            const isSelected = studentAns === opt;
                            const isCorrectOpt = q.correctOption === opt;

                            let optStyle = 'border-rule bg-paper text-ink-2';
                            if (isCorrectOpt) {
                              optStyle =
                                'border-brand-mint/50 bg-brand-mint-light text-ink font-semibold';
                            } else if (isSelected && !isCorrect) {
                              optStyle =
                                'border-error/40 bg-error-soft text-error line-through';
                            }

                            return (
                              <div
                                key={opt}
                                className={`p-2.5 rounded-[6px] border flex items-center justify-between gap-2 ${optStyle}`}
                              >
                                <span>
                                  <strong>{opt}:</strong> {q.options[opt]}
                                </span>
                                {isCorrectOpt && (
                                  <span className="text-[11px] text-brand-mint-text font-semibold shrink-0">
                                    Correct
                                  </span>
                                )}
                                {isSelected && !isCorrectOpt && (
                                  <span className="text-[11px] text-error font-semibold shrink-0">
                                    Selected
                                  </span>
                                )}
                              </div>
                            );
                          })}
                        </div>

                        {q.explanation && (
                          <div className="p-3 rounded-[6px] bg-paper border border-rule text-xs text-ink-2 flex items-start gap-2">
                            <HelpCircle className="w-3.5 h-3.5 text-brand-mint-text shrink-0 mt-0.5" />
                            <span>
                              <strong className="text-ink">Explanation:</strong> {q.explanation}
                            </span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="mt-8 pt-4 border-t border-rule flex items-center justify-end">
              <button
                type="button"
                onClick={onClose}
                className="h-9 px-5 rounded-[var(--radius-control)] text-xs font-semibold text-brand-dark-ink bg-brand-dark hover:bg-brand-dark-soft transition-colors cursor-pointer"
              >
                Close &amp; return
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
