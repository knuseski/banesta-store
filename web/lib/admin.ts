import { query } from './db'

export type AdminCategory = {
    id: number
    erpName: string
    displayName: string | null
    visible: boolean
    sortOrder: number
    productCount: number
    inStockCount: number
}

export type AdminRequest = {
    id: number
    reference: string
    status: string
    customerName: string
    customerPhone: string
    customerEmail: string | null
    note: string | null
    total: number
    createdAt: string
    itemCount: number
}

export async function getAdminCategories(): Promise<AdminCategory[]> {
    return query<AdminCategory>(`
        SELECT id, erp_name AS "erpName", display_name AS "displayName", visible,
               sort_order AS "sortOrder", product_count AS "productCount", in_stock_count AS "inStockCount"
        FROM v_admin_category
        ORDER BY product_count DESC, erp_name COLLATE mk_icu
    `)
}

// Writes the admin's switch. An absent row means visible, so the first change for a category has to
// insert rather than update.
export async function setCategoryVisibility(categoryId: number, visible: boolean): Promise<void> {
    await query(
        `INSERT INTO category_settings (category_id, visible)
         VALUES ($1, $2)
         ON CONFLICT (category_id) DO UPDATE SET visible = EXCLUDED.visible`,
        [categoryId, visible],
    )
}

export async function getRequests(): Promise<AdminRequest[]> {
    return query<AdminRequest>(`
        SELECT r.id, r.reference, r.status,
               r.customer_name AS "customerName", r.customer_phone AS "customerPhone",
               r.customer_email AS "customerEmail", r.note, r.total,
               to_char(r.created_at, 'DD.MM.YYYY HH24:MI') AS "createdAt",
               count(i.id) AS "itemCount"
        FROM requests r
        LEFT JOIN request_items i ON i.request_id = r.id
        GROUP BY r.id
        ORDER BY r.created_at DESC
        LIMIT 100
    `)
}
