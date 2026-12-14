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
  const secret = env.PRIVY_APP_SECRET;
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
  if (!identityUser && !wallets.tron && env.PRIVY_APP_SECRET) {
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

async function apPrivyRoutes(ctx) {
  const { request, env, path, method, body, json, bad } = ctx;

  // ---- public config ------------------------------------------------------
  if (path === '/api/privy/config' && method === 'GET') {
    return json({
      ok: true,
      app_id: AP_PRIVY_APP_ID,
      admin_wallets: { tron: AP_ADMIN_TRON, evm: AP_ADMIN_EVM },
      usdt: { tron: AP_USDT_TRON, evm: AP_USDT_EVM },
      onramp: {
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
  const needsBearer = path.startsWith('/api/privy/') && !path.startsWith('/api/privy/admin/') && !path.startsWith('/api/privy/webhook');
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
       VALUES (?, 'USDT', ?, ?, 1, 'processing', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')`
    ).bind(
      user.id, usd, usd, `privy_${payMethod.toLowerCase()}`, AP_ADMIN_TRON, note,
      account.privy_user_id, country, currency, fiat, payMethod, txHash, AP_ADMIN_TRON, provider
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
    const locked = String(env.PRIVY_ADMIN_EMAIL || '').toLowerCase();
    if (locked && String(admin.email || '').toLowerCase() !== locked) {
      return bad('Only the configured Assetpulse admin email may use this panel.', 403);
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

  // ---- Privy / svix webhook ----------------------------------------------
  if (path === '/api/privy/webhook' && method === 'POST') {
    const raw = await request.clone().text();
    const secret = String(env.PRIVY_WEBHOOK_SECRET || '');
    const id = request.headers.get('svix-id') || '';
    const ts = request.headers.get('svix-timestamp') || '';
    const sig = request.headers.get('svix-signature') || '';
    if (!secret) return bad('Webhook signing secret is not configured.', 503);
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
    return json({ ok: true, received: true });
  }

  return null;
}

/** Poll TronGrid for USDT transfers into the admin TRON wallet. */
async function apPrivyPollAdminWallet(env) {
  const url = `https://api.trongrid.io/v1/accounts/${AP_ADMIN_TRON}/transactions/trc20?limit=50&only_confirmed=true&contract_address=${AP_USDT_TRON}`;
  const headers = { accept: 'application/json' };
  if (env.TRON_PRO_API_KEY) headers['TRON-PRO-API-KEY'] = env.TRON_PRO_API_KEY;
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
