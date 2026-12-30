import { Pool, types } from 'pg';

// numeric and int8 arrive as strings by default, which is correct of pg (both can exceed what a JS
// number holds) and wrong for us: every id here is small and every price is a few hundred denars.
types.setTypeParser(types.builtins.NUMERIC, (v) => parseFloat(v));
types.setTypeParser(types.builtins.INT8, (v) => parseInt(v, 10));

// Next's dev server re-evaluates modules on edit, so a plain `new Pool()` leaks a pool per reload
// until Postgres refuses connections. Hang it off globalThis so HMR reuses the same one.
const globalForDb = globalThis as unknown as { pool?: Pool };

// Managed Postgres speaks TLS with a certificate signed by the provider's own CA, which Node does
// not trust, so a verifying connection fails with "self-signed certificate in certificate chain".
// pg also reads sslmode out of the connection string and applies its own policy, which overrides
// anything passed alongside it, so the parameter is taken out of the string and answered here
// instead: encrypted, unverified. Verifying properly means shipping the provider's CA and setting
// ssl.ca from it, and nothing below stands in the way of that once we have the file.
function connection(): { connectionString?: string; ssl?: { rejectUnauthorized: boolean } } {
  const raw = process.env.DATABASE_URL;
  if (!raw) {
    // Without it pg quietly falls back to localhost, and every page then fails with
    // ECONNREFUSED 127.0.0.1:5432, which says nothing about the real cause. Say it plainly, once,
    // so the log names the missing variable instead of the symptom.
    console.error(
      'DATABASE_URL is not set, so the app has no database. On Vercel it has to be set for each environment separately, Preview included.'
    );
    return {};
  }
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return { connectionString: raw };
  }
  const sslmode = url.searchParams.get('sslmode');
  if (!sslmode || sslmode === 'disable') return { connectionString: raw };
  url.searchParams.delete('sslmode');
  return { connectionString: url.toString(), ssl: { rejectUnauthorized: false } };
}

export const pool =
  globalForDb.pool ??
  new Pool({
    ...connection(),
    max: 10,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 10_000
  });

if (process.env.NODE_ENV !== 'production') globalForDb.pool = pool;

export async function query<T>(text: string, params: unknown[] = []): Promise<T[]> {
  const res = await pool.query(text, params);
  return res.rows as T[];
}

export async function queryOne<T>(text: string, params: unknown[] = []): Promise<T | null> {
  const rows = await query<T>(text, params);
  return rows[0] ?? null;
}
