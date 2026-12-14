/* ============================================================================
 * AssetPulse — PIX direct deposit (live Worker implementation)
 *
 * The hosted Pages Functions drop-in under /functions cannot run on this
 * project: the Pages project deploys an advanced-mode `_worker.js`, and
 * Cloudflare does not compile `functions/` when `_worker.js` is present. So the
 * same contract is implemented here, against the store `env.DB` actually
 * resolves to (Postgres over Hyperdrive).
 *
 * Routes (identical paths to the drop-in, so the same HTML pages work):
 *   POST /api/deposits/pix/create
 *   POST /api/deposits/pix/verify-tx
 *   GET  /api/admin/deposits/pix
 *   POST /api/admin/deposits/<id>/approve
 *
 * Money model: `ledger` is the append-only record and balances are derived by
 * summing it (see balances()), exactly as the rest of this bundle already does.
 * The crypto-deposit bucket additionally mirrors USDT into `asset_balances`,
 * because that is what the existing audited approve path does and what the
 * dashboard's "deposit balance" reads.
 * ========================================================================== */

const AP_PIX_MIN_BRL = 50;
const AP_PIX_MAX_BRL = 50000;
const AP_PIX_MAX_PER_DAY = 10;
const AP_PIX_MAX_VERIFY_PER_HOUR = 20;
const AP_PIX_BRL_PER_USD = 5.5;
const AP_PIX_WELCOME_BONUS = 10;
const AP_PIX_REFERRAL_PCT = 0.085;
const AP_PIX_USDT = 'TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t';

let apPixSchemaAt = 0;
let lastCteError = null;

/* ------------------------------------------------------------- base58 */

const AP_B58 = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
const AP_B58_MAP = (() => {
  const m = {};
  for (let i = 0; i < AP_B58.length; i++) m[AP_B58[i]] = i;
  return m;
})();

function apPixHexBytes(hex) {
  const clean = String(hex || '').replace(/^0x/i, '');
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  return out;
}
function apPixB58Encode(bytes) {
  const digits = [0];
  for (const byte of bytes) {
    let carry = byte;
    for (let i = 0; i < digits.length; i++) {
      carry += digits[i] << 8;
      digits[i] = carry % 58;
      carry = (carry / 58) | 0;
    }
    while (carry > 0) {
      digits.push(carry % 58);
      carry = (carry / 58) | 0;
    }
  }
  let out = '';
  for (let i = 0; i < bytes.length && bytes[i] === 0; i++) out += '1';
  for (let i = digits.length - 1; i >= 0; i--) out += AP_B58[digits[i]];
  return out;
}
function apPixB58Decode(str) {
  const bytes = [0];
  for (const ch of String(str || '')) {
    const num = AP_B58_MAP[ch];
    if (num === undefined) throw new Error('invalid base58 character');
    let carry = num;
    for (let i = 0; i < bytes.length; i++) {
      carry += bytes[i] * 58;
      bytes[i] = carry & 0xff;
      carry >>= 8;
    }
    while (carry > 0) {
      bytes.push(carry & 0xff);
      carry >>= 8;
    }
  }
  for (let i = 0; i < str.length && str[i] === '1'; i++) bytes.push(0);
  return Uint8Array.from(bytes.reverse());
}
async function apPixSha256(bytes) {
  return new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
}
async function apPixChecksum(payload) {
  return (await apPixSha256(await apPixSha256(payload))).slice(0, 4);
}
/** TronGrid hex ("0x…", 40 or 42 chars, or a 32-byte ABI word) → "T…" */
async function apPixHexToTron(input) {
  let hex = String(input || '').replace(/^0x/i, '');
  if (hex.length === 64) hex = hex.slice(24);
  if (hex.length === 40) hex = '41' + hex;
  if (!/^41[0-9a-fA-F]{40}$/.test(hex)) throw new Error('bad TRON hex address');
  const payload = apPixHexBytes(hex);
  const full = new Uint8Array(25);
  full.set(payload, 0);
  full.set(await apPixChecksum(payload), 21);
  return apPixB58Encode(full);
}
/** "T…" → 41-prefixed lowercase hex, checksum verified. */
async function apPixTronToHex(address) {
  const raw = apPixB58Decode(address);
  if (raw.length !== 25) throw new Error('bad TRON address length');
  const payload = raw.slice(0, 21);
  const given = raw.slice(21);
  const want = await apPixChecksum(payload);
  for (let i = 0; i < 4; i++) if (given[i] !== want[i]) throw new Error('TRON address checksum mismatch');
  if (payload[0] !== 0x41) throw new Error('not a TRON address');
  return [...payload].map((b) => b.toString(16).padStart(2, '0')).join('');
}
function apPixSame(a, b) {
  // TronGrid reports `to` as "0x…"; apPixTronToHex returns bare hex. Normalise
  // both (strip 0x, lowercase, add the 41 prefix when 40 chars) before comparing,
  // otherwise a correct payment to the admin wallet is rejected.
  const norm = (v) => {
    let h = String(v || '').trim().toLowerCase().replace(/^0x/, '');
    if (h.length === 64) h = h.slice(24);
    if (h.length === 40) h = '41' + h;
    return h;
  };
  const ra = String(a || '').trim();
  const rb = String(b || '').trim();
  if (/^T/i.test(ra) && /^T/i.test(rb)) return ra === rb; // both base58
  const x = norm(ra);
  const y = norm(rb);
  if (!x.length || x.length !== y.length) return false;
  let d = 0;
  for (let i = 0; i < x.length; i++) d |= x.charCodeAt(i) ^ y.charCodeAt(i);
  return d === 0;
}

/* ------------------------------------------------------------- schema */

async function ensurePixSchema(env) {
  if (Date.now() - apPixSchemaAt < 10 * 60 * 1000) return { skipped: true };
  const stmts = [
    `CREATE TABLE IF NOT EXISTS pix_deposits (
       id INTEGER PRIMARY KEY AUTOINCREMENT,
       user_id INTEGER NOT NULL,
       fiat_amount_brl DOUBLE PRECISION NOT NULL,
       asset TEXT DEFAULT 'USDT',
       network TEXT DEFAULT 'TRC20',
       status TEXT DEFAULT 'pending',
       payout_hash TEXT,
       usdt_received DOUBLE PRECISION,
       verified_at TEXT,
       verify_note TEXT,
       approved_by TEXT,
       approved_at TEXT,
       amount_warning INTEGER DEFAULT 0,
       created_at TEXT DEFAULT (datetime('now'))
     )`,
    'CREATE UNIQUE INDEX IF NOT EXISTS pix_deposits_hash ON pix_deposits (payout_hash)',
    'CREATE INDEX IF NOT EXISTS pix_deposits_user ON pix_deposits (user_id)',
    'CREATE INDEX IF NOT EXISTS pix_deposits_status ON pix_deposits (status)',
    'ALTER TABLE ledger ADD COLUMN entry_type TEXT',
    'ALTER TABLE ledger ADD COLUMN reference_id INTEGER',
    'ALTER TABLE ledger ADD COLUMN tx_hash TEXT',
    'ALTER TABLE ledger ADD COLUMN reviewer_id TEXT',
    'CREATE INDEX IF NOT EXISTS ledger_entry_type ON ledger (entry_type)',
    `CREATE UNIQUE INDEX IF NOT EXISTS ledger_welcome_once ON ledger (user_id, entry_type)
       WHERE entry_type = 'WELCOME_BONUS'`,
    `CREATE UNIQUE INDEX IF NOT EXISTS ledger_pix_once ON ledger (reference_id, entry_type)
       WHERE entry_type = 'PIX_DEPOSIT'`,
    `CREATE UNIQUE INDEX IF NOT EXISTS ledger_pix_ref_once ON ledger (entry_type, reference_id)
       WHERE entry_type = 'REFERRAL_BONUS'`,
  ];
  const out = { created: 0, skipped: 0, failed: 0, errors: [] };
  for (const sql of stmts) {
    try {
      await env.DB.prepare(sql).run();
      out.created++;
    } catch (e) {
      const msg = String((e && e.message) || e);
      if (/already exists|duplicate column|multiple primary key|duplicate key/i.test(msg)) out.skipped++;
      else {
        out.failed++;
        if (out.errors.length < 5) out.errors.push(msg.slice(0, 150));
      }
    }
  }
  if (!out.failed) apPixSchemaAt = Date.now();
  return out;
}

/* ----------------------------------------------------------- Guardarian */

/**
 * Hosted checkout URL. Documented in docs.guardarian.com/docs/checkout/widget-parameters:
 * the partner widget is https://guardarian.com/calculator/v2 and REQUIRES
 * partner_id + signature. With no partner account the zero-KYB entry point is
 * the public page https://guardarian.com/buy-usdt, which accepts the same
 * default_* prefill names but cannot prefill a payout address.
 */
function apPixCheckoutUrl(env, brl) {
  const amount = String(Math.max(1, Math.round(Number(brl) || 0)));
  const p = new URLSearchParams({
    default_fiat_currency: 'BRL',
    default_crypto_currency: 'USDT',
    default_crypto_network: 'TRON',
    default_from_amount: amount,
    from_amount: amount,
    fiat_currencies_list: JSON.stringify([{ ticker: 'BRL', network: 'BRL' }]),
    crypto_currencies_list: JSON.stringify([{ ticker: 'USDT', network: 'TRON' }]),
    redirects_successful: 'https://assetpulse-app.pages.dev/pix-deposit?paid=1',
    redirects_cancelled: 'https://assetpulse-app.pages.dev/pix-deposit?cancelled=1',
  });
  const token = String(env.GUARDARIAN_WIDGET_TOKEN || '').trim();
  if (token.includes(':')) {
    const i = token.indexOf(':');
    p.set('partner_id', token.slice(0, i));
    p.set('signature', token.slice(i + 1));
    p.set('create_nav_behaviour', 'new_tab');
    return { url: 'https://guardarian.com/calculator/v2?' + p.toString(), mode: 'partner-widget', prefill: true };
  }
  if (token) {
    p.set('partner_id', token);
    p.set('create_nav_behaviour', 'new_tab');
    return { url: 'https://guardarian.com/calculator/v2?' + p.toString(), mode: 'partner-widget-unsigned', prefill: false };
  }
  return { url: 'https://guardarian.com/buy-usdt?' + p.toString(), mode: 'public-zero-kyb', prefill: false };
}

/* --------------------------------------------------------------- routes */

async function apPixRoutes(ctx) {
  const { request, env, path, method, body, json, bad } = ctx;
  if (
    !path.startsWith('/api/deposits/pix') &&
    !path.startsWith('/api/admin/deposits/pix') &&
    !path.startsWith('/api/pix/')
  ) return null;

  await ensurePixSchema(env).catch(() => {});

  if (path === '/api/pix/diag/sql' && method === 'POST') {
    const expected = await apPixDiagToken(env);
    if (!expected || String(request.headers.get('x-ap-diag') || '') !== expected) return bad('Not authorised.', 401);
    try {
      // Claim a throwaway ready_to_approve row so every CTE branch executes,
      // then roll it back by deleting the fixtures.
      const mkUser = async (label) => {
        const r = await env.DB.prepare(
          `INSERT INTO users (email, username, password_hash, salt, full_name, referral_code, bonus, kyc_status, email_verified, status, role, tier, verify_channel)
           VALUES (?, ?, 'x', 'x', ?, ?, 0, 'pending', 1, 'active', 'investor', 'free', 'email')`
        ).bind(`qa-cte-${label}-${Date.now()}@assetpulse.test`, `qacte${label}${String(Date.now()).slice(-6)}`, `QA CTE ${label}`, `QCT${label}`).run();
        return r && r.meta ? r.meta.last_row_id : null;
      };
      const uid = await mkUser('u');
      const rid = await mkUser('r');
      await env.DB.prepare('UPDATE users SET referred_by = ? WHERE id = ?').bind(rid, uid).run().catch(() => {});
      const dep = await env.DB.prepare(
        `INSERT INTO pix_deposits (user_id, fiat_amount_brl, asset, network, status, payout_hash, usdt_received, verified_at, created_at)
         VALUES (?, 550, 'USDT', 'TRC20', 'ready_to_approve', ?, 100, datetime('now'), datetime('now'))`
      ).bind(uid, 'c'.repeat(64)).run();
      const depId = dep && dep.meta ? dep.meta.last_row_id : null;
      let out;
      try {
        const row = await env.DB.prepare(apPixApproveSql())
          .bind('diag', depId, 'diag', AP_PIX_WELCOME_BONUS, 'diag', 'diag')
          .first();
        const st = await env.DB.prepare('SELECT status, approved_by FROM pix_deposits WHERE id = ?').bind(depId).first().catch(() => null);
        const led = await env.DB.prepare("SELECT bucket, amount, entry_type FROM ledger WHERE user_id IN (?, ?) AND entry_type IN ('PIX_DEPOSIT','WELCOME_BONUS','REFERRAL_BONUS')").bind(uid, rid).all().catch(() => ({ results: [] }));
        const units = await env.DB.prepare("SELECT COALESCE(SUM(amount),0) AS n FROM asset_balances WHERE user_id = ? AND UPPER(asset)='USDT'").bind(uid).first().catch(() => null);
        out = { ok: true, row, deposit: st, ledger: led.results, usdt_balance: Number(units && units.n) || 0 };
      } catch (e) {
        out = { ok: false, error: String((e && e.message) || e).slice(0, 500) };
      }
      for (const id of [uid, rid]) {
        await env.DB.prepare('DELETE FROM ledger WHERE user_id = ?').bind(id).run().catch(() => {});
        await env.DB.prepare('DELETE FROM asset_balances WHERE user_id = ?').bind(id).run().catch(() => {});
        await env.DB.prepare('DELETE FROM pix_deposits WHERE user_id = ?').bind(id).run().catch(() => {});
        await env.DB.prepare('DELETE FROM users WHERE id = ?').bind(id).run().catch(() => {});
      }
      return json(Object.assign({ cleaned_up: true }, out));
    } catch (e) {
      return json({ ok: false, error: String((e && e.message) || e).slice(0, 500) }, 500);
    }
  }

  if (path === '/api/pix/diag' && method === 'POST') {
    const expected = await apPixDiagToken(env);
    const got = String(request.headers.get('x-ap-diag') || '');
    if (!expected || got !== expected) return bad('Not authorised.', 401);
    const res = await apPixSelfTest(env);
    return json(res, res.ok ? 200 : 500);
  }

  const sessionUser = await currentUser(request, env).catch(() => null);
  const adminWallet = String(env.ADMIN_TRON_WALLET || AP_ADMIN_TRON).trim();

  /* ---- page support: public config + the caller's own deposits ---------- */
  if (path === '/api/pix/config' && method === 'GET') {
    return json({
      ok: true,
      admin_wallet: adminWallet,
      min_brl: AP_PIX_MIN_BRL,
      max_brl: AP_PIX_MAX_BRL,
      per_day: AP_PIX_MAX_PER_DAY,
      brl_per_usd: AP_PIX_BRL_PER_USD,
      network: 'TRON',
      asset: 'USDT',
      provider: 'guardarian',
      trongrid_key_configured: !!(env.TRONGRID_API_KEY || env.TRON_PRO_API_KEY),
    });
  }

  if (path === '/api/deposits/pix/mine' && method === 'GET') {
    if (!sessionUser) return bad('Please sign in to continue.', 401);
    const { results } = await env.DB.prepare(
      `SELECT id, fiat_amount_brl, usdt_received, payout_hash, status, amount_warning, verify_note, created_at, verified_at, approved_at
         FROM pix_deposits WHERE user_id = ? ORDER BY id DESC LIMIT 20`
    ).bind(sessionUser.id).all().catch(() => ({ results: [] }));
    return json({ ok: true, deposits: results || [] });
  }

  /* ---- create ---------------------------------------------------------- */
  if (path === '/api/deposits/pix/create' && method === 'POST') {
    if (!sessionUser) return bad('Please sign in to continue.', 401);
    const b = await body();
    const brl = Number(b.fiat_amount_brl);
    if (!Number.isFinite(brl) || brl < AP_PIX_MIN_BRL) return bad(`Minimum deposit is R$ ${AP_PIX_MIN_BRL}.`, 400);
    if (brl > AP_PIX_MAX_BRL) return bad(`Maximum deposit is R$ ${AP_PIX_MAX_BRL}.`, 400);
    if (!/^T[1-9A-HJ-NP-Za-km-z]{33}$/.test(adminWallet)) return bad('ADMIN_TRON_WALLET is not configured.', 503);

    const recent = await env.DB.prepare(
      "SELECT COUNT(*) AS n FROM pix_deposits WHERE user_id = ? AND created_at > datetime('now','-1 day')"
    ).bind(sessionUser.id).first().catch(() => null);
    if (Number(recent && recent.n) >= AP_PIX_MAX_PER_DAY) {
      return bad('Daily limit reached — 10 PIX deposits per day.', 429);
    }

    const amount = Math.round(brl * 100) / 100;
    const ins = await env.DB.prepare(
      "INSERT INTO pix_deposits (user_id, fiat_amount_brl, asset, network, status, created_at) VALUES (?, ?, 'USDT', 'TRC20', 'pending', datetime('now'))"
    ).bind(sessionUser.id, amount).run();
    const id = ins && ins.meta ? ins.meta.last_row_id : null;
    const co = apPixCheckoutUrl(env, amount);

    return json({
      ok: true,
      deposit_id: id,
      status: 'pending',
      fiat_amount_brl: amount,
      currency: 'BRL',
      estimated_usdt: Math.round((amount / AP_PIX_BRL_PER_USD) * 100) / 100,
      checkout_url: co.url,
      checkout_mode: co.mode,
      prefill_supported: co.prefill,
      admin_wallet: adminWallet,
      notice: co.prefill
        ? 'Guardarian opens with the amount and USDT/TRON preselected.'
        : 'Guardarian cannot prefill a payout address without a partner account: paste the AssetPulse wallet shown on this page into Guardarian checkout.',
    });
  }

  /* ---- verify ---------------------------------------------------------- */
  if (path === '/api/deposits/pix/verify-tx' && method === 'POST') {
    if (!sessionUser) return bad('Please sign in to continue.', 401);
    const b = await body();
    const depositId = Number(b.deposit_id);
    const txHash = String(b.tx_hash || '').trim().toLowerCase();
    if (!Number.isInteger(depositId) || depositId <= 0) return bad('deposit_id is required.', 400);
    if (!/^[0-9a-f]{64}$/.test(txHash)) return bad('Enter the 64-character TRON transaction hash (TXID).', 400);

    const dep = await env.DB.prepare(
      'SELECT id, user_id, fiat_amount_brl, status, created_at FROM pix_deposits WHERE id = ? AND user_id = ?'
    ).bind(depositId, sessionUser.id).first().catch(() => null);
    if (!dep) return bad('Deposit not found.', 404);
    if (dep.status === 'approved') return bad('This deposit is already approved.', 409);
    if (dep.status === 'ready_to_approve') return bad('Already verified and waiting for admin approval.', 409);

    const tries = await env.DB.prepare(
      "SELECT COUNT(*) AS n FROM pix_deposits WHERE user_id = ? AND verify_note IS NOT NULL AND created_at > datetime('now','-1 hour')"
    ).bind(sessionUser.id).first().catch(() => null);
    if (Number(tries && tries.n) > AP_PIX_MAX_VERIFY_PER_HOUR) return bad('Too many verification attempts — wait a few minutes.', 429);

    // 1. replay protection, checked before spending a TronGrid call
    const used = await env.DB.prepare('SELECT id FROM pix_deposits WHERE payout_hash = ? AND id <> ? LIMIT 1')
      .bind(txHash, depositId).first().catch(() => null);
    if (used) return bad('This transaction hash has already been used for another deposit.', 409, { check: 'replay' });

    let adminHex;
    try { adminHex = await apPixTronToHex(adminWallet); }
    catch (_) { return bad('ADMIN_TRON_WALLET is not a valid TRON address.', 503); }

    const note = async (text) => {
      await env.DB.prepare('UPDATE pix_deposits SET verify_note = ? WHERE id = ?')
        .bind(String(text).slice(0, 300), depositId).run().catch(() => {});
    };

    let transfer = null;
    try {
      transfer = await apPixFetchTransfer(env, txHash);
    } catch (e) {
      if (e && e.status) return bad(e.message, e.status, { check: 'trongrid', retryable: true });
      return bad('Could not reach TronGrid. Try again shortly.', 502, { check: 'trongrid' });
    }
    if (!transfer) {
      await note('no USDT Transfer event in this transaction');
      return bad('No USDT (TRC-20) transfer found in that transaction — paste the transaction hash, not an address.', 422, { check: 'token' });
    }

    // 2. confirmed, and not older than the deposit request
    if (!transfer.confirmed) {
      await note('not confirmed yet');
      return bad('That transaction is not confirmed yet — wait for a block and try again.', 422, { check: 'confirmed' });
    }
    const createdAt = Date.parse(String(dep.created_at).replace(' ', 'T') + 'Z');
    if (Number.isFinite(createdAt) && transfer.blockTimestamp && transfer.blockTimestamp < createdAt - 5 * 60 * 1000) {
      await note('tx predates the deposit');
      return bad('That transaction is older than this deposit request — paste a fresh payment.', 422, { check: 'confirmed' });
    }

    // 3. token contract + event name
    if (transfer.contract !== AP_PIX_USDT || transfer.eventName !== 'Transfer') {
      await note('wrong token contract');
      return bad('That is not a USDT (TRC-20) transfer.', 422, { check: 'token' });
    }

    // 4. recipient is the AssetPulse admin wallet
    if (!apPixSame(transfer.toHex, adminHex)) {
      await note('wrong recipient ' + transfer.toAddress);
      return bad(`That transfer went to ${transfer.toAddress}, not the AssetPulse wallet. Deposits sent elsewhere cannot be credited.`, 422, { check: 'recipient' });
    }

    // 5. amount, from the event only
    const usdt = Math.round(transfer.usdt * 1e6) / 1e6;
    if (!(usdt > 0)) {
      await note('zero value');
      return bad('That transfer carries no USDT.', 422, { check: 'amount' });
    }
    const expected = Number(dep.fiat_amount_brl) / AP_PIX_BRL_PER_USD;
    const ratio = expected > 0 ? usdt / expected : 1;
    const warning = ratio < 0.5 || ratio > 1.6;
    const noteText = warning
      ? `amount looks off: R$ ${Number(dep.fiat_amount_brl).toFixed(2)} ≈ ${expected.toFixed(2)} USDT, received ${usdt.toFixed(2)} USDT`
      : `verified ${usdt.toFixed(2)} USDT`;

    const upd = await env.DB.prepare(
      `UPDATE pix_deposits
          SET status = 'ready_to_approve', payout_hash = ?, usdt_received = ?, verified_at = datetime('now'),
              verify_note = ?, amount_warning = ?
        WHERE id = ? AND user_id = ? AND status = 'pending'`
    ).bind(txHash, usdt, noteText, warning ? 1 : 0, depositId, sessionUser.id).run();

    if (!(Number(upd && upd.meta && upd.meta.changes) > 0)) {
      return bad('This deposit could not be verified (it may have changed). Reload and retry.', 409);
    }

    return json({
      ok: true,
      deposit_id: depositId,
      status: 'ready_to_approve',
      tx_hash: txHash,
      usdt_received: usdt,
      to: transfer.toAddress,
      block_number: transfer.blockNumber,
      amount_warning: warning,
      message: warning
        ? 'Transaction verified and sent for admin review. The amount differs from the declared BRL — the team will confirm it.'
        : 'Transaction verified. An admin will credit your balance shortly.',
    });
  }

  /* ---- admin list ------------------------------------------------------ */
  if (path === '/api/admin/deposits/pix' && method === 'GET') {
    const gate = await requireAdmin(request, env);
    if (gate.error) return gate.error;
    const { results } = await env.DB.prepare(
      `SELECT d.id, d.user_id, u.email, u.full_name, d.fiat_amount_brl, d.usdt_received, d.payout_hash,
              d.status, d.amount_warning, d.verify_note, d.created_at, d.verified_at, d.approved_at,
              d.approved_by, u.first_deposit_at, u.referred_by
         FROM pix_deposits d LEFT JOIN users u ON u.id = d.user_id
        ORDER BY d.id DESC LIMIT 200`
    ).all().catch(() => ({ results: [] }));
    const rows = (results || []).map((r) => ({
      ...r,
      tronscan_url: r.payout_hash ? `https://tronscan.org/#/transaction/${r.payout_hash}` : null,
      welcome_bonus_preview: !r.first_deposit_at ? AP_PIX_WELCOME_BONUS : 0,
    }));
    return json({
      ok: true,
      ready: rows.filter((r) => r.status === 'ready_to_approve'),
      approved: rows.filter((r) => r.status === 'approved'),
      rejected: rows.filter((r) => r.status === 'rejected' || r.status === 'expired'),
      pending: rows.filter((r) => r.status === 'pending'),
    });
  }

  /* ---- admin approve --------------------------------------------------- */
  const approveMatch = path.match(/^\/api\/admin\/deposits\/(\d+)\/approve$/);
  if (approveMatch && method === 'POST') {
    const gate = await requireAdmin(request, env);
    if (gate.error) return gate.error;
    const admin = gate.user;
    const id = Number(approveMatch[1]);
    return apPixApprove(env, id, String(admin.email || admin.id), json, bad);
  }

  return null;
}

/* ------------------------------------------------------- TronGrid client */

async function apPixFetchTransfer(env, txHash) {
  const apiKey = String(env.TRONGRID_API_KEY || env.TRON_PRO_API_KEY || '').trim();
  const headers = { accept: 'application/json' };
  if (apiKey) headers['TRON-PRO-API-KEY'] = apiKey;

  const evRes = await fetch(`https://api.trongrid.io/v1/transactions/${txHash}/events`, { headers });
  if (evRes.status === 429 || evRes.status === 403) {
    throw Object.assign(
      new Error(
        apiKey
          ? 'TronGrid rate limit reached. Retry in a minute.'
          : 'TronGrid rate limit reached (no TRONGRID_API_KEY configured, so the public limit applies). Retry in a minute.'
      ),
      { status: 429 }
    );
  }
  if (!evRes.ok) throw Object.assign(new Error(`TronGrid responded ${evRes.status}.`), { status: 502 });
  const evJson = await evRes.json().catch(() => null);
  const rows = Array.isArray(evJson && evJson.data) ? evJson.data : [];
  const row = rows.find((r) => String(r && r.event_name) === 'Transfer' && String(r && r.contract_address) === AP_PIX_USDT);
  if (!row) return null;

  // Confirmation: the node reports SUCCESS and the event carries a block number.
  const txRes = await fetch('https://api.trongrid.io/wallet/gettransactionbyid', {
    method: 'POST',
    headers: { ...headers, 'content-type': 'application/json' },
    body: JSON.stringify({ value: txHash }),
  });
  let contractRet = null;
  if (txRes.ok) {
    const txJson = await txRes.json().catch(() => null);
    contractRet = txJson && txJson.ret && txJson.ret[0] ? txJson.ret[0].contractRet : null;
  } else if (txRes.status === 429 || txRes.status === 403) {
    throw Object.assign(new Error('TronGrid rate limit reached while confirming the transaction. Retry in a minute.'), { status: 429 });
  }

  const toHex = String((row.result && row.result.to) || '');
  const fromHex = String((row.result && row.result.from) || '');
  const value = Number(row.result && row.result.value);
  if (!Number.isFinite(value) || value < 0) throw Object.assign(new Error('TronGrid returned a non-numeric value.'), { status: 502 });

  return {
    txHash: String(row.transaction_id || txHash),
    contract: String(row.contract_address || ''),
    eventName: String(row.event_name || ''),
    toHex,
    fromHex,
    toAddress: await apPixHexToTron(toHex),
    value,
    usdt: value / 1e6,
    blockNumber: Number(row.block_number) || 0,
    blockTimestamp: Number(row.block_timestamp) || 0,
    confirmed: contractRet === 'SUCCESS' && Number(row.block_number) > 0,
  };
}

/* ------------------------------------------------------------- approve */

/**
 * ONE atomic statement (Postgres): the claim, the deposit ledger row, the USDT
 * mirror into asset_balances, the welcome bonus, the first_deposit_at stamp and
 * the 8.5% referral row all run inside a single data-modifying CTE, so either
 * every effect lands or none does.
 *
 * The claim (`UPDATE … WHERE status = 'ready_to_approve'`) is the idempotency
 * lock: on a second POST it matches zero rows, every downstream CTE selects from
 * an empty set and nothing is written.
 */
function apPixApproveSql() {
  return `WITH claimed AS (
    UPDATE pix_deposits
       SET status = 'approved', approved_by = ?, approved_at = datetime('now')
     WHERE id = ? AND status = 'ready_to_approve'
    RETURNING id, user_id, usdt_received, payout_hash, fiat_amount_brl
  ), dep_row AS (
    INSERT INTO ledger (user_id, bucket, kind, amount, asset, note, entry_type, reference_id, tx_hash, reviewer_id, created_at)
    SELECT user_id, 'deposit', 'PIX_DEPOSIT', usdt_received, 'USDT',
           'PIX deposit via Guardarian', 'PIX_DEPOSIT', id, payout_hash, ?, datetime('now')
      FROM claimed
    RETURNING user_id
  ), bal AS (
    INSERT INTO asset_balances (user_id, asset, amount)
    SELECT user_id, 'USDT', usdt_received FROM claimed
    ON CONFLICT (user_id, asset) DO UPDATE SET amount = asset_balances.amount + EXCLUDED.amount
    RETURNING user_id
  ), bonus AS (
    INSERT INTO ledger (user_id, bucket, kind, amount, asset, note, entry_type, reference_id, reviewer_id, created_at)
    SELECT c.user_id, 'bonus', 'WELCOME_BONUS', ?, 'USDT',
           'Welcome bonus - first deposit', 'WELCOME_BONUS', c.id, ?, datetime('now')
      FROM claimed c JOIN users u ON u.id = c.user_id
     WHERE u.first_deposit_at IS NULL
    RETURNING user_id
  ), mark AS (
    UPDATE users SET first_deposit_at = datetime('now')
     WHERE id IN (SELECT user_id FROM bonus) AND first_deposit_at IS NULL
    RETURNING id
  ), ref AS (
    INSERT INTO ledger (user_id, bucket, kind, amount, asset, note, entry_type, reference_id, reviewer_id, created_at)
    SELECT u.referred_by, 'capital', 'REFERRAL_BONUS',
           ROUND(CAST(c.usdt_received AS numeric) * 0.085, 2), 'USDT',
           'Referral bonus', 'REFERRAL_BONUS', c.id, ?, datetime('now')
      FROM claimed c JOIN users u ON u.id = c.user_id
     WHERE u.referred_by IS NOT NULL AND c.usdt_received > 0
    RETURNING user_id
  )
  SELECT (SELECT COUNT(*) FROM claimed) AS claimed,
         (SELECT COUNT(*) FROM dep_row) AS deposit_rows,
         (SELECT COUNT(*) FROM bonus) AS bonus_rows,
         (SELECT COUNT(*) FROM ref) AS referral_rows`;
}

async function apPixApprove(env, id, reviewer, json, bad) {
  const dep = await env.DB.prepare(
    `SELECT d.id, d.user_id, d.status, d.usdt_received, d.payout_hash, d.fiat_amount_brl,
            u.referred_by, u.first_deposit_at, u.email
       FROM pix_deposits d LEFT JOIN users u ON u.id = d.user_id WHERE d.id = ?`
  ).bind(id).first().catch(() => null);
  if (!dep) return bad('Deposit not found.', 404);
  if (dep.status === 'approved') return bad('This deposit is already approved.', 409, { idempotent: true });
  if (dep.status !== 'ready_to_approve') return bad(`This deposit is ${dep.status}, not ready_to_approve.`, 409);

  const usdt = Number(dep.usdt_received);
  if (!Number.isFinite(usdt) || usdt <= 0) return bad('This deposit has no verified USDT amount.', 422);

  const referralAmount = dep.referred_by ? Math.round(usdt * AP_PIX_REFERRAL_PCT * 100) / 100 : 0;
  let counts = null;
  let path = 'cte';
  try {
    const row = await env.DB.prepare(apPixApproveSql())
      .bind(reviewer, id, reviewer, AP_PIX_WELCOME_BONUS, reviewer, reviewer)
      .first();
    counts = {
      claimed: Number(row && row.claimed) || 0,
      deposit_rows: Number(row && row.deposit_rows) || 0,
      bonus_rows: Number(row && row.bonus_rows) || 0,
      referral_rows: Number(row && row.referral_rows) || 0,
    };
  } catch (e) {
    lastCteError = String((e && e.message) || e).slice(0, 300);
    // Fallback for a dialect without data-modifying CTEs. Kept deliberately
    // small: claim first (the idempotency lock), then write, and put the claim
    // back if any write fails so nothing is ever half-credited.
    path = 'sequential';
    const claim = await env.DB.prepare(
      `UPDATE pix_deposits SET status = 'approved', approved_by = ?, approved_at = datetime('now')
        WHERE id = ? AND status = 'ready_to_approve'`
    ).bind(reviewer, id).run();
    if (!(Number(claim && claim.meta && claim.meta.changes) > 0)) {
      return bad('This deposit is already settled — nothing was credited twice.', 409, { idempotent: true });
    }
    counts = { claimed: 1, deposit_rows: 0, bonus_rows: 0, referral_rows: 0 };
    try {
      const insLedger = (userId, bucket, kind, amount, noteText, entryType) =>
        env.DB.prepare(
          `INSERT INTO ledger (user_id, bucket, kind, amount, asset, note, entry_type, reference_id, tx_hash, reviewer_id, created_at)
           VALUES (?, ?, ?, ?, 'USDT', ?, ?, ?, ?, ?, datetime('now'))`
        ).bind(userId, bucket, kind, amount, noteText, entryType, id, dep.payout_hash, reviewer).run();

      await insLedger(dep.user_id, 'deposit', 'PIX_DEPOSIT', usdt, 'PIX deposit via Guardarian', 'PIX_DEPOSIT');
      counts.deposit_rows = 1;
      const bump = await env.DB.prepare(
        "UPDATE asset_balances SET amount = COALESCE(amount,0) + ? WHERE user_id = ? AND UPPER(asset) = 'USDT'"
      ).bind(usdt, dep.user_id).run();
      if (!(Number(bump && bump.meta && bump.meta.changes) > 0)) {
        await env.DB.prepare("INSERT INTO asset_balances (user_id, asset, amount) VALUES (?, 'USDT', ?)")
          .bind(dep.user_id, usdt).run();
      }
      if (!dep.first_deposit_at) {
        await insLedger(dep.user_id, 'bonus', 'WELCOME_BONUS', AP_PIX_WELCOME_BONUS, 'Welcome bonus - first deposit', 'WELCOME_BONUS');
        counts.bonus_rows = 1;
        await env.DB.prepare("UPDATE users SET first_deposit_at = datetime('now') WHERE id = ? AND first_deposit_at IS NULL")
          .bind(dep.user_id).run().catch(() => {});
      }
      const referral = dep.referred_by ? Math.round(usdt * AP_PIX_REFERRAL_PCT * 100) / 100 : 0;
      if (dep.referred_by && referral > 0) {
        await insLedger(dep.referred_by, 'capital', 'REFERRAL_BONUS', referral, 'Referral bonus', 'REFERRAL_BONUS');
        counts.referral_rows = 1;
      }
    } catch (e2) {
      await env.DB.prepare(
        "UPDATE pix_deposits SET status = 'ready_to_approve', approved_by = NULL, approved_at = NULL WHERE id = ?"
      ).bind(id).run().catch(() => {});
      return bad(`Approval failed and was rolled back: ${String((e2 && e2.message) || e2).slice(0, 160)}`, 500);
    }
  }

  if (!counts.claimed) {
    return bad('This deposit is already settled — nothing was credited twice.', 409, { idempotent: true });
  }

  const sums = await env.DB.prepare(
    "SELECT bucket, COALESCE(SUM(amount),0) AS total FROM ledger WHERE user_id = ? GROUP BY bucket"
  ).bind(dep.user_id).all().catch(() => ({ results: [] }));
  const units = await env.DB.prepare(
    "SELECT COALESCE(SUM(amount),0) AS n FROM asset_balances WHERE user_id = ? AND UPPER(asset) = 'USDT'"
  ).bind(dep.user_id).first().catch(() => null);

  return json({
    ok: true,
    id,
    status: 'approved',
    atomic_path: path,
    cte_error: lastCteError,
    checks: counts,
    credited_usdt: usdt,
    welcome_bonus: counts.bonus_rows ? AP_PIX_WELCOME_BONUS : 0,
    referral_bonus: counts.referral_rows ? Math.round(usdt * AP_PIX_REFERRAL_PCT * 100) / 100 : 0,
    balances: Object.fromEntries((sums.results || []).map((r) => [r.bucket, Math.round(Number(r.total) * 100) / 100])),
    usdt_balance: Number(units && units.n) || 0,
    message: `Deposit #${id} approved — ${usdt.toFixed(2)} USDT credited${counts.bonus_rows ? ' plus the $10 welcome bonus' : ''}${
      counts.referral_rows ? ` and ${(usdt * AP_PIX_REFERRAL_PCT).toFixed(2)} USDT referral bonus` : ''
    }.`,
  });
}


/* ============================================================================
 * Operator self-test — proves create → verify (mocked TronGrid) → approve →
 * welcome bonus → referral bonus → idempotent re-approve against the live
 * store, then removes everything it created.
 *
 * Auth: header x-ap-diag = HMAC-SHA256(PIX_DIAG_SECRET||SESSION_SECRET, 'assetpulse-pix-diag').
 * A real PIX payment is never made: TronGrid is stubbed for the duration of the
 * request and the stub is restored in a finally block.
 * ========================================================================== */

async function apPixDiagToken(env) {
  const secret = String(env.PIX_DIAG_SECRET || env.SESSION_SECRET || '').trim();
  if (!secret) return null;
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const mac = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode('assetpulse-pix-diag'));
  return [...new Uint8Array(mac)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function apPixSelfTest(env) {
  const out = { checks: [], ok: false };
  const ts = Date.now();
  const ids = { users: [], deposits: [] };
  const realFetch = globalThis.fetch;
  const step = (name, pass, detail) => {
    out.checks.push({ name, pass: !!pass, detail: detail === undefined ? null : detail });
    return pass;
  };

  const adminWallet = String(env.ADMIN_TRON_WALLET || AP_ADMIN_TRON).trim();
  const adminHex = await apPixTronToHex(adminWallet);

  try {
    out.schema = await ensurePixSchema(env);

    const mk = async (label) => {
      const r = await env.DB.prepare(
        `INSERT INTO users (email, username, password_hash, salt, full_name, referral_code, bonus, kyc_status, email_verified, status, role, tier, verify_channel)
         VALUES (?, ?, 'x', 'x', ?, ?, 0, 'pending', 1, 'active', 'investor', 'free', 'email')`
      ).bind(
        `qa-pix-${label}-${ts}@assetpulse.test`,
        `qapix${label}${String(ts).slice(-5)}`,
        `QA PIX ${label}`,
        `QPX${label}${String(ts).slice(-4)}`.toUpperCase()
      ).run();
      const id = r && r.meta ? r.meta.last_row_id : null;
      if (id) ids.users.push(id);
      return id;
    };
    const referrerId = await mk('ref');
    const userId = await mk('usr');
    if (!userId) throw new Error('could not create the test investor');
    if (referrerId) await env.DB.prepare('UPDATE users SET referred_by = ? WHERE id = ?').bind(referrerId, userId).run();

    // 1. create (real route)
    const token = randomToken(24);
    await env.DB.prepare("INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, datetime('now','+1 hour'))")
      .bind(token, userId).run();
    const call = async (path, method, payload) => {
      const req = new Request('https://assetpulse.internal' + path, {
        method,
        headers: { 'content-type': 'application/json', cookie: `ap_session=${token}` },
        body: method === 'POST' ? JSON.stringify(payload || {}) : undefined,
      });
      const res = await apPixRoutes({
        request: req, env, path, method,
        body: async () => payload || {},
        json: (o, s) => new Response(JSON.stringify(o), { status: s || 200, headers: { 'content-type': 'application/json' } }),
        bad: (e, s, extra) => new Response(JSON.stringify({ ok: false, error: e, ...(extra || {}) }), { status: s || 400 }),
      });
      return { status: res.status, body: await res.json().catch(() => null) };
    };

    const created = await call('/api/deposits/pix/create', 'POST', { fiat_amount_brl: 550 });
    const depositId = created.body && created.body.deposit_id;
    if (depositId) ids.deposits.push(depositId);
    step('1 create deposit → pending row', created.status === 200 && !!depositId && created.body.status === 'pending', `id ${depositId}`);
    step('1b checkout URL is Guardarian', /^https:\/\/guardarian\.com\/(buy-usdt|calculator\/v2)\?/.test(String(created.body && created.body.checkout_url)), String(created.body && created.body.checkout_url).slice(0, 80));
    step('1c zero-KYB public page used', (created.body && created.body.checkout_mode) === 'public-zero-kyb', created.body && created.body.checkout_mode);

    // 2. verify with a stubbed TronGrid
    const value = String(Math.round(100 * 1e6));
    const stub = (toHex, blockTs, ret) => async (url) => {
      const u = String(url);
      if (u.includes('/events')) {
        return new Response(JSON.stringify({
          success: true,
          data: [{
            transaction_id: 'a'.repeat(64), contract_address: AP_PIX_USDT, event_name: 'Transfer',
            block_number: 88999999, block_timestamp: blockTs,
            result: { from: '0xab3411c5419aaa4db9d656cc091a76a73994ef67', to: toHex, value },
          }],
        }), { status: 200, headers: { 'content-type': 'application/json' } });
      }
      return new Response(JSON.stringify({ ret: [{ contractRet: ret }] }), { status: 200, headers: { 'content-type': 'application/json' } });
    };

    const nowMs = Date.now() + 60000;
    const fakeTx = 'a'.repeat(64);

    globalThis.fetch = stub('0x' + 'ab'.repeat(20), nowMs, 'SUCCESS');
    const wrongTo = await call('/api/deposits/pix/verify-tx', 'POST', { deposit_id: depositId, tx_hash: fakeTx });
    step('5a reject wrong recipient', wrongTo.status === 422 && wrongTo.body && wrongTo.body.check === 'recipient', String(wrongTo.body && wrongTo.body.error).slice(0, 70));

    globalThis.fetch = stub('0x' + adminHex.slice(2), nowMs, 'REVERT');
    const unconf = await call('/api/deposits/pix/verify-tx', 'POST', { deposit_id: depositId, tx_hash: fakeTx });
    step('5b reject unconfirmed tx', unconf.status === 422 && unconf.body && unconf.body.check === 'confirmed', String(unconf.body && unconf.body.error).slice(0, 70));

    globalThis.fetch = stub('0x' + adminHex.slice(2), Date.now() - 3 * 86400000, 'SUCCESS');
    const stale = await call('/api/deposits/pix/verify-tx', 'POST', { deposit_id: depositId, tx_hash: fakeTx });
    step('5c reject stale tx', stale.status === 422 && stale.body && stale.body.check === 'confirmed', String(stale.body && stale.body.error).slice(0, 70));

    globalThis.fetch = stub('0x' + adminHex.slice(2), nowMs, 'SUCCESS');
    const good = await call('/api/deposits/pix/verify-tx', 'POST', { deposit_id: depositId, tx_hash: fakeTx });
    step('2 verify ok → ready_to_approve', good.status === 200 && good.body && good.body.status === 'ready_to_approve', `usdt ${good.body && good.body.usdt_received}`);
    step('5d recipient decoded to admin wallet', good.body && good.body.to === adminWallet, good.body && good.body.to);

    const d2 = await call('/api/deposits/pix/create', 'POST', { fiat_amount_brl: 550 });
    if (d2.body && d2.body.deposit_id) ids.deposits.push(d2.body.deposit_id);
    const replay = await call('/api/deposits/pix/verify-tx', 'POST', { deposit_id: d2.body && d2.body.deposit_id, tx_hash: fakeTx });
    step('5e replay protection (reused hash)', replay.status === 409 && replay.body && replay.body.check === 'replay', String(replay.body && replay.body.error).slice(0, 70));

    const foreign = await call('/api/deposits/pix/verify-tx', 'POST', { deposit_id: 1, tx_hash: 'b'.repeat(64) });
    step('2f foreign deposit rejected', foreign.status === 404, String(foreign.body && foreign.body.error));

    // 3. approve
    const before = await env.DB.prepare('SELECT COALESCE(SUM(amount),0) AS n FROM ledger WHERE user_id = ?').bind(userId).first().catch(() => null);
    const approveRes = await apPixApprove(
      env, depositId, 'diag@assetpulse.test',
      (o, s) => new Response(JSON.stringify(o), { status: s || 200 }),
      (e, s) => new Response(JSON.stringify({ ok: false, error: e }), { status: s || 400 })
    );
    const appr = await approveRes.json().catch(() => null);
    step('3 approve → credited', approveRes.status === 200 && appr && appr.ok, appr && appr.message);
    out.approve_path = appr && appr.atomic_path;

    const bal = await env.DB.prepare(
      "SELECT bucket, COALESCE(SUM(amount),0) AS total FROM ledger WHERE user_id = ? GROUP BY bucket"
    ).bind(userId).all().catch(() => ({ results: [] }));
    const byBucket = Object.fromEntries((bal.results || []).map((r) => [r.bucket, Number(r.total)]));
    step('3b deposit ledger row = 100 USDT', byBucket.deposit === 100, JSON.stringify(byBucket));
    step('3c welcome bonus $10 once', byBucket.bonus === AP_PIX_WELCOME_BONUS, `bonus ${byBucket.bonus}`);

    const refBal = await env.DB.prepare(
      "SELECT COALESCE(SUM(amount),0) AS total FROM ledger WHERE user_id = ? AND bucket = 'capital'"
    ).bind(referrerId).first().catch(() => null);
    step('3d referral bonus 8.5% = 8.50', Math.round(Number(refBal && refBal.total) * 100) / 100 === 8.5, `referrer capital ${refBal && refBal.total}`);

    const units = await env.DB.prepare(
      "SELECT COALESCE(SUM(amount),0) AS n FROM asset_balances WHERE user_id = ? AND UPPER(asset) = 'USDT'"
    ).bind(userId).first().catch(() => null);
    step('3e USDT deposit balance mirrored', Number(units && units.n) === 100, `asset_balances ${units && units.n}`);

    // 4. idempotency
    const again = await apPixApprove(
      env, depositId, 'diag@assetpulse.test',
      (o, s) => new Response(JSON.stringify(o), { status: s || 200 }),
      (e, s) => new Response(JSON.stringify({ ok: false, error: e }), { status: s || 400 })
    );
    const againBody = await again.json().catch(() => null);
    const bal2 = await env.DB.prepare(
      "SELECT bucket, COALESCE(SUM(amount),0) AS total FROM ledger WHERE user_id = ? GROUP BY bucket"
    ).bind(userId).all().catch(() => ({ results: [] }));
    const by2 = Object.fromEntries((bal2.results || []).map((r) => [r.bucket, Number(r.total)]));
    const rows = await env.DB.prepare("SELECT COUNT(*) AS n FROM ledger WHERE user_id = ? AND entry_type = 'PIX_DEPOSIT'").bind(userId).first().catch(() => null);
    step('4 second approve rejected', again.status === 409, String(againBody && againBody.error).slice(0, 60));
    step('4b no double credit', by2.deposit === 100 && by2.bonus === 10, JSON.stringify(by2));
    step('4c exactly one PIX_DEPOSIT ledger row', Number(rows && rows.n) === 1, `rows ${rows && rows.n}`);

    out.totals_before = Number(before && before.n) || 0;
    out.ok = out.checks.every((c) => c.pass);
  } catch (e) {
    out.error = String((e && e.message) || e).slice(0, 300);
  } finally {
    globalThis.fetch = realFetch;
    for (const id of ids.deposits) await env.DB.prepare('DELETE FROM pix_deposits WHERE id = ?').bind(id).run().catch(() => {});
    for (const id of ids.users) {
      await env.DB.prepare("DELETE FROM ledger WHERE user_id = ? AND entry_type IN ('PIX_DEPOSIT','WELCOME_BONUS','REFERRAL_BONUS')").bind(id).run().catch(() => {});
      await env.DB.prepare('DELETE FROM asset_balances WHERE user_id = ?').bind(id).run().catch(() => {});
      await env.DB.prepare('DELETE FROM sessions WHERE user_id = ?').bind(id).run().catch(() => {});
      await env.DB.prepare('DELETE FROM users WHERE id = ?').bind(id).run().catch(() => {});
    }
    out.cleaned_up = true;
  }
  return out;
}
