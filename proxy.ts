import { NextResponse, type NextRequest } from 'next/server';
import { SESSION_COOKIE, authSecret, verifySession } from '@/lib/auth';
import { getUserByEmail } from '@/lib/users';

// The gate. Everything matched below needs a signed-in, unblocked account, and the /admin paths
// need the admin role on top, so a page or route added under either prefix is covered without
// anyone remembering to guard it.
//
// Role and status are read from the database rather than the cookie, so blocking an account or
// taking its admin role away bites on the next request instead of whenever the session expires.
// This file runs on the Node.js runtime, which is what makes that query possible at all.

const ADMIN_ONLY = ['/admin', '/api/admin'];

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const isApi = pathname.startsWith('/api/');
  const needsAdmin = ADMIN_ONLY.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );

  const secret = authSecret();
  // An unconfigured AUTH_SECRET lands here too, which locks these paths rather than opening them.
  const session = secret
    ? await verifySession(request.cookies.get(SESSION_COOKIE)?.value, secret)
    : null;

  const user = session ? await getUserByEmail(session.email) : null;
  const signedIn = user !== null && user.status === 'active';

  if (signedIn && (!needsAdmin || user.role === 'admin')) return NextResponse.next();

  if (isApi) {
    return NextResponse.json(
      { error: signedIn ? 'forbidden' : 'unauthorized' },
      {
        status: signedIn ? 403 : 401
      }
    );
  }

  // A signed-in customer who wanders into /admin is not helped by the sign-in page: they are
  // already signed in, they simply may not be here.
  if (signedIn) {
    const home = request.nextUrl.clone();
    home.pathname = '/';
    home.search = '';
    return NextResponse.redirect(home);
  }

  const signIn = request.nextUrl.clone();
  signIn.pathname = '/najava';
  signIn.search = '';
  signIn.searchParams.set('next', pathname + search);
  return NextResponse.redirect(signIn);
}

export const config = {
  matcher: [
    '/admin/:path*',
    '/api/admin/:path*',
    '/baranje/:path*',
    '/moi-baranja/:path*',
    '/api/requests/:path*'
  ]
};
