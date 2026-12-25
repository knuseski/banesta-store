import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatDen, formatQty } from '../lib/format';

// Macedonian convention: '.' groups thousands and ',' separates decimals, the opposite of English.
// Getting these two the wrong way round turns 1.234,50 into 1,234.50 and misreads by a factor of
// a thousand at a glance, so they are worth pinning down.
test('formatDen groups thousands with a dot and separates decimals with a comma', () => {
  assert.equal(formatDen(1234.5), '1.234,50');
  assert.equal(formatDen(999), '999,00');
  assert.equal(formatDen(1000), '1.000,00');
  assert.equal(formatDen(1234567.89), '1.234.567,89');
});

test('formatDen always shows two decimals', () => {
  assert.equal(formatDen(0), '0,00');
  assert.equal(formatDen(5), '5,00');
  assert.equal(formatDen(0.5), '0,50');
});

// Rounds rather than truncates. Exact halves are left unasserted on purpose: 125.835 is not
// representable in binary and lands just under, so toFixed gives 125,83. That never bites here
// because prices arrive from numeric(18,2) and already have two decimals; it would matter if a
// computed value were ever formatted straight to the customer.
test('formatDen rounds to the nearest denar cent rather than truncating', () => {
  assert.equal(formatDen(125.836), '125,84');
  assert.equal(formatDen(125.834), '125,83');
  assert.equal(formatDen(0.999), '1,00');
});

// The minus belongs in front of the grouped digits, not swallowed by Math.abs.
test('formatDen keeps the sign on negative values', () => {
  assert.equal(formatDen(-1234.5), '-1.234,50');
  assert.equal(formatDen(-0.01), '-0,01');
});

test('formatQty shows whole units without decimals', () => {
  assert.equal(formatQty(3, 'ком'), '3 ком');
  assert.equal(formatQty(0, 'ком'), '0 ком');
});

// Pipe and cable are sold by the metre and genuinely come in fractions.
test('formatQty shows fractional quantities to two decimals', () => {
  assert.equal(formatQty(2.5, 'м'), '2,50 м');
  assert.equal(formatQty(0.75, 'кг'), '0,75 кг');
});

// Their ERP leaves ED_MERA empty on some articles, so the unit is nullable all the way through.
test('formatQty omits the unit when the ERP has none', () => {
  assert.equal(formatQty(3, null), '3');
  assert.equal(formatQty(2.5, null), '2,50');
});
