'use client';

import React, { useState, useEffect } from 'react';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { LayoutDashboard, BookOpen, Ticket, BarChart2, Calendar } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

interface AppShellProps {
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({ children }) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const { isAuthenticated, isLoading } = useAuth();

  const isAuthRoute = pathname === '/login' || pathname === '/register';

  useEffect(() => {
    if (!isLoading && !isAuthenticated && !isAuthRoute) {
      router.replace('/login');
    }
  }, [isLoading, isAuthenticated, router, pathname, isAuthRoute]);

  if (isLoading) {
    return (
      <div className="min-h-dvh bg-paper flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 rounded-[8px] bg-brand-mint flex items-center justify-center">
            <div className="w-2.5 h-2.5 bg-brand-dark rounded-[2px]" />
          </div>
          <span className="text-xs font-medium text-muted">Authenticating…</span>
        </div>
      </div>
    );
  }

  if (isAuthRoute) {
    return <>{children}</>;
  }

  if (!isAuthenticated) {
    return null;
  }

  const mobileTabs = [
    { name: 'Dashboard', href: '/', icon: LayoutDashboard },
    { name: 'Courses', href: '/courses', icon: BookOpen },
    { name: 'Support', href: '/support', icon: Ticket },
    { name: 'Analytics', href: '/performance', icon: BarChart2 },
    { name: 'Events', href: '/events', icon: Calendar },
  ];

  return (
    <div className="min-h-dvh bg-paper flex flex-col lg:flex-row text-ink font-sans">
      {/* Desktop Left Sidebar: Pinned/Sticky & Retractable */}
      <div className="hidden lg:block shrink-0">
        <Sidebar />
      </div>

      {/* Mobile Drawer Backdrop & Drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-brand-dark/50 z-40 lg:hidden"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}
      <div
        className={`fixed inset-y-0 left-0 z-50 transform transition-transform duration-200 ease-out lg:hidden ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <Sidebar onCloseMobile={() => setMobileOpen(false)} isMobileDrawer={true} />
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 pb-16 lg:pb-0">
        <Header onOpenMobile={() => setMobileOpen(true)} />
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-7 max-w-[1400px] w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-surface border-t border-rule px-2 py-1.5 flex items-center justify-around"
      >
        {mobileTabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = tab.href === '/' ? pathname === '/' : pathname.startsWith(tab.href);
          return (
            <Link
              key={tab.name}
              href={tab.href}
              className={`flex flex-col items-center gap-0.5 py-1.5 px-2.5 rounded-[8px] text-[11px] font-medium transition-colors whitespace-nowrap ${
                isActive ? 'text-brand-mint-text font-semibold' : 'text-muted hover:text-ink'
              }`}
            >
              <Icon className={`w-4 h-4 ${isActive ? 'text-brand-mint-text' : 'text-muted'}`} />
              <span>{tab.name}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
};
