'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Mail, Lock, ChevronRight, Eye, EyeOff } from 'lucide-react';
import { Logo } from '@/components/common/Logo';
import { useAuth } from '@/context/AuthContext';
import {
  buildSimulatorHandoffUrl,
  isAllowedRedirectTarget,
  syncSharedSessionCookieNow,
} from '@/lib/supabase/client';

export default function LoginPage() {
  const router = useRouter();
  const { signIn, isAuthenticated, isLoading } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const navigateAfterAuth = React.useCallback(async () => {
    syncSharedSessionCookieNow();
    if (typeof window === 'undefined') {
      router.replace('/');
      return;
    }
    const params = new URLSearchParams(window.location.search);
    const rawRedirect = params.get('redirect') || params.get('next');
    const target = isAllowedRedirectTarget(rawRedirect);
    if (target?.externalUrl) {
      const launchUrl = await buildSimulatorHandoffUrl(target.externalUrl);
      window.location.replace(launchUrl);
      return;
    }
    if (target?.internalPath) {
      router.replace(target.internalPath);
      return;
    }
    router.replace('/');
  }, [router]);

  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      void navigateAfterAuth();
    }
  }, [isAuthenticated, isLoading, navigateAfterAuth]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');
    setSubmitting(true);

    const res = await signIn(email, password);
    setSubmitting(false);

    if (res.success) {
      await navigateAfterAuth();
    } else {
      setErrorMsg(res.error || 'Invalid email or password');
    }
  };

  return (
    <div className="min-h-dvh bg-paper flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-[920px] grid grid-cols-1 md:grid-cols-12 bg-surface rounded-[var(--radius-card)] border border-rule overflow-hidden">
        {/* Left Brand Context Column */}
        <div className="md:col-span-5 forest-nano text-brand-dark-ink p-8 sm:p-10 flex flex-col justify-between gap-8">
          <div>
            <Logo size="md" tone="light" />
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-brand-dark-ink mt-8 leading-snug">
              AI-Native Project Management Portal
            </h1>
            <p className="text-sm text-brand-dark-ink/75 mt-3 leading-relaxed">
              Access your cohort lectures, guided project submissions, attendance records, and milestone assessments in one workspace.
            </p>
          </div>

          <div className="p-4 rounded-[var(--radius-control)] frosted-glass-dark space-y-1.5 text-xs text-brand-dark-ink/75">
            <p className="font-semibold text-brand-mint">Faculty-invited enrollment</p>
            <p className="leading-relaxed">
              Credentials are issued by your program coordinator once cohort registration is confirmed.
            </p>
          </div>
        </div>

        {/* Right Sign-in Form Column */}
        <div className="md:col-span-7 p-8 sm:p-10 flex flex-col justify-center">
          <div className="mb-6">
            <h2 className="text-xl font-semibold text-ink tracking-tight">
              Sign in to your account
            </h2>
            <p className="text-sm text-muted mt-1">
              Enter your registered email and password to continue.
            </p>
          </div>

          {infoMsg && (
            <div className="mb-4 p-3 rounded-[var(--radius-control)] bg-brand-mint-light text-brand-mint-text text-xs font-medium border border-brand-mint/30 leading-relaxed">
              {infoMsg}
            </div>
          )}

          {errorMsg && (
            <div
              role="alert"
              className="mb-4 p-3 rounded-[var(--radius-control)] bg-error-soft text-error text-xs font-medium border border-error/25"
            >
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="login-email" className="block text-xs font-medium text-ink-2 mb-1.5">
                Email address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="login-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full h-10 pl-10 pr-4 text-sm bg-surface rounded-[var(--radius-control)] border border-rule-2 text-ink placeholder:text-muted field-input transition-colors"
                />
              </div>
            </div>

            <div>
              <label htmlFor="login-password" className="block text-xs font-medium text-ink-2 mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="login-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full h-10 pl-10 pr-10 text-sm bg-surface rounded-[var(--radius-control)] border border-rule-2 text-ink placeholder:text-muted field-input transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-muted hover:text-ink transition-colors cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={submitting || isLoading}
                className="w-full h-10 bg-brand-mint hover:bg-brand-mint-hover text-brand-dark font-semibold px-4 rounded-[var(--radius-control)] text-sm transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>{submitting ? 'Signing in…' : 'Sign in'}</span>
                {!submitting && <ChevronRight className="w-4 h-4" />}
              </button>
            </div>
          </form>

          <div className="mt-6 pt-5 border-t border-rule flex items-center justify-between gap-3 text-xs text-muted">
            <span>New to this cohort?</span>
            <button
              type="button"
              onClick={() => {
                setInfoMsg('New student registration is currently by faculty invitation only. Please contact your program administrator or faculty coordinator to receive your login credentials.');
                setErrorMsg('');
              }}
              className="font-medium text-brand-mint-text hover:underline cursor-pointer whitespace-nowrap"
            >
              Access details
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
