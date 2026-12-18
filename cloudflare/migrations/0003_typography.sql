CREATE TABLE IF NOT EXISTS typography_sessions (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  revision INTEGER NOT NULL,
  backup_revision INTEGER NOT NULL DEFAULT 0,
  preview_url TEXT NOT NULL, snapshot_json TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS typography_sessions_updated ON typography_sessions(updated_at DESC);
