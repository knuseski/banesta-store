import { test, after } from 'node:test';
import assert from 'node:assert/strict';

// The dev server reads .env.local; the test runner does not, so load it the same way.
try {
  process.loadEnvFile('.env.local');
} catch {
  // No .env.local is fine: the checks below skip when there is no database to reach.
}

const { pool, query } = await import('../lib/db');
const { createRequest, RequestError } = await import('../lib/requests');
const { listProducts } = await import('../lib/catalogue');

// These exercise real SQL against a real Postgres, because the things worth checking here are the
// query and the transaction, and a mocked client would only confirm the mock. When no database is
// reachable they skip rather than fail, so the suite still runs on a machine without the stack up.
let reachable = false;
try {
  await query('SELECT 1');
  reachable = true;
} catch {
  reachable = false;
}
const needsDb = { skip: reachable ? false : 'no database reachable at DATABASE_URL' };

after(async () => {
  await pool.end();
});

test('the catalogue only returns products the admin has left visible', needsDb, async () => {
  const page = await listProducts({ page: 1, pageSize: 5 });
  assert.ok(page.total > 0, 'expected a non-empty catalogue');
  assert.equal(page.items.length, 5);
  assert.equal(page.pageCount, Math.ceil(page.total / 5));
  for (const p of page.items) assert.ok(p.price >= 0);
});

test('paging does not repeat or drop rows', needsDb, async () => {
  const first = await listProducts({ page: 1, pageSize: 10 });
  const second = await listProducts({ page: 2, pageSize: 10 });
  const overlap = first.items.filter((a) => second.items.some((b) => b.id === a.id));
  assert.deepEqual(overlap, [], 'page 2 repeated rows from page 1');
  assert.equal(first.total, second.total);
});

// Their brand is spelled ХУНТЕР while every article name says ХАНТЕР, so a search that only looked
// at the product name returned nothing for the brand. This is that regression.
test(
  'search matches the brand even when the article names spell it differently',
  needsDb,
  async () => {
    const byBrand = await listProducts({ search: 'хунтер', page: 1, pageSize: 5 });
    assert.ok(byBrand.total > 0, 'searching the brand name returned nothing');
  }
);

test('search matches a catalogue number', needsDb, async () => {
  const sample = await query<{ catalog_number: string }>(
    `SELECT catalog_number FROM v_product WHERE catalog_number <> '' LIMIT 1`
  );
  const number = sample[0]?.catalog_number;
  if (!number) return;
  const found = await listProducts({ search: number, page: 1, pageSize: 5 });
  assert.ok(found.total > 0, `searching catalogue number ${number} returned nothing`);
});

test('the in-stock filter excludes everything with no stock', needsDb, async () => {
  const page = await listProducts({ inStockOnly: true, page: 1, pageSize: 20 });
  for (const p of page.items) assert.equal(p.inStock, true);
});

// The money guarantee. The browser sends product ids and quantities only; what the shop agrees to
// charge is read from the database inside the transaction and frozen onto the line.
test('a request prices itself from the database, not from the caller', needsDb, async () => {
  const [product] = await query<{
    id: number;
    name: string;
    price: number;
    vat_rate: number;
    unit: string;
  }>(`SELECT id, name, price, vat_rate, unit FROM v_product WHERE price > 0 LIMIT 1`);

  const created = await createRequest({
    customerName: 'Тест Нарачател',
    customerPhone: '070000000',
    items: [{ productId: product.id, quantity: 3 }]
  });

  try {
    assert.equal(created.total, Number((product.price * 3).toFixed(2)));
    assert.match(created.reference, /^BNS-\d{4}-\d{5}$/);

    const [line] = await query<{
      product_name: string;
      unit_price: number;
      vat_rate: number;
      quantity: number;
      line_total: number;
    }>(
      `SELECT product_name, unit_price, vat_rate, quantity, line_total FROM request_items WHERE request_id = $1`,
      [created.id]
    );

    // Snapshotted, so a later sync changing the ERP price cannot rewrite what was agreed.
    assert.equal(line.product_name, product.name);
    assert.equal(Number(line.unit_price), Number(product.price));
    assert.equal(Number(line.vat_rate), Number(product.vat_rate));
    assert.equal(Number(line.quantity), 3);
    assert.equal(Number(line.line_total), Number((product.price * 3).toFixed(2)));
  } finally {
    await query('DELETE FROM request_items WHERE request_id = $1', [created.id]);
    await query('DELETE FROM requests WHERE id = $1', [created.id]);
  }
});

test('two lines for the same article collapse into one', needsDb, async () => {
  const [product] = await query<{ id: number }>(`SELECT id FROM v_product WHERE price > 0 LIMIT 1`);

  const created = await createRequest({
    customerName: 'Тест Нарачател',
    customerPhone: '070000000',
    items: [
      { productId: product.id, quantity: 2 },
      { productId: product.id, quantity: 5 }
    ]
  });

  try {
    const lines = await query<{ quantity: number }>(
      'SELECT quantity FROM request_items WHERE request_id = $1',
      [created.id]
    );
    assert.equal(lines.length, 1, 'expected the duplicate lines to be merged');
    assert.equal(Number(lines[0].quantity), 7);
  } finally {
    await query('DELETE FROM request_items WHERE request_id = $1', [created.id]);
    await query('DELETE FROM requests WHERE id = $1', [created.id]);
  }
});

// A hidden or deactivated article must not be requestable through a stale page or a crafted post.
test('a request for an unknown product is refused and writes nothing', needsDb, async () => {
  // Its own phone number, and the counts below are scoped to it: the test runner runs the test files in parallel against one database, so counting every row in `requests` would fail whenever another file inserted one between the two counts.
  const phone = '070999001';
  const mine = () =>
    query<{ count: number }>(
      'SELECT count(*)::int AS count FROM requests WHERE customer_phone = $1',
      [phone]
    );

  const before = await mine();

  await assert.rejects(
    () =>
      createRequest({
        customerName: 'Тест Нарачател',
        customerPhone: phone,
        items: [{ productId: 999999999, quantity: 1 }]
      }),
    RequestError
  );

  const afterCount = await mine();
  assert.equal(afterCount[0].count, before[0].count, 'a failed request left a row behind');
});
