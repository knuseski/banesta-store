-- Everything the ERP does not have. The sync never touches these tables.
-- Their ARTIKLI has no description, no image, and MODEL and KOD are empty on every row, so all of
-- the content a storefront needs is authored here and joined on the ERP's product id.

-- Their groups are used flat, exactly as the ERP has them, so there is no grouping layer here. If
-- browsing 193 of them proves awkward, a sections table and a membership table are additive and
-- the views join through them; nothing below assumes either way.

-- Admin-controlled, one optional row per ERP group. Absent row means visible with the ERP's own
-- name, so the catalogue works with this table empty and nothing has to be seeded for a new group.
-- display_name overrides their name without touching their ERP, which is how we fix the typos in
-- group names (ЦРЕВО ЗА НАВОДНУВАЉЕ-ФЛЕКС, ШАХТИ ПЛАСИЧНИ) without asking them to change anything.
CREATE TABLE category_settings (
    category_id  bigint PRIMARY KEY REFERENCES categories(id),
    visible      boolean NOT NULL DEFAULT true,
    display_name text,
    sort_order   int     NOT NULL DEFAULT 0,
    created_at   timestamptz NOT NULL DEFAULT now(),
    updated_at   timestamptz NOT NULL DEFAULT now()
);
CREATE TRIGGER category_settings_updated_at BEFORE UPDATE ON category_settings
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TABLE product_content (
    product_id        bigint PRIMARY KEY REFERENCES products(id),
    slug              text UNIQUE,
    short_description text,
    description       text,
    specifications    jsonb NOT NULL DEFAULT '{}'::jsonb,
    visible           boolean NOT NULL DEFAULT true,    -- the admin panel's "show on UI" switch
    featured          boolean NOT NULL DEFAULT false,
    created_at        timestamptz NOT NULL DEFAULT now(),
    updated_at        timestamptz NOT NULL DEFAULT now()
);
CREATE TRIGGER product_content_updated_at BEFORE UPDATE ON product_content
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TABLE product_images (
    id          bigserial PRIMARY KEY,
    product_id  bigint NOT NULL REFERENCES products(id),
    url         text   NOT NULL,
    alt         text,
    sort_order  int    NOT NULL DEFAULT 0,
    created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX product_images_product_idx ON product_images (product_id, sort_order);
