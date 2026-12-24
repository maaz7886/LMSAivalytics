'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, UserRole } from '@/types';
import { supabase, isSupabaseConfigured, syncSharedSessionCookieNow } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';

interface AuthContextType {
  user: User | null;
  role: UserRole;
  isAuthenticated: boolean;
  isLoading: boolean;
  signIn: (email: string, password?: string) => Promise<{ success: boolean; error?: string }>;
  signUp: (email: string, password: string, name: string) => Promise<{ success: boolean; error?: string }>;
  signOut: () => Promise<void>;
  updateUser: (updatedData: Partial<User>) => Promise<void> | void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Resolve user role from the Prisma User table (source of truth)
async function resolveUserFromDb(authUser: {
  id: string;
  email?: string;
  user_metadata?: Record<string, unknown>;
}): Promise<User | null> {
  const email = authUser.email?.toLowerCase().trim() || '';

  try {
    // Match `public."User".id === auth.uid()` first, falling back to exact email
    let { data: dbUser, error } = await supabase
      .from('User')
      .select('id, email, fullName, role, avatarUrl, term, phone, location, cohort, bio, headline, department')
      .eq('id', authUser.id)
      .maybeSingle();

    if ((!dbUser || error) && email) {
      const escapedEmail = email.replace(/[\\%_]/g, '\\$&');
      const byEmail = await supabase
        .from('User')
        .select('id, email, fullName, role, avatarUrl, term, phone, location, cohort, bio, headline, department')
        .ilike('email', escapedEmail)
        .maybeSingle();
      if (!byEmail.error && byEmail.data) {
        dbUser = byEmail.data;
        error = null;
      }
    }

    if (!error && dbUser) {
      // Map Prisma Role enum (ADMIN/LEARNER/INSTRUCTOR) to app UserRole (admin/learner)
      const appRole: UserRole = dbUser.role === 'ADMIN' ? 'admin' : 'learner';
      const fullName = dbUser.fullName || email.split('@')[0] || 'User';
      const initials = fullName
        .split(' ')
        .filter(Boolean)
        .map((n: string) => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2);

      return {
        id: dbUser.id,
        name: fullName,
        email: dbUser.email,
        initials: initials || 'U',
        role: appRole,
        avatar: dbUser.avatarUrl || undefined,
        term: dbUser.term || undefined,
        phone: dbUser.phone || undefined,
        location: dbUser.location || undefined,
        cohort: dbUser.cohort || undefined,
        bio: dbUser.bio || undefined,
        headline: dbUser.headline || undefined,
        department: dbUser.department || undefined,
      };
    }

    // Account no longer exists in LMS User table (e.g. deleted by admin)
    if (!error && !dbUser) {
      return null;
    }
  } catch (err) {
    console.error('Failed to resolve user from DB:', err);
  }

  return null;
}

function withTimeout<T>(promise: Promise<T>, timeoutMs: number, label: string): Promise<T> {
  return Promise.race([
    promise,
    new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error(`${label} timed out after ${timeoutMs}ms`)), timeoutMs)
    ),
  ]);
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  // Start unauthenticated until Supabase verifies the active session (fail-closed)
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const router = useRouter();

  // Keep user state synced for convenience display only; never used to bypass session verification
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (user) {
      localStorage.setItem('aivalytics_active_user', JSON.stringify(user));
    } else {
      localStorage.removeItem('aivalytics_active_user');
    }
  }, [user]);

  useEffect(() => {
    let cancelled = false;

    async function initSupabaseSession() {
      if (!isSupabaseConfigured || !supabase) {
        if (!cancelled) {
          setUser(null);
          setIsLoading(false);
        }
        return;
      }

      try {
        const {
          data: { user: authUser },
          error,
        } = await withTimeout(supabase.auth.getUser(), 5000, 'Supabase getUser');

        if (cancelled) return;

        if (error || !authUser) {
          if (error) {
            await supabase.auth.signOut().catch(() => {});
          }
          setUser(null);
          return;
        }

        const resolved = await withTimeout(
          resolveUserFromDb(authUser),
          5000,
          'User profile lookup'
        );
        if (!cancelled) {
          if (!resolved) {
            await supabase.auth.signOut().catch(() => {});
          } else {
            syncSharedSessionCookieNow();
          }
          setUser(resolved);
        }
      } catch (err) {
        // Fail closed: clear user on session verification error or timeout
        console.error('Failed to verify Supabase session:', err);
        if (!cancelled) {
          setUser(null);
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    initSupabaseSession();

    // Subscribe to live Supabase Auth state changes
    if (isSupabaseConfigured && supabase) {
      const { data: { subscription } } = supabase.auth.onAuthStateChange(
        async (event, session) => {
          if (event === 'INITIAL_SESSION' || event === 'TOKEN_REFRESHED') {
            return;
          }
          if (event === 'SIGNED_OUT' || !session?.user) {
            setUser(null);
            setIsLoading(false);
            return;
          }
          try {
            const resolved = await withTimeout(
              resolveUserFromDb(session.user),
              5000,
              'Auth state profile lookup'
            );
            setUser(resolved);
          } catch (err) {
            console.error('Auth state verification error:', err);
            setUser(null);
          } finally {
            setIsLoading(false);
          }
        }
      );

      return () => {
        cancelled = true;
        subscription.unsubscribe();
      };
    }

    return () => {
      cancelled = true;
    };
  }, []);

  // Pure Supabase Auth signInWithPassword
  const signIn = async (email: string, password?: string): Promise<{ success: boolean; error?: string }> => {
    if (!isSupabaseConfigured || !supabase) {
      return { success: false, error: 'Supabase Auth service is not configured.' };
    }

    setIsLoading(true);

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password: password || '',
      });

      if (error) {
        setIsLoading(false);
        return { success: false, error: error.message };
      }

      if (data.user) {
        const resolved = await resolveUserFromDb(data.user);
        if (!resolved) {
          await supabase.auth.signOut().catch(() => {});
          setUser(null);
          setIsLoading(false);
          return {
            success: false,
            error: 'Account has been deactivated or removed. Please contact your administrator.',
          };
        }
        syncSharedSessionCookieNow();
        setUser(resolved);
      }

      setIsLoading(false);
      return { success: true };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Authentication failed';
      setIsLoading(false);
      return { success: false, error: msg };
    }
  };

  const signUp = async (
    _email: string,
    _password: string,
    _name: string
  ): Promise<{ success: boolean; error?: string }> => {
    // Registration process kept aside as requested
    return { success: false, error: 'Registration is currently invitation-only. Please sign in.' };
  };

  // Pure Supabase Auth signOut
  const signOut = async () => {
    if (isSupabaseConfigured && supabase) {
      try {
        await supabase.auth.signOut();
      } catch (err) {
        console.error('Supabase signOut error:', err);
      }
    }
    if (typeof window !== 'undefined') {
      localStorage.removeItem('aivalytics_active_user');
    }
    setUser(null);
    router.replace('/login');
  };

  const updateUser = async (updatedData: Partial<User>) => {
    setUser((prev) => {
      if (!prev) return prev;
      const updated = { ...prev, ...updatedData };
      if (updatedData.name) {
        const initials = updatedData.name
          .trim()
          .split(' ')
          .filter(Boolean)
          .map((n) => n[0])
          .join('')
          .toUpperCase()
          .slice(0, 2);
        updated.initials = initials || prev.initials;
      }
      return updated;
    });

    if (user?.id && isSupabaseConfigured && supabase) {
      try {
        const payload: Record<string, unknown> = {};
        if (updatedData.name !== undefined) payload.fullName = updatedData.name;
        if (updatedData.phone !== undefined) payload.phone = updatedData.phone;
        if (updatedData.location !== undefined) payload.location = updatedData.location;
        if (updatedData.headline !== undefined) payload.headline = updatedData.headline;
        if (updatedData.bio !== undefined) payload.bio = updatedData.bio;
        if (updatedData.department !== undefined) payload.department = updatedData.department;
        if (updatedData.cohort !== undefined) payload.cohort = updatedData.cohort;

        if (Object.keys(payload).length > 0) {
          payload.updatedAt = new Date().toISOString();
          await supabase.from('User').update(payload).eq('id', user.id);
        }
      } catch (err) {
        console.error('Error persisting profile update to Supabase:', err);
      }
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        role: user?.role || 'learner',
        isAuthenticated: Boolean(user),
        isLoading,
        signIn,
        signUp,
        signOut,
        updateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
