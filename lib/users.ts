import { pool } from './db';
import { adminEmails, isAllowed } from './auth';

export type Role = 'user' | 'admin';
export type UserStatus = 'active' | 'blocked';

export type User = {
  id: number;
  email: string;
  name: string | null;
  pictureUrl: string | null;
  role: Role;
  status: UserStatus;
  createdAt: string;
  lastLoginAt: string | null;
};

export type UserWithCounts = User & { requestCount: number };

export class UserError extends Error {}

type Row = {
  id: string | number;
  email: string;
  name: string | null;
  picture_url: string | null;
  role: Role;
  status: UserStatus;
  created_at: Date;
  last_login_at: Date | null;
};

function toUser(row: Row): User {
  return {
    id: Number(row.id),
    email: row.email,
    name: row.name,
    pictureUrl: row.picture_url,
    role: row.role,
    status: row.status,
    createdAt: row.created_at.toISOString(),
    lastLoginAt: row.last_login_at ? row.last_login_at.toISOString() : null
  };
}

const COLUMNS = 'id, email, name, picture_url, role, status, created_at, last_login_at';

/**
 * Record the sign-in: create the account on first visit, refresh the profile after that.
 *
 * ADMIN_EMAILS is a bootstrap, not the authorisation model. An address on it is promoted to admin
 * the first time it signs in, which is how the very first admin exists at all; from then on the
 * users page is what decides. Demoting someone in the panel therefore sticks even if their address
 * is still listed, since the promotion only ever lifts an account that is still a plain user.
 */
export async function upsertUserOnLogin(input: {
  email: string;
  name?: string | null;
  pictureUrl?: string | null;
  googleSub?: string | null;
}): Promise<User> {
  const email = input.email.trim().toLowerCase();
  if (!email) throw new UserError('email is required');

  const { rows } = await pool.query<Row>(
    `INSERT INTO users (email, name, picture_url, google_sub, last_login_at)
          VALUES ($1, $2, $3, $4, now())
     ON CONFLICT (email) DO UPDATE
            SET name          = COALESCE(EXCLUDED.name, users.name),
                picture_url   = COALESCE(EXCLUDED.picture_url, users.picture_url),
                google_sub    = COALESCE(EXCLUDED.google_sub, users.google_sub),
                last_login_at = now()
      RETURNING ${COLUMNS}`,
    [email, input.name?.trim() || null, input.pictureUrl || null, input.googleSub || null]
  );

  const user = toUser(rows[0]);
  if (user.role === 'user' && isAllowed(user.email, adminEmails())) {
    return setUserRole(user.id, 'admin');
  }
  return user;
}

export async function getUserByEmail(email: string): Promise<User | null> {
  const { rows } = await pool.query<Row>(`SELECT ${COLUMNS} FROM users WHERE email = $1`, [
    email.trim().toLowerCase()
  ]);
  return rows[0] ? toUser(rows[0]) : null;
}

export async function listUsers(): Promise<UserWithCounts[]> {
  const { rows } = await pool.query<Row & { request_count: string }>(
    `SELECT u.id, u.email, u.name, u.picture_url, u.role, u.status, u.created_at, u.last_login_at,
            count(r.id) AS request_count
       FROM users u
       LEFT JOIN requests r ON r.user_id = u.id
      GROUP BY u.id
      ORDER BY u.role DESC, u.created_at DESC`
  );
  return rows.map((row) => ({ ...toUser(row), requestCount: Number(row.request_count) }));
}

/**
 * How many accounts can still reach the admin. Used to refuse the change that would leave none:
 * with no admin left nobody can promote anyone, and the only way back in is a database client.
 */
async function activeAdminCount(excludingId?: number): Promise<number> {
  const { rows } = await pool.query<{ count: string }>(
    `SELECT count(*) FROM users WHERE role = 'admin' AND status = 'active' AND id <> $1`,
    [excludingId ?? -1]
  );
  return Number(rows[0].count);
}

export async function setUserRole(id: number, role: Role): Promise<User> {
  if (role !== 'admin' && (await activeAdminCount(id)) === 0) {
    throw new UserError('this is the last admin: promote someone else first');
  }
  const { rows } = await pool.query<Row>(
    `UPDATE users SET role = $2 WHERE id = $1 RETURNING ${COLUMNS}`,
    [id, role]
  );
  if (!rows[0]) throw new UserError('no such user');
  return toUser(rows[0]);
}

export async function setUserStatus(id: number, status: UserStatus): Promise<User> {
  if (status !== 'active') {
    const { rows: target } = await pool.query<{ role: Role }>(
      `SELECT role FROM users WHERE id = $1`,
      [id]
    );
    if (target[0]?.role === 'admin' && (await activeAdminCount(id)) === 0) {
      throw new UserError('this is the last admin: promote someone else first');
    }
  }
  const { rows } = await pool.query<Row>(
    `UPDATE users SET status = $2 WHERE id = $1 RETURNING ${COLUMNS}`,
    [id, status]
  );
  if (!rows[0]) throw new UserError('no such user');
  return toUser(rows[0]);
}

/** Where a new request should be announced: every admin who can still sign in. */
export async function listAdminEmails(): Promise<string[]> {
  const { rows } = await pool.query<{ email: string }>(
    `SELECT email FROM users WHERE role = 'admin' AND status = 'active' ORDER BY email`
  );
  return rows.map((r) => r.email);
}
