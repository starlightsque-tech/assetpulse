/* Seed the scratch database with the production schema for the tables the admin
   console touches, plus one admin user and one session token. Nothing here is
   stubbed in the code path — requireAdmin still validates the session. */
import { makeD1 } from './d1-sqlite.mjs';

const DBFILE = process.env.E2E_DB || '/tmp/ap-e2e.db';
const TOKEN = process.env.E2E_TOKEN || 'e2e-admin-token';
const db = makeD1(DBFILE)._db;

const ddl = `
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL UNIQUE, password_hash TEXT NOT NULL, salt TEXT NOT NULL,
  full_name TEXT NOT NULL, country TEXT, role TEXT NOT NULL DEFAULT 'investor',
  bonus REAL NOT NULL DEFAULT 10, created_at TEXT NOT NULL DEFAULT (datetime('now')),
  kyc_status TEXT NOT NULL DEFAULT 'verified', auto_reinvest INTEGER NOT NULL DEFAULT 1,
  currency TEXT NOT NULL DEFAULT 'CAD', username TEXT, phone TEXT,
  tier TEXT NOT NULL DEFAULT 'free', avatar TEXT, email_verified INTEGER NOT NULL DEFAULT 0,
  verify_token TEXT, reset_token TEXT, reset_expires TEXT, last_seen TEXT,
  status TEXT NOT NULL DEFAULT 'active', referral_code TEXT, referred_by INTEGER,
  first_deposit_at TEXT, pin_hash TEXT, pin_salt TEXT, card_tier TEXT, tier_since TEXT,
  lang TEXT NOT NULL DEFAULT 'en', reinvest_slots INTEGER NOT NULL DEFAULT 2,
  reinvest_used INTEGER NOT NULL DEFAULT 0, reinvest_armed INTEGER NOT NULL DEFAULT 0,
  wheel_spins_available INTEGER NOT NULL DEFAULT 0, wheel_last_grant_at TEXT,
  telegram_chat_id TEXT, telegram_username TEXT, verify_channel TEXT DEFAULT 'email', language TEXT
);
CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY, user_id INTEGER NOT NULL, created_at TEXT NOT NULL DEFAULT (datetime('now')),
  expires_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS audit_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER, action TEXT, detail TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
`;

db.exec(ddl);

db.prepare(`INSERT OR IGNORE INTO users (email, password_hash, salt, full_name, role, username, email_verified, status, kyc_status, tier)
  VALUES ('owner@e2e.local', 'x', 'x', 'E2E Owner', 'admin', 'e2eowner', 1, 'active', 'verified', 'unlimited')`).run();
const id = db.prepare(`SELECT id FROM users WHERE email = 'owner@e2e.local'`).get().id;
db.prepare(`INSERT OR REPLACE INTO sessions (token, user_id, expires_at) VALUES (?, ?, datetime('now', '+7 days'))`).run(TOKEN, id);
console.log(JSON.stringify({ db: DBFILE, adminId: id, token: TOKEN }));
