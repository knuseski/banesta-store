import { query, queryOne } from './db'
import type { Brand, Category, Paged, Product, ProductFilters } from './types'

// Every read goes through the v_* views. They already apply the admin's visibility switches, the
// display-name overrides and the ERP's own active flags, so nothing here has to know those rules.

const PRODUCT_COLUMNS = `
    id, name,
    category_id       AS "categoryId",
    category_name     AS "categoryName",
    brand_id          AS "brandId",
    brand_name        AS "brandName",
    price,
    price_excl_vat    AS "priceExclVat",
    vat_rate          AS "vatRate",
    unit,
    in_stock          AS "inStock",
    stock_qty         AS "stockQty",
    catalog_number    AS "catalogNumber",
    country_of_origin AS "countryOfOrigin",
    slug,
    short_description AS "shortDescription",
    description,
    featured,
    primary_image     AS "primaryImage"
`

export async function getCategories(): Promise<Category[]> {
    return query<Category>(`
        SELECT id, name, erp_name AS "erpName", sort_order AS "sortOrder",
               product_count AS "productCount", in_stock_count AS "inStockCount"
        FROM v_category
        WHERE product_count > 0
        ORDER BY sort_order, name COLLATE mk_icu
    `)
}

export async function getBrands(): Promise<Brand[]> {
    return query<Brand>(`
        SELECT id, name, product_count AS "productCount", in_stock_count AS "inStockCount"
        FROM v_brand
        WHERE product_count > 0
        ORDER BY name COLLATE mk_icu
    `)
}

export async function listProducts(filters: ProductFilters = {}): Promise<Paged<Product>> {
    const page = Math.max(1, filters.page ?? 1)
    const pageSize = Math.min(96, Math.max(1, filters.pageSize ?? 24))

    // Parameters stay bound. Interpolating a Cyrillic search term into SQL would be an injection
    // hole, and the driver handles the encoding for us.
    const where: string[] = []
    const params: unknown[] = []

    if (filters.search?.trim()) {
        params.push(filters.search.trim())
        where.push(`search_all LIKE '%' || f_search_text($${params.length}) || '%'`)
    }
    if (filters.categoryId) {
        params.push(filters.categoryId)
        where.push(`category_id = $${params.length}`)
    }
    if (filters.brandId) {
        params.push(filters.brandId)
        where.push(`brand_id = $${params.length}`)
    }
    if (filters.inStockOnly) {
        where.push('in_stock')
    }

    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : ''
    const limitParam = params.push(pageSize)
    const offsetParam = params.push((page - 1) * pageSize)

    // One round trip for the page and its total. A second COUNT query would double the latency for
    // a number only used to draw the pager.
    const rows = await query<Product & { total: number }>(
        `SELECT ${PRODUCT_COLUMNS}, count(*) OVER() AS total
         FROM v_product
         ${whereSql}
         ORDER BY in_stock DESC, name COLLATE mk_icu
         LIMIT $${limitParam} OFFSET $${offsetParam}`,
        params,
    )

    const totalCount = rows.length ? Number(rows[0].total) : 0
    return {
        // The window-function count rides along on every row; strip it back off.
        items: rows.map(({ total, ...product }) => product),
        total: totalCount,
        page,
        pageSize,
        pageCount: Math.max(1, Math.ceil(totalCount / pageSize)),
    }
}

export async function getProduct(id: number): Promise<Product | null> {
    return queryOne<Product>(`SELECT ${PRODUCT_COLUMNS} FROM v_product WHERE id = $1`, [id])
}

export async function getRelatedProducts(product: Product, limit = 4): Promise<Product[]> {
    if (!product.categoryId) return []
    return query<Product>(
        `SELECT ${PRODUCT_COLUMNS} FROM v_product
         WHERE category_id = $1 AND id <> $2
         ORDER BY in_stock DESC, name COLLATE mk_icu
         LIMIT $3`,
        [product.categoryId, product.id, limit],
    )
}
