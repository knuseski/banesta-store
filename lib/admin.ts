import { query, queryOne } from './db';

export type AdminCategory = {
  id: number;
  erpName: string;
  displayName: string | null;
  visible: boolean;
  sortOrder: number;
  productCount: number;
  inStockCount: number;
};

export type AdminRequest = {
  id: number;
  reference: string;
  status: string;
  agreedTotal: number | null;
  customerName: string;
  customerPhone: string;
  customerEmail: string | null;
  note: string | null;
  total: number;
  createdAt: string;
  itemCount: number;
};

export async function getAdminCategories(): Promise<AdminCategory[]> {
  return query<AdminCategory>(`
        SELECT id, erp_name AS "erpName", display_name AS "displayName", visible,
               sort_order AS "sortOrder", product_count AS "productCount", in_stock_count AS "inStockCount"
        FROM v_admin_category
        ORDER BY product_count DESC, erp_name COLLATE mk_icu
    `);
}

// Writes the admin's switch. An absent row means visible, so the first change for a category has to
// insert rather than update.
export async function setCategoryVisibility(categoryId: number, visible: boolean): Promise<void> {
  await query(
    `INSERT INTO category_settings (category_id, visible)
         VALUES ($1, $2)
         ON CONFLICT (category_id) DO UPDATE SET visible = EXCLUDED.visible`,
    [categoryId, visible]
  );
}

export async function getRequests(): Promise<AdminRequest[]> {
  return query<AdminRequest>(`
        SELECT r.id, r.reference, r.status,
               r.customer_name AS "customerName", r.customer_phone AS "customerPhone",
               r.customer_email AS "customerEmail", r.note, r.total,
               r.agreed_total AS "agreedTotal",
               to_char(r.created_at, 'DD.MM.YYYY HH24:MI') AS "createdAt",
               count(i.id) AS "itemCount"
        FROM requests r
        LEFT JOIN request_items i ON i.request_id = r.id
        GROUP BY r.id
        ORDER BY r.created_at DESC
        LIMIT 100
    `);
}

export type AdminRequestItem = {
  id: number;
  productId: number;
  productName: string;
  catalogNumber: string | null;
  unit: string | null;
  unitPrice: number;
  vatRate: number | null;
  quantity: number;
  lineTotal: number;
  // null until the shop has answered this line. 0 means it cannot be supplied at all.
  confirmedQuantity: number | null;
  quantityNote: string | null;
};

export type AdminRequestDetail = AdminRequest & {
  accountEmail: string | null;
  agreedTotal: number | null;
  expectedAt: string | null;
  updatedAt: string;
  confirmedAt: string | null;
  collectedAt: string | null;
  cancelledAt: string | null;
  items: AdminRequestItem[];
};

// One request in full. The lines are the snapshot taken when it was submitted, not a fresh read of
// the catalogue: a sync since then may have moved the price, and what the customer was quoted is
// what the shop has to honour.
export async function getRequest(id: number): Promise<AdminRequestDetail | null> {
  const head = await queryOne<Omit<AdminRequestDetail, 'items'>>(
    `SELECT r.id, r.reference, r.status,
                r.customer_name AS "customerName", r.customer_phone AS "customerPhone",
                r.customer_email AS "customerEmail", r.note, r.total,
                r.agreed_total AS "agreedTotal",
                to_char(r.expected_at, 'DD.MM.YYYY') AS "expectedAt",
                to_char(r.created_at,   'DD.MM.YYYY HH24:MI') AS "createdAt",
                to_char(r.updated_at,   'DD.MM.YYYY HH24:MI') AS "updatedAt",
                to_char(r.confirmed_at, 'DD.MM.YYYY HH24:MI') AS "confirmedAt",
                to_char(r.collected_at, 'DD.MM.YYYY HH24:MI') AS "collectedAt",
                to_char(r.cancelled_at, 'DD.MM.YYYY HH24:MI') AS "cancelledAt",
                u.email AS "accountEmail",
                (SELECT count(*) FROM request_items i WHERE i.request_id = r.id) AS "itemCount"
         FROM requests r
         LEFT JOIN users u ON u.id = r.user_id
         WHERE r.id = $1`,
    [id]
  );
  if (!head) return null;

  const items = await query<AdminRequestItem>(
    `SELECT id, product_id AS "productId", product_name AS "productName",
                catalog_number AS "catalogNumber", unit,
                unit_price AS "unitPrice", vat_rate AS "vatRate",
                quantity, line_total AS "lineTotal",
                confirmed_quantity AS "confirmedQuantity", quantity_note AS "quantityNote"
         FROM request_items
         WHERE request_id = $1
         ORDER BY id`,
    [id]
  );

  return { ...head, items };
}
