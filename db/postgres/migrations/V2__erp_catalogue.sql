-- Catalogue mirrored from their MSSQL ERP. The sync owns every row here and may overwrite any of it,
-- so nothing we author ourselves belongs in these tables. Ours lives in V3.
-- Primary keys are their ids: ARTIKLI.ID_ARTIKAL, STATUS_GRUPA_ARTIKAL.ID_GRUPA_ARTIKAL, PROIZVODITELI.ID_PROIZVODITEL.

CREATE TABLE categories (
    id              bigint PRIMARY KEY,
    name            text   NOT NULL COLLATE mk_icu,
    active          boolean NOT NULL DEFAULT true,
    erp_synced_at   timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE brands (
    id              bigint PRIMARY KEY,
    name            text   NOT NULL COLLATE mk_icu,
    active          boolean NOT NULL DEFAULT true,
    erp_synced_at   timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE products (
    id                bigint PRIMARY KEY,
    name              text   NOT NULL COLLATE mk_icu,
    category_id       bigint REFERENCES categories(id),
    brand_id          bigint REFERENCES brands(id),
    price             numeric(18,2) NOT NULL,              -- CENA_SO_DDV, gross, what the customer pays
    price_excl_vat    numeric(18,4),                       -- CENA_BEZ_DDV
    vat_rate          numeric(5,2),                        -- DDV_PROC, 18 or 5
    unit              text,                                -- normalised to ком / м / кг
    stock_qty         numeric(18,2) NOT NULL DEFAULT 0,    -- ARTIKLI.SALDO, one global figure
    catalog_number    text,
    barcode           text,
    country_of_origin text,
    active            boolean NOT NULL DEFAULT true,       -- false when it disappears from the ERP; never hard delete
    erp_synced_at     timestamptz NOT NULL DEFAULT now(),
    in_stock          boolean GENERATED ALWAYS AS (stock_qty > 0) STORED,
    search_text       text    GENERATED ALWAYS AS (f_search_text(name)) STORED
);

CREATE INDEX products_category_idx    ON products (category_id) WHERE active;
CREATE INDEX products_brand_idx       ON products (brand_id)    WHERE active;
CREATE INDEX products_in_stock_idx    ON products (in_stock)    WHERE active;
CREATE INDEX products_search_trgm_idx ON products USING gin (search_text gin_trgm_ops);
CREATE INDEX products_catalog_idx     ON products (catalog_number) WHERE catalog_number IS NOT NULL;
