-- Extensions and shared helpers. Both are contrib modules, present on DigitalOcean managed Postgres.
CREATE EXTENSION IF NOT EXISTS unaccent;
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- Macedonian collation, declared explicitly rather than relying on the cluster's locale.
-- This matters: with a C-locale cluster, lower('ОГРЛИЦА') returns 'ОГРЛИЦА' unchanged and every
-- Cyrillic search silently matches nothing. Naming the ICU collation here means the schema behaves
-- the same on this container and on whatever locale DigitalOcean built its cluster with.
-- Deterministic, so LIKE and the trigram index still work.
CREATE COLLATION IF NOT EXISTS mk_icu (provider = icu, locale = 'mk-MK');

-- unaccent() is only STABLE, so Postgres refuses it in a generated column or an expression index.
-- Pinning the dictionary makes it safe to declare IMMUTABLE, which is the standard way round this.
CREATE OR REPLACE FUNCTION f_unaccent(text)
RETURNS text
LANGUAGE sql
IMMUTABLE PARALLEL SAFE STRICT
AS $$ SELECT unaccent('unaccent'::regdictionary, $1) $$;

-- Normalised form used for all catalogue search: collapse whitespace, fold case through ICU, strip
-- Latin diacritics. Note this is close to their MSSQL CI_AI collation but not identical: unaccent's
-- rules do not decompose Ќ or Ѓ, so those stay distinct from К and Г here where MSSQL treats them
-- as equal. For Macedonian that is arguably the better behaviour; revisit if users complain.
CREATE OR REPLACE FUNCTION f_search_text(text)
RETURNS text
LANGUAGE sql
IMMUTABLE PARALLEL SAFE STRICT
AS $$ SELECT lower(f_unaccent(regexp_replace($1, '\s+', ' ', 'g')) COLLATE mk_icu) $$;

CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$ BEGIN NEW.updated_at = now(); RETURN NEW; END $$;
