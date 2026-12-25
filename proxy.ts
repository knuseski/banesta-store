import { NextResponse, type NextRequest } from 'next/server';
import { SESSION_COOKIE, adminEmails, authSecret, isAllowed, verifySession } from '@/lib/auth';

// The only gate on the admin: everything under /admin and /api/admin is unreachable without a
// valid session cookie, so a page or route added later is covered without anyone remembering to
// guard it.
//
// Named proxy.ts, not middleware.ts: Next 16 renamed the convention and warns on the old name.
export async function proxy(request: NextRequest) {
  const secret = authSecret();
  const session = secret
    ? await verifySession(request.cookies.get(SESSION_COOKIE)?.value, secret)
    : null;

  // The allowlist is checked here, not only at sign-in: taking someone out of ADMIN_EMAILS then
  // locks them out on their next request instead of when their session happens to expire.
  if (session && isAllowed(session.email, adminEmails())) return NextResponse.next();

  // An unconfigured AUTH_SECRET lands here too, which locks the admin rather than opening it.
  if (request.nextUrl.pathname.startsWith('/api/')) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  const signIn = request.nextUrl.clone();
  signIn.pathname = '/najava';
  signIn.search = '';
  signIn.searchParams.set('next', request.nextUrl.pathname + request.nextUrl.search);
  return NextResponse.redirect(signIn);
}

export const config = {
  matcher: ['/admin/:path*', '/api/admin/:path*']
};
