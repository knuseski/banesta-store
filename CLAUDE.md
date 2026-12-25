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

## The request lifecycle

A request is a short negotiation, not a yes or no. Seven statuses, and `lib/workflow.ts` holds the only copy of the rules: which status may follow which, and which side may make the move. `canTransition` is what both the API routes and the admin's buttons are built from, so a button that appears is a move the server will accept. Add a status there and nowhere else.

The shop answers each line with `request_items.confirmed_quantity`: null is unreviewed, 0 is cannot supply, anything else is what it will hand over. That one column covers decline and partial alike, and the status follows from the numbers rather than being chosen — everything in full is `confirmed`, anything cut is `awaiting_customer`, nothing at all is `cancelled`. `statusAfterReview` decides it.

`requests.total` is what the customer asked for and never moves. `agreed_total` is what the shop will supply, recomputed from the same frozen unit prices. Both are kept so the customer sees what changed instead of a figure that quietly shrank.

Every status change and every comment lands in `request_events`. Comments marked `internal` are for the shop and are filtered out by `getEvents(id, false)`, which is what the customer's page calls; nothing else decides what they see.

Writes go through `lib/request-workflow.ts`, which re-reads the status inside the transaction with `FOR UPDATE` rather than trusting the one the page was rendered with. The customer's route takes an intent (`accept` or `decline`) rather than a status, so no client can name a move that is not theirs to make.

## Accounts and roles

Anyone can sign in with Google and gets an account with role `user`. Making a request needs one: the request is tied to the account so staff can answer it and the customer can follow it at `/moi-baranja`.

`proxy.ts` is the gate. It covers `/admin`, `/api/admin`, `/baranje`, `/moi-baranja` and `/api/requests`, so a page or route added under any of those is protected without a per-route check. It reads role and status from Postgres on every request rather than from the cookie, which is why blocking an account or taking away its admin role bites immediately instead of when the session expires. This works because `proxy.ts` runs on the Node.js runtime — Next 16 made that the only option, and it refuses route segment config in the file.

`ADMIN_EMAILS` is a bootstrap, not the authorisation model: an address on it is promoted to admin on its first sign-in, which is how the first admin exists at all. After that the users page decides, and a demotion sticks even if the address is still listed. No admin is seeded in a migration, because the repository is public.

The guard in `lib/users.ts` refuses the change that would leave no active admin. Without it the only way back in would be a database client.

`lib/auth.ts` holds the cookie and must stay free of `next/headers`, which the proxy cannot import; `lib/session.ts` is the server-component side and is where `getCurrentUser` and `getAdminUser` live. There is no password column and none should be added while sign-in goes through Google.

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
