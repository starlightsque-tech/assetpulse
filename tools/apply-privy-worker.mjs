import fs from 'node:fs';

const workerPath = 'worker/app-worker.js';
const patchPath = 'worker-patches/2026-12-14-privy.js';
let src = fs.readFileSync(workerPath, 'utf8');
const patch = fs.readFileSync(patchPath, 'utf8');

if (src.includes('AP_PRIVY_APP_ID')) {
  console.log('already patched');
  process.exit(0);
}

// 1) call the Privy router before the legacy API routes
const apiAnchor = `  if (path === "/api/health") {`;
if (!src.includes(apiAnchor)) throw new Error('api anchor not found');
src = src.replace(apiAnchor, `  {
    const privyRes = await apPrivyRoutes({ request, env, url, path, method, body, json: json3, bad });
    if (privyRes) return privyRes;
  }
  if (path === "/api/health") {`);

// 2) surface the linked Privy wallets on /api/me (header shows email + address)
const meAnchor = `    return json3({
      ok: true,
      user: {
        id: user2.id,
        email: user2.email,`;
if (!src.includes(meAnchor)) throw new Error('me anchor not found');
src = src.replace(meAnchor, `    let apPrivyAcct = null;
    try {
      apPrivyAcct = await env.DB.prepare(
        "SELECT wallet_tron, wallet_evm FROM privy_accounts WHERE user_id = ? LIMIT 1"
      ).bind(user2.id).first();
    } catch (_) {}
    return json3({
      ok: true,
      user: {
        id: user2.id,
        email: user2.email,
        privyUserId: apPrivyAcct ? true : false,
        walletTron: apPrivyAcct ? apPrivyAcct.wallet_tron : null,
        walletEvm: apPrivyAcct ? apPrivyAcct.wallet_evm : null,`);

// 3) poll the admin TRON wallet from the existing 10-minute / hourly crons
const cronAnchor = `    const startedAt = Date.now();
    if (halfHour) {`;
if (!src.includes(cronAnchor)) throw new Error('cron anchor not found');
src = src.replace(cronAnchor, `    const startedAt = Date.now();
    if (cron === "*/10 * * * *" || cron === "0 * * * *" || cron === "*/30 * * * *") {
      try {
        const poll = await apPrivyPollAdminWallet(env);
        await beat(env, "privy_tronscan", { ok: true, detail: poll });
      } catch (e) {
        await beat(env, "privy_tronscan", { ok: false, detail: { error: String(e && e.message || e).slice(0, 200) } });
      }
    }
    if (halfHour) {`);

// 4) append the module (before the worker export so function declarations are in scope)
const tailAnchor = `var worker = {`;
if (!src.includes(tailAnchor)) throw new Error('worker anchor not found');
src = src.replace(tailAnchor, `${patch}\n\nvar worker = {`);

fs.writeFileSync(workerPath, src);
console.log('patched', workerPath, src.length, 'bytes');
