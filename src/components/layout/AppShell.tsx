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

  if (isAuthRoute) {
    return <>{children}</>;
  }

  if (isLoading && !isAuthenticated) {
    return (
      <div className="min-h-dvh bg-paper flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-9 h-9 rounded-[8px] forest-nano p-1.5 border border-brand-dark-border flex items-center justify-center">
            <img
              src="/logo-mark.png?v=3"
              alt="AIvalytics logo"
              width={36}
              height={36}
              className="w-full h-full object-contain"
            />
          </div>
          <span className="text-xs font-medium text-muted">Authenticating…</span>
        </div>
      </div>
    );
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
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 forest-nano border-t border-brand-dark-border text-brand-dark-ink px-2 py-1.5 flex items-center justify-around"
      >
        {mobileTabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = tab.href === '/' ? pathname === '/' : pathname.startsWith(tab.href);
          return (
            <Link
              key={tab.name}
              href={tab.href}
              className={`flex flex-col items-center gap-0.5 py-1.5 px-2.5 rounded-[8px] text-[11px] font-medium transition-colors whitespace-nowrap ${
                isActive ? 'text-brand-mint font-semibold' : 'text-brand-dark-ink/70 hover:text-brand-dark-ink'
              }`}
            >
              <Icon className={`w-4 h-4 ${isActive ? 'text-brand-mint' : 'text-brand-dark-ink/70'}`} />
              <span>{tab.name}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
};
