'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Bell,
  BellRing,
  Menu,
  LogOut,
  X,
  Video,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useNotifications } from '@/context/NotificationContext';
import { GlobalSearchBar } from './GlobalSearchBar';
import { PwaInstallButton } from '@/components/pwa/PwaRegistrar';

interface HeaderProps {
  onOpenMobile?: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onOpenMobile }) => {
  const { user, signOut } = useAuth();
  const {
    notifications,
    unreadCount,
    markAsRead,
    markAllAsRead,
    cancelNotification,
    activeAlert,
    dismissAlert,
  } = useNotifications();

  const [showNotifications, setShowNotifications] = useState(false);

  return (
    <header className="sticky top-0 z-30 forest-nano border-b border-brand-dark-border text-brand-dark-ink px-4 sm:px-8 py-3 flex items-center justify-between gap-4">
      {/* Mobile Hamburger & Search Bar */}
      <div className="flex items-center gap-2 sm:gap-3 flex-1 max-w-md">
        <button
          type="button"
          onClick={onOpenMobile}
          className="lg:hidden p-2 rounded-[8px] text-brand-dark-ink/80 hover:text-brand-dark-ink hover:bg-brand-dark-soft transition-colors cursor-pointer"
          aria-label="Open mobile navigation"
        >
          <Menu className="w-5 h-5" />
        </button>

        <GlobalSearchBar />
      </div>

      {/* Right Navigation & Profile */}
      <div className="flex items-center gap-2 sm:gap-4">
        <PwaInstallButton />

        {/* Notification Bell */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setShowNotifications(!showNotifications)}
            className="relative p-2 rounded-full text-brand-dark-ink/80 hover:text-brand-dark-ink hover:bg-brand-dark-soft transition-colors cursor-pointer"
            aria-label="Notifications"
            aria-expanded={showNotifications}
            title={`${unreadCount} unread notification${unreadCount === 1 ? '' : 's'}`}
          >
            <Bell className="w-[18px] h-[18px]" />
            {unreadCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 bg-error text-surface text-[11px] font-semibold rounded-full flex items-center justify-center ring-2 ring-brand-dark num">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {showNotifications && (
            <div className="absolute right-0 mt-2 w-80 sm:w-96 frosted-glass rounded-[var(--radius-card)] shadow-lg py-3 z-50 text-ink">
              <div className="px-4 pb-2.5 border-b border-rule flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-sm text-ink">Notifications</span>
                  {unreadCount > 0 ? (
                    <span className="text-[11px] font-semibold bg-error-soft text-error px-2 py-0.5 rounded-full num">
                      {unreadCount} unread
                    </span>
                  ) : (
                    <span className="text-[11px] font-medium text-muted bg-paper-3 px-2 py-0.5 rounded-full">
                      All read
                    </span>
                  )}
                </div>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={markAllAsRead}
                    className="text-xs font-semibold text-brand-mint-text hover:underline cursor-pointer whitespace-nowrap"
                  >
                    Mark all read
                  </button>
                )}
              </div>

              <div className="divide-y divide-rule max-h-80 overflow-y-auto">
                {notifications.length === 0 ? (
                  <div className="p-6 text-center text-muted">
                    <Bell className="w-5 h-5 mx-auto mb-1.5 opacity-50" />
                    <p className="text-xs font-medium">No announcements or alerts right now.</p>
                  </div>
                ) : (
                  notifications.map((n) => {
                    const isUrgent = n.priority === 'Urgent';
                    const isImportant = n.priority === 'Important';

                    return (
                      <div
                        key={n.id}
                        onClick={() => markAsRead(n.id)}
                        className={`px-4 py-3 hover:bg-paper transition-colors flex items-start justify-between gap-3 text-left cursor-pointer ${
                          n.unread ? 'bg-brand-mint-light/40' : ''
                        }`}
                      >
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <p className={`text-xs font-semibold ${n.unread ? 'text-ink' : 'text-ink-2'}`}>
                                {n.title}
                              </p>
                              <span
                                className={`text-[11px] font-medium px-2 py-0.5 rounded-full ${
                                  isUrgent
                                    ? 'bg-error-soft text-error'
                                    : isImportant
                                    ? 'bg-warning-soft text-warning'
                                    : 'bg-brand-mint-light text-brand-mint-text'
                                }`}
                              >
                                {n.priority}
                              </span>
                              {n.type === 'broadcast' && (
                                <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-paper-3 text-ink-2">
                                  Broadcast
                                </span>
                              )}
                            </div>

                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                cancelNotification(n.id);
                              }}
                              className="p-1 rounded-[6px] text-muted hover:text-error hover:bg-error-soft transition-colors shrink-0 cursor-pointer"
                              title="Dismiss notification"
                              aria-label="Dismiss notification"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <p className="text-xs text-ink-2 mt-1 leading-relaxed break-words">
                            {n.message}
                          </p>

                          {(n.actionUrl || n.type === 'session') && (
                            <div className="mt-2.5">
                              <a
                                href={n.actionUrl || 'https://meet.google.com/jye-igap-skb'}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  markAsRead(n.id);
                                }}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] text-xs font-semibold bg-brand-dark text-brand-dark-ink hover:bg-brand-dark-soft transition-colors"
                              >
                                <Video className="w-3.5 h-3.5 text-brand-mint" />
                                <span>Join Live</span>
                              </a>
                            </div>
                          )}

                          <div className="flex items-center justify-between text-[11px] text-muted mt-2 pt-1.5 border-t border-rule/60">
                            <span className="font-mono num">{n.time}</span>
                            <div className="flex items-center gap-2">
                              {n.targetType === 'all' && (
                                <span className="text-[11px] text-muted">All users</span>
                              )}
                              {n.unread && (
                                <span className="text-brand-mint-text font-semibold text-[11px]">
                                  Unread
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>

        {/* Real-time Floating Broadcast Alert Banner */}
        {activeAlert && (
          <div className="fixed top-16 right-4 sm:right-6 z-50 max-w-sm w-full frosted-glass-dark text-brand-dark-ink p-4 rounded-[var(--radius-card)] shadow-lg flex items-start gap-3">
            <div className="w-8 h-8 rounded-[8px] bg-brand-mint/15 flex items-center justify-center shrink-0 mt-0.5">
              <BellRing className="w-4 h-4 text-brand-mint" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-brand-mint">
                  {activeAlert.type === 'session' ? 'Live classroom' : 'Announcement'}
                </span>
                <span
                  className={`text-[11px] font-medium px-2 py-0.5 rounded-full ${
                    activeAlert.priority === 'Urgent'
                      ? 'bg-error/25 text-brand-dark-ink'
                      : activeAlert.priority === 'Important'
                      ? 'bg-warning/25 text-brand-dark-ink'
                      : 'bg-brand-mint/20 text-brand-mint'
                  }`}
                >
                  {activeAlert.priority}
                </span>
              </div>
              <p className="text-xs font-semibold text-brand-dark-ink mt-1 leading-snug">
                {activeAlert.title}
              </p>
              <p className="text-xs text-brand-dark-ink/80 mt-0.5 leading-relaxed line-clamp-3">
                {activeAlert.message}
              </p>
              {(activeAlert.actionUrl || activeAlert.type === 'session') && (
                <div className="mt-2.5">
                  <a
                    href={activeAlert.actionUrl || 'https://meet.google.com/jye-igap-skb'}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => dismissAlert()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] text-xs font-semibold bg-brand-mint text-brand-dark hover:bg-brand-mint-hover transition-colors"
                  >
                    <Video className="w-3.5 h-3.5" />
                    <span>Join Live</span>
                  </a>
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={dismissAlert}
              className="p-1 text-brand-dark-ink/70 hover:text-brand-dark-ink transition-colors cursor-pointer shrink-0"
              aria-label="Dismiss alert"
              title="Dismiss"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* User Profile Avatar Link */}
        <Link
          href="/profile"
          className="flex items-center gap-2.5 p-1 sm:pr-3 rounded-full hover:bg-brand-dark-soft transition-colors group"
          title="View My Profile"
        >
          <div className="w-8 h-8 rounded-full bg-brand-mint text-brand-dark flex items-center justify-center font-semibold text-xs group-hover:scale-[1.03] transition-transform">
            {user?.initials || 'LM'}
          </div>
          <span className="text-sm font-medium text-brand-dark-ink hidden sm:inline-block group-hover:text-brand-mint transition-colors">
            {user?.name || 'Profile'}
          </span>
        </Link>

        {/* Header Log out button */}
        <button
          type="button"
          onClick={() => signOut()}
          className="p-2 text-brand-dark-ink/75 hover:text-brand-dark-ink hover:bg-brand-dark-soft rounded-[8px] transition-colors cursor-pointer"
          title="Log out"
          aria-label="Log out"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
};
