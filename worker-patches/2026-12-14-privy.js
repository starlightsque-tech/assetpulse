/* ============================================================================
 * Assetpulse — Privy integration (2026-12-14)
 *
 * Server half of the Privy login / embedded-wallet / onramp deposit /
 * USDT withdrawal feature. This block is appended to worker/app-worker.js
 * (the deployed Cloudflare Worker bundle). It is intentionally self-contained
 * and only calls helpers that already exist in that bundle.
 *
 * Secrets (Cloudflare Worker environment):
 *   PRIVY_APP_SECRET           required — never shipped to the browser
 *   PRIVY_WEBHOOK_SECRET       optional — svix signing key (whsec_…)
 *   PRIVY_ADMIN_EMAIL          optional — lock approvals to one admin email
 *   TRON_PRO_API_KEY           optional — higher TronGrid rate limits
 * ========================================================================== */

const AP_PRIVY_APP_ID = 'cmxmdckq2002v0gjyra7ofd8j';
const AP_PRIVY_API = 'https://api.privy.io';
const AP_PRIVY_JWKS = `https://auth.privy.io/api/v1/apps/${AP_PRIVY_APP_ID}/jwks.json`;
const AP_ADMIN_TRON = 'TDU1sfxkTUP7KA1wcmks8BmbEA3nrHJsZk';
const AP_ADMIN_EVM = '0xF7e042300E14245dD218708D048a8fBc2F9226e1';
const AP_USDT_TRON = 'TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t';
const AP_USDT_EVM = '0xdAC17F958D2ee523a2206206994597C13D831ec7';

/* ---------------------------------------------------------------------------
 * ONE resolution point for every PRIVY_* setting.
 *
 * All /api/privy/* routes call apPrivyEnv(env) and never read process.env or a
 * second binding. The Pages project proxies /api/* to this Worker, so the
 * Pages edge worker and this Worker see the same bindings; a missing secret is
 * therefore a missing *value*, not a different env object. This helper makes
 * that explicit and tolerant of the small differences operators introduce when
 * pasting values (quotes, trailing newline, comma-separated admin list).
 * ------------------------------------------------------------------------- */
const AP_PRIVY_DEFAULT_ADMIN_EMAILS = ['admin@assetpulse.com', 'palito.com.usd@gmail.com'];

function apPrivyClean(value) {
  let v = String(value == null ? '' : value).trim();
  if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
  return v.trim();
}

function apPrivyEnv(env) {
  const e = env || {};
  const secret = apPrivyClean(e.PRIVY_APP_SECRET) || apPrivyClean(e.PRIVY_SECRET);
  const webhookSecret = apPrivyClean(e.PRIVY_WEBHOOK_SECRET) || apPrivyClean(e.PRIVY_WEBHOOK_KEY);
  const rawAdmin = apPrivyClean(e.PRIVY_ADMIN_EMAIL);
  const adminEmails = (rawAdmin ? rawAdmin.split(/[,;\s]+/) : AP_PRIVY_DEFAULT_ADMIN_EMAILS)
    .map((x) => x.toLowerCase())
    .filter(Boolean);
  return {
    appId: AP_PRIVY_APP_ID,
    secret,
    webhookSecret,
    adminEmails,
    tronApiKey: apPrivyClean(e.TRON_PRO_API_KEY),
    configured: { secret: !!secret, webhook: !!webhookSecret, admin_email: !!rawAdmin },
  };
}

let apPrivyAppCache = { at: 0, value: null };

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
    `CREATE TABLE IF NOT EXISTS privy_accounts (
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
     )`,
    'CREATE UNIQUE INDEX IF NOT EXISTS privy_accounts_user ON privy_accounts (user_id)',
    `CREATE TABLE IF NOT EXISTS privy_chain_events (
       tx_hash TEXT PRIMARY KEY,
       chain TEXT DEFAULT 'tron',
       from_address TEXT,
       to_address TEXT,
       amount_usdt REAL,
       block_ts INTEGER,
       seen_at TEXT DEFAULT (datetime('now')),
       matched_deposit_id INTEGER
     )`,
    `CREATE TABLE IF NOT EXISTS privy_webhook_events (
       svix_id TEXT PRIMARY KEY,
       event_type TEXT,
       received_at TEXT DEFAULT (datetime('now')),
       payload TEXT
     )`,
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

async function apPrivyAppConfig(env) {
  const { secret } = apPrivyEnv(env);
  if (!secret) return null;
  if (apPrivyAppCache.value && Date.now() - apPrivyAppCache.at < 10 * 60 * 1000) return apPrivyAppCache.value;
  try {
    const cfg = await apPrivyApi(env, `/v1/apps/${AP_PRIVY_APP_ID}`);
    apPrivyAppCache = { at: Date.now(), value: cfg };
    return cfg;
  } catch (_) {
    return apPrivyAppCache.value || null;
  }
}

function apPrivyOnrampAvailability(cfg) {
  const funding = (cfg && cfg.funding_config) || null;
  const methods = Array.isArray(funding && funding.methods) ? funding.methods : [];
  const options = Array.isArray(funding && funding.options) ? funding.options : [];
  const providers = [...new Set(options.map((o) => String(o && o.provider || '').toLowerCase()).filter(Boolean))];
  const enabled = !!(cfg && cfg.fiat_on_ramp_enabled);
  return {
    enabled,
    providers,
    methods,
    meld: enabled && (providers.includes('meld') || methods.includes('meld')),
    currency: funding && funding.default_recommended_currency ? funding.default_recommended_currency : null,
  };
}


let apPrivyJwks = { at: 0, keys: [] };

function apPrivyB64uBytes(value) {
  const s = String(value || '').replace(/-/g, '+').replace(/_/g, '/');
  const pad = s + '='.repeat((4 - (s.length % 4)) % 4);
  const bin = atob(pad);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
function apPrivyB64Bytes(value) {
  const bin = atob(String(value || ''));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
function apPrivyB64(bytes) {
  let s = '';
  const arr = new Uint8Array(bytes);
  for (let i = 0; i < arr.length; i++) s += String.fromCharCode(arr[i]);
  return btoa(s);
}

async function apPrivyKeys(env) {
  if (apPrivyJwks.keys.length && Date.now() - apPrivyJwks.at < 10 * 60 * 1000) return apPrivyJwks.keys;
  try {
    const cached = env.CACHE ? await env.CACHE.get('privy:jwks', 'json') : null;
    if (cached && Array.isArray(cached.keys) && cached.keys.length) {
      apPrivyJwks = { at: Date.now(), keys: cached.keys };
      return cached.keys;
    }
  } catch (_) {}
  const r = await fetch(AP_PRIVY_JWKS, { cf: { cacheTtl: 600, cacheEverything: true } });
  const j = await r.json();
  const keys = Array.isArray(j.keys) ? j.keys : [];
  if (!keys.length) throw new Error('Privy JWKS is empty');
  apPrivyJwks = { at: Date.now(), keys };
  try { if (env.CACHE) await env.CACHE.put('privy:jwks', JSON.stringify({ keys }), { expirationTtl: 3600 }); } catch (_) {}
  return keys;
}

/** Verify a Privy access token (ES256 JWT) against the app's JWKS. */
async function apPrivyVerify(request, env) {
  const raw = String(request.headers.get('authorization') || '');
  const token = raw.replace(/^Bearer\s+/i, '').trim();
  if (!token) throw Object.assign(new Error('Sign in with Privy to continue.'), { status: 401 });
  return apPrivyVerifyToken(token, env);
}

async function apPrivyVerifyToken(token, env) {
  token = String(token || '').trim();
  if (!token) throw Object.assign(new Error('Sign in with Privy to continue.'), { status: 401 });
  const parts = token.split('.');
  if (parts.length !== 3) throw Object.assign(new Error('Invalid Privy token.'), { status: 401 });
  let header = {};
  let claims = {};
  try {
    header = JSON.parse(new TextDecoder().decode(apPrivyB64uBytes(parts[0])));
    claims = JSON.parse(new TextDecoder().decode(apPrivyB64uBytes(parts[1])));
  } catch (_) {
    throw Object.assign(new Error('Invalid Privy token.'), { status: 401 });
  }
  if (header.alg !== 'ES256') throw Object.assign(new Error('Unsupported Privy token algorithm.'), { status: 401 });
  const keys = await apPrivyKeys(env);
  const jwk = keys.find((k) => k.kid === header.kid) || keys[0];
  const key = await crypto.subtle.importKey(
    'jwk',
    { kty: jwk.kty, crv: jwk.crv, x: jwk.x, y: jwk.y, ext: true },
    { name: 'ECDSA', namedCurve: 'P-256' },
    false,
    ['verify']
  );
  const ok = await crypto.subtle.verify(
    { name: 'ECDSA', hash: 'SHA-256' },
    key,
    apPrivyB64uBytes(parts[2]),
    new TextEncoder().encode(`${parts[0]}.${parts[1]}`)
  );
  if (!ok) throw Object.assign(new Error('Invalid Privy token signature.'), { status: 401 });
  if (claims.iss !== 'privy.io') throw Object.assign(new Error('Invalid Privy token issuer.'), { status: 401 });
  if (String(claims.aud) !== AP_PRIVY_APP_ID) throw Object.assign(new Error('Invalid Privy token audience.'), { status: 401 });
  if (!(Number(claims.exp) * 1000 > Date.now())) throw Object.assign(new Error('Privy session expired — sign in again.'), { status: 401 });
  if (!claims.sub) throw Object.assign(new Error('Invalid Privy token subject.'), { status: 401 });
  return claims;
}

async function apPrivyApi(env, path, init = {}) {
  const secret = apPrivyEnv(env).secret;
  if (!secret) throw Object.assign(new Error('PRIVY_APP_SECRET is not configured on the Worker.'), { status: 503 });
  const auth = 'Basic ' + btoa(`${AP_PRIVY_APP_ID}:${secret}`);
  const r = await fetch(AP_PRIVY_API + path, {
    ...init,
    headers: {
      authorization: auth,
      'privy-app-id': AP_PRIVY_APP_ID,
      'content-type': 'application/json',
      ...(init.headers || {}),
    },
  });
  const text = await r.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch (_) { data = { raw: text }; }
  if (!r.ok) {
    const msg = (data && (data.message || data.error || data.code)) || `Privy API ${r.status}`;
    throw Object.assign(new Error(String(msg).slice(0, 240)), { status: 502, privyStatus: r.status });
  }
  return data;
}

function apPrivyEmailOf(user) {
  const accounts = Array.isArray(user && user.linked_accounts) ? user.linked_accounts : [];
  for (const type of ['email', 'google_oauth', 'apple_oauth', 'github_oauth']) {
    const hit = accounts.find((a) => a && a.type === type && (a.address || a.email));
    if (hit) return String(hit.address || hit.email).toLowerCase();
  }
  return null;
}
function apPrivyWallets(user) {
  const accounts = Array.isArray(user && user.linked_accounts) ? user.linked_accounts : [];
  const wallets = accounts.filter((a) => a && a.type === 'wallet');
  const pick = (chain) => wallets.find((w) => w.chain_type === chain && w.wallet_client_type === 'privy' && w.id)
    || wallets.find((w) => w.chain_type === chain);
  const evm = pick('ethereum');
  const tron = pick('tron');
  return {
    evm: evm ? { address: evm.address, id: evm.id || evm.wallet_id || null } : null,
    tron: tron ? { address: tron.address, id: tron.id || tron.wallet_id || null } : null,
  };
}

async function apPrivyEnsureAccount(env, claims, identityUser) {
  const privyId = String(claims.sub);
  let privyUser = identityUser || await apPrivyApi(env, `/v1/users/${encodeURIComponent(privyId)}`);
  let wallets = apPrivyWallets(privyUser);
  let email = apPrivyEmailOf(privyUser);

  // Auto-provision the Tron embedded wallet on first login (server side, no popup).
  // Without PRIVY_APP_SECRET the identity token still lets the user sign in; the
  // Tron wallet is provisioned on the next login once the secret is configured.
  if (!identityUser && !wallets.tron && apPrivyEnv(env).secret) {
    try {
      const created = await apPrivyApi(env, '/v1/wallets', {
        method: 'POST',
        body: JSON.stringify({ owner: { user_id: privyId }, chain_type: 'tron' }),
      });
      if (created && created.address) wallets.tron = { address: created.address, id: created.id || null };
      privyUser = await apPrivyApi(env, `/v1/users/${encodeURIComponent(privyId)}`).catch(() => privyUser);
      wallets = apPrivyWallets(privyUser);
      if (!wallets.tron && created && created.address) wallets.tron = { address: created.address, id: created.id || null };
    } catch (e) {
      // Tron provisioning may need to be enabled in the Privy dashboard; the
      // account still works with its EVM wallet and the error is recorded.
      try { console.warn('privy tron wallet:', String(e && e.message || e)); } catch (_) {}
    }
  }
  email = email || apPrivyEmailOf(privyUser);

  let row = await env.DB.prepare('SELECT * FROM privy_accounts WHERE privy_user_id = ?').bind(privyId).first().catch(() => null);
  let user = row ? await env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(row.user_id).first().catch(() => null) : null;

  if (!user && email) {
    user = await env.DB.prepare('SELECT * FROM users WHERE lower(email) = lower(?) LIMIT 1').bind(email).first().catch(() => null);
  }
  if (!user) {
    const uname = await uniqueUsername(env, null, email || privyId.slice(-12));
    const code = await uniqueRefCode(env, uname);
    const explicitId = await allocateUserId(env);
    const salt = b642(crypto.getRandomValues(new Uint8Array(16)));
    const hash = await hashPassword(randomToken(24), salt);
    const fullName = (email ? email.split('@')[0] : 'Assetpulse investor').replace(/[._-]+/g, ' ').slice(0, 80);
    try {
      if (explicitId) {
        await env.DB.prepare(
          `INSERT INTO users (id, email, username, password_hash, salt, full_name, referral_code, bonus, kyc_status, email_verified, status, role, tier, verify_channel)
           VALUES (?, ?, ?, ?, ?, ?, ?, 0, 'pending', 1, 'active', 'investor', 'free', 'email')`
        ).bind(explicitId, email, uname, hash, salt, fullName, code).run();
      } else {
        await env.DB.prepare(
          `INSERT INTO users (email, username, password_hash, salt, full_name, referral_code, bonus, kyc_status, email_verified, status, role, tier, verify_channel)
           VALUES (?, ?, ?, ?, ?, ?, 0, 'pending', 1, 'active', 'investor', 'free', 'email')`
        ).bind(email, uname, hash, salt, fullName, code).run();
      }
    } catch (e) {
      if (!/unique|constraint/i.test(String(e && e.message || e))) throw e;
    }
    user = await env.DB.prepare('SELECT * FROM users WHERE lower(email) = lower(?) LIMIT 1').bind(email).first().catch(() => null);
    if (!user && explicitId) user = await env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(explicitId).first().catch(() => null);
  }
  if (!user) throw Object.assign(new Error('Could not create the Assetpulse account for this Privy user.'), { status: 500 });

  const acct = {
    privy_user_id: privyId,
    user_id: user.id,
    email: email || user.email || null,
    wallet_tron: wallets.tron ? wallets.tron.address : null,
    wallet_evm: wallets.evm ? wallets.evm.address : null,
    wallet_tron_id: wallets.tron ? wallets.tron.id : null,
    wallet_evm_id: wallets.evm ? wallets.evm.id : null,
    login_method: (Array.isArray(claims.amr) && claims.amr[0] && claims.amr[0].type) || 'privy',
  };
  await env.DB.prepare(
    `INSERT INTO privy_accounts (privy_user_id, user_id, email, wallet_tron, wallet_evm, wallet_tron_id, wallet_evm_id, login_method, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
     ON CONFLICT(privy_user_id) DO UPDATE SET
       user_id = excluded.user_id,
       email = COALESCE(excluded.email, privy_accounts.email),
       wallet_tron = COALESCE(excluded.wallet_tron, privy_accounts.wallet_tron),
       wallet_evm = COALESCE(excluded.wallet_evm, privy_accounts.wallet_evm),
       wallet_tron_id = COALESCE(excluded.wallet_tron_id, privy_accounts.wallet_tron_id),
       wallet_evm_id = COALESCE(excluded.wallet_evm_id, privy_accounts.wallet_evm_id),
       login_method = excluded.login_method,
       updated_at = datetime('now')`
  ).bind(acct.privy_user_id, acct.user_id, acct.email, acct.wallet_tron, acct.wallet_evm, acct.wallet_tron_id, acct.wallet_evm_id, acct.login_method).run();

  return { account: acct, user, privyUser };
}

async function apPrivyBalances(env, account) {
  const out = { tron_usdt: 0, evm_usdt: 0, tron_id: account.wallet_tron_id, evm_id: account.wallet_evm_id, errors: [] };
  const read = async (id, chain, key) => {
    if (!id) return;
    try {
      const r = await apPrivyApi(env, `/v1/wallets/${encodeURIComponent(id)}/balance?asset=usdt&chain=${encodeURIComponent(chain)}`);
      const list = Array.isArray(r && r.balances) ? r.balances : [];
      const hit = list[0];
      const val = hit && hit.display_values ? Number(hit.display_values.usdt) : 0;
      out[key] = Number.isFinite(val) ? val : 0;
    } catch (e) {
      out.errors.push(`${chain}: ${String(e && e.message || e).slice(0, 120)}`);
    }
  };
  await read(account.wallet_tron_id, 'tron', 'tron_usdt');
  await read(account.wallet_evm_id, 'ethereum', 'evm_usdt');
  return out;
}

function apPrivyUserFor(request, env) {
  return currentUser(request, env);
}


/* Admin-gated self test of the deposit → approve → credit path, in the live
   store, for a throwaway @assetpulse.test account. It never touches a real
   user's money: rows are created and removed inside the same request.
   Auth: header x-ap-diag carrying HMAC-SHA256(PRIVY_APP_SECRET, 'assetpulse-diag')
   so only a holder of the app secret can run it. */
async function apPrivySelfTestLedger(env) {
  const out = { steps: [], ok: false };
  const ts = Date.now();
  const email = `qa-privy-selftest-${ts}@assetpulse.test`;
  const pid = `did:privy:selftest${ts}`;
  let uid = null, depId = null, token = null;
  try {
    out.schema = await ensurePrivySchema(env);
    const ins = await env.DB.prepare(
      `INSERT INTO users (email, username, password_hash, salt, full_name, referral_code, bonus, kyc_status, email_verified, status, role, tier, verify_channel)
       VALUES (?, ?, 'x', 'x', 'QA Privy Self Test', ?, 0, 'pending', 1, 'active', 'investor', 'free', 'email')`
    ).bind(email, `qaself${String(ts).slice(-6)}`, `QAS${String(ts).slice(-5)}`).run();
    uid = ins && ins.meta ? ins.meta.last_row_id : null;
    if (!uid) {
      const row = await env.DB.prepare('SELECT id FROM users WHERE email = ?').bind(email).first();
      uid = row && row.id;
    }
    if (!uid) throw new Error('could not create the test user');
    out.steps.push({ step: 'user', user_id: uid });

    await env.DB.prepare(
      `INSERT INTO privy_accounts (privy_user_id, user_id, email, wallet_tron, wallet_evm, login_method)
       VALUES (?, ?, ?, 'TQASELFTEST', '0xqaselftest', 'email')`
    ).bind(pid, uid, email).run().catch(() => {});
    out.steps.push({ step: 'privy_account', privy_user_id: pid });

    const dep = await env.DB.prepare(
      `INSERT INTO deposits (user_id, asset, amount, usd_value, price, status, method, address, note,
          privy_user_id, country, currency, fiat_amount, payment_method, tx_hash, admin_wallet, provider, onramp_status)
       VALUES (?, 'USDT', 10, 10, 1, 'processing', 'privy_pix', ?, 'self-test deposit', ?, 'BR', 'BRL', 55, 'pix', ?, ?, 'meld', 'pending')`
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
        headers: { 'content-type': 'application/json', cookie: `${SESSION_COOKIE}=${token}` },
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

async function apPrivyRoutes(ctx) {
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
  }

  // ---- public config ------------------------------------------------------
  if (path === '/api/privy/config' && method === 'GET') {
    const apEnv = apPrivyEnv(env);
    const cfg = await apPrivyAppConfig(env);
    const availability = cfg ? apPrivyOnrampAvailability(cfg) : { enabled: false, providers: [], methods: [], meld: false, currency: null };
    return json({
      ok: true,
      app_id: AP_PRIVY_APP_ID,
      env: {
        source: 'worker:app',
        secret_configured: apEnv.configured.secret,
        webhook_configured: apEnv.configured.webhook,
        admin_email_locked: apEnv.configured.admin_email,
      },
      onramp_enabled: availability.enabled,
      onramp: {
        available: availability,
        providers: availability.providers.length ? availability.providers : ['meld', 'moonpay', 'stripe'],
        providers: ['meld', 'moonpay', 'stripe'],
        countries: [
          { code: 'BR', name: 'Brazil', currency: 'BRL', methods: ['PIX', 'Card'] },
          { code: 'NG', name: 'Nigeria', currency: 'NGN', methods: ['Bank', 'Card'], available: false },
          { code: 'US', name: 'United States', currency: 'USD', methods: ['Bank', 'Card'] },
          { code: 'MX', name: 'Mexico', currency: 'MXN', methods: ['Card', 'Bank'] },
          { code: 'OT', name: 'Other', currency: 'USD', methods: ['Card'] },
        ],
      },
      limits: { deposits_per_day: 10, min_usd: 10, max_usd: 10000 },
    });
  }

  // ---- session bootstrap --------------------------------------------------
  if (path === '/api/privy/session' && method === 'POST') {
    let claims = null;
    let identityUser = null;
    try { claims = await apPrivyVerify(request, env); }
    catch (e) {
      // Fallback: Privy identity token (user data ON). It is signed by the same
      // keys and carries linked_accounts, so login works even before the Worker
      // has PRIVY_APP_SECRET. Balance/Tron provisioning still need the secret.
      const idt = String(request.headers.get('x-privy-identity-token') || '').trim();
      if (!idt) return bad(e.message || 'Privy authentication failed.', e.status || 401);
      try {
        const c = await apPrivyVerifyToken(idt, env);
        const accounts = JSON.parse(c.linked_accounts || '[]');
        identityUser = { id: c.sub, linked_accounts: Array.isArray(accounts) ? accounts : [] };
        claims = c;
      } catch (e2) {
        return bad(e2.message || 'Privy authentication failed.', e2.status || 401);
      }
    }
    let ensured;
    try { ensured = await apPrivyEnsureAccount(env, claims, identityUser); }
    catch (e) { return bad(e.message || 'Could not load the Privy account.', e.status || 502); }
    const token = await createSession(env, ensured.user.id, ensured.user);
    return json(
      {
        ok: true,
        user: {
          id: ensured.user.id,
          email: ensured.user.email,
          username: ensured.user.username,
          full_name: ensured.user.full_name,
          role: ensured.user.role,
        },
        privy_user_id: claims.sub,
        wallet_tron: ensured.account.wallet_tron,
        wallet_evm: ensured.account.wallet_evm,
      },
      200,
      { 'set-cookie': sessionCookie(token) }
    );
  }

  // Everything below requires a valid Privy bearer token.
  const needsBearer = path.startsWith('/api/privy/')
    && !path.startsWith('/api/privy/admin/')
    && !path.startsWith('/api/privy/webhook')
    && !path.startsWith('/api/privy/onramp');
  let claims = null;
  let account = null;
  let user = null;
  if (needsBearer) {
    try { claims = await apPrivyVerify(request, env); }
    catch (e) { return bad(e.message || 'Sign in with Privy to continue.', e.status || 401); }
    const row = await env.DB.prepare('SELECT * FROM privy_accounts WHERE privy_user_id = ?').bind(String(claims.sub)).first().catch(() => null);
    if (!row) return bad('Privy account is not linked yet. Reload the page and sign in again.', 401);
    account = row;
    user = await env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(row.user_id).first().catch(() => null);
    if (!user) return bad('Assetpulse account not found.', 401);
  }

  if (path === '/api/privy/me' && method === 'GET') {
    const bal = await apPrivyBalances(env, account);
    const pending = await env.DB.prepare(
      "SELECT COUNT(*) AS n FROM deposits WHERE privy_user_id = ? AND status IN ('processing','pending')"
    ).bind(account.privy_user_id).first().catch(() => null);
    return json({
      ok: true,
      privy_user_id: account.privy_user_id,
      email: account.email,
      wallet_tron: account.wallet_tron,
      wallet_evm: account.wallet_evm,
      wallets: bal,
      user: { id: user.id, email: user.email, full_name: user.full_name, role: user.role },
      pending_deposits: Number(pending && pending.n) || 0,
    });
  }

  if (path === '/api/privy/balance' && method === 'GET') {
    return json({ ok: true, wallets: await apPrivyBalances(env, account) });
  }

  // ---- deposits -----------------------------------------------------------
  if (path === '/api/privy/deposits' && method === 'GET') {
    const { results } = await env.DB.prepare(
      `SELECT id, amount_usd, fiat_amount, currency, country, payment_method, provider,
              tx_hash, admin_wallet, status, onramp_status, created_at
         FROM deposits WHERE privy_user_id = ? ORDER BY id DESC LIMIT 50`
    ).bind(account.privy_user_id).all().catch(() => ({ results: [] }));
    return json({ ok: true, deposits: results || [] });
  }

  if (path === '/api/privy/deposits' && method === 'POST') {
    const b = await body();
    const usd = Number(b.amount_usd);
    const fiat = Number(b.amount_fiat) || 0;
    const country = String(b.country || '').slice(0, 40).toUpperCase() || null;
    const currency = String(b.currency || '').slice(0, 8).toUpperCase() || null;
    const payMethod = String(b.payment_method || 'card').slice(0, 24);
    const provider = String(b.provider || '').slice(0, 24) || null;
    const txHash = String(b.tx_hash || '').trim().slice(0, 128) || null;
    if (!(usd >= 10) || usd > 10000) return bad('Enter a deposit between $10 and $10,000 USD.', 400);
    const today = await env.DB.prepare(
      `SELECT COUNT(*) AS n FROM deposits WHERE privy_user_id = ? AND created_at >= datetime('now','-1 day')`
    ).bind(account.privy_user_id).first().catch(() => null);
    if ((Number(today && today.n) || 0) >= 10) return bad('Daily limit reached — 10 deposits per user per day.', 429);
    const note = `Privy ${payMethod}${provider ? ' · ' + provider : ''} · ${usd.toFixed(2)} USD → admin ${AP_ADMIN_TRON}`;
    const ins = await env.DB.prepare(
      `INSERT INTO deposits
        (user_id, asset, amount, usd_value, price, status, method, address, note,
         privy_user_id, country, currency, fiat_amount, payment_method, tx_hash, admin_wallet, provider, onramp_status)
       VALUES (?, 'USDT', ?, ?, 1, 'processing', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).bind(
      user.id, usd, usd, `privy_${payMethod.toLowerCase()}`, AP_ADMIN_TRON, note,
      account.privy_user_id, country, currency, fiat, payMethod, txHash, AP_ADMIN_TRON, provider,
      String(b.onramp_status || 'pending').slice(0, 24)
    ).run();
    const id = ins && ins.meta ? ins.meta.last_row_id : null;
    try {
      await notify2(env, user.id, {
        title: 'Deposit submitted for approval',
        body: `$${usd.toFixed(2)} via ${payMethod} is waiting for the Assetpulse team to confirm the USDT transfer.`,
        kind: 'info',
        action_url: '/deposit',
        action_lbl: 'View deposit',
      });
    } catch (_) {}
    return json({ ok: true, id, status: 'pending', message: 'Deposit recorded — it is credited after admin approval.' });
  }

  // ---- withdrawals --------------------------------------------------------
  if (path === '/api/privy/withdrawals' && method === 'GET') {
    const { results } = await env.DB.prepare(
      `SELECT id, amount, network, address, status, tx_hash, note, created_at, reviewed_at, sent_at
         FROM withdrawals WHERE privy_user_id = ? ORDER BY id DESC LIMIT 50`
    ).bind(account.privy_user_id).all().catch(() => ({ results: [] }));
    return json({ ok: true, withdrawals: results || [] });
  }

  if (path === '/api/privy/withdrawals' && method === 'POST') {
    const b = await body();
    const amount = Number(b.amount);
    const network = String(b.network || 'TRON').toUpperCase() === 'EVM' ? 'EVM' : 'TRON';
    const address = String(b.address || '').trim();
    if (!(amount >= 10)) return bad('Minimum withdrawal is 10 USDT.', 400);
    if (network === 'TRON' && !/^T[1-9A-HJ-NP-Za-km-z]{33}$/.test(address)) return bad('Enter a valid TRON (T…) address.', 400);
    if (network === 'EVM' && !/^0x[a-fA-F0-9]{40}$/.test(address)) return bad('Enter a valid EVM (0x…) address.', 400);
    const bal = await env.DB.prepare(
      "SELECT COALESCE(SUM(amount),0) AS n FROM asset_balances WHERE user_id = ? AND UPPER(asset) = 'USDT'"
    ).bind(user.id).first().catch(() => null);
    if ((Number(bal && bal.n) || 0) + 1e-9 < amount) return bad('Your USDT balance is lower than this withdrawal.', 400);
    const hold = await env.DB.prepare(
      "UPDATE asset_balances SET amount = amount - ? WHERE user_id = ? AND UPPER(asset) = 'USDT' AND amount >= ?"
    ).bind(amount, user.id, amount).run();
    if (!(Number(hold && hold.meta && hold.meta.changes) > 0)) return bad('Your USDT balance is lower than this withdrawal.', 400);
    let id = null;
    try {
      const ins = await env.DB.prepare(
        `INSERT INTO withdrawals (user_id, amount, network, address, status, note, privy_user_id, admin_wallet)
         VALUES (?, ?, ?, ?, 'processing', ?, ?, ?)`
      ).bind(user.id, amount, network, address, `Privy USDT withdrawal to ${address}`, account.privy_user_id, AP_ADMIN_TRON).run();
      id = ins && ins.meta ? ins.meta.last_row_id : null;
      try {
        await post2(env, user.id, {
          bucket: 'wab',
          kind: 'withdraw_hold',
          amount: -amount,
          asset: 'USDT',
          note: `Withdrawal — ${network} · ${address}`,
        }).run();
      } catch (_) {}
    } catch (e) {
      await env.DB.prepare(
        "UPDATE asset_balances SET amount = amount + ? WHERE user_id = ? AND UPPER(asset) = 'USDT'"
      ).bind(amount, user.id).run().catch(() => {});
      return bad('Could not create the withdrawal. Try again.', 500);
    }
    return json({
      ok: true,
      id,
      status: 'pending',
      message: 'Withdrawal request submitted. The team sends USDT manually and adds the transaction hash.',
    });
  }

  // ---- admin (cookie session + role, never the bearer alone) --------------
  if (path.startsWith('/api/privy/admin/')) {
    const gate = await requireAdmin(request, env);
    if (gate.error) return gate.error;
    const admin = gate.user;
    const gateEnv = apPrivyEnv(env);
    const who = String(admin.email || '').toLowerCase();
    if (gateEnv.configured.admin_email && !gateEnv.adminEmails.includes(who)) {
      return bad('Only a configured Assetpulse admin email may use this panel.', 403);
    }

    if (path === '/api/privy/admin/deposits' && method === 'GET') {
      const { results } = await env.DB.prepare(
        `SELECT d.*, u.email AS user_email, u.full_name
           FROM deposits d LEFT JOIN users u ON u.id = d.user_id
          WHERE d.privy_user_id IS NOT NULL
          ORDER BY d.id DESC LIMIT 200`
      ).all().catch(() => ({ results: [] }));
      return json({ ok: true, deposits: results || [] });
    }

    if (path === '/api/privy/admin/withdrawals/reject' && method === 'POST') {
      const b = await body();
      const id = Number(b.id);
      const note = String(b.note || '').slice(0, 300) || null;
      if (!id) return bad('Withdrawal id is required.', 400);
      const wd = await env.DB.prepare('SELECT * FROM withdrawals WHERE id = ? AND privy_user_id IS NOT NULL').bind(id).first();
      if (!wd) return bad('Privy withdrawal not found.', 404);
      if (!['processing', 'pending', 'approved'].includes(wd.status)) return bad(`This withdrawal is already ${wd.status}.`, 409);
      await env.DB.prepare(
        `UPDATE withdrawals SET status = 'declined', review_note = ?, reviewed_by = ?, reviewed_at = datetime('now'), updated_at = datetime('now') WHERE id = ?`
      ).bind(note, admin.email || admin.username || 'admin', id).run();
      await env.DB.prepare(
        "UPDATE asset_balances SET amount = amount + ? WHERE user_id = ? AND UPPER(asset) = 'USDT'"
      ).bind(Number(wd.amount) || 0, wd.user_id).run().catch(() => {});
      try {
        await post2(env, wd.user_id, {
          bucket: 'wab', kind: 'withdraw_refund', amount: Number(wd.amount) || 0,
          asset: 'USDT', note: `Withdrawal declined — ${Number(wd.amount).toFixed(2)} USDT returned`,
        }).run();
      } catch (_) {}
      try {
        await notify2(env, wd.user_id, {
          title: 'Withdrawal declined',
          body: `${Number(wd.amount).toFixed(2)} USDT was returned to your balance.${note ? ' Note: ' + note : ''}`,
          kind: 'error', action_url: '/withdraw', action_lbl: 'View withdrawal',
        });
      } catch (_) {}
      return json({ ok: true, message: 'Withdrawal declined and the USDT returned to the user balance.' });
    }

    if (path === '/api/privy/admin/chain-events' && method === 'GET') {
      const { results } = await env.DB.prepare(
        `SELECT * FROM privy_chain_events ORDER BY seen_at DESC LIMIT 100`
      ).all().catch(() => ({ results: [] }));
      return json({ ok: true, events: results || [] });
    }

    if (path === '/api/privy/admin/withdrawals/sent' && method === 'POST') {
      const b = await body();
      const id = Number(b.id);
      const tx = String(b.tx_hash || '').trim();
      if (!id) return bad('Withdrawal id is required.', 400);
      if (!/^[0-9a-fA-F]{16,128}$/.test(tx)) return bad('Enter a valid transaction hash.', 400);
      const wd = await env.DB.prepare('SELECT * FROM withdrawals WHERE id = ?').bind(id).first();
      if (!wd) return bad('Withdrawal not found.', 404);
      if (!['processing', 'pending', 'approved'].includes(wd.status)) return bad(`This withdrawal is already ${wd.status}.`, 409);
      await env.DB.prepare(
        `UPDATE withdrawals SET status = 'sent', tx_hash = ?, sent_at = datetime('now'), reviewed_by = ?, reviewed_at = datetime('now'), updated_at = datetime('now') WHERE id = ?`
      ).bind(tx, admin.email || admin.username || 'admin', id).run();
      try {
        await notify2(env, wd.user_id, {
          title: 'Withdrawal sent',
          body: `${Number(wd.amount).toFixed(2)} USDT was sent on ${wd.network}. Transaction: ${tx.slice(0, 12)}…`,
          kind: 'success',
          action_url: '/withdraw',
          action_lbl: 'View withdrawal',
        });
      } catch (_) {}
      return json({ ok: true, message: 'Marked as sent with the transaction hash.' });
    }
  }

  // ---- onramp availability (read-only, no redirect, no provider key) ------
  if (path === '/api/privy/onramp' && method === 'GET') {
    const apEnv = apPrivyEnv(env);
    if (!apEnv.secret) {
      return json({
        ok: true,
        enabled: false,
        reason: 'secret_missing',
        providers: [],
        methods: [],
        meld: false,
        currency: null,
      });
    }
    const cfg = await apPrivyAppConfig(env);
    const availability = cfg ? apPrivyOnrampAvailability(cfg) : { enabled: false, providers: [], methods: [], meld: false, currency: null };
    return json({ ok: true, ...availability });
  }

  // ---- Privy / svix webhook ----------------------------------------------
  if (path === '/api/privy/webhook' && method === 'POST') {
    const raw = await request.clone().text();
    const secret = apPrivyEnv(env).webhookSecret;
    const id = request.headers.get('svix-id') || '';
    const ts = request.headers.get('svix-timestamp') || '';
    const sig = request.headers.get('svix-signature') || '';
    /* No signing key yet.
       Privy only issues the svix signing key in the dashboard, and there is no
       API to create a webhook endpoint (checked against Privy's OpenAPI). The
       endpoint still acknowledges the delivery with 200 so Privy does not
       retry and auto-disable it, but it refuses to trust the payload: the event
       is stored as unverified and it can only annotate onramp_status. It can
       never credit a balance -- crediting needs an admin approval.
       With a signing key configured, an invalid signature is a hard 401. */
    if (!secret) {
      let unverified = null;
      try { unverified = raw ? JSON.parse(raw) : null; } catch (_) {}
      const type = (unverified && (unverified.type || unverified.event_type)) || 'unknown';
      if (id) {
        await env.DB.prepare(
          `INSERT OR IGNORE INTO privy_webhook_events (svix_id, event_type, payload) VALUES (?, ?, ?)`
        ).bind(id, `unverified:${type}`, raw.slice(0, 4000)).run().catch(() => {});
      }
      return json({ ok: true, received: true, verified: false, note: 'PRIVY_WEBHOOK_SECRET is not set; event stored but not trusted.' });
    }
    if (!id || !ts || !sig) return bad('Missing webhook signature headers.', 401);
    if (Math.abs(Date.now() / 1000 - Number(ts)) > 300) return bad('Webhook timestamp is outside the tolerance window.', 401);
    try {
      const keyBytes = apPrivyB64Bytes(secret.replace(/^whsec_/, ''));
      const key = await crypto.subtle.importKey('raw', keyBytes, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
      const mac = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`${id}.${ts}.${raw}`));
      const expected = `v1,${apPrivyB64(mac)}`;
      const valid = sig.split(' ').some((part) => {
        if (part.length !== expected.length) return false;
        let diff = 0;
        for (let i = 0; i < part.length; i++) diff |= part.charCodeAt(i) ^ expected.charCodeAt(i);
        return diff === 0;
      });
      if (!valid) return bad('Invalid webhook signature.', 401);
    } catch (_) {
      return bad('Invalid webhook signature.', 401);
    }
    let event = null;
    try { event = raw ? JSON.parse(raw) : null; } catch (_) {}
    const type = event && (event.type || event.event_type) || 'unknown';
    await env.DB.prepare(
      `INSERT OR IGNORE INTO privy_webhook_events (svix_id, event_type, payload) VALUES (?, ?, ?)`
    ).bind(id, type, raw.slice(0, 4000)).run().catch(() => {});
    try {
      const e = event || {};
      const tx = e.transaction_hash || e.tx_hash || (e.data && (e.data.transaction_hash || e.data.tx_hash)) || null;
      if (tx && /^[0-9a-fA-F]{16,128}$/.test(String(tx))) {
        const hit = await env.DB.prepare('SELECT id FROM deposits WHERE tx_hash = ? LIMIT 1').bind(String(tx)).first().catch(() => null);
        if (hit) {
          await env.DB.prepare("UPDATE deposits SET onramp_status = 'confirmed' WHERE id = ?").bind(hit.id).run().catch(() => {});
        }
      }
    } catch (_) {}
    return json({ ok: true, received: true, verified: true });
  }

  return null;
}

/** Poll TronGrid for USDT transfers into the admin TRON wallet. */
async function apPrivyPollAdminWallet(env) {
  const url = `https://api.trongrid.io/v1/accounts/${AP_ADMIN_TRON}/transactions/trc20?limit=50&only_confirmed=true&contract_address=${AP_USDT_TRON}`;
  const headers = { accept: 'application/json' };
  const apEnv = apPrivyEnv(env);
  if (apEnv.tronApiKey) headers['TRON-PRO-API-KEY'] = apEnv.tronApiKey;
  const r = await fetch(url, { headers });
  if (!r.ok) throw new Error(`TronGrid ${r.status}`);
  const j = await r.json();
  const rows = Array.isArray(j && j.data) ? j.data : [];
  let added = 0;
  for (const row of rows) {
    const token = String(row.token_info && row.token_info.address || '');
    if (token !== AP_USDT_TRON) continue;
    if (String(row.to || '') !== AP_ADMIN_TRON) continue;
    const tx = String(row.transaction_id || '');
    if (!tx) continue;
    const decimals = Number(row.token_info && row.token_info.decimals) || 6;
    const amount = (Number(row.value) || 0) / Math.pow(10, decimals);
    const ins = await env.DB.prepare(
      `INSERT OR IGNORE INTO privy_chain_events (tx_hash, chain, from_address, to_address, amount_usdt, block_ts)
       VALUES (?, 'tron', ?, ?, ?, ?)`
    ).bind(tx, String(row.from || ''), String(row.to || ''), amount, Number(row.block_timestamp) || null).run().catch(() => null);
    if (ins && ins.meta && Number(ins.meta.changes) > 0) added++;
    const dep = await env.DB.prepare('SELECT id FROM deposits WHERE lower(tx_hash) = lower(?) LIMIT 1').bind(tx).first().catch(() => null);
    if (dep) {
      await env.DB.prepare("UPDATE deposits SET onramp_status = 'confirmed' WHERE id = ?").bind(dep.id).run().catch(() => {});
      await env.DB.prepare('UPDATE privy_chain_events SET matched_deposit_id = ? WHERE tx_hash = ?').bind(dep.id, tx).run().catch(() => {});
    }
  }
  return { scanned: rows.length, added };
}
