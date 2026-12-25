import { NextResponse, type NextRequest } from 'next/server';
import {
  SESSION_COOKIE,
  SESSION_TTL_SECONDS,
  STATE_COOKIE,
  authSecret,
  baseUrl,
  cookieOptions,
  redirectUri,
  safeNext,
  signSession
} from '@/lib/auth';
import { upsertUserOnLogin } from '@/lib/users';

type GoogleClaims = {
  aud?: string;
  iss?: string;
  exp?: number;
  email?: string;
  email_verified?: boolean | string;
  name?: string;
  picture?: string;
  sub?: string;
};

/**
 * The payload of an id_token, without checking its signature.
 *
 * That is safe here and only here: this token did not come from the browser, it came straight back
 * from Google's token endpoint over TLS in the request below, so there is no one in between to
 * forge it. The claims are still checked against our own client id before they are trusted.
 */
function readClaims(idToken: string): GoogleClaims | null {
  const parts = idToken.split('.');
  if (parts.length !== 3) return null;
  try {
    const padded = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const binary = atob(padded + '='.repeat((4 - (padded.length % 4)) % 4));
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    return null;
  }
}

function failure(request: Request, reason: string, email?: string) {
  const url = new URL(`${baseUrl(request)}/najava`);
  url.searchParams.set('error', reason);
  if (email) url.searchParams.set('email', email);
  const response = NextResponse.redirect(url);
  response.cookies.delete(STATE_COOKIE);
  return response;
}

// Step two: Google sends the browser back here with a one-time code.
export async function GET(request: NextRequest) {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  const secret = authSecret();
  if (!clientId || !clientSecret || !secret) return failure(request, 'config');

  const url = new URL(request.url);
  // Google reports a refusal here, most often because the person closed the account chooser.
  if (url.searchParams.get('error')) return failure(request, 'cancelled');

  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  if (!code || !state) return failure(request, 'invalid');

  let expected: { state?: string; next?: string };
  try {
    expected = JSON.parse(request.cookies.get(STATE_COOKIE)?.value ?? '');
  } catch {
    return failure(request, 'expired');
  }
  if (!expected?.state || expected.state !== state) return failure(request, 'expired');

  const token = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: redirectUri(request),
      grant_type: 'authorization_code'
    })
  });
  if (!token.ok) return failure(request, 'google');

  const payload: { id_token?: string } = await token.json();
  const claims = payload.id_token ? readClaims(payload.id_token) : null;
  if (!claims?.email) return failure(request, 'google');

  // Belt and braces on a token we already trust the channel for: it must have been minted by
  // Google for this application, and still be current.
  const issuerOk =
    claims.iss === 'https://accounts.google.com' || claims.iss === 'accounts.google.com';
  const verified = claims.email_verified === true || claims.email_verified === 'true';
  const current = typeof claims.exp === 'number' && claims.exp * 1000 > Date.now();
  if (claims.aud !== clientId || !issuerOk || !verified || !current)
    return failure(request, 'google');

  // Anyone with a Google account may have an account here; what it can do is decided by its role,
  // which starts at 'user'. The only gate at this point is whether an admin has blocked it.
  let user;
  try {
    user = await upsertUserOnLogin({
      email: claims.email,
      name: claims.name,
      pictureUrl: claims.picture,
      googleSub: claims.sub
    });
  } catch (err) {
    console.error('could not record the sign-in', err);
    return failure(request, 'google');
  }
  if (user.status !== 'active') return failure(request, 'blocked', user.email);

  const session = await signSession(
    {
      email: user.email,
      name: user.name ?? user.email,
      exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS
    },
    secret
  );

  const response = NextResponse.redirect(`${baseUrl(request)}${safeNext(expected.next)}`);
  response.cookies.set(SESSION_COOKIE, session, cookieOptions(SESSION_TTL_SECONDS));
  response.cookies.delete(STATE_COOKIE);
  return response;
}
