'use client';

import React, { useState } from 'react';
import { useTests } from '@/context/TestContext';
import { sampleQuizCsvTemplate } from '@/data/quizMockData';
import {
  Upload,
  FileSpreadsheet,
  Download,
  AlertCircle,
  CheckCircle2,
  X,
  HelpCircle,
  Clock,
  Award,
  Layers,
  BookOpen,
  Sparkles,
} from 'lucide-react';

interface CsvQuizUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

interface ParsedQuestionPreview {
  questionNumber: number;
  questionText: string;
  options: { A: string; B: string; C: string; D: string };
  correctOption: string;
  explanation: string;
}

export const CsvQuizUploadModal: React.FC<CsvQuizUploadModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const { createQuizFromCsv } = useTests();

  // Test Metadata Form State
  const [title, setTitle] = useState('');
  const [courseCode, setCourseCode] = useState('ANPM-101');
  const [timeLimitMinutes, setTimeLimitMinutes] = useState(15);
  const [passingPercentage, setPassingPercentage] = useState(70);
  const [description, setDescription] = useState('');

  // CSV Parsing State
  const [csvContent, setCsvContent] = useState('');
  const [fileName, setFileName] = useState('');
  const [parsedPreview, setParsedPreview] = useState<ParsedQuestionPreview[]>([]);
  const [parseError, setParseError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [uploadSuccess, setUploadSuccess] = useState(false);

  if (!isOpen) return null;

  const coursesList = [
    { code: 'AINPM-101', name: 'AI-Native Project Management' },
  ];

  const handleDownloadSample = () => {
    const blob = new Blob([sampleQuizCsvTemplate], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'aivalytics_quiz_questions_template.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    setParseError(null);
    setIsProcessing(true);

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      setCsvContent(content);
      parseCsvForPreview(content);
      setIsProcessing(false);
    };
    reader.onerror = () => {
      setParseError('Failed to read CSV file.');
      setIsProcessing(false);
    };
    reader.readAsText(file);
  };

  const parseCsvForPreview = (content: string) => {
    try {
      const lines = content
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter((l) => l.length > 0);

      if (lines.length < 2) {
        setParseError('CSV must include a header and at least 1 question.');
        setParsedPreview([]);
        return;
      }

      const questions: ParsedQuestionPreview[] = [];

      for (let i = 1; i < lines.length; i++) {
        const line = lines[i];
        const rowMatches: string[] = [];
        let currentVal = '';
        let insideQuotes = false;

        for (let c = 0; c < line.length; c++) {
          const char = line[c];
          if (char === '"') {
            insideQuotes = !insideQuotes;
          } else if (char === ',' && !insideQuotes) {
            rowMatches.push(currentVal.trim().replace(/^"|"$/g, ''));
            currentVal = '';
          } else {
            currentVal += char;
          }
        }
        rowMatches.push(currentVal.trim().replace(/^"|"$/g, ''));

        if (rowMatches.length >= 7) {
          const [qNumRaw, qText, optA, optB, optC, optD, correctRaw, explanation] = rowMatches;
          questions.push({
            questionNumber: parseInt(qNumRaw, 10) || i,
            questionText: qText,
            options: { A: optA, B: optB, C: optC, D: optD },
            correctOption: (correctRaw || 'A').toUpperCase().trim(),
            explanation: explanation || 'No explanation provided.',
          });
        }
      }

      if (questions.length === 0) {
        setParseError('No valid questions parsed. Check that all columns are provided.');
        setParsedPreview([]);
      } else {
        setParsedPreview(questions);
        setParseError(null);
        if (!title) {
          setTitle(`Module Assessment (${questions.length} Questions)`);
        }
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error parsing CSV';
      setParseError(msg);
      setParsedPreview([]);
    }
  };

  const handleLoadSample = () => {
    setFileName('aivalytics_sample_quiz.csv');
    setCsvContent(sampleQuizCsvTemplate);
    parseCsvForPreview(sampleQuizCsvTemplate);
    if (!title) {
      setTitle('Model Regularisation & NLP Fundamentals Milestone');
    }
  };

  const handleCreateQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setParseError('Please specify an Assessment Title.');
      return;
    }
    if (!csvContent || parsedPreview.length === 0) {
      setParseError('Please upload or load a valid CSV with questions.');
      return;
    }

    const selectedCourse = coursesList.find((c) => c.code === courseCode);
    const courseName = selectedCourse ? selectedCourse.name : 'Institutional Studies';

    const result = await createQuizFromCsv({
      title: title.trim(),
      courseCode,
      courseName,
      timeLimitMinutes: Number(timeLimitMinutes),
      passingPercentage: Number(passingPercentage),
      description: description.trim(),
      csvContent,
    });

    if (result.success) {
      setUploadSuccess(true);
      if (onSuccess) onSuccess();
      setTimeout(() => {
        setUploadSuccess(false);
        onClose();
      }, 1500);
    } else {
      setParseError(result.error || 'Failed to create quiz.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-brand-dark/55"
      onClick={onClose}
    >
      <div
        className="bg-surface rounded-[var(--radius-card)] max-w-2xl sm:max-w-3xl w-full shadow-lg overflow-hidden flex flex-col max-h-[92dvh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-rule flex items-center justify-between shrink-0 bg-surface">
          <div className="flex items-center gap-3">
            <HelpCircle className="w-5 h-5 text-brand-mint-text shrink-0" />
            <div>
              <h2 className="text-base font-semibold text-ink">Create assessment via CSV</h2>
              <p className="text-xs text-muted">
                Upload a question bank, set a time limit, and publish to learners.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-[8px] text-muted hover:text-ink hover:bg-paper-3 transition-colors cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleCreateQuiz} className="p-6 overflow-y-auto overflow-x-hidden space-y-5 flex-1">
          {uploadSuccess && (
            <div className="p-4 rounded-[var(--radius-control)] bg-brand-mint-light border border-brand-mint/30 text-brand-mint-text flex items-center gap-3">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <div>
                <p className="text-xs font-semibold">Assessment published</p>
                <p className="text-xs text-ink-2 mt-0.5 num">
                  Now live on the learner portal with a {timeLimitMinutes}-minute timer.
                </p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
            <div className="sm:col-span-12">
              <label htmlFor="quiz-csv-title" className="block text-xs font-medium text-ink-2 mb-1.5">
                Assessment title *
              </label>
              <input
                id="quiz-csv-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Session 3: Neural Vector Embeddings & Similarity"
                className="w-full h-10 text-sm px-3.5 rounded-[var(--radius-control)] border border-rule-2 bg-surface text-ink placeholder:text-muted field-input"
              />
            </div>

            <div className="sm:col-span-6">
              <label htmlFor="quiz-csv-course" className="block text-xs font-medium text-ink-2 mb-1.5 flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5 text-muted" />
                Course cohort *
              </label>
              <select
                id="quiz-csv-course"
                value={courseCode}
                onChange={(e) => setCourseCode(e.target.value)}
                className="w-full h-9 text-xs px-3 rounded-[var(--radius-control)] border border-rule-2 bg-surface font-medium text-ink field-input"
              >
                {coursesList.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.code} - {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-3">
              <label htmlFor="quiz-csv-time" className="block text-xs font-medium text-ink-2 mb-1.5 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-muted" />
                Time limit
              </label>
              <div className="relative">
                <input
                  id="quiz-csv-time"
                  type="number"
                  min="1"
                  max="180"
                  required
                  value={timeLimitMinutes}
                  onChange={(e) => setTimeLimitMinutes(parseInt(e.target.value, 10) || 15)}
                  className="w-full h-9 text-xs px-3 rounded-[var(--radius-control)] border border-rule-2 bg-surface pr-11 font-mono font-semibold text-ink field-input num"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] text-muted pointer-events-none">
                  mins
                </span>
              </div>
            </div>

            <div className="sm:col-span-3">
              <label htmlFor="quiz-csv-pass" className="block text-xs font-medium text-ink-2 mb-1.5 flex items-center gap-1.5">
                <Award className="w-3.5 h-3.5 text-muted" />
                Passing %
              </label>
              <div className="relative">
                <input
                  id="quiz-csv-pass"
                  type="number"
                  min="30"
                  max="100"
                  required
                  value={passingPercentage}
                  onChange={(e) => setPassingPercentage(parseInt(e.target.value, 10) || 70)}
                  className="w-full h-9 text-xs px-3 rounded-[var(--radius-control)] border border-rule-2 bg-surface pr-8 font-mono font-semibold text-ink field-input num"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] text-muted pointer-events-none">
                  %
                </span>
              </div>
            </div>
          </div>

          <div className="p-4 rounded-[var(--radius-control)] bg-paper border border-rule space-y-2.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <p className="text-xs font-semibold text-ink">CSV question bank schema</p>
                <span className="px-2 py-0.5 text-[11px] font-medium bg-brand-mint-light text-brand-mint-text rounded-full">
                  8 columns
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleDownloadSample}
                  className="inline-flex items-center gap-1.5 h-8 px-3 rounded-[var(--radius-control)] text-xs font-medium text-ink-2 bg-surface border border-rule-2 hover:bg-paper-3 transition-colors shrink-0 cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5 text-muted" />
                  <span>Template</span>
                </button>
                <button
                  type="button"
                  onClick={handleLoadSample}
                  className="inline-flex items-center gap-1.5 h-8 px-3 rounded-[var(--radius-control)] text-xs font-semibold text-brand-mint-text bg-brand-mint-light border border-brand-mint/30 hover:bg-brand-mint/20 transition-colors shrink-0 cursor-pointer whitespace-nowrap"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Load sample</span>
                </button>
              </div>
            </div>

            <div className="bg-surface px-3 py-2 rounded-[6px] border border-rule font-mono text-[11px] text-ink-2 overflow-x-auto whitespace-nowrap">
              <span className="text-brand-mint-text font-semibold">questionNumber</span>,{' '}
              <span className="text-ink font-medium">questionText</span>,{' '}
              <span>optionA</span>, <span>optionB</span>, <span>optionC</span>, <span>optionD</span>,{' '}
              <span className="text-warning font-semibold">correctOption</span>,{' '}
              <span>explanation</span>
            </div>
          </div>

          <div className="relative border-2 border-dashed border-rule-2 hover:border-brand-mint rounded-[var(--radius-card)] p-6 text-center transition-colors bg-surface hover:bg-paper group cursor-pointer">
            <input
              type="file"
              accept=".csv"
              onChange={handleFileChange}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
              aria-label="Upload CSV question file"
            />
            <div className="flex flex-col items-center pointer-events-none">
              <Upload className="w-6 h-6 text-muted group-hover:text-brand-mint-text mb-2 transition-colors" />
              <p className="text-xs font-semibold text-ink">
                {fileName ? fileName : 'Click or drag & drop CSV question file'}
              </p>
              <p className="text-[11px] text-muted mt-1">
                UTF-8 CSV with multiple-choice options A, B, C, D
              </p>
            </div>
          </div>

          {parseError && (
            <div className="p-3.5 rounded-[var(--radius-control)] bg-error-soft border border-error/25 text-error flex items-center gap-2 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{parseError}</span>
            </div>
          )}

          {parsedPreview.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-ink flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-brand-mint-text" />
                  Preview parsed questions ({parsedPreview.length})
                </span>
                <span className="text-xs text-muted num">
                  Total: {parsedPreview.length * 5} pts
                </span>
              </div>

              <div className="border border-rule rounded-[var(--radius-control)] overflow-hidden max-h-56 overflow-y-auto divide-y divide-rule bg-surface">
                {parsedPreview.map((q, idx) => (
                  <div key={idx} className="p-3 text-xs hover:bg-paper">
                    <div className="flex items-start justify-between gap-3">
                      <div className="font-medium text-ink">
                        <span className="font-mono font-semibold text-brand-mint-text mr-1.5 num">
                          Q{q.questionNumber}.
                        </span>
                        {q.questionText}
                      </div>
                      <span className="shrink-0 px-2 py-0.5 rounded-full font-semibold text-[11px] bg-brand-mint-light text-brand-mint-text">
                        Answer: {q.correctOption}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-1.5 mt-2 text-[11px] text-ink-2 pl-4">
                      <div>A: {q.options.A}</div>
                      <div>B: {q.options.B}</div>
                      <div>C: {q.options.C}</div>
                      <div>D: {q.options.D}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-rule">
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-4 rounded-[var(--radius-control)] text-xs font-medium text-ink-2 hover:bg-paper-3 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isProcessing || parsedPreview.length === 0}
              className="h-9 px-5 rounded-[var(--radius-control)] text-xs font-semibold text-brand-dark bg-brand-mint hover:bg-brand-mint-hover transition-colors flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Publish ({parsedPreview.length} questions)</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
