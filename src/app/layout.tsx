import type { Metadata } from 'next';
import { Plus_Jakarta_Sans, JetBrains_Mono } from 'next/font/google';
import './globals.css';
import { AuthProvider } from '@/context/AuthContext';
import { SidebarProvider } from '@/context/SidebarContext';
import { TestProvider } from '@/context/TestContext';
import { ProjectSubmissionsProvider } from '@/context/ProjectSubmissionsContext';
import { AttendanceProvider } from '@/context/AttendanceContext';
import { EnrollmentProvider } from '@/context/EnrollmentContext';
import { NotificationProvider } from '@/context/NotificationContext';
import { SupportTicketProvider } from '@/context/SupportTicketContext';

import { CourseProvider } from '@/context/CourseContext';

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: '--font-plus-jakarta',
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
});

const jetbrainsMono = JetBrains_Mono({
  variable: '--font-jetbrains-mono',
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
});

export const metadata: Metadata = {
  title: 'AIvalytics LMS - Learning Management System',
  description: 'Enterprise Course Management and AI Learning Analytics Platform',
  icons: {
    icon: [
      { url: '/icon.png?v=3', type: 'image/png' },
      { url: '/icon.svg?v=3', type: 'image/svg+xml' },
      { url: '/favicon.ico?v=3' },
    ],
    shortcut: '/favicon.ico?v=3',
    apple: '/apple-icon.png?v=3',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${plusJakartaSans.variable} ${jetbrainsMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col bg-paper text-ink font-sans" suppressHydrationWarning>
        <AuthProvider>
          <SidebarProvider>
            <CourseProvider>
              <TestProvider>
                <ProjectSubmissionsProvider>
                  <NotificationProvider>
                    <AttendanceProvider>
                      <EnrollmentProvider>
                        <SupportTicketProvider>{children}</SupportTicketProvider>
                      </EnrollmentProvider>
                    </AttendanceProvider>
                  </NotificationProvider>
                </ProjectSubmissionsProvider>
              </TestProvider>
            </CourseProvider>
          </SidebarProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
