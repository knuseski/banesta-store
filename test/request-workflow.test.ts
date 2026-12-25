import { test, after } from 'node:test';
import assert from 'node:assert/strict';

try {
  process.loadEnvFile('.env.local');
} catch {
  // No .env.local is fine: the checks below skip when there is no database to reach.
}

const { pool, query } = await import('../lib/db');
const { reviewLines, changeStatus, addComment, getEvents, WorkflowError } =
  await import('../lib/request-workflow');

let reachable = false;
try {
  await query('SELECT 1');
  reachable = true;
} catch {
  reachable = false;
}
const needsDb = { skip: reachable ? false : 'no database reachable at DATABASE_URL' };

// Everything this file creates is torn down in after(). Requests cascade to their items and
// events, so removing the request row is enough.
const madeRequests: number[] = [];
const madeUsers: number[] = [];

async function seed(quantities: number[]): Promise<{ requestId: number; itemIds: number[] }> {
  const stamp = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const [{ id: userId }] = await query<{ id: number }>(
    `INSERT INTO users (email, name) VALUES ($1, 'Workflow test') RETURNING id`,
    [`wf-${stamp}@verify.test`]
  );
  madeUsers.push(userId);

  const total = quantities.reduce((sum, q) => sum + q * 100, 0);
  const [{ id: requestId }] = await query<{ id: number }>(
    `INSERT INTO requests (reference, customer_name, customer_phone, total, user_id)
     VALUES ($1, 'Workflow test', '070000000', $2, $3) RETURNING id`,
    [`WF-${stamp}`, total, userId]
  );
  madeRequests.push(requestId);

  const itemIds: number[] = [];
  for (const quantity of quantities) {
    const [{ id }] = await query<{ id: number }>(
      `INSERT INTO request_items (request_id, product_id, product_name, unit_price, quantity, line_total)
       SELECT $1, id, name, 100, $2, $3 FROM products LIMIT 1 RETURNING id`,
      [requestId, quantity, quantity * 100]
    );
    itemIds.push(id);
  }
  return { requestId, itemIds };
}

const statusOf = async (id: number) =>
  (await query<{ status: string }>('SELECT status FROM requests WHERE id = $1', [id]))[0].status;

after(async () => {
  if (madeRequests.length)
    await query('DELETE FROM requests WHERE id = ANY($1::bigint[])', [madeRequests]);
  if (madeUsers.length) await query('DELETE FROM users WHERE id = ANY($1::bigint[])', [madeUsers]);
  await pool.end();
});

test('confirming every line in full agrees the request', needsDb, async () => {
  const { requestId, itemIds } = await seed([3, 2]);
  const [{ id: admin }] = await query<{ id: number }>(
    `INSERT INTO users (email, role) VALUES ($1, 'admin') RETURNING id`,
    [`wf-admin-${Date.now()}@verify.test`]
  );
  madeUsers.push(admin);

  const result = await reviewLines({
    requestId,
    actorId: admin,
    lines: [
      { itemId: itemIds[0], confirmedQuantity: 3 },
      { itemId: itemIds[1], confirmedQuantity: 2 }
    ]
  });
  assert.equal(result.status, 'confirmed');
  assert.equal(result.agreedTotal, 500);
  assert.equal(await statusOf(requestId), 'confirmed');
});

test('cutting a line sends it to the customer and lowers the agreed total', needsDb, async () => {
  const { requestId, itemIds } = await seed([3, 2]);
  const result = await reviewLines({
    requestId,
    actorId: null as unknown as number,
    lines: [
      { itemId: itemIds[0], confirmedQuantity: 1, note: 'имаме само едно' },
      { itemId: itemIds[1], confirmedQuantity: 2 }
    ]
  });
  assert.equal(result.status, 'awaiting_customer');
  assert.equal(result.agreedTotal, 300);

  const [row] = await query<{ total: number; agreed_total: number }>(
    'SELECT total, agreed_total FROM requests WHERE id = $1',
    [requestId]
  );
  // What was asked for is kept, so both numbers can be shown side by side.
  assert.equal(Number(row.total), 500);
  assert.equal(Number(row.agreed_total), 300);
});

test(
  'a review that supplies nothing cancels rather than offering an empty order',
  needsDb,
  async () => {
    const { requestId, itemIds } = await seed([3]);
    const result = await reviewLines({
      requestId,
      actorId: null as unknown as number,
      lines: [{ itemId: itemIds[0], confirmedQuantity: 0 }]
    });
    assert.equal(result.status, 'cancelled');
    assert.equal(result.agreedTotal, 0);
  }
);

test('the shop cannot promise more than was asked for', needsDb, async () => {
  const { requestId, itemIds } = await seed([2]);
  await assert.rejects(
    () =>
      reviewLines({
        requestId,
        actorId: null as unknown as number,
        lines: [{ itemId: itemIds[0], confirmedQuantity: 5 }]
      }),
    WorkflowError
  );
  // The rollback has to leave the line untouched, not half-written.
  const [item] = await query<{ confirmed_quantity: number | null }>(
    'SELECT confirmed_quantity FROM request_items WHERE id = $1',
    [itemIds[0]]
  );
  assert.equal(item.confirmed_quantity, null);
  assert.equal(await statusOf(requestId), 'new');
});

test('a line from another request is refused', needsDb, async () => {
  const a = await seed([1]);
  const b = await seed([1]);
  await assert.rejects(
    () =>
      reviewLines({
        requestId: a.requestId,
        actorId: null as unknown as number,
        lines: [{ itemId: b.itemIds[0], confirmedQuantity: 1 }]
      }),
    WorkflowError
  );
});

test('the customer accepts the reduced order', needsDb, async () => {
  const { requestId, itemIds } = await seed([3]);
  const [{ user_id: owner }] = await query<{ user_id: number }>(
    'SELECT user_id FROM requests WHERE id = $1',
    [requestId]
  );
  await reviewLines({
    requestId,
    actorId: null as unknown as number,
    lines: [{ itemId: itemIds[0], confirmedQuantity: 1 }]
  });
  const status = await changeStatus({
    requestId,
    actorId: owner,
    actor: 'customer',
    to: 'confirmed'
  });
  assert.equal(status, 'confirmed');
});

test('a customer cannot answer for somebody else', needsDb, async () => {
  const mine = await seed([1]);
  const theirs = await seed([1]);
  const [{ user_id: intruder }] = await query<{ user_id: number }>(
    'SELECT user_id FROM requests WHERE id = $1',
    [mine.requestId]
  );
  await reviewLines({
    requestId: theirs.requestId,
    actorId: null as unknown as number,
    lines: [{ itemId: theirs.itemIds[0], confirmedQuantity: 0.5 }]
  });
  await assert.rejects(
    () =>
      changeStatus({
        requestId: theirs.requestId,
        actorId: intruder,
        actor: 'customer',
        to: 'confirmed'
      }),
    WorkflowError
  );
  assert.equal(await statusOf(theirs.requestId), 'awaiting_customer');
});

test('a customer cannot jump the shop queue', needsDb, async () => {
  const { requestId } = await seed([1]);
  const [{ user_id: owner }] = await query<{ user_id: number }>(
    'SELECT user_id FROM requests WHERE id = $1',
    [requestId]
  );
  // 'new' is the shop's to act on, and 'ready' is never the customer's to declare.
  await assert.rejects(
    () => changeStatus({ requestId, actorId: owner, actor: 'customer', to: 'ready' }),
    WorkflowError
  );
  assert.equal(await statusOf(requestId), 'new');
});

test('awaiting_stock carries a date, and loses it on the way out', needsDb, async () => {
  const { requestId } = await seed([1]);
  await changeStatus({
    requestId,
    actorId: null as unknown as number,
    actor: 'shop',
    to: 'awaiting_stock',
    expectedAt: '2027-01-15',
    note: 'стигнува следната недела'
  });
  const [parked] = await query<{ expected_at: string | null }>(
    'SELECT expected_at FROM requests WHERE id = $1',
    [requestId]
  );
  assert.ok(parked.expected_at, 'expected_at should be set');

  await changeStatus({
    requestId,
    actorId: null as unknown as number,
    actor: 'shop',
    to: 'confirmed'
  });
  const [moved] = await query<{ expected_at: string | null }>(
    'SELECT expected_at FROM requests WHERE id = $1',
    [requestId]
  );
  assert.equal(moved.expected_at, null);
});

test('a collected request is finished', needsDb, async () => {
  const { requestId } = await seed([1]);
  for (const to of ['confirmed', 'ready', 'collected'] as const) {
    await changeStatus({ requestId, actorId: null as unknown as number, actor: 'shop', to });
  }
  await assert.rejects(
    () =>
      changeStatus({
        requestId,
        actorId: null as unknown as number,
        actor: 'shop',
        to: 'cancelled'
      }),
    WorkflowError
  );
  await assert.rejects(
    () => reviewLines({ requestId, actorId: null as unknown as number, lines: [] }),
    WorkflowError
  );
});

test('every change leaves a trace, and internal notes stay with the shop', needsDb, async () => {
  const { requestId, itemIds } = await seed([2]);
  await reviewLines({
    requestId,
    actorId: null as unknown as number,
    lines: [{ itemId: itemIds[0], confirmedQuantity: 1 }],
    note: 'имаме само едно'
  });
  await addComment(requestId, null as unknown as number, 'не одговара на телефон', true);

  const forShop = await getEvents(requestId, true);
  const forCustomer = await getEvents(requestId, false);
  assert.equal(forShop.length, 2);
  assert.equal(forCustomer.length, 1);
  assert.equal(forCustomer[0].note, 'имаме само едно');
  assert.equal(forCustomer[0].toStatus, 'awaiting_customer');
  assert.equal(forCustomer[0].fromStatus, 'new');
});

test('an empty comment is refused', needsDb, async () => {
  const { requestId } = await seed([1]);
  await assert.rejects(
    () => addComment(requestId, null as unknown as number, '   ', false),
    WorkflowError
  );
});
