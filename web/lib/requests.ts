import { pool } from './db'
import type { CreatedRequest, RequestInput } from './types'

export class RequestError extends Error {}

// A request is not an order and takes no payment: the customer collects and pays in the shop. What
// it does do is fix the agreed price, so every line snapshots name, unit, price and VAT at the time
// it was made. A later sync changing the ERP price must not silently change what was agreed.
export async function createRequest(input: RequestInput): Promise<CreatedRequest> {
    const name = input.customerName?.trim()
    const phone = input.customerPhone?.trim()
    if (!name) throw new RequestError('customerName is required')
    if (!phone) throw new RequestError('customerPhone is required')
    if (!input.items?.length) throw new RequestError('a request needs at least one item')

    // Collapse duplicate lines for the same article rather than inserting two rows for it.
    const quantities = new Map<number, number>()
    for (const item of input.items) {
        const qty = Number(item.quantity)
        if (!Number.isFinite(qty) || qty <= 0)
            throw new RequestError(`invalid quantity for product ${item.productId}`)
        quantities.set(item.productId, (quantities.get(item.productId) ?? 0) + qty)
    }
    const productIds = [...quantities.keys()]

    const client = await pool.connect()
    try {
        await client.query('BEGIN')

        // Prices come from the database, never from the browser. A client that posts its own price
        // would otherwise set what the shop agrees to charge.
        const { rows: products } = await client.query(
            `SELECT id, name, unit, price, vat_rate FROM v_product WHERE id = ANY($1::bigint[])`,
            [productIds],
        )
        if (products.length !== productIds.length) {
            const found = new Set(products.map((p) => p.id))
            const missing = productIds.filter((id) => !found.has(id))
            throw new RequestError(`these products are not available: ${missing.join(', ')}`)
        }

        let total = 0
        for (const p of products) total += Number(p.price) * (quantities.get(p.id) ?? 0)

        const { rows: created } = await client.query(
            `INSERT INTO requests (reference, customer_name, customer_phone, customer_email, note, total)
             VALUES ('BNS-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('request_reference_seq')::text, 5, '0'),
                     $1, $2, $3, $4, $5)
             RETURNING id, reference, total`,
            [name, phone, input.customerEmail?.trim() || null, input.note?.trim() || null, total.toFixed(2)],
        )
        const request = created[0]

        for (const p of products) {
            const qty = quantities.get(p.id) ?? 0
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
                    (Number(p.price) * qty).toFixed(2),
                ],
            )
        }

        await client.query('COMMIT')
        return { id: request.id, reference: request.reference, total: Number(request.total) }
    } catch (err) {
        await client.query('ROLLBACK')
        throw err
    } finally {
        client.release()
    }
}
