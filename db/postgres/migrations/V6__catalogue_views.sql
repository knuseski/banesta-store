-- What the shop reads. Their ERP groups are used flat and uncurated: no grouping layer. What the
-- admin panel controls is visibility, held in our own tables so a sync can never overwrite it.
-- An absent settings row means visible, so the catalogue works with those tables empty.

CREATE VIEW v_category AS
SELECT
    c.id,
    COALESCE(s.display_name, c.name)              AS name,
    c.name                                        AS erp_name,
    s.sort_order IS NOT NULL                      AS has_settings,
    COALESCE(s.sort_order, 0)                     AS sort_order,
    count(p.id)                                   AS product_count,
    count(p.id) FILTER (WHERE p.in_stock)         AS in_stock_count
FROM categories c
LEFT JOIN category_settings s ON s.category_id = c.id
LEFT JOIN products p          ON p.category_id = c.id AND p.active
WHERE c.active
  AND COALESCE(s.visible, true)
GROUP BY c.id, c.name, s.display_name, s.sort_order;

CREATE VIEW v_brand AS
SELECT
    b.id,
    b.name,
    count(p.id)                                   AS product_count,
    count(p.id) FILTER (WHERE p.in_stock)         AS in_stock_count
FROM brands b
LEFT JOIN products p ON p.brand_id = b.id AND p.active
WHERE b.active
GROUP BY b.id, b.name;

-- One row per article the shop may show. Hidden if the admin hid the article, or hid the group it
-- belongs to. An article with no group at all still shows: it is a real article, just unclassified.
CREATE VIEW v_product AS
SELECT
    p.id,
    p.name,
    p.category_id,
    COALESCE(s.display_name, c.name)              AS category_name,
    p.brand_id,
    b.name                                        AS brand_name,
    p.price,
    p.price_excl_vat,
    p.vat_rate,
    p.unit,
    p.in_stock,
    p.stock_qty,
    p.catalog_number,
    p.barcode,
    p.country_of_origin,
    -- Name alone is not enough: their brand is spelled ХУНТЕР while the articles say ХАНТЕР, so a
    -- search for the brand finds nothing against the name column. Fold brand and catalogue number
    -- in. Not indexed, but the table is 2,700 rows and the scan is immaterial.
    p.search_text || ' ' || COALESCE(f_search_text(b.name), '') || ' ' || COALESCE(lower(p.catalog_number), '') AS search_all,
    p.search_text,
    pc.slug,
    pc.short_description,
    pc.description,
    COALESCE(pc.specifications, '{}'::jsonb)      AS specifications,
    COALESCE(pc.featured, false)                  AS featured,
    (SELECT i.url FROM product_images i WHERE i.product_id = p.id ORDER BY i.sort_order, i.id LIMIT 1) AS primary_image
FROM products p
LEFT JOIN categories       c  ON c.id = p.category_id AND c.active
LEFT JOIN category_settings s ON s.category_id = p.category_id
LEFT JOIN brands           b  ON b.id = p.brand_id AND b.active
LEFT JOIN product_content  pc ON pc.product_id = p.id
WHERE p.active
  AND COALESCE(pc.visible, true)
  AND (p.category_id IS NULL OR COALESCE(s.visible, true));

-- What the admin panel lists: everything, with its current switch, including what is hidden.
CREATE VIEW v_admin_category AS
SELECT
    c.id,
    c.name                                        AS erp_name,
    s.display_name,
    COALESCE(s.visible, true)                     AS visible,
    COALESCE(s.sort_order, 0)                     AS sort_order,
    count(p.id)                                   AS product_count,
    count(p.id) FILTER (WHERE p.in_stock)         AS in_stock_count
FROM categories c
LEFT JOIN category_settings s ON s.category_id = c.id
LEFT JOIN products p          ON p.category_id = c.id AND p.active
WHERE c.active
GROUP BY c.id, c.name, s.display_name, s.visible, s.sort_order;
