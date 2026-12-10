'use client';

import React from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { mockCertificates } from '@/data/mockData';
import { Award, Download, CheckCircle } from 'lucide-react';

export default function PerformancePage() {
  const totalCertificatesCount = mockCertificates.length;
  const issuedCertificatesCount = mockCertificates.filter((c) => c.status === 'Issued').length;
  const certificateCompletionPercent =
    totalCertificatesCount > 0 ? Math.round((issuedCertificatesCount / totalCertificatesCount) * 100) : 0;
  const pendingCertificatesCount = totalCertificatesCount - issuedCertificatesCount;

  const grades = [
    { course: 'Module 1: AI Foundations', quiz: '96%', assignment: '94%', exam: '96%', overall: '95.3%' },
    { course: 'Module 2: AI Agents & Orchestration', quiz: '88%', assignment: '85%', exam: 'Active', overall: '86.5%' },
    { course: 'Module 3: AI-Native Project Management', quiz: 'Upcoming', assignment: 'Upcoming', exam: 'Upcoming', overall: 'Pending' },
  ];

  return (
    <AppShell>
      <div className="space-y-6 max-w-7xl mx-auto pb-12">
        {/* Header */}
        <div className="forest-nano rounded-[var(--radius-card)] px-6 py-5 border border-brand-dark-border text-brand-dark-ink flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-brand-dark-ink">
              Performance &amp; Credentials
            </h1>
            <p className="text-xs sm:text-sm text-brand-dark-ink/75 mt-1">
              Academic records, evaluation breakdowns, and verified completion credentials.
            </p>
          </div>

          <span className="text-xs font-semibold px-3 py-1.5 rounded-full bg-brand-mint text-brand-dark inline-flex items-center gap-1.5 self-start sm:self-center">
            <CheckCircle className="w-3.5 h-3.5" />
            <span>Academic standing: Distinction</span>
          </span>
        </div>

        {/* Summary KPI Strip */}
        <div className="bg-surface rounded-[var(--radius-card)] border border-rule grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-rule overflow-hidden">
          <div className="p-5">
            <span className="text-xs font-medium text-ink-2">Average quiz score</span>
            <div className="mt-2 flex items-baseline gap-2.5">
              <span className="text-3xl font-semibold text-ink font-mono num">91.0%</span>
              <span className="text-xs font-semibold text-brand-mint-text">Top 5%</span>
            </div>
            <p className="text-xs text-muted mt-1">Across 14 assessed milestone quizzes</p>
          </div>

          <div className="p-5">
            <span className="text-xs font-medium text-ink-2">Live seminar attendance</span>
            <div className="mt-2 flex items-baseline gap-2.5">
              <span className="text-3xl font-semibold text-ink font-mono num">82.0%</span>
              <span className="text-xs font-semibold text-brand-mint-text">Consistent</span>
            </div>
            <p className="text-xs text-muted mt-1">Minimum 75% required for honors</p>
          </div>

          <div className="p-5">
            <span className="text-xs font-medium text-ink-2">Program certificates</span>
            <div className="mt-2 flex items-baseline gap-2.5">
              <span className="text-3xl font-semibold text-ink font-mono num">
                {issuedCertificatesCount} / {totalCertificatesCount}
              </span>
              <span className="text-xs font-semibold text-brand-mint-text num">
                {certificateCompletionPercent}% completed
              </span>
            </div>
            <p className="text-xs text-muted mt-1">
              {pendingCertificatesCount} certifications currently in active study
            </p>
          </div>
        </div>

        {/* Course Grades Breakdown */}
        <div className="bg-surface rounded-[var(--radius-card)] border border-rule overflow-hidden">
          <div className="px-6 py-4 border-b border-rule flex items-center justify-between">
            <h3 className="text-base font-semibold text-ink">
              Grade &amp; evaluation breakdown
            </h3>
            <span className="text-xs text-muted font-medium">Term: Fall 2026</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-rule text-xs font-medium text-muted bg-paper">
                  <th className="py-3 px-6">Course</th>
                  <th className="py-3 px-6">Quizzes</th>
                  <th className="py-3 px-6">Assignments</th>
                  <th className="py-3 px-6">Term exam</th>
                  <th className="py-3 px-6 text-right">Overall grade</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-rule">
                {grades.map((item, idx) => (
                  <tr key={idx} className="hover:bg-paper/70 transition-colors">
                    <td className="py-3.5 px-6 font-semibold text-ink">{item.course}</td>
                    <td className="py-3.5 px-6 font-mono text-ink-2 num">{item.quiz}</td>
                    <td className="py-3.5 px-6 font-mono text-ink-2 num">{item.assignment}</td>
                    <td className="py-3.5 px-6 font-mono text-muted num">{item.exam}</td>
                    <td className="py-3.5 px-6 font-mono font-semibold text-right text-brand-mint-text num">
                      {item.overall}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Certificates & Verified Badges */}
        <div className="bg-surface rounded-[var(--radius-card)] border border-rule p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-semibold text-ink">
                Issued certificates &amp; verification
              </h3>
              <p className="text-xs text-muted mt-0.5">
                Official digital credentials issued by AIvalytics Faculty.
              </p>
            </div>
            <Award className="w-5 h-5 text-brand-mint-text" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-1">
            {mockCertificates.map((cert) => (
              <div
                key={cert.id}
                className="p-5 rounded-[var(--radius-control)] border border-rule bg-paper flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-2.5 gap-2">
                    <span
                      className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                        cert.status === 'Issued'
                          ? 'bg-brand-mint-light text-brand-mint-text'
                          : 'bg-paper-3 text-muted'
                      }`}
                    >
                      {cert.status}
                    </span>
                    <span className="text-xs font-mono text-muted num">{cert.grade}</span>
                  </div>

                  <h4 className="text-sm font-semibold text-ink leading-snug">
                    {cert.title}
                  </h4>
                  {cert.certificationLabel && (
                    <p className="text-[11px] font-medium text-brand-mint-text mt-1 leading-snug">
                      {cert.certificationLabel}
                    </p>
                  )}
                  <p className="text-xs font-mono text-muted mt-1 num">
                    ID: {cert.credentialId}
                  </p>
                  {cert.outcome && (
                    <p className="text-[11px] text-ink-2 mt-2 leading-relaxed">
                      <span className="font-semibold text-ink">Outcome:</span> {cert.outcome}
                    </p>
                  )}
                </div>

                <div className="mt-4 pt-3 border-t border-rule flex items-center justify-between">
                  <span className="text-xs text-muted">{cert.issueDate}</span>
                  {cert.status === 'Issued' ? (
                    <button
                      type="button"
                      onClick={() => alert('Downloading official PDF certificate: ' + cert.credentialId)}
                      className="text-xs font-semibold text-brand-mint-text hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download</span>
                    </button>
                  ) : (
                    <span className="text-xs text-muted">In progress</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
