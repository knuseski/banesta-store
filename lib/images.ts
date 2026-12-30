import { query, queryOne } from './db';
import type { ProductImage } from './image-rules';

export * from './image-rules';

const COLUMNS = `id, product_id AS "productId", url, alt, sort_order AS "sortOrder"`;

export async function getProductImages(productId: number): Promise<ProductImage[]> {
  return query<ProductImage>(
    `SELECT ${COLUMNS} FROM product_images WHERE product_id = $1 ORDER BY sort_order, id`,
    [productId]
  );
}

export async function addProductImage(
  productId: number,
  url: string,
  alt: string | null
): Promise<ProductImage> {
  // The first image uploaded is the one the catalogue shows, and each later one queues behind it,
  // which is what v_product's "lowest sort_order wins" already assumes.
  const row = await queryOne<ProductImage>(
    `INSERT INTO product_images (product_id, url, alt, sort_order)
         VALUES ($1, $2, $3, COALESCE((SELECT max(sort_order) + 1 FROM product_images WHERE product_id = $1), 0))
         RETURNING ${COLUMNS}`,
    [productId, url, alt]
  );
  if (!row) throw new Error('insert returned no row');
  return row;
}

// Returns the stored URL so the caller can remove the file itself: the row and the blob are two
// separate things and deleting only one of them leaves either a dead link or an orphan.
export async function deleteProductImage(id: number): Promise<ProductImage | null> {
  return queryOne<ProductImage>(`DELETE FROM product_images WHERE id = $1 RETURNING ${COLUMNS}`, [
    id
  ]);
}

export async function productExists(id: number): Promise<boolean> {
  const row = await queryOne<{ ok: boolean }>(`SELECT true AS ok FROM products WHERE id = $1`, [
    id
  ]);
  return row !== null;
}
