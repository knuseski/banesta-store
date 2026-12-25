-- One row per sync run, so a silent failure is visible. Without this nobody notices the catalogue
-- froze three weeks ago.
CREATE TABLE sync_runs (
    id                bigserial PRIMARY KEY,
    source            text NOT NULL,
    started_at        timestamptz NOT NULL DEFAULT now(),
    finished_at       timestamptz,
    status            text NOT NULL DEFAULT 'running'
                      CHECK (status IN ('running', 'ok', 'failed')),
    rows_upserted     int NOT NULL DEFAULT 0,
    rows_deactivated  int NOT NULL DEFAULT 0,
    error             text
);
CREATE INDEX sync_runs_recent_idx ON sync_runs (source, started_at DESC);

-- The sync COPYs raw rows here, one JSON object per line, then upserts from it inside one
-- transaction. Keeping the landing separate means a half-finished transfer never leaves the live
-- tables partly updated. Truncated at the start of every entity load, so it holds one entity at a
-- time and COPY can target it with no other columns to fill.
CREATE UNLOGGED TABLE sync_inbox (
    payload jsonb NOT NULL
);
