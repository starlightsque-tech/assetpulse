import fs from 'node:fs';

const targets = ['worker/app-worker.js', 'worker-patches/2026-12-14-privy.js'];
let applied = 0;

const HELPER = `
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
  const adminEmails = (rawAdmin ? rawAdmin.split(/[,;\\s]+/) : AP_PRIVY_DEFAULT_ADMIN_EMAILS)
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

async function apPrivyAppConfig(env) {
  const { secret } = apPrivyEnv(env);
  if (!secret) return null;
  if (apPrivyAppCache.value && Date.now() - apPrivyAppCache.at < 10 * 60 * 1000) return apPrivyAppCache.value;
  try {
    const cfg = await apPrivyApi(env, \`/v1/apps/\${AP_PRIVY_APP_ID}\`);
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
`;

const CONFIG_OLD = `  if (path === '/api/privy/config' && method === 'GET') {
    return json({
      ok: true,
      app_id: AP_PRIVY_APP_ID,
      admin_wallets: { tron: AP_ADMIN_TRON, evm: AP_ADMIN_EVM },
      usdt: { tron: AP_USDT_TRON, evm: AP_USDT_EVM },
      onramp: {`;

const CONFIG_NEW = `  if (path === '/api/privy/config' && method === 'GET') {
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
        providers: availability.providers.length ? availability.providers : ['meld', 'moonpay', 'stripe'],`;

const OLD = [
  // helper insertion point: after the USDT consts
  [`const AP_USDT_EVM = '0xdAC17F958D2ee523a2206206994597C13D831ec7';\n`, `const AP_USDT_EVM = '0xdAC17F958D2ee523a2206206994597C13D831ec7';\n${HELPER}\n`],
  // apPrivyApi secret
  [`  const secret = env.PRIVY_APP_SECRET;\n  if (!secret) throw Object.assign(new Error('PRIVY_APP_SECRET is not configured on the Worker.'), { status: 503 });`,
   `  const secret = apPrivyEnv(env).secret;\n  if (!secret) throw Object.assign(new Error('PRIVY_APP_SECRET is not configured on the Worker.'), { status: 503 });`],
  // tron provisioning guard
  [`  if (!identityUser && !wallets.tron && env.PRIVY_APP_SECRET) {`,
   `  if (!identityUser && !wallets.tron && apPrivyEnv(env).secret) {`],
  // admin allowlist
  [`    const locked = String(env.PRIVY_ADMIN_EMAIL || '').toLowerCase();
    if (locked && String(admin.email || '').toLowerCase() !== locked) {
      return bad('Only the configured Assetpulse admin email may use this panel.', 403);
    }`,
   `    const gateEnv = apPrivyEnv(env);
    const who = String(admin.email || '').toLowerCase();
    if (gateEnv.configured.admin_email && !gateEnv.adminEmails.includes(who)) {
      return bad('Only a configured Assetpulse admin email may use this panel.', 403);
    }`],
  // webhook secret source
  [`    const secret = String(env.PRIVY_WEBHOOK_SECRET || '');`,
   `    const secret = apPrivyEnv(env).webhookSecret;`],
  // config route
  [CONFIG_OLD, CONFIG_NEW],
  // tron api key
  [`  if (env.TRON_PRO_API_KEY) headers['TRON-PRO-API-KEY'] = env.TRON_PRO_API_KEY;`,
   `  const apEnv = apPrivyEnv(env);
  if (apEnv.tronApiKey) headers['TRON-PRO-API-KEY'] = apEnv.tronApiKey;`],
];

for (const file of targets) {
  let src = fs.readFileSync(file, 'utf8');
  for (const [oldText, newText] of OLD) {
    if (!src.includes(oldText)) {
      console.log(`  ! skip in ${file}: ${oldText.slice(0, 60).replace(/\n/g, ' ')}`);
      continue;
    }
    src = src.replace(oldText, newText);
    applied++;
  }
  fs.writeFileSync(file, src);
  console.log(`patched ${file}`);
}
console.log('replacements applied:', applied);
