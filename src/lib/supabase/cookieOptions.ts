export interface SharedCookieOptions {
  domain?: string;
  path: '/';
  sameSite: 'lax';
  secure: boolean;
}

export function isAivalyticsHostname(hostname: string | undefined | null): boolean {
  if (!hostname) return false;
  const host = hostname.toLowerCase();
  return host === 'aivalytics.com' || host.endsWith('.aivalytics.com');
}

export function isLocalHostname(hostname: string | undefined | null): boolean {
  if (!hostname) return true;
  const host = hostname.toLowerCase();
  return host === 'localhost' || host === '127.0.0.1';
}

/**
 * Shared Supabase cookie options:
 * - Production (`*.aivalytics.com`): `domain: '.aivalytics.com'`, `path: '/'`, `sameSite: 'lax'`, `secure: true`
 * - Localhost dev (`localhost` / `127.0.0.1`): `domain: undefined` (host-only shared across ports), `path: '/'`, `sameSite: 'lax'`, `secure: false`
 */
export function getSharedCookieOptions(
  hostname?: string,
  protocol?: string
): SharedCookieOptions {
  const host =
    hostname ?? (typeof window !== 'undefined' ? window.location.hostname : 'localhost');
  const proto =
    protocol ?? (typeof window !== 'undefined' ? window.location.protocol : 'http:');

  if (isAivalyticsHostname(host)) {
    return {
      domain: '.aivalytics.com',
      path: '/',
      sameSite: 'lax',
      secure: true,
    };
  }

  return {
    domain: undefined,
    path: '/',
    sameSite: 'lax',
    secure: !isLocalHostname(host) && proto === 'https:',
  };
}

export function formatCookieAttributes(opts: SharedCookieOptions): string {
  const domainPart = opts.domain ? `; Domain=${opts.domain}` : '';
  const securePart = opts.secure ? '; Secure' : '';
  return `; Path=${opts.path}${domainPart}; SameSite=Lax${securePart}`;
}
