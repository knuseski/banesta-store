import { NextResponse } from 'next/server';
import { SESSION_COOKIE, baseUrl } from '@/lib/auth';

// POST, not GET: a link would be followed by prefetching and by anything that renders a URL,
// signing people out behind their back.
export async function POST(request: Request) {
  const response = NextResponse.redirect(`${baseUrl(request)}/`, { status: 303 });
  response.cookies.delete(SESSION_COOKIE);
  return response;
}
