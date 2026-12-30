import { pool, query, queryOne } from './db';
import type { CreatedRequest, RequestInput } from './types';
import type { NotifiableRequest } from './types-mail';
export type { NotifiableRequest };

export class RequestError extends Error {}

// Bounds, so that neither a typo nor a script can file a request for ten million sprinklers. Both
// are far above anything Banesta sells in one go; they exist to make the absurd impossible.
export const MAX_LINES = 100;
export const MAX_QUANTITY = 10_000;

// Sign-in is required to make a request, so the account is the thing worth limiting. This is not a
// defence against a determined attacker with many Google accounts; it is a ceiling on what one
// account can do, which is what stops a loop in somebody's script filling the admin panel.
export const MAX_REQUESTS_PER_HOUR = 10;

// A request is not an order and takes no payment: the customer collects and pays in the shop. What
// it does do is fix the agreed price, so every line snapshots name, unit, price and VAT at the time
// it was made. A later sync changing the ERP price must not silently change what was agreed.
export async function createRequest(input: RequestInput): Promise<CreatedRequest> {
  const name = input.customerName?.trim();
  const phone = input.customerPhone?.trim();
  if (!name) throw new RequestError('customerName is required');
  if (!phone) throw new RequestError('customerPhone is required');
  if (!input.items?.length) throw new RequestError('a request needs at least one item');
  if (input.items.length > MAX_LINES)
    throw new RequestError(`a request cannot have more than ${MAX_LINES} lines`);

  // Collapse duplicate lines for the same article rather than inserting two rows for it.
  const quantities = new Map<number, number>();
  for (const item of input.items) {
    const qty = Number(item.quantity);
    if (!Number.isFinite(qty) || qty <= 0)
      throw new RequestError(`invalid quantity for product ${item.productId}`);
    if (qty > MAX_QUANTITY)
      throw new RequestError(`quantity for product ${item.productId} is above ${MAX_QUANTITY}`);
    quantities.set(item.productId, (quantities.get(item.productId) ?? 0) + qty);
  }
  const productIds = [...quantities.keys()];

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    if (input.userId) {
      const { rows: recent } = await client.query<{ count: string }>(
        `SELECT count(*) FROM requests WHERE user_id = $1 AND created_at > now() - interval '1 hour'`,
        [input.userId]
      );
      if (Number(recent[0].count) >= MAX_REQUESTS_PER_HOUR) {
        throw new RequestError('Премногу барања во краток период. Обидете се подоцна.');
      }
    }

    // Prices come from the database, never from the browser. A client that posts its own price
    // would otherwise set what the shop agrees to charge.
    const { rows: products } = await client.query(
      `SELECT id, name, unit, price, vat_rate FROM v_product WHERE id = ANY($1::bigint[])`,
      [productIds]
    );
    if (products.length !== productIds.length) {
      const found = new Set(products.map((p) => p.id));
      const missing = productIds.filter((id) => !found.has(id));
      throw new RequestError(`these products are not available: ${missing.join(', ')}`);
    }

    let total = 0;
    for (const p of products) total += Number(p.price) * (quantities.get(p.id) ?? 0);

    const { rows: created } = await client.query(
      `INSERT INTO requests (reference, customer_name, customer_phone, customer_email, note, total, user_id)
             VALUES ('BNS-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('request_reference_seq')::text, 5, '0'),
                     $1, $2, $3, $4, $5, $6)
             RETURNING id, reference, total`,
      [
        name,
        phone,
        input.customerEmail?.trim() || null,
        input.note?.trim() || null,
        total.toFixed(2),
        input.userId ?? null
      ]
    );
    const request = created[0];

    for (const p of products) {
      const qty = quantities.get(p.id) ?? 0;
      await client.query(
        `INSERT INTO request_items
                     (request_id, product_id, product_name, unit, unit_price, vat_rate, quantity, line_total)
                 VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [
          request.id,
          p.id,
          p.name,
          p.unit,
          p.price,
          p.vat_rate,
          qty,
          (Number(p.price) * qty).toFixed(2)
        ]
      );
    }

    await client.query('COMMIT');
    return { id: request.id, reference: request.reference, total: Number(request.total) };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

export type MyRequest = {
  id: number;
  reference: string;
  status: string;
  total: number;
  agreedTotal: number | null;
  createdAt: string;
  itemCount: number;
  items: string;
};

export type MyRequestItem = {
  id: number;
  productId: number;
  productName: string;
  unit: string | null;
  unitPrice: number;
  quantity: number;
  confirmedQuantity: number | null;
  quantityNote: string | null;
};

export type MyRequestDetail = Omit<MyRequest, 'items'> & {
  note: string | null;
  expectedAt: string | null;
  items: MyRequestItem[];
};

/** What one customer may see: their own requests, never anybody else's. */
export async function getRequestsForUser(userId: number): Promise<MyRequest[]> {
  return query<MyRequest>(
    `SELECT r.id, r.reference, r.status, r.total, r.agreed_total AS "agreedTotal",
            to_char(r.created_at, 'DD.MM.YYYY HH24:MI') AS "createdAt",
            count(i.id) AS "itemCount",
            string_agg(i.product_name, ', ' ORDER BY i.id) AS items
       FROM requests r
       LEFT JOIN request_items i ON i.request_id = r.id
      WHERE r.user_id = $1
      GROUP BY r.id
      ORDER BY r.created_at DESC
      LIMIT 100`,
    [userId]
  );
}

/**
 * One of the customer's own requests, with the lines as the shop answered them.
 *
 * Scoped by user id in the query rather than checked afterwards, so there is no path where the
 * wrong person's request is fetched and then filtered out of the page.
 */
export async function getRequestForUser(
  requestId: number,
  userId: number
): Promise<MyRequestDetail | null> {
  const head = await queryOne<Omit<MyRequestDetail, 'items'>>(
    `SELECT r.id, r.reference, r.status, r.total, r.agreed_total AS "agreedTotal", r.note,
            to_char(r.created_at, 'DD.MM.YYYY HH24:MI') AS "createdAt",
            to_char(r.expected_at, 'DD.MM.YYYY') AS "expectedAt",
            (SELECT count(*) FROM request_items i WHERE i.request_id = r.id) AS "itemCount"
       FROM requests r
      WHERE r.id = $1 AND r.user_id = $2`,
    [requestId, userId]
  );
  if (!head) return null;

  const items = await query<MyRequestItem>(
    `SELECT id, product_id AS "productId", product_name AS "productName", unit,
            unit_price AS "unitPrice", quantity,
            confirmed_quantity AS "confirmedQuantity", quantity_note AS "quantityNote"
       FROM request_items
      WHERE request_id = $1
      ORDER BY id`,
    [requestId]
  );

  return { ...head, items };
}

/**
 * A request as the notification emails need it: both sides of the message, in one read.
 *
 * Unscoped by user, unlike getRequestForUser, because nobody is asking for it — the server reads
 * back what it has just written, after the transaction, to say what was actually stored rather
 * than what it believed it was storing.
 */
export async function getRequestForNotification(
  requestId: number
): Promise<NotifiableRequest | null> {
  const head = await queryOne<Omit<NotifiableRequest, 'items'>>(
    `SELECT id, reference, customer_name AS "customerName", customer_phone AS "customerPhone",
            customer_email AS "customerEmail", note, total,
            to_char(created_at, 'DD.MM.YYYY HH24:MI') AS "createdAt"
       FROM requests WHERE id = $1`,
    [requestId]
  );
  if (!head) return null;

  const items = await query<NotifiableRequest['items'][number]>(
    `SELECT product_name AS "productName", unit, unit_price AS "unitPrice", quantity
       FROM request_items WHERE request_id = $1 ORDER BY id`,
    [requestId]
  );
  return { ...head, items };
}
