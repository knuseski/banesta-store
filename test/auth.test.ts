import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  isAllowed,
  parseAllowlist,
  safeNext,
  signSession,
  verifySession,
  type Session
} from '@/lib/auth';

const SECRET = 'test-secret-not-used-anywhere-real';

function sessionExpiringIn(seconds: number): Session {
  return { email: 'staff@banesta.mk', name: 'Staff', exp: Math.floor(Date.now() / 1000) + seconds };
}

test('a signed session verifies back to what went in', async () => {
  const session = sessionExpiringIn(3600);
  const verified = await verifySession(await signSession(session, SECRET), SECRET);
  assert.deepEqual(verified, session);
});

test('an altered payload is refused', async () => {
  // The attack this is here for: take a valid cookie, swap the address for one on the allowlist.
  const token = await signSession(sessionExpiringIn(3600), SECRET);
  const [, signature] = token.split('.');
  const forged = Buffer.from(
    JSON.stringify({ ...sessionExpiringIn(3600), email: 'attacker@example.com' })
  ).toString('base64url');

  assert.equal(await verifySession(`${forged}.${signature}`, SECRET), null);
});

test('a session signed with another secret is refused', async () => {
  const token = await signSession(sessionExpiringIn(3600), 'some-other-secret');
  assert.equal(await verifySession(token, SECRET), null);
});

test('an expired session is refused', async () => {
  const token = await signSession(sessionExpiringIn(-1), SECRET);
  assert.equal(await verifySession(token, SECRET), null);
});

test('malformed cookies are refused rather than throwing', async () => {
  for (const token of [undefined, null, '', 'nodot', '.', 'a.', '.b', 'не-base64.не-base64']) {
    assert.equal(await verifySession(token, SECRET), null, `accepted ${JSON.stringify(token)}`);
  }
});

test('a payload that is valid base64 but not a session is refused', async () => {
  const payload = Buffer.from(JSON.stringify({ email: 'staff@banesta.mk' })).toString('base64url');
  // Signed properly, so only the missing exp can reject it.
  const signed = await signSession({ email: 'x', name: 'x', exp: 1 }, SECRET);
  assert.equal(await verifySession(`${payload}.${signed.split('.')[1]}`, SECRET), null);
});

test('the allowlist ignores case, spacing and empty entries', () => {
  assert.deepEqual(parseAllowlist(' Ana@Banesta.MK , ,bob@banesta.mk,'), [
    'ana@banesta.mk',
    'bob@banesta.mk'
  ]);
  assert.deepEqual(parseAllowlist(undefined), []);
  assert.deepEqual(parseAllowlist(''), []);
});

test('only addresses on the allowlist are let in', () => {
  const list = parseAllowlist('ana@banesta.mk,bob@banesta.mk');
  assert.equal(isAllowed('ana@banesta.mk', list), true);
  assert.equal(isAllowed('  ANA@banesta.MK  ', list), true);
  assert.equal(isAllowed('carol@banesta.mk', list), false);
  assert.equal(isAllowed('', list), false);
  // An address that merely contains one on the list must not pass.
  assert.equal(isAllowed('ana@banesta.mk.evil.example', list), false);
});

test('an empty allowlist lets nobody in', () => {
  assert.equal(isAllowed('ana@banesta.mk', parseAllowlist('')), false);
});

test('the post-sign-in redirect cannot leave the site', () => {
  assert.equal(safeNext('/admin/baranja'), '/admin/baranja');
  assert.equal(safeNext('/admin?page=2'), '/admin?page=2');
  // Each of these would send someone somewhere else entirely.
  assert.equal(safeNext('//evil.example'), '/');
  assert.equal(safeNext('/\\evil.example'), '/');
  assert.equal(safeNext('https://evil.example'), '/');
  assert.equal(safeNext('javascript:alert(1)'), '/');
  assert.equal(safeNext(null), '/');
  assert.equal(safeNext(undefined), '/');
  assert.equal(safeNext(''), '/');
  // A caller may choose where a refused value lands instead.
  assert.equal(safeNext('https://evil.example', '/admin'), '/admin');
});
