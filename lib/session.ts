import { cookies } from 'next/headers';
import {
  SESSION_COOKIE,
  adminEmails,
  authSecret,
  isAllowed,
  verifySession,
  type Session
} from '@/lib/auth';

// Separate from lib/auth.ts because next/headers cannot be imported into middleware. Server
// components and route handlers read the signed-in user through here.

/** The signed-in user, whether or not they are still allowed into the admin. */
export async function getSession(): Promise<Session | null> {
  const secret = authSecret();
  if (!secret) return null;
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  return verifySession(token, secret);
}

/** The signed-in user, only if their address is still on the allowlist. */
export async function getAdminSession(): Promise<Session | null> {
  const session = await getSession();
  if (!session) return null;
  return isAllowed(session.email, adminEmails()) ? session : null;
}
