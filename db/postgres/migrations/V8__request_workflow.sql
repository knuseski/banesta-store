-- The request stops being a thing the shop either accepts or rejects whole, and becomes a short
-- negotiation: the shop says what it can actually supply, the customer says whether that still
-- works, and either side can walk away. Seven states, and a history of how a request reached the
-- one it is in.

ALTER TABLE requests DROP CONSTRAINT requests_status_check;
ALTER TABLE requests ADD CONSTRAINT requests_status_check CHECK (status IN (
    'new',                -- submitted, nobody has looked
    'awaiting_stock',     -- the shop is waiting on a delivery; nobody is blocked on a decision
    'awaiting_customer',  -- the shop cut the order and the customer has to say whether it still works
    'confirmed',          -- both sides agree; the shop is gathering the goods
    'ready',              -- set aside, come and pay
    'collected',          -- paid and taken; final
    'cancelled'           -- dead, by either side; final
));

-- What the customer asked for stays in `total` and never moves, so the two numbers can be shown
-- side by side rather than one quietly shrinking. `agreed_total` is null until the shop reviews.
ALTER TABLE requests ADD COLUMN agreed_total numeric(18,2);
ALTER TABLE requests ADD COLUMN expected_at date;

COMMENT ON COLUMN requests.total IS 'What the customer asked for, frozen at submission.';
COMMENT ON COLUMN requests.agreed_total IS 'What the shop can supply, from the same frozen unit prices. Null until reviewed.';
COMMENT ON COLUMN requests.expected_at IS 'When the shop expects the stock, while status is awaiting_stock.';

-- null = not reviewed, 0 = cannot supply, anything else = what the shop will hand over. One column
-- covers decline and partial alike, and `confirmed_quantity <> quantity` is what changed.
ALTER TABLE request_items ADD COLUMN confirmed_quantity numeric(18,2)
    CHECK (confirmed_quantity IS NULL OR confirmed_quantity >= 0);
ALTER TABLE request_items ADD COLUMN quantity_note text;

-- Every status change and every comment, in one timeline. Both statuses null means a plain comment;
-- a null note means a bare status change. Internal comments are for the shop and are never sent to
-- the customer's page, which is the difference between "стигнува во четврток" and a note about the
-- customer themselves.
CREATE TABLE request_events (
    id          bigserial PRIMARY KEY,
    request_id  bigint NOT NULL REFERENCES requests(id) ON DELETE CASCADE,
    actor_id    bigint REFERENCES users(id) ON DELETE SET NULL,
    from_status text,
    to_status   text,
    note        text,
    internal    boolean NOT NULL DEFAULT false,
    created_at  timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT request_events_says_something CHECK (to_status IS NOT NULL OR note IS NOT NULL)
);
CREATE INDEX request_events_request_idx ON request_events (request_id, created_at);
