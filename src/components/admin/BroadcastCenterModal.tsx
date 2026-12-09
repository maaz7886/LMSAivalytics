'use client';

import React, { useState } from 'react';
import { BroadcastNotification } from '@/types';
import { supabase } from '@/lib/supabase/client';
import {
  BellRing,
  Send,
  Users,
  Filter,
  AlertTriangle,
  Info,
  AlertCircle,
  X,
  CheckCircle2,
  Clock,
} from 'lucide-react';

interface BroadcastCenterModalProps {
  isOpen: boolean;
  onClose: () => void;
  broadcasts: BroadcastNotification[];
  onSendBroadcast: (broadcast: Omit<BroadcastNotification, 'id' | 'sentAt' | 'readCount'>) => void;
}

export const BroadcastCenterModal: React.FC<BroadcastCenterModalProps> = ({
  isOpen,
  onClose,
  broadcasts,
  onSendBroadcast,
}) => {
  const [activeTab, setActiveTab] = useState<'compose' | 'history'>('compose');

  // Form State
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [priority, setPriority] = useState<BroadcastNotification['priority']>('Important');
  const [targetType, setTargetType] = useState<BroadcastNotification['targetType']>('all');
  const [targetCourse, setTargetCourse] = useState('AINPM-101');
  const [targetEmail, setTargetEmail] = useState('');
  const [sentSuccess, setSentSuccess] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !message.trim()) return;

    let targetValue: string | undefined = undefined;
    let recipientCount = 148;

    if (targetType === 'course') {
      targetValue = targetCourse;
      recipientCount = 148;
    } else if (targetType === 'individual') {
      targetValue = targetEmail;
      recipientCount = 1;
    }

    const notifType = priority === 'Urgent' ? 'alert' : priority === 'Important' ? 'warning' : 'info';

    // Option A: Ephemeral Broadcast (zero DB storage overhead)
    try {
      const channel = supabase.channel('realtime:notifications');
      await channel.send({
        type: 'broadcast',
        event: 'announcement',
        payload: {
          title: title.trim(),
          message: message.trim(),
          type: notifType,
          priority,
          targetType,
          targetValue,
        },
      });
    } catch (err) {
      console.error('Supabase ephemeral broadcast error:', err);
    }

    // Option B: Persistent Database Insert (recommended for notification logs)
    try {
      await supabase.from('Notification').insert([
        {
          title: title.trim(),
          message: message.trim(),
          type: notifType,
          userId: targetType === 'individual' ? targetValue : null, // null if broadcast to all
        },
      ]);
    } catch (err) {
      console.error('Supabase Notification DB insert error:', err);
    }

    onSendBroadcast({
      title: title.trim(),
      message: message.trim(),
      priority,
      targetType,
      targetValue,
      totalTargetCount: recipientCount,
    });

    setSentSuccess(true);
    setTimeout(() => {
      setSentSuccess(false);
      setTitle('');
      setMessage('');
      setActiveTab('history');
    }, 1200);
  };

  const getPriorityStyle = (p: BroadcastNotification['priority']) => {
    switch (p) {
      case 'Urgent':
        return 'bg-error-soft text-error border border-error/25';
      case 'Important':
        return 'bg-warning-soft text-warning border border-warning/25';
      case 'Normal':
      default:
        return 'bg-brand-mint-light text-brand-mint-text border border-brand-mint/25';
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-brand-dark/55 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-surface rounded-[var(--radius-card)] max-w-2xl w-full p-6 sm:p-7 shadow-lg max-h-[90dvh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-4 border-b border-rule">
          <div className="flex items-center gap-2.5">
            <BellRing className="w-5 h-5 text-brand-mint-text shrink-0" />
            <div>
              <h2 className="text-lg font-semibold text-ink">Broadcast announcements</h2>
              <p className="text-xs text-muted">Push notifications to all learners or specific cohorts</p>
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

        <div className="flex items-center gap-2 mt-4 border-b border-rule pb-2">
          <button
            type="button"
            onClick={() => setActiveTab('compose')}
            className={`h-8 px-3.5 rounded-[var(--radius-control)] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'compose'
                ? 'bg-brand-dark text-brand-dark-ink'
                : 'text-ink-2 hover:bg-paper-3'
            }`}
          >
            Compose &amp; push
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('history')}
            className={`h-8 px-3.5 rounded-[var(--radius-control)] text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              activeTab === 'history'
                ? 'bg-brand-dark text-brand-dark-ink'
                : 'text-ink-2 hover:bg-paper-3'
            }`}
          >
            <span>History</span>
            <span className="text-[11px] bg-paper-3 text-ink-2 px-1.5 py-0.5 rounded-full font-mono num">
              {broadcasts.length}
            </span>
          </button>
        </div>

        {activeTab === 'compose' && (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {sentSuccess ? (
              <div className="p-8 text-center bg-brand-mint-light rounded-[var(--radius-card)] border border-brand-mint/30">
                <CheckCircle2 className="w-10 h-10 text-brand-mint-text mx-auto mb-2" />
                <h4 className="text-sm font-semibold text-ink">Notification dispatched</h4>
                <p className="text-xs text-ink-2 mt-1">
                  Delivered to learner portal notification feeds.
                </p>
              </div>
            ) : (
              <>
                <div className="bg-paper p-4 rounded-[var(--radius-control)] border border-rule space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-ink flex items-center gap-1.5">
                      <Filter className="w-3.5 h-3.5 text-brand-mint-text" />
                      <span>Audience targeting</span>
                    </span>
                    <span className="text-[11px] font-medium text-brand-mint-text bg-brand-mint-light px-2.5 py-0.5 rounded-full num">
                      {targetType === 'all'
                        ? '148 students'
                        : targetType === 'course'
                        ? `Cohort ${targetCourse}`
                        : '1 recipient'}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => setTargetType('all')}
                      className={`p-3 rounded-[var(--radius-control)] text-xs font-semibold border text-left transition-colors cursor-pointer whitespace-nowrap ${
                        targetType === 'all'
                          ? 'border-brand-mint-text bg-brand-mint-light text-ink'
                          : 'border-rule-2 bg-surface text-ink-2 hover:bg-paper-3'
                      }`}
                    >
                      All students
                    </button>

                    <button
                      type="button"
                      onClick={() => setTargetType('course')}
                      className={`p-3 rounded-[var(--radius-control)] text-xs font-semibold border text-left transition-colors cursor-pointer whitespace-nowrap ${
                        targetType === 'course'
                          ? 'border-brand-mint-text bg-brand-mint-light text-ink'
                          : 'border-rule-2 bg-surface text-ink-2 hover:bg-paper-3'
                      }`}
                    >
                      Course cohort
                    </button>

                    <button
                      type="button"
                      onClick={() => setTargetType('individual')}
                      className={`p-3 rounded-[var(--radius-control)] text-xs font-semibold border text-left transition-colors cursor-pointer whitespace-nowrap ${
                        targetType === 'individual'
                          ? 'border-brand-mint-text bg-brand-mint-light text-ink'
                          : 'border-rule-2 bg-surface text-ink-2 hover:bg-paper-3'
                      }`}
                    >
                      Individual email
                    </button>
                  </div>
                  <p className="text-[11px] text-muted">
                    {targetType === 'all'
                      ? 'Broadcast institution-wide to all active students.'
                      : targetType === 'course'
                      ? 'Target students enrolled in a specific cohort.'
                      : 'Send directly to one learner email address.'}
                  </p>

                  {targetType === 'course' && (
                    <div className="pt-1">
                      <label htmlFor="bc-target-course" className="block text-xs font-medium text-ink-2 mb-1">
                        Target course
                      </label>
                      <select
                        id="bc-target-course"
                        value={targetCourse}
                        onChange={(e) => setTargetCourse(e.target.value)}
                        className="w-full h-9 text-xs px-2.5 bg-surface rounded-[var(--radius-control)] border border-rule-2 text-ink field-input"
                      >
                        <option value="AINPM-101">AI-Native Project Management (AINPM-101)</option>
                      </select>
                    </div>
                  )}

                  {targetType === 'individual' && (
                    <div className="pt-1">
                      <label htmlFor="bc-target-email" className="block text-xs font-medium text-ink-2 mb-1">
                        Student email address
                      </label>
                      <input
                        id="bc-target-email"
                        type="email"
                        required
                        placeholder="alex.morgan@aivalytics.com"
                        value={targetEmail}
                        onChange={(e) => setTargetEmail(e.target.value)}
                        className="w-full h-9 text-xs px-3 bg-surface rounded-[var(--radius-control)] border border-rule-2 text-ink placeholder:text-muted field-input"
                      />
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {(['Normal', 'Important', 'Urgent'] as const).map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setPriority(p)}
                      className={`h-9 px-3 rounded-[var(--radius-control)] text-xs font-semibold flex items-center justify-center gap-1.5 border transition-colors cursor-pointer whitespace-nowrap ${
                        priority === p
                          ? p === 'Urgent'
                            ? 'bg-error-soft text-error border-error/40'
                            : p === 'Important'
                            ? 'bg-warning-soft text-warning border-warning/40'
                            : 'bg-brand-mint-light text-brand-mint-text border-brand-mint/40'
                          : 'border-rule-2 text-ink-2 hover:bg-paper-3'
                      }`}
                    >
                      {p === 'Urgent' ? (
                        <AlertCircle className="w-3.5 h-3.5" />
                      ) : p === 'Important' ? (
                        <AlertTriangle className="w-3.5 h-3.5" />
                      ) : (
                        <Info className="w-3.5 h-3.5" />
                      )}
                      <span>{p}</span>
                    </button>
                  ))}
                </div>

                <div>
                  <label htmlFor="bc-headline" className="block text-xs font-medium text-ink-2 mb-1">
                    Announcement headline
                  </label>
                  <input
                    id="bc-headline"
                    type="text"
                    required
                    placeholder="Schedule update: Live seminar link updated…"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full h-10 text-sm px-3 rounded-[var(--radius-control)] border border-rule-2 bg-surface text-ink placeholder:text-muted field-input"
                  />
                </div>

                <div>
                  <label htmlFor="bc-body" className="block text-xs font-medium text-ink-2 mb-1">
                    Message body
                  </label>
                  <textarea
                    id="bc-body"
                    required
                    rows={3}
                    placeholder="Write detailed broadcast instructions for students…"
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    className="w-full text-sm p-3 rounded-[var(--radius-control)] border border-rule-2 bg-surface text-ink placeholder:text-muted field-input"
                  />
                </div>

                <div className="p-3 bg-paper rounded-[var(--radius-control)] border border-dashed border-rule-2">
                  <span className="text-[11px] font-medium text-muted block mb-1">
                    In-app notification preview
                  </span>
                  <div>
                    <p className="text-xs font-semibold text-ink">{title || 'Announcement headline preview'}</p>
                    <p className="text-xs text-ink-2 mt-0.5 line-clamp-2">
                      {message || 'Announcement message text will appear here for recipients.'}
                    </p>
                  </div>
                </div>

                <div className="pt-2 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="h-9 px-4 rounded-[var(--radius-control)] border border-rule-2 text-xs font-medium text-ink-2 hover:bg-paper-3 transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="h-9 px-5 rounded-[var(--radius-control)] text-xs font-semibold bg-brand-mint text-brand-dark hover:bg-brand-mint-hover flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Push broadcast</span>
                  </button>
                </div>
              </>
            )}
          </form>
        )}

        {activeTab === 'history' && (
          <div className="mt-5 space-y-3">
            {broadcasts.map((bc) => (
              <div
                key={bc.id}
                className="p-4 rounded-[var(--radius-control)] border border-rule bg-surface hover:bg-paper/60 transition-colors space-y-2"
              >
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-2">
                    <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${getPriorityStyle(bc.priority)}`}>
                      {bc.priority}
                    </span>
                    <span className="text-xs font-semibold text-ink">{bc.title}</span>
                  </div>

                  <span className="text-[11px] font-mono text-muted flex items-center gap-1 num">
                    <Clock className="w-3 h-3" />
                    {bc.sentAt}
                  </span>
                </div>

                <p className="text-xs text-ink-2 leading-relaxed">{bc.message}</p>

                <div className="flex items-center justify-between text-[11px] text-muted pt-2 border-t border-rule flex-wrap gap-2">
                  <span>
                    Audience:{' '}
                    <strong className="text-ink font-semibold">
                      {bc.targetType === 'all'
                        ? 'All students'
                        : bc.targetType === 'course'
                        ? `Course: ${bc.targetValue}`
                        : `User: ${bc.targetValue}`}
                    </strong>
                  </span>
                  <span className="text-brand-mint-text font-medium num">
                    Delivered to {bc.totalTargetCount} recipients ({bc.readCount} read)
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
