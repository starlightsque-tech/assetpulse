import sqlite3, datetime
db = sqlite3.connect(':memory:')
c = db.cursor()
c.execute("""CREATE TABLE stock_holdings (
  id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, stock_id INTEGER NOT NULL,
  symbol TEXT NOT NULL, stock_name TEXT NOT NULL, shares REAL NOT NULL DEFAULT 0, amount REAL NOT NULL,
  price REAL NOT NULL DEFAULT 0, return_percent REAL NOT NULL DEFAULT 0, duration_days INTEGER NOT NULL DEFAULT 30,
  started_at TEXT NOT NULL DEFAULT (datetime('now')), ends_at TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active', payout REAL, settled_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')))""")
c.execute("ALTER TABLE stock_holdings ADD COLUMN fee_percent REAL DEFAULT 10")
c.execute("ALTER TABLE stock_holdings ADD COLUMN plan_percentage REAL DEFAULT 100")
c.execute("ALTER TABLE stock_holdings ADD COLUMN profit REAL")
c.execute("ALTER TABLE stock_holdings ADD COLUMN exit_price REAL")
c.execute("ALTER TABLE stock_holdings ADD COLUMN fee_paid REAL")

# the fixed buy INSERT, exactly as in the worker
c.execute("""INSERT INTO stock_holdings (user_id, stock_id, symbol, stock_name, shares, amount, price, return_percent,
             duration_days, started_at, ends_at, status, payout, profit, exit_price, settled_at, fee_percent, plan_percentage)
           VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, datetime('now'), datetime('now', '+' || ? || ' days'), 'active', NULL, NULL, NULL, NULL, ?, ?)""",
          (7, 1, 'TSLA', 'Tesla, Inc.', 0.42, 100, 238.0, 30, 30, 10, 100))
row = c.execute("SELECT status, payout, profit, settled_at, started_at, ends_at, datetime(ends_at) > datetime('now') FROM stock_holdings").fetchone()
print("after buy:", row)

# simulate legacy wrongly-matured rows (what the buggy live build wrote)
c.execute("""INSERT INTO stock_holdings (user_id, stock_id, symbol, stock_name, shares, amount, price, duration_days, ends_at, status, payout, profit)
             VALUES (7,1,'TSLA','Tesla, Inc.',0.42,100,238,30,datetime('now','+30 days'),'matured',100,0)""")
c.execute("""INSERT INTO stock_holdings (user_id, stock_id, symbol, stock_name, shares, amount, price, duration_days, ends_at, status, payout, profit)
             VALUES (7,1,'TSLA','Tesla, Inc.',2.1,500,238,30,datetime('now','+30 days'),'matured',500,0)""")
# a genuine completed row that must never be touched
c.execute("""INSERT INTO stock_holdings (user_id, stock_id, symbol, stock_name, shares, amount, price, duration_days, ends_at, status, payout, profit, settled_at)
             VALUES (7,1,'TSLA','Tesla, Inc.',1,238,238,30,datetime('now','-1 day'),'completed',250,12,datetime('now','-1 day'))""")
print("before repair:", c.execute("SELECT id,status,ends_at FROM stock_holdings ORDER BY id").fetchall())

c.execute("""UPDATE stock_holdings
          SET status = 'active', payout = NULL, profit = NULL, exit_price = NULL, fee_paid = NULL, settled_at = NULL
        WHERE status NOT IN ('active', 'sold')
          AND (settled_at IS NULL OR settled_at = '')
          AND datetime(ends_at) > datetime('now')""")
print("after repair :", c.execute("SELECT id,status,payout,profit,settled_at FROM stock_holdings ORDER BY id").fetchall())
print("settle now would pick:", c.execute("SELECT id FROM stock_holdings WHERE status='active' AND datetime(ends_at) <= datetime('now')").fetchall())

# a genuinely expired cycle matures only once its ends_at passes
c.execute("UPDATE stock_holdings SET ends_at = datetime('now','-1 minute') WHERE id = 1")
print("settle after cycle end:", c.execute("SELECT id FROM stock_holdings WHERE status='active' AND datetime(ends_at) <= datetime('now')").fetchall())
