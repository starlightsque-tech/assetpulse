-- 2026-12-16 — deposit/withdrawal approval alerts channel preference + delivery log.
-- Users choose auto (Telegram if linked, otherwise email), telegram, or email.
-- The Worker self-heals the column too; this file makes it explicit in D1.
ALTER TABLE users ADD COLUMN notify_channel TEXT DEFAULT 'auto';
CREATE TABLE IF NOT EXISTS notification_delivery_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER,
  channel TEXT,
  template TEXT,
  title TEXT,
  status TEXT,
  error TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS ix_notification_delivery_user ON notification_delivery_log (user_id, id DESC);
