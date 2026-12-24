import { createClient, SupabaseClient } from '@supabase/supabase-js';
import {
  formatCookieAttributes,
  getSharedCookieOptions,
  isAivalyticsHostname,
} from './cookieOptions';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabaseAnonKey &&
    supabaseUrl !== 'https://your-project.supabase.co' &&
    !supabaseUrl.includes('placeholder')
);

if (!isSupabaseConfigured) {
  console.warn(
    '[AIvalytics LMS] Supabase is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in your .env file.'
  );
}

const COOKIE_CHUNK_SIZE = 2800;
const MAX_COOKIE_CHUNKS = 20;

export function getSupabaseAuthStorageKey(): string | null {
  if (!supabaseUrl) return null;
  try {
    const projectRef = new URL(supabaseUrl).hostname.split('.')[0];
    return projectRef ? `sb-${projectRef}-auth-token` : null;
  } catch {
    return null;
  }
}

function parseCookies(): Record<string, string> {
  if (typeof document === 'undefined' || !document.cookie) return {};
  const out: Record<string, string> = {};
  for (const part of document.cookie.split(';')) {
    const eqIdx = part.indexOf('=');
    if (eqIdx <= 0) continue;
    const rawKey = part.slice(0, eqIdx).trim();
    const rawVal = part.slice(eqIdx + 1).trim();
    try {
      out[decodeURIComponent(rawKey)] = decodeURIComponent(rawVal);
    } catch {
      out[rawKey] = rawVal;
    }
  }
  return out;
}

function encodeCookieValue(value: string): string {
  const bytes = new TextEncoder().encode(value);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return `base64-${btoa(binary)}`;
}

function decodeCookieValue(raw: string): string {
  if (!raw.startsWith('base64-')) return raw;
  try {
    let b64 = raw.slice('base64-'.length).replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4 !== 0) b64 += '=';
    const binary = atob(b64);
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  } catch {
    return raw;
  }
}

function readCookieOrChunks(key: string): string | null {
  const cookies = parseCookies();
  if (cookies[key] !== undefined) {
    return decodeCookieValue(cookies[key]);
  }
  const chunks: string[] = [];
  for (let i = 0; i < MAX_COOKIE_CHUNKS; i += 1) {
    const chunk = cookies[`${key}.${i}`];
    if (chunk === undefined) break;
    chunks.push(chunk);
  }
  if (chunks.length > 0) {
    return decodeCookieValue(chunks.join(''));
  }
  return null;
}

function clearCookieAndChunks(key: string, attrs: string): void {
  if (typeof document === 'undefined') return;
  const expireAttrs = [attrs];
  if (attrs.includes('Domain=.aivalytics.com')) {
    expireAttrs.push(attrs.replace('; Domain=.aivalytics.com', ''));
  }
  for (const attr of expireAttrs) {
    document.cookie = `${encodeURIComponent(key)}=; Max-Age=0${attr}`;
    for (let i = 0; i < MAX_COOKIE_CHUNKS; i += 1) {
      document.cookie = `${encodeURIComponent(`${key}.${i}`)}=; Max-Age=0${attr}`;
    }
  }
}

function writeSharedSessionCookie(key: string, value: string | null): void {
  if (typeof document === 'undefined') return;
  const attrs = formatCookieAttributes(getSharedCookieOptions());
  clearCookieAndChunks(key, attrs);
  if (value === null) return;

  const encoded = encodeCookieValue(value);
  const maxAge = `; Max-Age=604800${attrs}`;
  if (encoded.length <= COOKIE_CHUNK_SIZE) {
    document.cookie = `${encodeURIComponent(key)}=${encodeURIComponent(encoded)}${maxAge}`;
    return;
  }
  for (
    let offset = 0, idx = 0;
    offset < encoded.length && idx < MAX_COOKIE_CHUNKS;
    offset += COOKIE_CHUNK_SIZE, idx += 1
  ) {
    const chunk = encoded.slice(offset, offset + COOKIE_CHUNK_SIZE);
    document.cookie = `${encodeURIComponent(`${key}.${idx}`)}=${encodeURIComponent(chunk)}${maxAge}`;
  }
}

/**
 * Shared Supabase storage adapter for `lms.aivalytics.com` and `simulator.aivalytics.com`:
 * - Production: cookies scoped to `Domain=.aivalytics.com; Path=/; SameSite=Lax; Secure`
 * - Local dev: host-only cookies (`Domain` omitted) shared across `localhost:3000` & `localhost:5195`
 * - Automatically promotes any pre-cookie LMS localStorage session into the shared cookie on read.
 */
const gatewayCookieAwareStorage = {
  getItem(key: string): string | null {
    if (typeof window === 'undefined') return null;
    const cookieVal = readCookieOrChunks(key);
    if (cookieVal) return cookieVal;
    try {
      const legacyVal = window.localStorage.getItem(key);
      if (legacyVal) {
        writeSharedSessionCookie(key, legacyVal);
      }
      return legacyVal;
    } catch {
      return null;
    }
  },
  setItem(key: string, value: string): void {
    if (typeof window === 'undefined') return;
    writeSharedSessionCookie(key, value);
    try {
      window.localStorage.setItem(key, value);
    } catch {
      // Ignore storage quota errors
    }
  },
  removeItem(key: string): void {
    if (typeof window === 'undefined') return;
    writeSharedSessionCookie(key, null);
    try {
      window.localStorage.removeItem(key);
    } catch {
      // Ignore storage errors
    }
  },
};

export const supabase: SupabaseClient = createClient(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseAnonKey || 'placeholder-key',
  {
    auth: {
      storage: gatewayCookieAwareStorage,
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  }
);

/**
 * Ensure any active browser Supabase session (even if originally stored only in
 * localStorage) is written out into the shared `.aivalytics.com` / `localhost` cookie.
 */
export function syncSharedSessionCookieNow(): boolean {
  if (typeof window === 'undefined') return false;
  const key = getSupabaseAuthStorageKey();
  if (!key) return false;
  const existingCookie = readCookieOrChunks(key);
  if (existingCookie) return true;
  try {
    const lsVal = window.localStorage.getItem(key);
    if (!lsVal) return false;
    writeSharedSessionCookie(key, lsVal);
    return Boolean(readCookieOrChunks(key));
  } catch {
    return false;
  }
}

export function resolveConfiguredSimulatorOrigin(): string {
  const configured = process.env.NEXT_PUBLIC_SIMULATION_URL?.trim().replace(/\/+$/, '');
  if (configured) return configured;
  if (typeof window !== 'undefined' && isAivalyticsHostname(window.location.hostname)) {
    return `${window.location.protocol}//simulator.aivalytics.com`;
  }
  return 'http://localhost:5195';
}

export function resolveLocalFriendlyLabUrl(rawUrl: string): string {
  if (typeof window === 'undefined') return rawUrl;
  const host = window.location.hostname.toLowerCase();
  const isLocal = host === 'localhost' || host === '127.0.0.1';
  if (isLocal && /simulation\.aivalytics\.com|simulator\.aivalytics\.com/i.test(rawUrl)) {
    return resolveConfiguredSimulatorOrigin();
  }
  return rawUrl;
}

export function isAllowedRedirectTarget(
  rawTarget: string | null | undefined
): { internalPath?: string; externalUrl?: URL } | null {
  if (!rawTarget) return null;
  const trimmed = rawTarget.trim();
  if (!trimmed) return null;

  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return { internalPath: trimmed };
  }

  try {
    const url = new URL(trimmed);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
    const h = url.hostname.toLowerCase();
    const configuredOrigin = (() => {
      try {
        return process.env.NEXT_PUBLIC_SIMULATION_URL
          ? new URL(process.env.NEXT_PUBLIC_SIMULATION_URL).origin
          : null;
      } catch {
        return null;
      }
    })();

    const isAllowedExternal =
      (url.protocol === 'https:' && isAivalyticsHostname(h)) ||
      (h === 'localhost' && (url.port === '5195' || url.port === '3000')) ||
      (h === '127.0.0.1' && (url.port === '5195' || url.port === '3000')) ||
      (configuredOrigin !== null && url.origin === configuredOrigin);

    if (!isAllowedExternal) return null;
    if (typeof window !== 'undefined' && url.origin === window.location.origin) {
      return { internalPath: `${url.pathname}${url.search}${url.hash}` || '/' };
    }
    return { externalUrl: url };
  } catch {
    return null;
  }
}

/**
 * Builds the redirect URL from LMS -> Simulator:
 * - When cookies share natively (same `.aivalytics.com` domain or same hostname on `localhost`)
 *   and the session cookie is present, returns the clean target URL with zero tokens in URL.
 * - Falls back to `/auth/callback?next=...#access_token=...&refresh_token=...` ONLY if cookies
 *   cannot be shared across hosts (e.g., cross-origin preview or `localhost` <-> `127.0.0.1`).
 */
export async function buildSimulatorHandoffUrl(targetUrl: URL): Promise<string> {
  if (typeof window === 'undefined') return targetUrl.toString();

  const cookieReady = syncSharedSessionCookieNow();
  const srcHost = window.location.hostname.toLowerCase();
  const dstHost = targetUrl.hostname.toLowerCase();
  const sharesCookieScope =
    (isAivalyticsHostname(srcHost) && isAivalyticsHostname(dstHost)) ||
    srcHost === dstHost;

  if (sharesCookieScope && cookieReady) {
    return targetUrl.toString();
  }

  const { data } = await supabase.auth.getSession();
  const session = data.session;
  if (!session?.access_token || !session.refresh_token) {
    return targetUrl.toString();
  }

  const nextPath = `${targetUrl.pathname}${targetUrl.search}` || '/northstar';
  const callback = new URL('/auth/callback', targetUrl.origin);
  callback.searchParams.set('next', nextPath);
  callback.hash = `access_token=${encodeURIComponent(session.access_token)}&refresh_token=${encodeURIComponent(session.refresh_token)}`;
  return callback.toString();
}
