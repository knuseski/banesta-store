#!/bin/bash
set -euo pipefail

DATA_DIR=/var/opt/mssql/data
SRC_DIR=/source
mkdir -p "$DATA_DIR"

# Copy any .mdf/.ldf dropped into ./dbfiles over to SQL Server's data dir, once.
# The named volume keeps them afterwards, so restarts don't re-copy.
if [ -d "$SRC_DIR" ]; then
  shopt -s nullglob
  for f in "$SRC_DIR"/*.mdf "$SRC_DIR"/*.ldf "$SRC_DIR"/*.MDF "$SRC_DIR"/*.LDF; do
    base=$(basename "$f")
    if [ ! -f "$DATA_DIR/$base" ]; then
      echo "[entrypoint] copying $base into $DATA_DIR"
      cp "$f" "$DATA_DIR/$base"
    fi
  done
  shopt -u nullglob
fi

exec /opt/mssql/bin/sqlservr
