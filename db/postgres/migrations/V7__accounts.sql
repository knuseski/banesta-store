-- Customer and staff accounts. Ours, not the ERP's: a sync never touches this table.
--
-- Everyone who signs in gets a row, with role 'user'. An admin promotes another account from the
-- users page. No password column and none should be added while sign-in goes through Google: the
-- shop should never be in a position to leak one.

CREATE TABLE users (
    id            bigserial PRIMARY KEY,
    -- Always lowercased, so the unique index is the whole duplicate check. The application
    -- lowercases before writing; the constraint is here so a later caller cannot forget.
    email         text NOT NULL UNIQUE CHECK (email = lower(email)),
    name          text,
    picture_url   text,
    -- Google's stable subject id. The email is the key, because the admin manages people by
    -- address and the bootstrap list is addresses; this is kept for support questions, since an
    -- address can be reassigned inside a Workspace while the subject cannot.
    google_sub    text UNIQUE,
    role          text NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
    -- A blocked account can still sign in to Google but gets nowhere here, and the check runs on
    -- every request, so blocking takes effect at once rather than when a session expires.
    status        text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'blocked')),
    created_at    timestamptz NOT NULL DEFAULT now(),
    updated_at    timestamptz NOT NULL DEFAULT now(),
    last_login_at timestamptz
);

CREATE TRIGGER users_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- No admin is seeded here. The repository is public, so an address in a migration is an address
-- published; the first admin is named in ADMIN_EMAILS instead and promoted on first sign-in.

-- Requests made before accounts existed keep a null owner, and so would any made by staff on a
-- customer's behalf later. ON DELETE SET NULL because a request is a business record: deleting the
-- account must not take the request with it.
ALTER TABLE requests ADD COLUMN user_id bigint REFERENCES users(id) ON DELETE SET NULL;

CREATE INDEX requests_user_id_created_at_idx ON requests (user_id, created_at DESC);
