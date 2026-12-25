# CLAUDE.md

Guidance for Claude Code working in this repository.

## What this is

The web shop for Banesta, an irrigation-equipment retailer in Prilep. Their stock and prices live in a Windows desktop ERP backed by SQL Server on a local machine at their site; this shop is a read-only storefront over a Postgres mirror of that catalogue, plus a request flow.

It takes no payment. A customer builds a request, the shop records it, and they collect and pay in person. Nothing here enters the client's fiscal chain, and no payment fields belong in these tables or forms.

## Layout

`app/`, `components/`, `lib/` are the Next app, at the repo root. `db/` holds the Postgres migrations and the SSMS scripts used to work out their ERP. `docker/` runs the local SQL Server and Postgres. `debug/` is scratch, gitignored, and holds exports pulled off their server.

## Stack

Next.js 16 (App Router, Turbopack) on React 19, Tailwind v4, `pg` against Postgres. No ORM: the queries read SQL views, which an ORM would fight rather than help. No PrimeReact, deliberately, since every PrimeReact component is client-side and pushing the catalogue into the browser would cost the server rendering that justifies Next here.

`npm run dev` starts everything, API routes included. There is no separate backend process.

## How it is put together

Reads are server components calling `lib/catalogue.ts` directly. There is no `/api/products` because nothing needs one. Writes are route handlers: `POST /api/requests` and `PATCH /api/admin/categories/[id]`.

The browser never sends a price. `createRequest` takes product ids and quantities, reads prices from the database inside the transaction, and snapshots name, unit, price and VAT onto each line, so a later sync cannot change what was already agreed. Keep it that way.

## Admin access

`/admin` and `/api/admin/*` are behind Google sign-in, enforced in `proxy.ts` so a page or route added under either prefix is covered without anyone remembering to guard it. `ADMIN_EMAILS` is the whole authorisation model: an address on that list gets in, anything else does not, and an empty list lets nobody in. The list is re-read on every request, so removing someone takes effect immediately rather than when their session expires.

`lib/auth.ts` holds the session cookie and the allowlist and must stay free of `next/headers`, which middleware cannot import; `lib/session.ts` is the server-component side. Both use Web Crypto rather than `node:crypto`, because middleware runs on the Edge runtime.

There is no auth library and no user table. Staff are a handful of Google accounts, and the sessions are signed cookies, so nothing about sign-in touches Postgres.

## Database rules

Two kinds of table, and the distinction matters. Tables mirroring their ERP (`products`, `categories`, `brands`) are disposable: a sync owns them and may rewrite any row. Tables holding our own work (`product_content`, `category_settings`, `product_images`, `requests`) are never touched by a sync. Authored descriptions, images and the admin's visibility switches live in the second kind for that reason. Never add an authored column to a synced table.

The `v_*` views apply the visibility and fallback rules once. Query those, not the base tables.

Categories are their ERP groups exactly as they come, flat and uncurated, all 193 of them. Staff hide the non-sellable ones in the admin panel rather than through a mapping in code.

Macedonian text folds through the `mk_icu` collation and `f_search_text`, never `lower()`, which leaves Cyrillic untouched under the cluster's C locale.

## Checks

`npm run build` (which typechecks), `npm run lint`, `npm run prettier`, `npm test`. The database tests in `test/catalogue.test.ts` skip when nothing answers at `DATABASE_URL`; the rest always run.

## Known gaps

Search does not handle Latin-typed Macedonian: `прскалки` works, `prskalki` finds nothing.

`product_content` is empty, so every product shows a placeholder image and no description.
