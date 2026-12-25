-- A request is not an order and not an invoice. The customer reserves goods online, staff confirm,
-- the customer pays in the shop. Nothing here enters their fiscal chain, so no payment data is
-- collected and none should ever be added to these tables.

CREATE SEQUENCE request_reference_seq;

CREATE TABLE requests (
    id             bigserial PRIMARY KEY,
    reference      text NOT NULL UNIQUE,
    status         text NOT NULL DEFAULT 'new'
                   CHECK (status IN ('new', 'confirmed', 'ready', 'collected', 'cancelled')),
    customer_name  text NOT NULL,
    customer_phone text NOT NULL,
    customer_email text,
    note           text,
    total          numeric(18,2) NOT NULL DEFAULT 0,   -- snapshot at submission
    created_at     timestamptz NOT NULL DEFAULT now(),
    updated_at     timestamptz NOT NULL DEFAULT now(),
    confirmed_at   timestamptz,
    collected_at   timestamptz,
    cancelled_at   timestamptz,
    -- The MSSQL Agent job that pulls requests into the desktop app stamps these. Unique on the ERP
    -- side too, so a retried run cannot create the request twice.
    exported_at    timestamptz,
    export_ref     text
);
CREATE INDEX requests_status_idx   ON requests (status, created_at DESC);
CREATE INDEX requests_unexported_idx ON requests (created_at) WHERE exported_at IS NULL;
CREATE TRIGGER requests_updated_at BEFORE UPDATE ON requests
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- Line items snapshot name, price and VAT. The ERP changes these whenever the client edits an
-- article, and a request that was agreed at one price must not silently become another.
CREATE TABLE request_items (
    id             bigserial PRIMARY KEY,
    request_id     bigint NOT NULL REFERENCES requests(id) ON DELETE CASCADE,
    product_id     bigint NOT NULL REFERENCES products(id),
    product_name   text NOT NULL,
    catalog_number text,
    unit           text,
    unit_price     numeric(18,2) NOT NULL,
    vat_rate       numeric(5,2),
    quantity       numeric(18,2) NOT NULL CHECK (quantity > 0),
    line_total     numeric(18,2) NOT NULL
);
CREATE INDEX request_items_request_idx ON request_items (request_id);
CREATE INDEX request_items_product_idx ON request_items (product_id);
