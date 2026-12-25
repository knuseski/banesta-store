// Writes against a request's lifecycle. Everything that changes a request's status goes through
// here, so the rules in lib/workflow.ts are enforced in exactly one place and every change leaves
// a row in request_events behind it.

import { pool, query } from './db';
import { canTransition, agreedTotal, statusAfterReview, type RequestStatus } from './workflow';

export class WorkflowError extends Error {}

export type RequestEvent = {
  id: number;
  actorName: string | null;
  actorEmail: string | null;
  fromStatus: string | null;
  toStatus: string | null;
  note: string | null;
  internal: boolean;
  createdAt: string;
};

export type LineReview = {
  itemId: number;
  confirmedQuantity: number;
  note?: string | null;
};

// Only these statuses carry a timestamp of their own, kept because the ERP export job reads them.
// The full history is in request_events; these are a convenience, not the record.
const STATUS_TIMESTAMP: Partial<Record<RequestStatus, string>> = {
  confirmed: 'confirmed_at',
  collected: 'collected_at',
  cancelled: 'cancelled_at'
};

export async function getEvents(
  requestId: number,
  includeInternal: boolean
): Promise<RequestEvent[]> {
  return query<RequestEvent>(
    `SELECT e.id, u.name AS "actorName", u.email AS "actorEmail",
            e.from_status AS "fromStatus", e.to_status AS "toStatus",
            e.note, e.internal,
            to_char(e.created_at, 'DD.MM.YYYY HH24:MI') AS "createdAt"
     FROM request_events e
     LEFT JOIN users u ON u.id = e.actor_id
     WHERE e.request_id = $1 AND ($2 OR NOT e.internal)
     ORDER BY e.created_at, e.id`,
    [requestId, includeInternal]
  );
}

export async function addComment(
  requestId: number,
  actorId: number,
  note: string,
  internal: boolean
): Promise<void> {
  const text = note.trim();
  if (!text) throw new WorkflowError('a comment cannot be empty');
  if (text.length > 2000)
    throw new WorkflowError('a comment cannot be longer than 2000 characters');
  const { rowCount } = await pool.query(
    `INSERT INTO request_events (request_id, actor_id, note, internal)
     SELECT $1, $2, $3, $4 WHERE EXISTS (SELECT 1 FROM requests WHERE id = $1)`,
    [requestId, actorId, text, internal]
  );
  if (!rowCount) throw new WorkflowError('no such request');
}

/**
 * Move a request to another status.
 *
 * The transition is checked against the status the row actually holds inside the transaction, not
 * the one the page was rendered with, so two admins clicking at once cannot both win. `expectedAt`
 * is only meaningful on the way into awaiting_stock and is cleared on the way out of it.
 */
export async function changeStatus(options: {
  requestId: number;
  actorId: number;
  actor: 'shop' | 'customer';
  to: RequestStatus;
  note?: string | null;
  expectedAt?: string | null;
}): Promise<RequestStatus> {
  const { requestId, actorId, actor, to } = options;
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { rows } = await client.query<{ status: RequestStatus; user_id: number | null }>(
      'SELECT status, user_id FROM requests WHERE id = $1 FOR UPDATE',
      [requestId]
    );
    if (!rows.length) throw new WorkflowError('no such request');
    const from = rows[0].status;

    if (actor === 'customer' && rows[0].user_id !== actorId)
      throw new WorkflowError('this request belongs to someone else');
    if (!canTransition(from, to, actor))
      throw new WorkflowError(`a request cannot go from ${from} to ${to}`);

    const stamp = STATUS_TIMESTAMP[to];
    await client.query(
      `UPDATE requests
       SET status = $2,
           expected_at = CASE WHEN $3::date IS NOT NULL THEN $3::date
                              WHEN $2 = 'awaiting_stock' THEN expected_at
                              ELSE NULL END
           ${stamp ? `, ${stamp} = now()` : ''}
       WHERE id = $1`,
      [requestId, to, options.expectedAt ?? null]
    );
    await client.query(
      `INSERT INTO request_events (request_id, actor_id, from_status, to_status, note)
       VALUES ($1, $2, $3, $4, $5)`,
      [requestId, actorId, from, to, options.note?.trim() || null]
    );
    await client.query('COMMIT');
    return to;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

/**
 * Record what the shop can actually supply, and let that decide where the request lands.
 *
 * The quantities are the shop's answer to each line, and the status follows from them rather than
 * being chosen: everything in full means confirmed, anything cut means the customer has to agree,
 * nothing at all means there is no order left. The agreed total is recomputed from the unit prices
 * frozen at submission — never from the catalogue, which a sync may have moved since.
 */
export async function reviewLines(options: {
  requestId: number;
  actorId: number;
  lines: LineReview[];
  note?: string | null;
}): Promise<{ status: RequestStatus; agreedTotal: number }> {
  const { requestId, actorId, lines } = options;
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { rows: head } = await client.query<{ status: RequestStatus }>(
      'SELECT status FROM requests WHERE id = $1 FOR UPDATE',
      [requestId]
    );
    if (!head.length) throw new WorkflowError('no such request');
    const from = head[0].status;
    if (from === 'collected' || from === 'cancelled')
      throw new WorkflowError(`a ${from} request can no longer be reviewed`);

    const { rows: items } = await client.query<{
      id: number;
      quantity: number;
      unit_price: number;
      confirmed_quantity: number | null;
    }>(
      'SELECT id, quantity, unit_price, confirmed_quantity FROM request_items WHERE request_id = $1',
      [requestId]
    );
    const byId = new Map(items.map((i) => [i.id, i]));

    for (const line of lines) {
      const item = byId.get(line.itemId);
      if (!item) throw new WorkflowError(`line ${line.itemId} is not on this request`);
      const qty = Number(line.confirmedQuantity);
      if (!Number.isFinite(qty) || qty < 0)
        throw new WorkflowError(`invalid quantity for line ${line.itemId}`);
      if (qty > item.quantity)
        throw new WorkflowError(`line ${line.itemId}: cannot confirm more than was asked for`);
      await client.query(
        'UPDATE request_items SET confirmed_quantity = $2, quantity_note = $3 WHERE id = $1',
        [line.itemId, qty, line.note?.trim() || null]
      );
      item.confirmed_quantity = qty;
    }

    const reviewed = items.map((i) => ({
      quantity: Number(i.quantity),
      confirmedQuantity: i.confirmed_quantity === null ? null : Number(i.confirmed_quantity),
      unitPrice: Number(i.unit_price)
    }));
    const total = agreedTotal(reviewed);
    const to = statusAfterReview(reviewed);

    const stamp = STATUS_TIMESTAMP[to];
    await client.query(
      `UPDATE requests SET status = $2, agreed_total = $3, expected_at = NULL
       ${stamp ? `, ${stamp} = now()` : ''} WHERE id = $1`,
      [requestId, to, total]
    );
    await client.query(
      `INSERT INTO request_events (request_id, actor_id, from_status, to_status, note)
       VALUES ($1, $2, $3, $4, $5)`,
      [requestId, actorId, from, to, options.note?.trim() || null]
    );
    await client.query('COMMIT');
    return { status: to, agreedTotal: total };
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}
