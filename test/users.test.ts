import { test, after } from 'node:test';
import assert from 'node:assert/strict';

try {
  process.loadEnvFile('.env.local');
} catch {
  // No .env.local is fine: the checks below skip when there is no database to reach.
}

const { pool, query } = await import('../lib/db');
const { upsertUserOnLogin, getUserByEmail, setUserRole, setUserStatus, listUsers, UserError } =
  await import('../lib/users');

let reachable = false;
try {
  await query('SELECT 1');
  reachable = true;
} catch {
  reachable = false;
}
const needsDb = { skip: reachable ? false : 'no database reachable at DATABASE_URL' };

// Every address used here is under .test, which can never be a real domain, so these rows cannot
// collide with a genuine account.
const SUFFIX = `${Date.now()}.test`;
const made: number[] = [];

// Admins this file blocks on purpose and must put back. Real accounts can be among them, so the
// restore runs in a finally and again in after(). If a hard kill ever did leave one blocked:
//   UPDATE users SET status = 'active' WHERE role = 'admin';
const parked: number[] = [];

async function unpark() {
  if (parked.length) {
    await query(`UPDATE users SET status = 'active' WHERE id = ANY($1::bigint[])`, [parked]);
    parked.length = 0;
  }
}

async function signIn(local: string, name = 'Test Person') {
  const user = await upsertUserOnLogin({ email: `${local}@${SUFFIX}`, name });
  if (!made.includes(user.id)) made.push(user.id);
  return user;
}

after(async () => {
  if (reachable) await unpark();
  if (reachable && made.length) {
    await query(`DELETE FROM users WHERE id = ANY($1::bigint[])`, [made]);
  }
  await pool.end();
});

test('signing in creates an account with the plain user role', needsDb, async () => {
  const user = await signIn('newcomer');
  assert.equal(user.role, 'user');
  assert.equal(user.status, 'active');
  assert.ok(user.lastLoginAt, 'the sign-in should be stamped');
});

test('signing in again updates rather than duplicates', needsDb, async () => {
  const first = await signIn('returning', 'Old Name');
  const second = await upsertUserOnLogin({
    email: `RETURNING@${SUFFIX}`.toUpperCase(),
    name: 'New Name'
  });
  assert.equal(second.id, first.id, 'the address should match regardless of case');
  assert.equal(second.name, 'New Name');
});

test('the address is stored lowercased', needsDb, async () => {
  const user = await upsertUserOnLogin({ email: `  MiXeD@${SUFFIX}  `, name: 'Mixed' });
  made.push(user.id);
  assert.equal(user.email, `mixed@${SUFFIX}`);
  assert.ok(await getUserByEmail(`MIXED@${SUFFIX}`), 'lookup should ignore case too');
});

test('a role change takes effect and shows in the list', needsDb, async () => {
  const user = await signIn('promoted');
  // A second admin, so the guard below is not what refuses this one.
  const other = await signIn('other-admin');
  await setUserRole(other.id, 'admin');

  const promoted = await setUserRole(user.id, 'admin');
  assert.equal(promoted.role, 'admin');

  const listed = (await listUsers()).find((u) => u.id === user.id);
  assert.equal(listed?.role, 'admin');
  assert.equal(listed?.requestCount, 0);

  const demoted = await setUserRole(user.id, 'user');
  assert.equal(demoted.role, 'user');
});

test('blocking and unblocking an account works', needsDb, async () => {
  const user = await signIn('blockable');
  assert.equal((await setUserStatus(user.id, 'blocked')).status, 'blocked');
  assert.equal((await setUserStatus(user.id, 'active')).status, 'active');
});

test('a blocked account cannot be let back in by signing in again', needsDb, async () => {
  const user = await signIn('persistently-blocked');
  await setUserStatus(user.id, 'blocked');
  const again = await upsertUserOnLogin({ email: user.email, name: 'Trying Again' });
  assert.equal(again.status, 'blocked', 'signing in must not clear a block');
});

test('the last admin cannot be demoted or blocked', needsDb, async () => {
  const only = await signIn('sole-admin');
  await setUserRole(only.id, 'admin');

  // Leave ours as the only active admin. Blocking each of the others is allowed while ours is
  // still active, which is the guard working rather than a hole in it.
  const others = (await listUsers()).filter(
    (u) => u.role === 'admin' && u.status === 'active' && u.id !== only.id
  );
  try {
    for (const admin of others) {
      parked.push(admin.id);
      await setUserStatus(admin.id, 'blocked');
    }

    await assert.rejects(() => setUserRole(only.id, 'user'), UserError);
    await assert.rejects(() => setUserStatus(only.id, 'blocked'), UserError);
  } finally {
    await unpark();
  }

  // With the others back, ours is no longer the last one and may be demoted.
  assert.equal((await setUserRole(only.id, 'user')).role, 'user');
});
