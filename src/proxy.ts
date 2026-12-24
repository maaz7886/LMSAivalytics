import { NextRequest, NextResponse } from 'next/server';
import { getSharedCookieOptions } from '@/lib/supabase/cookieOptions';

/**
 * Next.js 16 proxy handler normalizing incoming Supabase auth cookies
 * (`sb-*-auth-token*`) with shared `.aivalytics.com` cookie attributes in
 * production and host-only (`domain: undefined`) attributes on localhost.
 */
export function proxy(req: NextRequest) {
  const res = NextResponse.next();
  const hostHeader = req.headers.get('host') || req.nextUrl.hostname;
  const hostname = hostHeader.split(':')[0];
  const proto =
    req.headers.get('x-forwarded-proto') || req.nextUrl.protocol.replace(':', '');
  const cookieOpts = getSharedCookieOptions(hostname, `${proto}:`);

  for (const cookie of req.cookies.getAll()) {
    if (/^sb-.*-auth-token(\.\d+)?$/.test(cookie.name) && cookie.value) {
      res.cookies.set({
        name: cookie.name,
        value: cookie.value,
        domain: cookieOpts.domain,
        path: cookieOpts.path,
        sameSite: cookieOpts.sameSite,
        secure: cookieOpts.secure,
        maxAge: 604800,
      });
    }
  }

  return res;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|svg|ico|webp)$).*)'],
};
