import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequest, RequestError } from '../lib/requests';

// Every case here is rejected before the pool is touched, so these run without a database. That is
// deliberate: validation that needs a database is validation that can be skipped by a caller who
// reaches the query another way.
const valid = {
  customerName: 'Петар',
  customerPhone: '070123456',
  items: [{ productId: 1, quantity: 1 }]
};

test('a request needs a name', async () => {
  await assert.rejects(() => createRequest({ ...valid, customerName: '' }), RequestError);
  await assert.rejects(() => createRequest({ ...valid, customerName: '   ' }), RequestError);
  await assert.rejects(
    () => createRequest({ ...valid, customerName: undefined as unknown as string }),
    RequestError
  );
});

test('a request needs a phone number, since that is how the shop calls the customer back', async () => {
  await assert.rejects(() => createRequest({ ...valid, customerPhone: '' }), RequestError);
  await assert.rejects(() => createRequest({ ...valid, customerPhone: '  ' }), RequestError);
});

test('an empty request is rejected', async () => {
  await assert.rejects(() => createRequest({ ...valid, items: [] }), RequestError);
  await assert.rejects(
    () => createRequest({ ...valid, items: undefined as unknown as typeof valid.items }),
    RequestError
  );
});

// A zero or negative quantity would reach the total as a zero or negative line.
test('quantities must be positive and finite', async () => {
  for (const quantity of [0, -1, -0.5, NaN, Infinity]) {
    await assert.rejects(
      () => createRequest({ ...valid, items: [{ productId: 1, quantity }] }),
      RequestError,
      `quantity ${quantity} should have been rejected`
    );
  }
});

// Posted as a string by a hand-rolled client, 'abc' must not slip through as NaN.
test('a non-numeric quantity is rejected rather than coerced', async () => {
  await assert.rejects(
    () =>
      createRequest({ ...valid, items: [{ productId: 1, quantity: 'abc' as unknown as number }] }),
    RequestError
  );
});
