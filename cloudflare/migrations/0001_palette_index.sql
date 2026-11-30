CREATE TABLE IF NOT EXISTS palette_sessions (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  revision INTEGER NOT NULL,
  backup_revision INTEGER NOT NULL DEFAULT 0,
  preview_url TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS palette_sessions_updated ON palette_sessions(updated_at DESC);
