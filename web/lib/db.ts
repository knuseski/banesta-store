import { Pool, types } from 'pg'

// numeric and int8 arrive as strings by default, which is correct of pg (both can exceed what a JS
// number holds) and wrong for us: every id here is small and every price is a few hundred denars.
types.setTypeParser(types.builtins.NUMERIC, (v) => parseFloat(v))
types.setTypeParser(types.builtins.INT8, (v) => parseInt(v, 10))

// Next's dev server re-evaluates modules on edit, so a plain `new Pool()` leaks a pool per reload
// until Postgres refuses connections. Hang it off globalThis so HMR reuses the same one.
const globalForDb = globalThis as unknown as { pool?: Pool }

export const pool =
    globalForDb.pool ??
    new Pool({
        connectionString: process.env.DATABASE_URL,
        // Managed Postgres speaks TLS with a certificate this app has no copy of. Verifying it
        // properly means shipping DO's CA; until then, encrypted without verification.
        ssl: process.env.DATABASE_URL?.includes('sslmode=require')
            ? { rejectUnauthorized: false }
            : undefined,
        max: 10,
        idleTimeoutMillis: 30_000,
        connectionTimeoutMillis: 10_000,
    })

if (process.env.NODE_ENV !== 'production') globalForDb.pool = pool

export async function query<T>(text: string, params: unknown[] = []): Promise<T[]> {
    const res = await pool.query(text, params)
    return res.rows as T[]
}

export async function queryOne<T>(text: string, params: unknown[] = []): Promise<T | null> {
    const rows = await query<T>(text, params)
    return rows[0] ?? null
}
