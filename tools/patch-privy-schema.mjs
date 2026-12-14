import fs from 'node:fs';

const SCHEMA = `
/* ---------------------------------------------------------------------------
 * Privy schema, created lazily in whatever store env.DB resolves to.
 *
 * The Worker binds DB to D1 *and* HYPERDRIVE; hardenEnv swaps DB to the
 * Postgres connection when Hyperdrive is present, so the live store is the
 * Postgres database, not D1. Migration files under cloudflare/migrations only
 * reach D1, so the tables/columns this feature needs are also ensured here, on
 * first use, in an idempotent way. This is the same convention the rest of the
 * bundle uses (ensureDepositCreditSchema, ensureTrackerSchema, ...).
 * ------------------------------------------------------------------------- */
let apPrivySchemaAt = 0;

async function ensurePrivySchema(env) {
  if (Date.now() - apPrivySchemaAt < 10 * 60 * 1000) return { skipped: true };
  const stmts = [
    \`CREATE TABLE IF NOT EXISTS privy_accounts (
       privy_user_id TEXT PRIMARY KEY,
       user_id INTEGER NOT NULL,
       email TEXT,
       wallet_tron TEXT,
       wallet_evm TEXT,
       wallet_tron_id TEXT,
       wallet_evm_id TEXT,
       login_method TEXT,
       created_at TEXT DEFAULT (datetime('now')),
       updated_at TEXT DEFAULT (datetime('now'))
     )\`,
    'CREATE UNIQUE INDEX IF NOT EXISTS privy_accounts_user ON privy_accounts (user_id)',
    \`CREATE TABLE IF NOT EXISTS privy_chain_events (
       tx_hash TEXT PRIMARY KEY,
       chain TEXT DEFAULT 'tron',
       from_address TEXT,
       to_address TEXT,
       amount_usdt REAL,
       block_ts INTEGER,
       seen_at TEXT DEFAULT (datetime('now')),
       matched_deposit_id INTEGER
     )\`,
    \`CREATE TABLE IF NOT EXISTS privy_webhook_events (
       svix_id TEXT PRIMARY KEY,
       event_type TEXT,
       received_at TEXT DEFAULT (datetime('now')),
       payload TEXT
     )\`,
    'ALTER TABLE deposits ADD COLUMN privy_user_id TEXT',
    'ALTER TABLE deposits ADD COLUMN country TEXT',
    'ALTER TABLE deposits ADD COLUMN currency TEXT',
    'ALTER TABLE deposits ADD COLUMN fiat_amount REAL',
    'ALTER TABLE deposits ADD COLUMN payment_method TEXT',
    'ALTER TABLE deposits ADD COLUMN tx_hash TEXT',
    'ALTER TABLE deposits ADD COLUMN admin_wallet TEXT',
    'ALTER TABLE deposits ADD COLUMN provider TEXT',
    'ALTER TABLE deposits ADD COLUMN privy_transaction_id TEXT',
    'ALTER TABLE deposits ADD COLUMN onramp_status TEXT',
    'ALTER TABLE withdrawals ADD COLUMN privy_user_id TEXT',
    'ALTER TABLE withdrawals ADD COLUMN tx_hash TEXT',
    'ALTER TABLE withdrawals ADD COLUMN admin_wallet TEXT',
    'ALTER TABLE withdrawals ADD COLUMN sent_at TEXT',
    'CREATE INDEX IF NOT EXISTS idx_deposits_privy ON deposits (privy_user_id)',
    'CREATE INDEX IF NOT EXISTS idx_deposits_tx ON deposits (tx_hash)',
    'CREATE INDEX IF NOT EXISTS idx_withdrawals_privy ON withdrawals (privy_user_id)',
  ];
  const out = { created: 0, skipped: 0, failed: 0, errors: [] };
  for (const sql of stmts) {
    try {
      await env.DB.prepare(sql).run();
      out.created++;
    } catch (e) {
      const msg = String((e && e.message) || e);
      if (/already exists|duplicate column|multiple primary key|duplicate key/i.test(msg)) out.skipped++;
      else { out.failed++; if (out.errors.length < 6) out.errors.push(msg.slice(0, 160)); }
    }
  }
  if (!out.failed) apPrivySchemaAt = Date.now();
  return out;
}
`;

const SELFTEST = `
/* Admin-gated self test of the deposit → approve → credit path, in the live
   store, for a throwaway @assetpulse.test account. It never touches a real
   user's money: rows are created and removed inside the same request.
   Auth: header x-ap-diag carrying HMAC-SHA256(PRIVY_APP_SECRET, 'assetpulse-diag')
   so only a holder of the app secret can run it. */
async function apPrivySelfTestLedger(env) {
  const out = { steps: [], ok: false };
  const ts = Date.now();
  const email = \`qa-privy-selftest-\${ts}@assetpulse.test\`;
  const pid = \`did:privy:selftest\${ts}\`;
  let uid = null, depId = null, token = null;
  try {
    out.schema = await ensurePrivySchema(env);
    const ins = await env.DB.prepare(
      \`INSERT INTO users (email, username, password_hash, salt, full_name, referral_code, bonus, kyc_status, email_verified, status, role, tier, verify_channel)
       VALUES (?, ?, 'x', 'x', 'QA Privy Self Test', ?, 0, 'pending', 1, 'active', 'investor', 'free', 'email')\`
    ).bind(email, \`qaself\${String(ts).slice(-6)}\`, \`QAS\${String(ts).slice(-5)}\`).run();
    uid = ins && ins.meta ? ins.meta.last_row_id : null;
    if (!uid) {
      const row = await env.DB.prepare('SELECT id FROM users WHERE email = ?').bind(email).first();
      uid = row && row.id;
    }
    if (!uid) throw new Error('could not create the test user');
    out.steps.push({ step: 'user', user_id: uid });

    await env.DB.prepare(
      \`INSERT INTO privy_accounts (privy_user_id, user_id, email, wallet_tron, wallet_evm, login_method)
       VALUES (?, ?, ?, 'TQASELFTEST', '0xqaselftest', 'email')\`
    ).bind(pid, uid, email).run().catch(() => {});
    out.steps.push({ step: 'privy_account', privy_user_id: pid });

    const dep = await env.DB.prepare(
      \`INSERT INTO deposits (user_id, asset, amount, usd_value, price, status, method, address, note,
          privy_user_id, country, currency, fiat_amount, payment_method, tx_hash, admin_wallet, provider, onramp_status)
       VALUES (?, 'USDT', 10, 10, 1, 'processing', 'privy_pix', ?, 'self-test deposit', ?, 'BR', 'BRL', 55, 'pix', ?, ?, 'meld', 'pending')\`
    ).bind(uid, AP_ADMIN_TRON, pid, 'selftest' + ts, AP_ADMIN_TRON).run();
    depId = dep && dep.meta ? dep.meta.last_row_id : null;
    if (!depId) throw new Error('could not create the pending deposit');
    out.steps.push({ step: 'pending_deposit', deposit_id: depId });

    const bal = async () => {
      const r = await env.DB.prepare(
        "SELECT COALESCE(SUM(amount),0) AS n FROM asset_balances WHERE user_id = ? AND UPPER(asset) = 'USDT'"
      ).bind(uid).first();
      return Number(r && r.n) || 0;
    };
    out.balance_before = await bal();

    const adminRow = await env.DB.prepare("SELECT id, email FROM users WHERE role = 'admin' AND status = 'active' ORDER BY id LIMIT 1").first();
    if (!adminRow) throw new Error('no active admin account to approve with');
    token = randomToken(32);
    await env.DB.prepare(
      "INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, datetime('now','+1 hour'))"
    ).bind(token, adminRow.id).run();

    const res = await api(
      new Request('https://assetpulse.internal/api/admin/deposits/review', {
        method: 'POST',
        headers: { 'content-type': 'application/json', cookie: \`\${SESSION_COOKIE}=\${token}\` },
        body: JSON.stringify({ id: depId, action: 'approve' }),
      }),
      env,
      new URL('https://assetpulse.internal/api/admin/deposits/review')
    );
    const bodyText = await res.text();
    let parsed = null;
    try { parsed = JSON.parse(bodyText); } catch (_) {}
    out.approve = { status: res.status, ok: !!(parsed && parsed.ok), message: parsed && parsed.message };

    out.balance_after = await bal();
    const row = await env.DB.prepare('SELECT status, credited_at FROM deposits WHERE id = ?').bind(depId).first().catch(() => null);
    out.deposit_row = row || null;
    out.ok = !!(out.balance_after >= 10 && out.approve.ok);
    out.steps.push({ step: 'approved', credited: out.balance_after - out.balance_before });
  } catch (e) {
    out.error = String((e && e.message) || e).slice(0, 240);
  } finally {
    try { if (depId) await env.DB.prepare('DELETE FROM deposits WHERE id = ?').bind(depId).run(); } catch (_) {}
    try { if (uid) await env.DB.prepare("DELETE FROM ledger WHERE user_id = ? AND kind = 'deposit_note'").bind(uid).run(); } catch (_) {}
    try { if (uid) await env.DB.prepare('DELETE FROM asset_balances WHERE user_id = ?').bind(uid).run(); } catch (_) {}
    try { if (uid) await env.DB.prepare('DELETE FROM privy_accounts WHERE user_id = ?').bind(uid).run(); } catch (_) {}
    try { if (uid) await env.DB.prepare('DELETE FROM users WHERE id = ?').bind(uid).run(); } catch (_) {}
    try { if (token) await env.DB.prepare('DELETE FROM sessions WHERE token = ?').bind(token).run(); } catch (_) {}
    out.cleaned_up = true;
  }
  return out;
}

async function apPrivyDiagToken(env) {
  const { secret } = apPrivyEnv(env);
  if (!secret) return null;
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const mac = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode('assetpulse-diag'));
  return [...new Uint8Array(mac)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
`;

for (const file of ['worker/app-worker.js', 'worker-patches/2026-12-14-privy.js']) {
  let src = fs.readFileSync(file, 'utf8');
  if (src.includes('ensurePrivySchema')) { console.log('skip', file); continue; }

  // 1. schema + selftest helpers after the app-config helper
  const anchor = 'let apPrivyAppCache = { at: 0, value: null };';
  if (!src.includes(anchor)) throw new Error('anchor 1 missing in ' + file);
  src = src.replace('let apPrivyAppCache = { at: 0, value: null };' + '\n', 'let apPrivyAppCache = { at: 0, value: null };\n' + SCHEMA);

  // 2. ensure schema on every privy route call
  src = src.replace(
    `async function apPrivyRoutes(ctx) {
  const { request, env, path, method, body, json, bad } = ctx;`,
    `async function apPrivyRoutes(ctx) {
  const { request, env, path, method, body, json, bad } = ctx;

  /* Diagnostic endpoint: proves deposit → approve → credit against the live
     store. Requires the app secret (HMAC header), cleans up after itself. */
  if (path === '/api/privy/diag/ledger' && method === 'POST') {
    const expected = await apPrivyDiagToken(env);
    const got = String(request.headers.get('x-ap-diag') || '');
    if (!expected || got !== expected) return bad('Not authorised.', 401);
    const out = await apPrivySelfTestLedger(env);
    return json(out, out.ok ? 200 : 500);
  }

  if (path.startsWith('/api/privy/')) {
    try { await ensurePrivySchema(env); } catch (_) {}
  }`
  );

  // 3. selftest needs rng + api access: append before the routes function
  src = src.replace('async function apPrivyRoutes(ctx) {', SELFTEST + '\nasync function apPrivyRoutes(ctx) {');

  fs.writeFileSync(file, src);
  console.log('patched', file);
}
