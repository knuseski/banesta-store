# banesta-store

The shop. Next.js 16 (App Router) on React 19, Tailwind v4, talking to Postgres with `pg`. No separate API service: reads are server components querying the database directly, writes are route handlers.

## Running it

The database has to be up first — see `docker/README.md`. Then:

```
npm install
npm run dev
```

`.env.local` holds `DATABASE_URL` and the admin sign-in settings; `.env.example` shows every variable with a note on where its value comes from. The shop runs without the sign-in ones — only `/admin` needs them.

|                    |                                                                           |
| ------------------ | ------------------------------------------------------------------------- |
| `npm run dev`      | the app, API routes included: there is no second process to start         |
| `npm run build`    | production build, which also typechecks                                   |
| `npm run lint`     | ESLint                                                                    |
| `npm run prettier` | format everything prettier owns                                           |
| `npm test`         | the suite. The database tests skip when nothing answers at `DATABASE_URL` |

## How it is put together

**Reads are server components.** `app/page.tsx` and `app/proizvod/[id]/page.tsx` call `lib/catalogue.ts` directly and render HTML on the server. There is no `/api/products` because nothing needs one: no fetch, no CORS, no serialization, and the catalogue is in the HTML for search engines. If something outside the browser ever needs the data, a route handler can be added without changing any of this.

**Writes are route handlers.** `POST /api/requests` creates a request; `PATCH /api/admin/categories/[id]` flips a category's visibility.

**Every read goes through the `v_*` views.** They already apply the admin's visibility switches, the display-name overrides and the ERP's active flags, so no query here repeats those rules. That is also why there is no ORM: the views are the data layer and `pg` just runs SQL against them.

**The browser never sets a price.** `POST /api/requests` takes product ids and quantities only; names, prices and VAT are read from the database inside the transaction and snapshotted onto the request lines. A tampered payload cannot change what the shop agrees to charge, and a later sync changing the ERP price cannot change what was already agreed.

## Departures from the old Vite app worth knowing

**PrimeReact is not used here.** Every PrimeReact component is client-side, which would have pushed the catalogue pages out of server rendering and cost the SEO that motivated the move to Next. The components that were in use — Card, Button, Tag — are a few lines of Tailwind each. It is worth adding back for the admin screens if they grow to need a real DataTable.

**There is no payment.** The basket produces a request, the shop confirms it by hand, and the customer pays on collection. The old `CheckoutPage` collected a card number and CVV into unused state; nothing of that kind exists here and none should be added.

**Money is formatted by hand** in `lib/format.ts` rather than with `Intl`, so a server render and a client render always produce the same string. Intl output can differ between the Node build and the browser, which shows up as a hydration mismatch rather than as a wrong number.

**The basket is an external store.** `lib/cart.tsx` reads localStorage through `useSyncExternalStore` instead of copying it into state inside an effect, so the server render and the first client render agree without a hydration dance, and two open tabs stay in step.

## Not done yet

**No images and no descriptions.** `product_content` is empty, so every card shows a placeholder. Roughly 1,400 in-stock articles need both.

**Latin-typed Macedonian does not match.** Searching `prskalki` finds nothing; `прскалки` works. Plenty of customers type the first way, so a transliteration step in `f_search_text` is worth adding.

## Accounts and roles

Sign-in is Google only, and anyone can use it: an account appears the first time someone signs in, with role `user`. Making a request needs an account, so every request has an owner, and the customer follows it at `/moi-baranja`.

`proxy.ts` is the gate, covering `/admin`, `/api/admin`, `/baranje`, `/moi-baranja` and `/api/requests`. Role and status are read from Postgres on each request, not from the cookie, so blocking an account or removing its admin role takes effect immediately.

Admins manage people at **/admin/korisnici**: everything is read-only except the role and the block switch. The last active admin cannot be demoted or blocked, since that would leave nobody able to promote anyone.

Four variables:

|                        |                                                                                                                                                                                                              |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `AUTH_SECRET`          | signs the session cookie. `node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"`                                                                                                   |
| `GOOGLE_CLIENT_ID`     | from a Google Cloud OAuth client                                                                                                                                                                             |
| `GOOGLE_CLIENT_SECRET` | the same client                                                                                                                                                                                              |
| `ADMIN_EMAILS`         | the bootstrap. An address here is promoted to admin on its first sign-in, which is how the first admin exists; after that the users page decides, and a demotion sticks even if the address is still listed. |

To create the OAuth client: Google Cloud Console → Google Auth Platform → Clients → Create client → Web application. Add every origin as an **Authorised redirect URI**, each ending in `/api/auth/callback`:

```
http://localhost:3000/api/auth/callback
https://<the Vercel domain>/api/auth/callback
```

A redirect URI that is not registered exactly, trailing path included, fails with `redirect_uri_mismatch`. Leave _Authorised JavaScript origins_ empty; this is a server-side flow.

While the consent screen is in **Testing**, only addresses listed under _Audience → Test users_ can sign in at all — which is the whole customer base, so this has to be published before the shop is open to the public. Publishing needs a verified domain, and `vercel.app` cannot be verified: a real domain is a prerequisite for going live, not a nicety. The 7-day refresh-token expiry that Testing normally imposes does not affect us, since no refresh token is ever requested or stored.

Sessions last twelve hours.

## Spam

Requests need an account, which is most of the defence. On top of that `lib/requests.ts` caps a request at 100 lines and 10,000 of any one article, and allows 10 requests per account per hour. None of this stops someone with many Google accounts; it stops a loop in a script and it stops a typo.

The strongest remaining control is on the other side: the MSSQL job should pull only `confirmed` requests into the ERP, so nothing reaches the client's system without a person approving it in the panel.

## Deploying

### 1. The database, on DigitalOcean

Create the Postgres cluster in the region nearest the users — Frankfurt, not a US default, or every query crosses the Atlantic twice.

Create the database, then apply the migrations in order:

```
for f in db/postgres/migrations/V*.sql; do psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f "$f"; done
```

That leaves the schema with no catalogue in it. Loading it is a job on their server, not anything in this repo — `db/postgres/README.md` sets out what that job has to do and the three rules it cannot skip.

Two things to get right on DO specifically. **Use the connection pool endpoint, not the direct one** — serverless functions open a connection per invocation and a direct connection limit is exhausted within minutes under any load; the pooled port is 25061. And **Vercel has no stable outbound IP** on normal plans, so DO's trusted-sources allowlist cannot name it: the cluster ends up reachable from any IP with SSL and a password. That is survivable with a strong password and a restricted role, but it is the weakest point in the setup and worth a deliberate decision rather than a default.

Their SQL Server Agent job will need to reach the same cluster, so a public endpoint is needed regardless.

### 2. The app, on Vercel

Import the GitHub repo; the app is at the repo root, so leave Root Directory alone. Pick the same region as the database. Set `DATABASE_URL` to the pooled connection string, and the four sign-in variables above — then add `https://<domain>/api/auth/callback` to the Google client's redirect URIs, since the Vercel domain is not known until the first deploy.

Set `AUTH_URL` to the public origin as well. Without it the callback URL is derived from the incoming request, which works but means a preview deployment and production disagree about where Google should return to.

Everything the shop reads is dynamic, so there is nothing to revalidate and no cache to bust after the catalogue changes.
