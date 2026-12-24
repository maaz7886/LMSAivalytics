'use client';

import React from 'react';
import { CertificateItem, User } from '@/types';
import {
  X,
  Share2,
  CheckCircle2,
  Award,
  ShieldCheck,
  Printer,
} from 'lucide-react';

interface CertificateModalProps {
  isOpen: boolean;
  onClose: () => void;
  certificate: CertificateItem | null;
  user: User | null;
}

export const CertificateModal: React.FC<CertificateModalProps> = ({
  isOpen,
  onClose,
  certificate,
  user,
}) => {
  if (!isOpen || !certificate) return null;

  const recipientName = user?.name || 'Learner';
  const credentialId = certificate.credentialId;
  const issueDate = certificate.issueDate || 'July 15, 2026';

  const handlePrint = () => {
    window.print();
  };

  const handleCopyLink = () => {
    if (typeof window !== 'undefined') {
      const url = `${window.location.origin}/profile?verify=${encodeURIComponent(credentialId)}`;
      navigator.clipboard.writeText(url);
      alert(`Verification link copied to clipboard:\n${url}`);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-brand-dark/55 flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="bg-surface rounded-[var(--radius-card)] max-w-4xl w-full shadow-lg border border-rule-2 overflow-hidden my-auto flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-rule flex items-center justify-between bg-paper gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Award className="w-5 h-5 text-brand-mint-text shrink-0" />
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-ink">Verified Certificate of Completion</h3>
              <p className="text-xs text-muted font-mono truncate num">ID: {credentialId}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={handlePrint}
              type="button"
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-[var(--radius-control)] text-xs font-semibold text-ink-2 bg-surface border border-rule-2 hover:bg-paper-3 transition-colors cursor-pointer whitespace-nowrap"
              title="Print or Save PDF"
            >
              <Printer className="w-3.5 h-3.5 text-muted" />
              <span className="hidden sm:inline">Print / Save PDF</span>
            </button>

            <button
              onClick={handleCopyLink}
              type="button"
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-[var(--radius-control)] text-xs font-semibold text-ink-2 bg-surface border border-rule-2 hover:bg-paper-3 transition-colors cursor-pointer whitespace-nowrap"
              title="Share verification URL"
            >
              <Share2 className="w-3.5 h-3.5 text-muted" />
              <span className="hidden sm:inline">Share</span>
            </button>

            <button
              onClick={onClose}
              type="button"
              className="p-1.5 rounded-[8px] text-muted hover:text-ink hover:bg-paper-3 transition-colors ml-1 cursor-pointer"
              aria-label="Close certificate preview"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Certificate Display */}
        <div className="p-4 sm:p-8 bg-paper flex justify-center items-center">
          <div className="relative w-full max-w-3xl bg-surface border-4 border-brand-dark rounded-[var(--radius-card)] p-6 sm:p-12 text-center select-none overflow-hidden">
            <div className="absolute inset-2 border border-rule-2 pointer-events-none rounded-[8px]" />
            <div className="absolute inset-3 border border-dashed border-rule-2/70 pointer-events-none rounded-[6px]" />

            <div className="relative z-10 space-y-2">
              <div className="flex items-center justify-center gap-2.5 mb-2">
                <div className="w-9 h-9 rounded-[8px] bg-brand-dark text-brand-mint flex items-center justify-center font-bold text-sm">
                  AI
                </div>
                <div className="text-left leading-tight">
                  <span className="text-sm font-bold text-brand-dark block">
                    AIvalytics Academy
                  </span>
                  <span className="block text-[11px] text-muted">
                    Institute of AI Governance &amp; Executive Studies
                  </span>
                </div>
              </div>

              <div className="pt-2">
                <p className="text-xs font-semibold text-muted">
                  Official Executive Certificate
                </p>
                <p className="text-xs text-ink-2 italic font-serif mt-1">
                  This credential is conferred with honors to
                </p>
              </div>

              <div className="py-2">
                <h1 className="text-2xl sm:text-4xl font-serif font-bold text-ink tracking-tight mx-auto">
                  {recipientName}
                </h1>
                <div className="w-40 h-0.5 bg-brand-mint mx-auto mt-2" />
              </div>

              <p className="text-xs text-ink-2 max-w-lg mx-auto font-sans leading-relaxed">
                having demonstrated proficiency and completion of all required modules,
                milestone evaluations, and faculty-supervised submissions for
              </p>

              <div className="py-2.5 px-4 bg-paper rounded-[var(--radius-control)] border border-rule max-w-xl mx-auto">
                <h2 className="text-base sm:text-xl font-semibold text-ink mx-auto">
                  {certificate.title}
                </h2>
                {certificate.certificationLabel && (
                  <p className="text-xs font-medium text-ink-2 mt-0.5">
                    {certificate.certificationLabel}
                  </p>
                )}
                <p className="text-xs font-semibold text-brand-mint-text mt-0.5">
                  {certificate.grade || 'Passed with Distinction'}
                </p>
              </div>

              <div className="pt-8 grid grid-cols-3 items-end gap-4 text-center mt-4">
                <div className="space-y-1">
                  <div className="font-serif italic text-base text-ink border-b border-rule-2 pb-1">
                    Dr. Evelyn Reed
                  </div>
                  <p className="text-[11px] font-semibold text-ink-2">Dr. Evelyn Reed</p>
                  <p className="text-[11px] text-muted">Dean of Academic Affairs</p>
                </div>

                <div className="flex flex-col items-center justify-center">
                  <div className="w-16 h-16 rounded-full border-2 border-brand-mint bg-brand-dark flex flex-col items-center justify-center text-brand-dark-ink">
                    <ShieldCheck className="w-5 h-5 text-brand-mint" />
                    <span className="text-[11px] font-semibold text-brand-mint mt-0.5">
                      Verified
                    </span>
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="font-serif italic text-base text-ink border-b border-rule-2 pb-1">
                    Prof. Marcus Vance
                  </div>
                  <p className="text-[11px] font-semibold text-ink-2">Prof. Marcus Vance</p>
                  <p className="text-[11px] text-muted">Director of AI Programs</p>
                </div>
              </div>

              <div className="pt-6 border-t border-rule flex flex-col sm:flex-row items-center justify-between text-[11px] text-muted font-mono gap-1 num">
                <span>Credential ID: {credentialId}</span>
                <span>Issue Date: {issueDate}</span>
                <span className="flex items-center gap-1 text-brand-mint-text font-sans font-medium">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Authenticated on AIvalytics Ledger
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="px-6 py-4 bg-surface border-t border-rule flex items-center justify-between flex-wrap gap-3">
          <div className="text-xs text-muted flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-brand-mint-text" />
            <span>Digitally signed institutional credential. Print or save as PDF above.</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="h-9 px-4 rounded-[var(--radius-control)] bg-brand-dark hover:bg-brand-dark-soft text-brand-dark-ink text-xs font-semibold transition-colors cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
