# Database

The schema the shop runs on, and the scripts used to work out what the client's ERP actually holds. Nothing here runs anything: the containers are in `../docker`.

`postgres/migrations/` — the six migrations, Flyway-named, applied in order. `postgres/README.md` explains the design, the ownership rule that keeps our content safe from a sync, and what the database-level sync job has to do.

`01-inventory.sql` — read-only, run in SSMS on their server over the remote session. It produced the schema inventory in `../debug/DB`.

`02-read-model.sql` — the first pass at mapping their ERP to a storefront, written against MSSQL before the Postgres schema existed. Superseded by the `v_*` views in `V6`, kept because it documents how each field was worked out.

`READ-MODEL.md` — the field-by-field mapping, the traps in their data, and what their ERP does not have.
