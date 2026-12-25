# Postgres: the database the shop reads

The shop never talks to their MSSQL. It reads this, and this is a mirror of their catalogue plus the things their ERP does not have. In production it is managed Postgres on DigitalOcean; locally it is the `postgres` service in `../../docker/docker-compose.yml`, on port 55432.

## The one rule

Tables split into two kinds, and the split is the whole design.

**Theirs, disposable**: `products`, `categories`, `brands`. The sync owns every row and overwrites them at will. Never put anything we authored in these tables.

**Ours, permanent**: `category_settings`, `product_content`, `product_images`, `requests`, `request_items`. The sync never touches them. They reference their ids but hold our data.

The admin panel writes only to the second kind, which is why a toggle cannot be undone by a sync. That is tested: hide five groups, rename one, run a full sync, and all six settings are still there.

That split is what lets the sync be dumb and safe. It is tested: delete a product from the source, re-run, and the article goes `active = false` while its description, its images and any request line that referenced it survive untouched. Run a full sync and it comes back, with ERP fields restored from the source.

## Categories, and what the admin panel controls

Their ERP groups are used flat, exactly as they come: 193 of them, no curated grouping, no sections. `v_category` is the nav.

What the admin panel owns is visibility, in `category_settings` and `product_content`. No row means visible, so the catalogue works with both tables empty and a group that appears in their ERP tomorrow needs no seeding to show up.

- `category_settings.visible` hides a whole group and everything in it.
- `category_settings.display_name` overrides their name on the site. This is how the typos in their group names get fixed (`ЦРЕВО ЗА НАВОДНУВАЉЕ-ФЛЕКС`, `ШАХТИ ПЛАСИЧНИ`) without asking them to change anything in the ERP.
- `category_settings.sort_order` orders the nav; everything defaults to 0, so it is alphabetical until someone cares.
- `product_content.visible` hides a single article, `featured` promotes one.

`v_category`, `v_brand` and `v_product` are what the shop reads, already filtered. `v_admin_category` is what the admin panel reads: the same list unfiltered, with each group's current switch and its product counts, so hidden groups are still manageable.

Their ERP keeps service lines in the same group table as goods, and flat means those reach the shop. Nothing is pre-hidden: all 193 groups ship visible and staff hide what should not be sold, in the panel. The ones to hide on day one are `1` (75 articles), `РЕЗЕРВНИ ДЕЛОВИ`, `ПРЕВОЗ`, `ПОШТАРИНА` and `КАТАЛОГ`, 81 articles between them. Until someone does, a customer can browse to a transport charge and add it to a request.

Worth watching once the panel exists: a group that is new, holds sellable stock and has no settings row is visible by default, which is the safe direction. The opposite risk, junk appearing unnoticed, is why `v_admin_category` exposes `product_count` — sort by it and anything new stands out.

## Running it locally

```
cd ../docker && docker compose up -d
for f in migrations/V*.sql; do docker compose exec -T postgres psql -v ON_ERROR_STOP=1 -q -U banesta -d banesta -f "/migrations/$(basename $f)"; done
```

`psql postgresql://banesta:banesta@localhost:55432/banesta`. Migrations are Flyway-named so Flyway can take over when something needs them applied automatically; until then running them in order with psql is the same thing.

That gives an empty schema. The catalogue it is shaped for is 193 categories, 32 brands and 2,731 products, loaded by the job described below.

## Collation, which is not optional here

The cluster runs on the C locale, where `lower('ОГРЛИЦА')` returns `ОГРЛИЦА` unchanged and every Cyrillic search silently matches nothing. So the schema never relies on the cluster locale: `V1` declares an ICU collation `mk_icu` explicitly, name columns carry it so `ORDER BY name` sorts А, Г, Ѓ, К, Ќ, Џ the way Macedonian does, and `f_search_text()` folds through it. That also means the schema behaves identically here and on whatever locale DigitalOcean built its cluster with.

Search works off `products.search_text`, a stored generated column holding the folded form, with a trigram index over it. Query it as `search_text LIKE '%' || f_search_text(:q) || '%'`.

For the shop, search `v_product.search_all` instead. Name alone is not enough: their brand is spelled ХУНТЕР while the articles say ХАНТЕР, so searching the brand against names returns nothing. `search_all` folds in brand and catalogue number. It is not indexed, but 2,731 rows scan in well under a millisecond.

One deliberate difference from their MSSQL: `unaccent` does not decompose Ќ or Ѓ, so those stay distinct from К and Г here where their CI_AI collation treats them as equal. For Macedonian that is the better behaviour, but it is a choice, not an accident.

Worth knowing for later: users often type Macedonian in Latin letters. Nothing here handles that, and `prskalki` will not find `ПРСКАЛКИ`. A transliteration step in `f_search_text` would fix it when the UI work starts.

## How the catalogue gets here

Nothing in this repo loads it. The sync runs at the database level, as a job on their server, and this folder only defines the shape it has to land in.

Whatever writes it, three rules are not optional, because each one is a way to take the shop down quietly.

**Refuse an empty extract.** A query that times out returns zero rows, and a job that treats zero rows as "the catalogue is empty" will deactivate all 2,731 articles. Abort the run instead and leave the previous state standing.

**Soft-delete, never hard-delete.** An article that disappears from `ARTIKLI` gets `active = false`. Deleting the row would take our description and photos with it, and break any request line that referenced it. `v_product` already filters on `active`, so a deactivated article leaves the shop on its own.

**Null a dangling reference rather than failing.** An article can point at a group or a manufacturer that is not in this database yet. Setting `category_id` to null and carrying on keeps the article for sale; letting the foreign key fail loses the whole run over one bad row.

Full snapshot each time, no deltas: `ARTIKLI` has no modified-date column, so incremental sync would mean adding triggers to their production database. At 3,000 rows a full pass is a few seconds and it is self-healing, because a failed run costs nothing and the next one re-establishes truth.

`sync_runs` is here for that job to write a row per run, and `sync_inbox` for the staging-then-upsert pattern if it uses one. Nothing watches `sync_runs` yet, and something should: the failure mode is silence, where the catalogue freezes and the shop keeps serving stale prices without complaining.

## Getting this to production

A SQL Server Agent job on their server pushes outbound to DigitalOcean. Their edition is Standard, so Agent is available. Two things to settle when it gets written.

The job needs a way to reach Postgres: either a linked server over the psqlODBC driver, or a PowerShell job step using Npgsql.

The second is less obvious and worth deciding deliberately. A job's T-SQL lives inside their production server, which we cannot reach without a remote desktop session. That means no version control, no review, no history, and no way to tell what is actually deployed. Keeping the job body somewhere versioned, and deploying it by running a script rather than editing in place, costs nothing and avoids that.

Worth testing before any of it is designed: whether that server has outbound internet at all. It is a local business server and may well be firewalled to web traffic only.

## Still open

Requests have `exported_at` and `export_ref` for the job that pulls them into the desktop app, and nothing writes them yet. The ERP side needs a unique constraint on the reference so a retried run cannot create the same request twice.

That job must take only requests with `status = 'confirmed'`, `'ready'` or `'collected'`, never anything earlier. Anyone with a Google account can file a request, so `new` is whatever the internet sent; `confirmed` is the point where both the shop and the customer have agreed. This one condition is what keeps junk out of the client's ERP, where we cannot clean it up.

It must export `request_items.confirmed_quantity`, not `quantity`, and `requests.agreed_total`, not `total`. The second column of each pair is what the customer asked for and is kept only so the two can be shown side by side; the first is what the shop actually agreed to hand over. A job that exports the requested figures would put goods on the client's ERP that nobody promised.

Nothing reserves stock. Two customers can request the last item and both get a confirmation. Given staff confirm each request by hand that may be fine, but it should be a decision rather than an oversight.

Groups are flat by decision, not oversight, and the unused grouping tables have been removed rather than left empty. 13 groups hold 55% of the catalogue and 63 hold three articles or fewer, so browsing is lopsided and the nav is long. If that proves awkward in use, the layer is additive: a sections table and a membership table, with the views joining through them.

`product_content` is empty. Nothing has a description or a photo, and roughly 1,400 in-stock articles need both. `visible` defaults to true so the catalogue is live regardless.

The admin panel needs a role that can write our tables and only read the synced ones. Nothing enforces that yet; today everything runs as the owner.
