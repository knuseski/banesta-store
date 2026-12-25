// Google sign-in: the cookie, and the bootstrap list that names the first admin.
//
// No auth library. One provider and a signed cookie is less code than configuring next-auth would
// be, and next-auth is still beta against Next 16. Who may do what is decided by the account's
// role in Postgres, not here — see lib/users.ts.
//
// Signing uses Web Crypto rather than node:crypto. Nothing forces that any more — Next 16 runs
// proxy.ts on Node — but it is the one API available in every runtime, so this module stays usable
// wherever it is imported.
//
// It stays free of next/headers, which the proxy cannot import. Reading the account behind a
// request lives in lib/session.ts.

export const SESSION_COOKIE = 'banesta_session';
export const STATE_COOKIE = 'banesta_oauth_state';

// A working day. Staff sign in again tomorrow, which is short enough that a forgotten session on a
// shop-floor machine expires on its own.
export const SESSION_TTL_SECONDS = 60 * 60 * 12;

export type Session = {
  email: string;
  name: string;
  /** Seconds since the epoch, matching the JWT convention. */
  exp: number;
};

/** The signing secret, or null when it is not configured. Callers deny access rather than throw. */
export function authSecret(): string | null {
  const secret = process.env.AUTH_SECRET?.trim();
  return secret ? secret : null;
}

/** Addresses allowed into the admin, lowercased. An unset or empty list lets nobody in. */
export function parseAllowlist(raw: string | undefined): string[] {
  return (raw ?? '')
    .split(',')
    .map((entry) => entry.trim().toLowerCase())
    .filter(Boolean);
}

export function adminEmails(): string[] {
  return parseAllowlist(process.env.ADMIN_EMAILS);
}

export function isAllowed(email: string, allowlist: string[]): boolean {
  const candidate = email.trim().toLowerCase();
  if (!candidate) return false;
  return allowlist.includes(candidate);
}

const encoder = new TextEncoder();

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

// Backed by an explicit ArrayBuffer: crypto.subtle takes a BufferSource, and a plain
// `new Uint8Array(n)` is typed over ArrayBufferLike, which includes SharedArrayBuffer and so does
// not satisfy it.
function fromBase64Url(value: string): Uint8Array<ArrayBuffer> {
  const padded = value.replace(/-/g, '+').replace(/_/g, '/');
  const binary = atob(padded + '='.repeat((4 - (padded.length % 4)) % 4));
  const bytes = new Uint8Array(new ArrayBuffer(binary.length));
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function hmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  );
}

/** `<base64url payload>.<base64url signature>`, the same shape as a JWT without the header. */
export async function signSession(session: Session, secret: string): Promise<string> {
  const payload = toBase64Url(encoder.encode(JSON.stringify(session)));
  const signature = await crypto.subtle.sign(
    'HMAC',
    await hmacKey(secret),
    encoder.encode(payload)
  );
  return `${payload}.${toBase64Url(new Uint8Array(signature))}`;
}

/** The session carried by a cookie, or null if it is missing, forged, altered or expired. */
export async function verifySession(
  token: string | undefined | null,
  secret: string
): Promise<Session | null> {
  if (!token) return null;
  const separator = token.indexOf('.');
  if (separator < 1 || separator === token.length - 1) return null;

  const payload = token.slice(0, separator);
  const signature = token.slice(separator + 1);

  let signatureMatches: boolean;
  try {
    // crypto.subtle.verify compares in constant time, so no manual comparison here.
    signatureMatches = await crypto.subtle.verify(
      'HMAC',
      await hmacKey(secret),
      fromBase64Url(signature),
      encoder.encode(payload)
    );
  } catch {
    return null;
  }
  if (!signatureMatches) return null;

  let session: Session;
  try {
    session = JSON.parse(new TextDecoder().decode(fromBase64Url(payload)));
  } catch {
    return null;
  }

  if (typeof session?.email !== 'string' || typeof session?.exp !== 'number') return null;
  if (!Number.isFinite(session.exp) || session.exp * 1000 <= Date.now()) return null;
  return session;
}

/**
 * Where to send someone after they sign in. Only a path on this site is allowed: an attacker who
 * can choose the destination can otherwise send staff to a convincing copy of the admin. Both
 * `//evil.example` and `/\evil.example` are rejected, since browsers follow either off-site.
 */
export function safeNext(raw: string | null | undefined, fallback = '/'): string {
  if (!raw) return fallback;
  if (!raw.startsWith('/')) return fallback;
  if (raw.startsWith('//') || raw.startsWith('/\\')) return fallback;
  return raw;
}

/**
 * The origin Google should redirect back to. AUTH_URL wins so the value cannot be steered by a
 * forged Host header; on Vercel the deployment URL is the obvious default, and locally the request's
 * own origin saves configuring anything.
 */
export function baseUrl(request: Request): string {
  const configured = process.env.AUTH_URL?.trim();
  if (configured) return configured.replace(/\/+$/, '');
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  return new URL(request.url).origin;
}

export function redirectUri(request: Request): string {
  return `${baseUrl(request)}/api/auth/callback`;
}

/** Cookie options shared by the session and the short-lived OAuth state. */
export function cookieOptions(maxAgeSeconds: number) {
  return {
    httpOnly: true,
    // Lax, not Strict: the browser arrives back from Google as a top-level navigation, and a Strict
    // cookie would not be sent with it, so the state check would fail every time.
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: maxAgeSeconds
  };
}
