-- 2026-12-17 — Telegram admin control sessions + ☑️ terms checkbox notices.
-- The Worker self-heals these tables; this makes them explicit for D1.
CREATE TABLE IF NOT EXISTS tg_admin_sessions (
  chat_id TEXT PRIMARY KEY,
  admin_user_id INTEGER,
  thread_id INTEGER,
  user_id INTEGER,
  case_id TEXT,
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS ix_tg_admin_sessions_thread ON tg_admin_sessions (thread_id, active);
CREATE TABLE IF NOT EXISTS terms_notices (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  created_by TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  accepted_at TEXT,
  accepted_via TEXT
);
CREATE INDEX IF NOT EXISTS ix_terms_notices_user ON terms_notices (user_id, id DESC);
