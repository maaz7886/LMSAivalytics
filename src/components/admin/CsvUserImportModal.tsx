'use client';

import React, { useState } from 'react';
import { ImportedStudent } from '@/types';
import { sampleCsvTemplate } from '@/data/adminMockData';
import {
  Upload,
  FileSpreadsheet,
  Download,
  AlertCircle,
  CheckCircle2,
  X,
  UserPlus,
  Users,
  Key,
} from 'lucide-react';

interface CsvUserImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImportStudents: (newStudents: ImportedStudent[]) => void | Promise<void>;
}

interface ParsedRow {
  id: string;
  fullName: string;
  email: string;
  password?: string;
  courseCode: string;
  courseName: string;
  term: string;
  status: 'Active' | 'Pending';
  enrolledAt: string;
  isValid: boolean;
  error?: string;
}

// Quote-aware CSV line splitter
const parseCsvLine = (line: string): string[] => {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === ',' && !inQuotes) {
      result.push(current.trim().replace(/^"(.*)"$/, '$1').trim());
      current = '';
    } else {
      current += char;
    }
  }
  result.push(current.trim().replace(/^"(.*)"$/, '$1').trim());
  return result;
};

export const CsvUserImportModal: React.FC<CsvUserImportModalProps> = ({
  isOpen,
  onClose,
  onImportStudents,
}) => {
  const [parsedRows, setParsedRows] = useState<ParsedRow[]>([]);
  const [fileName, setFileName] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [successCount, setSuccessCount] = useState<number | null>(null);

  if (!isOpen) return null;

  const handleDownloadSample = () => {
    const blob = new Blob([sampleCsvTemplate], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'aivalytics_student_import_template.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    parseFile(file);
  };

  const parseFile = (file: File) => {
    setIsProcessing(true);
    const reader = new FileReader();

    reader.onload = (event) => {
      const text = event.target?.result as string;
      if (!text) {
        setIsProcessing(false);
        return;
      }

      const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
      if (lines.length < 2) {
        setIsProcessing(false);
        return;
      }

      // Check header row for dynamic index mapping
      const headerParts = parseCsvLine(lines[0]).map((h) =>
        h.toLowerCase().replace(/[^a-z0-9]/g, '')
      );

      let idIdx = headerParts.findIndex(
        (h) => h === 'studentid' || h === 'id' || h === 'stdid'
      );
      let nameIdx = headerParts.findIndex(
        (h) => h === 'fullname' || h === 'name' || h === 'studentname'
      );
      let emailIdx = headerParts.findIndex(
        (h) => h === 'email' || h === 'emailaddress'
      );
      let passwordIdx = headerParts.findIndex(
        (h) => h === 'password' || h === 'pass' || h === 'pwd' || h === 'loginpassword' || h === 'credential'
      );
      let codeIdx = headerParts.findIndex(
        (h) => h === 'coursecode' || h === 'code'
      );
      let courseNameIdx = headerParts.findIndex(
        (h) => h === 'coursename' || h === 'course'
      );
      let termIdx = headerParts.findIndex(
        (h) => h === 'term' || h === 'cohortterm'
      );
      let statusIdx = headerParts.findIndex(
        (h) => h === 'status' || h === 'enrollmentstatus'
      );
      let dateIdx = headerParts.findIndex(
        (h) => h === 'enrolleddate' || h === 'enrolledat' || h === 'date'
      );

      // Fallback positional indexing if header doesn't specify explicit column names
      const firstRowParts = parseCsvLine(lines[1]);
      if (nameIdx === -1 && emailIdx === -1) {
        if (firstRowParts.length >= 9) {
          idIdx = 0;
          nameIdx = 1;
          emailIdx = 2;
          passwordIdx = 3;
          codeIdx = 4;
          courseNameIdx = 5;
          termIdx = 6;
          statusIdx = 7;
          dateIdx = 8;
        } else if (firstRowParts.length >= 8) {
          idIdx = 0;
          nameIdx = 1;
          emailIdx = 2;
          codeIdx = 3;
          courseNameIdx = 4;
          termIdx = 5;
          statusIdx = 6;
          dateIdx = 7;
        } else {
          nameIdx = 0;
          emailIdx = 1;
          codeIdx = 2;
          termIdx = 3;
        }
      }

      const courseMap: Record<string, string> = {
        'AINPM-101': 'AI-Native Project Management',
      };

      const rows: ParsedRow[] = [];
      for (let i = 1; i < lines.length; i++) {
        const parts = parseCsvLine(lines[i]);
        if (parts.length >= 2) {
          const email = emailIdx !== -1 && parts[emailIdx] ? parts[emailIdx] : '';
          const fullName = nameIdx !== -1 && parts[nameIdx] ? parts[nameIdx] : 'Learner';
          const rawPassword = passwordIdx !== -1 && parts[passwordIdx] ? parts[passwordIdx].trim() : '';
          // Ensure every student has an assigned password for their login credentials
          const cleanName = fullName.replace(/[^a-zA-Z0-9]/g, '');
          const password = rawPassword || `Pass@${cleanName || 'Student'}2026`;
          const courseCode = codeIdx !== -1 && parts[codeIdx] ? parts[codeIdx] : 'AINPM-101';
          const courseName =
            courseNameIdx !== -1 && parts[courseNameIdx]
              ? parts[courseNameIdx]
              : courseMap[courseCode] || 'AI-Native Project Management';
          const term = termIdx !== -1 && parts[termIdx] ? parts[termIdx] : 'Fall 2026';
          const statusRaw = statusIdx !== -1 && parts[statusIdx] ? parts[statusIdx] : 'Active';
          const status: 'Active' | 'Pending' =
            statusRaw.toLowerCase() === 'pending' ? 'Pending' : 'Active';
          const enrolledAt = dateIdx !== -1 && parts[dateIdx] ? parts[dateIdx] : 'Today';
          const id = idIdx !== -1 && parts[idIdx] ? parts[idIdx].toUpperCase() : '';

          const isValidEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

          rows.push({
            id,
            fullName,
            email,
            password,
            courseCode,
            courseName,
            term,
            status,
            enrolledAt,
            isValid: isValidEmail,
            error: !isValidEmail ? 'Invalid email format' : undefined,
          });
        }
      }

      setParsedRows(rows);
      setIsProcessing(false);
    };

    reader.readAsText(file);
  };

  const handleConfirmImport = async () => {
    const validRows = parsedRows.filter((r) => r.isValid);
    if (validRows.length === 0) return;

    const newStudents: ImportedStudent[] = validRows.map((r) => ({
      id: r.id,
      fullName: r.fullName,
      email: r.email,
      password: r.password,
      courseCode: r.courseCode,
      courseName: r.courseName || 'Core Curriculum',
      term: r.term,
      enrolledAt: r.enrolledAt || 'Today',
      status: r.status || 'Active',
    }));

    try {
      setIsProcessing(true);
      await onImportStudents(newStudents);
      setSuccessCount(newStudents.length);

      setTimeout(() => {
        setSuccessCount(null);
        setParsedRows([]);
        setFileName('');
        onClose();
      }, 1500);
    } catch (err) {
      console.error('Error importing students:', err);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-brand-dark/55 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-surface rounded-[var(--radius-card)] max-w-3xl w-full p-6 sm:p-7 shadow-lg max-h-[90dvh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-4 border-b border-rule">
          <div className="flex items-center gap-3">
            <FileSpreadsheet className="w-5 h-5 text-brand-mint-text shrink-0" />
            <div>
              <h2 className="text-lg font-semibold text-ink">Bulk user import via CSV</h2>
              <p className="text-xs text-muted">Onboard students and enroll into course cohorts</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="text-muted hover:text-ink p-1.5 rounded-[8px] hover:bg-paper-3 transition-colors cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {successCount !== null ? (
          <div className="my-8 p-8 text-center bg-brand-mint-light rounded-[var(--radius-card)] border border-brand-mint/30">
            <CheckCircle2 className="w-10 h-10 text-brand-mint-text mx-auto mb-2" />
            <h4 className="text-base font-semibold text-ink num">
              Successfully imported {successCount} students
            </h4>
            <p className="text-xs text-ink-2 mt-1">
              Student accounts are active and enrolled in their course batches.
            </p>
          </div>
        ) : (
          <div className="mt-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-paper rounded-[var(--radius-control)] border border-rule">
              <div className="space-y-1 min-w-0">
                <span className="text-xs font-semibold text-ink">Need a CSV template?</span>
                <p className="text-xs text-muted overflow-x-auto whitespace-nowrap">
                  Headers:{' '}
                  <code className="font-mono text-[11px] bg-surface px-1.5 py-0.5 rounded border border-rule text-brand-mint-text">
                    Student ID,Full Name,Email,Password,Course Code,Course Name,Term,Status,Enrolled Date
                  </code>
                </p>
              </div>

              <button
                type="button"
                onClick={handleDownloadSample}
                className="inline-flex items-center gap-1.5 h-8 px-3 bg-surface border border-rule-2 rounded-[var(--radius-control)] text-xs font-semibold text-ink-2 hover:bg-paper-3 shrink-0 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5 text-brand-mint-text" />
                <span>Download sample CSV</span>
              </button>
            </div>

            <div className="border-2 border-dashed border-rule-2 hover:border-brand-mint transition-colors rounded-[var(--radius-card)] p-6 text-center bg-paper relative">
              <input
                type="file"
                accept=".csv"
                onChange={handleFileChange}
                className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                aria-label="Upload student roster CSV"
              />
              <Upload className="w-7 h-7 text-muted mx-auto mb-2" />
              <p className="text-xs font-semibold text-ink">
                {fileName ? fileName : 'Click or drag & drop CSV file to upload'}
              </p>
              <p className="text-[11px] text-muted mt-1">
                Supports 9-column UTF-8 CSV rosters with credentials
              </p>
            </div>

            {parsedRows.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-ink num">
                    Preview parsed rows ({parsedRows.length} found)
                  </span>
                  <span className="text-xs font-medium text-brand-mint-text num">
                    {parsedRows.filter((r) => r.isValid).length} ready to import
                  </span>
                </div>

                <div className="border border-rule rounded-[var(--radius-control)] overflow-hidden max-h-52 overflow-y-auto overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-paper border-b border-rule text-muted font-medium">
                      <tr>
                        <th className="py-2 px-3">Student ID</th>
                        <th className="py-2 px-3">Full name</th>
                        <th className="py-2 px-3">Email</th>
                        <th className="py-2 px-3">Password</th>
                        <th className="py-2 px-3">Course code</th>
                        <th className="py-2 px-3">Term</th>
                        <th className="py-2 px-3">Enrolled</th>
                        <th className="py-2 px-3 text-right">Validation</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-rule">
                      {parsedRows.map((row, idx) => (
                        <tr key={idx} className={row.isValid ? 'bg-surface' : 'bg-error-soft/50'}>
                          <td className="py-2 px-3 font-mono text-muted text-[11px]">{row.id}</td>
                          <td className="py-2 px-3 font-semibold text-ink">{row.fullName}</td>
                          <td className="py-2 px-3 font-mono text-ink-2">{row.email}</td>
                          <td className="py-2 px-3 font-mono text-ink text-[11px]">
                            <span className="bg-paper-3 text-ink px-1.5 py-0.5 rounded border border-rule font-mono text-[11px]">
                              {row.password}
                            </span>
                          </td>
                          <td className="py-2 px-3 font-mono text-ink-2">{row.courseCode}</td>
                          <td className="py-2 px-3 text-muted">{row.term}</td>
                          <td className="py-2 px-3 text-muted font-mono text-[11px] num">{row.enrolledAt}</td>
                          <td className="py-2 px-3 text-right">
                            {row.isValid ? (
                              <span className="text-[11px] font-semibold text-brand-mint-text bg-brand-mint-light px-2 py-0.5 rounded-full">
                                Valid
                              </span>
                            ) : (
                              <span className="text-[11px] font-semibold text-error bg-error-soft px-2 py-0.5 rounded-full">
                                {row.error}
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            <div className="pt-3 flex justify-end gap-2 border-t border-rule">
              <button
                type="button"
                onClick={onClose}
                className="h-9 px-4 rounded-[var(--radius-control)] border border-rule-2 text-xs font-medium text-ink-2 hover:bg-paper-3 transition-colors cursor-pointer"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={parsedRows.filter((r) => r.isValid).length === 0 || isProcessing}
                onClick={handleConfirmImport}
                className="h-9 px-5 rounded-[var(--radius-control)] text-xs font-semibold bg-brand-mint text-brand-dark hover:bg-brand-mint-hover transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>{isProcessing ? 'Registering & enrolling…' : 'Confirm & import'}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

