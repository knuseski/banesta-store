import { cache } from 'react';
import { cookies } from 'next/headers';
import { SESSION_COOKIE, authSecret, verifySession, type Session } from '@/lib/auth';
import { getUserByEmail, type User } from '@/lib/users';

// Separate from lib/auth.ts because next/headers cannot be imported into the proxy. Server
// components and route handlers read the signed-in account through here.

/** What the cookie itself says. Cheap: no database. */
export async function getSession(): Promise<Session | null> {
  const secret = authSecret();
  if (!secret) return null;
  return verifySession((await cookies()).get(SESSION_COOKIE)?.value, secret);
}

/**
 * The account behind the cookie, or null if there is none or it is blocked.
 *
 * The role and status come from the database on every call rather than from the cookie, so
 * blocking an account or taking away its admin role takes effect on the next request instead of
 * whenever the session happens to expire. The cookie only says who someone is.
 *
 * Cached for the duration of one request: the layout and the page both ask, and that should not
 * be two round trips to Postgres.
 */
export const getCurrentUser = cache(async (): Promise<User | null> => {
  const session = await getSession();
  if (!session) return null;
  const user = await getUserByEmail(session.email);
  if (!user || user.status !== 'active') return null;
  return user;
});

/** The signed-in account, only if it may use the admin. */
export async function getAdminUser(): Promise<User | null> {
  const user = await getCurrentUser();
  return user?.role === 'admin' ? user : null;
}
