import { NextResponse } from 'next/server';
import {
  STATE_COOKIE,
  authSecret,
  baseUrl,
  cookieOptions,
  redirectUri,
  safeNext
} from '@/lib/auth';

// Step one of the sign-in: send the browser to Google, remembering where to come back to.
export async function GET(request: Request) {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  if (!clientId || !process.env.GOOGLE_CLIENT_SECRET?.trim() || !authSecret()) {
    return NextResponse.redirect(`${baseUrl(request)}/najava?error=config`);
  }

  const next = safeNext(new URL(request.url).searchParams.get('next'));

  // The state parameter is what stops a third party from feeding us their own authorisation code:
  // it is a random value we keep in a cookie and insist on seeing again on the way back.
  const state = crypto.randomUUID();

  const authorize = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  authorize.searchParams.set('client_id', clientId);
  authorize.searchParams.set('redirect_uri', redirectUri(request));
  authorize.searchParams.set('response_type', 'code');
  authorize.searchParams.set('scope', 'openid email profile');
  authorize.searchParams.set('state', state);
  // Staff share machines, so always let them pick which account rather than reusing the last one.
  authorize.searchParams.set('prompt', 'select_account');

  const response = NextResponse.redirect(authorize);
  response.cookies.set(STATE_COOKIE, JSON.stringify({ state, next }), cookieOptions(600));
  return response;
}
