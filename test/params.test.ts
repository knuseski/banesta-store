import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseId } from '@/lib/params';

test('accepts a plain positive integer', () => {
  assert.equal(parseId('1'), 1);
  assert.equal(parseId('2731'), 2731);
});

test('rejects what is not an id', () => {
  for (const bad of ['', 'abc', '0', '-1', '1.5', ' 1', '1 ', '+1', '01', 'NaN', 'Infinity']) {
    assert.equal(parseId(bad), null, `expected ${JSON.stringify(bad)} to be rejected`);
  }
});

// The reason this helper exists: Number() takes both of these happily and Postgres does not.
test('rejects exponent notation and anything past a safe integer', () => {
  assert.equal(parseId('1e99'), null);
  assert.equal(parseId('99999999999999999999'), null);
});
