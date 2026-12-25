# Docker: the local databases

Everything that runs in a container lives here. The schema itself is in `../db`.

Their production DB is `BANESTA` on a local server at their site, reachable only by Google Remote Desktop. We develop against a copy of it in Docker.

## What is running now

A copy of `BANESTA` is attached in the local container, from the Sep 2024 `.mdf` that was already sitting in `banesta-api/docker/`. Those files are copied into `dbfiles/` so this project owns them, and `dbfiles/` is gitignored: 539 MB of a live business database has no place in the repo. 90 tables, Macedonian_FYROM_100_CI_AI collation.

```
colima start --profile intel
export DOCKER_HOST="unix:///Users/knushesk/.colima/intel/docker.sock"
docker compose up -d
```

Connect on `localhost:14333`, user `sa`, password `YourStrong!Passw0rd`, database `BANESTA`. Port 14333 and the compose project name `banesta-store` keep this stack clear of `banesta-api`, which owns `mssql_server` on 1433; the two can run side by side. The image tag is the Netcetera mirror one because that is what is cached in the `intel` VM; off VPN that VM cannot reach any registry, so do not change the tag without pulling a replacement first. It has to be the `intel` profile: the SQL Server image is x86_64 only.

## Attaching a copy

Put the `.mdf` and `.ldf` in `dbfiles/` and start the stack. `mssql/entrypoint.sh` copies anything it finds there into SQL Server's data directory on first boot, but it does not attach it — that is one statement:

```sql
CREATE DATABASE [BANESTA] ON (FILENAME = N'/var/opt/mssql/data/BANESTA.mdf'),
                             (FILENAME = N'/var/opt/mssql/data/BANESTA_log.ldf')
FOR ATTACH;
```

Run it however you like; from here that is:

```
docker compose exec -T mssql /opt/mssql-tools18/bin/sqlcmd -S localhost -U sa -P 'YourStrong!Passw0rd' -C -Q "<the statement above>"
```

With no `.ldf`, use `FOR ATTACH_REBUILD_LOG` and name only the `.mdf`.

Note the copy only happens when the data directory does not already hold a file of that name, so dropping a newer `.mdf` into `dbfiles/` over a stack that has already run will not pick it up. Remove the volume first (`docker compose down` then `docker volume rm banesta-store_mssql-data`), which also discards the attached database.

## Refreshing from production

The local copy is Sep 2024. Against production today it is missing 8 tables (`AKAUNTI`, `ARHIVA`, `PREFRLIBARKOD`, `TIPFISKALNOPLAKANJE`, and the 2025/2026 `ANALITIKI_MAG*` pairs) and 4 columns (`ARTIKLI.AKTIVEN`, `FAKTURA.IZNOSKARTICA`, `FAKTURA.IZNOSKES`, `FAKTURA.PLATIFISKALEN`). Everything else matches.

When a fresh copy is wanted, detach `BANESTA` in SSMS, copy the `.mdf` and `.ldf` back over the remote session into `dbfiles/`, and reattach it on their side. That takes their database offline and stops the desktop app while the files copy, so it is a job for after the shop closes at 17:00.

A Full backup (SSMS, right-click `BANESTA`, Tasks, Back Up, to disk, Compression under Media Options) avoids the downtime entirely and gives a single smaller file. Restoring a `.bak` into this container needs `RESTORE FILELISTONLY` to read the logical names and a `WITH MOVE` clause per file, which is why detaching is the simpler route now.

`../db/01-inventory.sql` is the read-only script that produced the schema inventory in `../debug/DB`. Run it in SSMS on their server whenever we need to see what changed.
