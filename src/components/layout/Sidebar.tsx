'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  BookOpen,
  Ticket,
  BarChart2,
  Calendar,
  LogOut,
  X,
  PanelLeftClose,
  PanelLeftOpen,
  Users,
  FileCheck,
  UserCheck,
  User,
} from 'lucide-react';
import { Logo } from '../common/Logo';
import { useAuth } from '@/context/AuthContext';
import { useSidebar } from '@/context/SidebarContext';
import { useSupportTickets } from '@/context/SupportTicketContext';

interface SidebarProps {
  onCloseMobile?: () => void;
  isMobileDrawer?: boolean;
}

export const Sidebar: React.FC<SidebarProps> = ({
  onCloseMobile,
  isMobileDrawer = false,
}) => {
  const pathname = usePathname();
  const { signOut, user } = useAuth();
  const { isCollapsed, toggleSidebar } = useSidebar();
  const { openTicketsCount, myOpenTicketsCount } = useSupportTickets();

  const collapsed = isMobileDrawer ? false : isCollapsed;
  const isAdmin = user?.role === 'admin';

  const learnerNavItems = [
    {
      name: 'Dashboard',
      href: '/',
      icon: LayoutDashboard,
      active: pathname === '/' || pathname === '/dashboard',
    },
    {
      name: 'My Courses',
      href: '/courses',
      icon: BookOpen,
      active: pathname.startsWith('/courses'),
    },
    {
      name: 'Assessments',
      href: '/assessments',
      icon: FileCheck,
      active: pathname.startsWith('/assessments') || pathname.startsWith('/tests'),
    },
    {
      name: 'Performance',
      href: '/performance',
      icon: BarChart2,
      active: pathname.startsWith('/performance'),
    },
    {
      name: 'Events',
      href: '/events',
      icon: Calendar,
      active: pathname.startsWith('/events'),
    },
    {
      name: 'Support',
      href: '/support',
      icon: Ticket,
      count: myOpenTicketsCount > 0 ? myOpenTicketsCount : undefined,
      active: pathname.startsWith('/support'),
    },
    {
      name: 'My Profile',
      href: '/profile',
      icon: User,
      active: pathname.startsWith('/profile'),
    },
  ];

  const adminNavItems = [
    {
      name: 'Overview',
      href: '/',
      icon: LayoutDashboard,
      active: pathname === '/' || pathname === '/dashboard',
    },
    {
      name: 'Courses & Cohorts',
      href: '/courses',
      icon: BookOpen,
      active: pathname.startsWith('/courses'),
    },
    {
      name: 'Assessments',
      href: '/assessments',
      icon: FileCheck,
      active: pathname.startsWith('/assessments') || pathname.startsWith('/tests'),
    },
    {
      name: 'Attendance',
      href: '/attendance',
      icon: UserCheck,
      active: pathname.startsWith('/attendance'),
    },
    {
      name: 'Enrollment',
      href: '/enrollment',
      icon: Users,
      active: pathname.startsWith('/enrollment'),
    },
    {
      name: 'Events & Seminars',
      href: '/events',
      icon: Calendar,
      active: pathname.startsWith('/events'),
    },
    {
      name: 'Support Tickets',
      href: '/support',
      icon: Ticket,
      count: openTicketsCount > 0 ? openTicketsCount : undefined,
      active: pathname.startsWith('/support'),
    },
  ];

  const navItems = isAdmin ? adminNavItems : learnerNavItems;

  return (
    <aside
      aria-label="Primary navigation"
      className={`forest-nano border-r border-brand-dark-border text-brand-dark-ink h-dvh sticky top-0 flex flex-col justify-between py-5 z-40 select-none ${
        collapsed ? 'w-[74px] px-2.5' : 'w-60 px-3.5'
      }`}
    >
      {/* Top Header & Brand */}
      <div>
        <div
          className={`flex items-center mb-7 ${
            collapsed ? 'justify-center flex-col gap-3 px-1' : 'justify-between px-2'
          }`}
        >
          <Logo size="md" showText={!collapsed} tone="light" />

          {!isMobileDrawer && (
            <button
              type="button"
              onClick={toggleSidebar}
              className={`p-1.5 rounded-[8px] text-brand-dark-ink/70 hover:text-brand-dark-ink hover:bg-brand-dark-soft transition-colors hidden lg:flex items-center justify-center cursor-pointer ${
                collapsed ? 'w-8 h-8' : ''
              }`}
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {collapsed ? (
                <PanelLeftOpen className="w-4 h-4" />
              ) : (
                <PanelLeftClose className="w-4 h-4" />
              )}
            </button>
          )}

          {onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              className="lg:hidden p-1.5 rounded-[8px] text-brand-dark-ink/70 hover:text-brand-dark-ink hover:bg-brand-dark-soft transition-colors"
              aria-label="Close navigation"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Navigation Items */}
        <nav className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = item.active;

            if (collapsed) {
              return (
                <div key={item.name} className="relative group flex justify-center">
                  <Link
                    href={item.href}
                    onClick={onCloseMobile}
                    aria-label={item.name}
                    aria-current={isActive ? 'page' : undefined}
                    className={`w-10 h-10 rounded-[8px] flex items-center justify-center relative transition-colors ${
                      isActive
                        ? 'bg-brand-mint text-brand-dark'
                        : 'text-brand-dark-ink/75 hover:text-brand-dark-ink hover:bg-brand-dark-soft'
                    }`}
                  >
                    <Icon
                      className={`w-[18px] h-[18px] ${
                        isActive ? 'text-brand-dark' : 'text-brand-dark-ink/75 group-hover:text-brand-dark-ink'
                      }`}
                    />
                    {item.count !== undefined && !isActive && (
                      <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 bg-brand-mint text-brand-dark text-[11px] font-semibold rounded-full flex items-center justify-center border border-brand-dark num">
                        {item.count}
                      </span>
                    )}
                  </Link>

                  <div className="absolute left-full ml-2.5 px-2.5 py-1.5 frosted-glass-dark text-brand-dark-ink text-xs font-medium rounded-[8px] shadow-lg whitespace-nowrap opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity z-50 flex items-center gap-2 top-1/2 -translate-y-1/2">
                    <span>{item.name}</span>
                    {item.count !== undefined && (
                      <span className="text-[11px] bg-brand-mint text-brand-dark px-1.5 py-0.5 rounded-full font-semibold num">
                        {item.count}
                      </span>
                    )}
                  </div>
                </div>
              );
            }

            return (
              <Link
                key={item.name}
                href={item.href}
                onClick={onCloseMobile}
                aria-current={isActive ? 'page' : undefined}
                className={`flex items-center justify-between px-3 py-2.5 rounded-[8px] text-sm transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-brand-mint text-brand-dark font-semibold'
                    : 'text-brand-dark-ink/80 hover:text-brand-dark-ink hover:bg-brand-dark-soft font-medium'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? 'text-brand-dark' : 'text-brand-mint/85'
                    }`}
                  />
                  <span className="truncate">{item.name}</span>
                </div>

                {item.count !== undefined && (
                  <span
                    className={`px-2 py-0.5 text-[11px] font-semibold rounded-full num shrink-0 ${
                      isActive
                        ? 'bg-brand-dark text-brand-mint'
                        : 'bg-brand-mint text-brand-dark'
                    }`}
                  >
                    {item.count}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Bottom Profile & Sign Out */}
      <div className={`pt-4 border-t border-brand-dark-border/60 ${collapsed ? 'px-0.5' : 'px-0.5'}`}>
        {!collapsed && (
          <Link
            href="/profile"
            onClick={onCloseMobile}
            className="flex items-center gap-2.5 p-2 rounded-[8px] hover:bg-brand-dark-soft transition-colors mb-2 group"
            title={isAdmin ? 'View Faculty Profile' : 'View Learner Profile'}
          >
            <div
              className={`w-8 h-8 rounded-full flex items-center justify-center font-semibold text-xs shrink-0 ${
                isAdmin
                  ? 'bg-brand-dark-soft text-brand-mint border border-brand-mint/35'
                  : 'bg-brand-mint text-brand-dark'
              }`}
            >
              {user?.initials || (isAdmin ? 'AF' : 'AM')}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-brand-dark-ink truncate group-hover:text-brand-mint transition-colors">
                {user?.name || (isAdmin ? 'Admin Faculty' : 'Learner')}
              </p>
              <p className="text-[11px] text-brand-dark-ink/65 truncate">
                {isAdmin ? 'Faculty Administrator' : 'Learner Profile'}
              </p>
            </div>
          </Link>
        )}

        {collapsed ? (
          <div className="relative group flex justify-center">
            <button
              type="button"
              onClick={() => signOut()}
              aria-label="Log out"
              className="w-10 h-10 rounded-[8px] flex items-center justify-center text-brand-dark-ink/75 hover:text-error-soft hover:bg-brand-dark-soft transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
            <div className="absolute left-full ml-2.5 px-2.5 py-1.5 frosted-glass-dark text-brand-dark-ink text-xs font-medium rounded-[8px] shadow-lg whitespace-nowrap opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity z-50 top-1/2 -translate-y-1/2">
              Log out
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => signOut()}
            className="flex items-center gap-2.5 w-full px-3 py-2 rounded-[8px] text-sm font-medium text-brand-dark-ink/80 hover:text-brand-dark-ink hover:bg-brand-dark-soft transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>Log out</span>
          </button>
        )}
      </div>
    </aside>
  );
};
