'use client';

import Link from 'next/link';
import { WifiOff, RefreshCw } from 'lucide-react';

export default function OfflinePage() {
  return (
    <main className="min-h-dvh bg-paper text-ink flex items-center justify-center p-6">
      <div className="w-full max-w-md bg-surface rounded-[var(--radius-card)] border border-rule p-8 text-center space-y-5">
        <div className="w-12 h-12 rounded-[var(--radius-control)] forest-nano border border-brand-dark-border mx-auto flex items-center justify-center">
          <WifiOff className="w-5 h-5 text-brand-mint" />
        </div>

        <div className="space-y-1.5">
          <p className="text-xs font-semibold text-brand-mint-text">AIvalytics LMS</p>
          <h1 className="text-xl font-semibold text-ink tracking-tight">
            You&apos;re currently offline
          </h1>
          <p className="text-xs text-muted leading-relaxed">
            Reconnect to the internet to sync your live sessions, milestone tests, and cohort updates.
          </p>
        </div>

        <div className="flex items-center justify-center gap-3 pt-1">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="inline-flex items-center gap-1.5 h-9 px-4 rounded-[var(--radius-control)] text-xs font-semibold bg-brand-mint text-brand-dark hover:bg-brand-mint-hover transition-colors cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Try again</span>
          </button>
          <Link
            href="/"
            className="inline-flex items-center h-9 px-4 rounded-[var(--radius-control)] text-xs font-semibold text-ink-2 bg-paper border border-rule-2 hover:bg-paper-3 transition-colors"
          >
            Dashboard
          </Link>
        </div>
      </div>
    </main>
  );
}
