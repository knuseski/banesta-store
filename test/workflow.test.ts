import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  agreedTotal,
  allowedTransitions,
  canTransition,
  isChanged,
  statusAfterReview,
  STATUSES,
  WAITING_ON,
  type ReviewedLine
} from '@/lib/workflow';

const line = (
  quantity: number,
  confirmedQuantity: number | null,
  unitPrice = 100
): ReviewedLine => ({
  quantity,
  confirmedQuantity,
  unitPrice
});

test('the shop walks a request through to collected', () => {
  assert.ok(canTransition('new', 'confirmed', 'shop'));
  assert.ok(canTransition('confirmed', 'ready', 'shop'));
  assert.ok(canTransition('ready', 'collected', 'shop'));
});

test('a final status is the end of the road', () => {
  for (const from of ['collected', 'cancelled'] as const) {
    for (const to of STATUSES) {
      assert.equal(canTransition(from, to, 'shop'), false, `${from} should not reach ${to}`);
      assert.equal(canTransition(from, to, 'customer'), false, `${from} should not reach ${to}`);
    }
  }
});

test('the customer may only answer an offer that was made to them', () => {
  assert.ok(canTransition('awaiting_customer', 'confirmed', 'customer'));
  assert.ok(canTransition('awaiting_customer', 'cancelled', 'customer'));
  // Everything else is the shop's to decide, however the request is posted.
  assert.equal(canTransition('new', 'confirmed', 'customer'), false);
  assert.equal(canTransition('confirmed', 'ready', 'customer'), false);
  assert.equal(canTransition('ready', 'collected', 'customer'), false);
  assert.equal(canTransition('new', 'ready', 'customer'), false);
});

test('a customer can withdraw while it is still open, not once it is set aside', () => {
  assert.ok(canTransition('new', 'cancelled', 'customer'));
  assert.ok(canTransition('awaiting_stock', 'cancelled', 'customer'));
  assert.equal(canTransition('ready', 'cancelled', 'customer'), false);
  assert.equal(canTransition('confirmed', 'cancelled', 'customer'), false);
});

test('a confirmed request can be re-opened rather than killed when stock vanishes', () => {
  assert.ok(canTransition('confirmed', 'awaiting_customer', 'shop'));
  assert.ok(canTransition('ready', 'awaiting_customer', 'shop'));
});

test('no status may transition to itself', () => {
  for (const s of STATUSES) {
    assert.equal(canTransition(s, s, 'shop'), false, `${s} should not reach itself`);
  }
});

test('allowedTransitions is what the admin buttons are built from', () => {
  assert.deepEqual(allowedTransitions('new', 'shop').sort(), [
    'awaiting_customer',
    'awaiting_stock',
    'cancelled',
    'confirmed'
  ]);
  assert.deepEqual(allowedTransitions('collected', 'shop'), []);
  assert.deepEqual(allowedTransitions('awaiting_customer', 'customer').sort(), [
    'cancelled',
    'confirmed'
  ]);
});

test('every status says who is holding the request', () => {
  for (const s of STATUSES) {
    assert.ok(WAITING_ON[s], `${s} has no waiting-on`);
  }
  assert.equal(WAITING_ON.awaiting_stock, 'shop');
  assert.equal(WAITING_ON.awaiting_customer, 'customer');
  assert.equal(WAITING_ON.collected, 'nobody');
});

test('an untouched review confirms the request as filed', () => {
  assert.equal(statusAfterReview([line(3, null), line(2, null)]), 'confirmed');
});

test('confirming the exact quantities asked for is not a change', () => {
  assert.equal(statusAfterReview([line(3, 3), line(2, 2)]), 'confirmed');
  assert.equal(isChanged(line(3, 3)), false);
});

test('cutting any line puts the ball back in the customer court', () => {
  assert.equal(statusAfterReview([line(3, 3), line(2, 1)]), 'awaiting_customer');
  assert.equal(statusAfterReview([line(3, 0), line(2, 2)]), 'awaiting_customer');
});

test('a review that supplies nothing at all is a refusal, not an offer', () => {
  assert.equal(statusAfterReview([line(3, 0), line(2, 0)]), 'cancelled');
  assert.equal(statusAfterReview([]), 'cancelled');
});

test('the agreed total is priced at the frozen rates, not the catalogue', () => {
  assert.equal(agreedTotal([line(3, 2, 125.84), line(1.5, null, 84.13)]), 377.88);
  assert.equal(agreedTotal([line(3, 0, 125.84)]), 0);
});

test('the agreed total rounds to the denar cent rather than carrying float noise', () => {
  assert.equal(agreedTotal([line(3, 3, 0.1), line(1, 1, 0.2)]), 0.5);
});
