/**
 * Cloudflare Pages — advanced mode worker.
 *
 * The pages.dev deployment serves the static app from Pages assets and forwards
 * every /api/* call to the Assetpulse Worker, which owns the D1 databases
 * (assetpulse_database + assetpulse_book), the session cookie and the cron
 * engine.
 *
 * Cookies work because the browser only ever talks to the pages.dev origin:
 * the Worker's Set-Cookie is passed straight through and later requests send
 * their Cookie header back upstream.
 */
/* FAILOVER_UPSTREAM (Pages env var) points at the failover gateway worker
 * (failover-worker/). When it is set, /api/* goes Pages → gateway → Worker, so
 * an exhausted D1 quota degrades to snapshots + a queued replay instead of a
 * dead portal. Unset, behaviour is exactly as before. */
const UPSTREAM = 'https://app.assetpulse.workers.dev';

/* The live cycle keeper (worker `ap-cycle`). The account's free plan allows only
   five cron triggers and all five belong to the trade desk, so the keeper is
   woken from the edge instead: at most once an hour per isolate, fire-and-forget,
   and it does nothing unless today's desk result actually changed. */
const CYCLE_KEEPER = 'https://ap-cycle.assetpulse.workers.dev/run';
let lastCyclePing = 0;

/* ------------------------------------------------------------------------
 * On-ramp provider framing.
 *
 * The app Worker returns each provider's hosted checkout URL plus a live
 * X-Frame-Options / CSP probe. This layer adds `frame_url` (the URL we put in
 * the in-app iframe) and `prefill` (an echo of what was passed). Where a
 * merchant key is configured we switch to the provider's documented *widget*
 * endpoint, which is built for embedding; with no key we keep the public
 * checkout URL and the page shows the in-app fallback panel when the provider
 * refuses to be framed.
 * ---------------------------------------------------------------------- */

/* ------------------------------------------------------------------------
 * Swapper Finance deposit widget.
 *
 * The integrator id is public. Each EVM asset gets its own chain id, token
 * contract and the matching AssetPulse treasury wallet; Tron and Bitcoin are
 * not EVM, so they never get a faked iframe — the page shows the address
 * fallback for those two instead.
 * ---------------------------------------------------------------------- */
const SWAPPER_INTEGRATOR_ID = '5408498e9515abee661e';
const SWAPPER_WIDGETS = [
  { asset: 'USDT_POLYGON', label: 'Polygon · USDT', chain: 'Polygon', chainId: 137, token: '0xc2132D05D31c914a87C6611C10748AEb04B58e8F', decimals: 6, walletEnv: 'ADMIN_EVM_ADDRESS' },
  { asset: 'USDT_BSC', label: 'BNB Chain · USDT', chain: 'BNB Chain', chainId: 56, token: '0x55d398326f99059fF775485246999027B3197955', decimals: 18, walletEnv: 'ADMIN_EVM_ADDRESS' },
  { asset: 'USDC_BASE', label: 'Base · USDC', chain: 'Base', chainId: 8453, token: '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913', decimals: 6, walletEnv: 'ADMIN_EVM_ADDRESS' },
  { asset: 'USDC_ARBITRUM', label: 'Arbitrum · USDC', chain: 'Arbitrum', chainId: 42161, token: '0xaf88d065e77c8cC2239327C5EDb3A432268e5831', decimals: 6, walletEnv: 'ADMIN_EVM_ADDRESS' },
  { asset: 'USDC_ETH', label: 'Ethereum · USDC', chain: 'Ethereum', chainId: 1, token: '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48', decimals: 6, walletEnv: 'ADMIN_EVM_ADDRESS' },
];
const SWAPPER_FALLBACK = {
  ADMIN_EVM_ADDRESS: '0xC52848f92e2a778E3099908F3e9c01c2106375E0',
  ADMIN_USDT_TRC20_ADDRESS: 'TRDoyv5KV1DgVzcy9c7DHrfH7x1binbdfs',
  ADMIN_BTC_ADDRESS: 'bc1qgulrm6namfdzczagdww6mfsps07379297z302f',
};
function swapperWallet(env, key) {
  return String((env && env[key]) || SWAPPER_FALLBACK[key] || '').trim();
}
function swapperUrl(chainId, token, wallet) {
  return 'https://deposit.swapper.finance/?integratorId=' + SWAPPER_INTEGRATOR_ID +
    '&dstChainId=' + encodeURIComponent(chainId) +
    '&dstTokenAddr=' + encodeURIComponent(token) +
    '&depositWalletAddress=' + encodeURIComponent(wallet);
}
function swapperConfig(env) {
  const evmWallet = swapperWallet(env, 'ADMIN_EVM_ADDRESS');
  const tronWallet = swapperWallet(env, 'ADMIN_USDT_TRC20_ADDRESS');
  const btcWallet = swapperWallet(env, 'ADMIN_BTC_ADDRESS');
  const assets = SWAPPER_WIDGETS.map((w) => ({
    asset: w.asset,
    label: w.label,
    chain: w.chain,
    chain_id: w.chainId,
    token: w.token,
    decimals: w.decimals,
    wallet: evmWallet,
    evm: true,
    url: swapperUrl(w.chainId, w.token, evmWallet),
  }));
  assets.push({ asset: 'USDT_TRC20', label: 'Tron · USDT', chain: 'TRON', chain_id: null, token: null, decimals: 6, wallet: tronWallet, evm: false, url: null });
  assets.push({ asset: 'BTC', label: 'Bitcoin', chain: 'Bitcoin', chain_id: null, token: null, decimals: 8, wallet: btcWallet, evm: false, url: null });
  return { ok: true, integrator_id: SWAPPER_INTEGRATOR_ID, assets };
}

const ONRAMP_ASSETS = {
  USDT: { ticker: 'USDT', network: 'TRON', ramp: 'TRON_USDT', moonpay: 'usdt_trx' },
  BTC: { ticker: 'BTC', network: 'BTC', ramp: 'BTC', moonpay: 'btc' },
};

/* The canonical provider list for the fund page. Transak is first because it is
   the default checkout; the Worker sends the same table, but this edge copy
   guarantees the page still offers Transak if the API Worker lags a deploy. */
const ONRAMP_PROVIDERS = [
  {
    id: 'transak', name: 'Transak', tag: 'Recommended',
    desc: 'Cards, Apple/Google Pay and bank transfer in 150+ countries; the amount, asset and payout address are pre-set.',
    rails: ['card', 'apple_pay', 'google_pay', 'bank_transfer', 'local_bank_transfer', 'sepa', 'pix', 'ach'],
  },
  {
    id: 'guardarian', name: 'Guardarian', tag: 'Pre-filled',
    desc: 'Cards, SEPA, PIX. Opens on the exact asset you chose with the amount prefilled.',
    rails: ['card', 'apple_pay', 'google_pay', 'bank_transfer', 'local_bank_transfer', 'sepa', 'pix', 'ach'],
  },
  {
    id: 'switchere', name: 'Switchere', tag: 'Cards & bank',
    desc: 'Card and bank checkout; paste the AssetPulse address at payout.',
    rails: ['card', 'apple_pay', 'google_pay', 'bank_transfer', 'local_bank_transfer', 'sepa', 'pix', 'ach'],
  },
  {
    id: 'ramp', name: 'Ramp Network', tag: 'Bank & Apple Pay',
    desc: 'Cards, Apple Pay and bank transfer; paste the AssetPulse address.',
    rails: ['card', 'apple_pay', 'google_pay', 'bank_transfer', 'local_bank_transfer', 'sepa', 'pix', 'ach'],
  },
  {
    id: 'moonpay', name: 'MoonPay', tag: 'Global rails',
    desc: 'Cards, Apple/Google Pay, PIX. Pick the matching network, then the address.',
    rails: ['card', 'apple_pay', 'google_pay', 'bank_transfer', 'local_bank_transfer', 'sepa', 'pix', 'ach'],
  },
  {
    id: 'mercuryo', name: 'Mercuryo', tag: 'Fast card',
    desc: 'Visa/Mastercard plus local methods; paste the AssetPulse address.',
    rails: ['card', 'apple_pay', 'google_pay', 'bank_transfer', 'local_bank_transfer', 'sepa', 'pix', 'ach'],
  },
];

/* Country → default fiat currency for the fund page. The user's registered
   country (users.country) wins; the edge's geo header is only a fallback for a
   signed-out visitor. USD is the safe default for anything unrecognised. */
const COUNTRY_CURRENCY = {
  BR: 'BRL', US: 'USD', GB: 'GBP', NG: 'NGN', CA: 'CAD', AU: 'AUD', IN: 'INR',
  // euro area
  AT: 'EUR', BE: 'EUR', BG: 'EUR', HR: 'EUR', CY: 'EUR', CZ: 'EUR', EE: 'EUR', FI: 'EUR',
  FR: 'EUR', DE: 'EUR', GR: 'EUR', HU: 'EUR', IE: 'EUR', IT: 'EUR', LV: 'EUR', LT: 'EUR',
  LU: 'EUR', MT: 'EUR', NL: 'EUR', PL: 'EUR', PT: 'EUR', RO: 'EUR', SK: 'EUR', SI: 'EUR',
  ES: 'EUR', SE: 'EUR', DK: 'EUR', NO: 'EUR', CH: 'EUR', IS: 'EUR', LI: 'EUR',
  // other markets Transak/Guardarian serve in their own currency
  MX: 'MXN', AR: 'ARS', CL: 'CLP', CO: 'COP', PE: 'PEN', ZA: 'ZAR', AE: 'AED',
  TR: 'TRY', JP: 'JPY', KR: 'KRW', SG: 'SGD', HK: 'HKD', NZ: 'NZD', PH: 'PHP',
  ID: 'IDR', MY: 'MYR', TH: 'THB', VN: 'VND', PK: 'PKR', BD: 'BDT', LK: 'LKR',
};

const COUNTRY_NAME_CURRENCY = {
  'BRAZIL': 'BRL', 'UNITED STATES': 'USD', 'UNITED STATES OF AMERICA': 'USD', 'USA': 'USD',
  'UNITED KINGDOM': 'GBP', 'GREAT BRITAIN': 'GBP', 'NIGERIA': 'NGN', 'CANADA': 'CAD',
  'AUSTRALIA': 'AUD', 'INDIA': 'INR', 'GERMANY': 'EUR', 'FRANCE': 'EUR', 'SPAIN': 'EUR',
  'ITALY': 'EUR', 'PORTUGAL': 'EUR', 'NETHERLANDS': 'EUR', 'IRELAND': 'EUR', 'BELGIUM': 'EUR',
  'AUSTRIA': 'EUR', 'FINLAND': 'EUR', 'GREECE': 'EUR', 'MEXICO': 'MXN', 'ARGENTINA': 'ARS',
  'SOUTH AFRICA': 'ZAR', 'UNITED ARAB EMIRATES': 'AED', 'TURKEY': 'TRY', 'JAPAN': 'JPY',
  'SINGAPORE': 'SGD', 'NEW ZEALAND': 'NZD', 'PHILIPPINES': 'PHP', 'INDONESIA': 'IDR',
  'MALAYSIA': 'MYR', 'THAILAND': 'THB', 'VIETNAM': 'VND', 'PAKISTAN': 'PKR', 'BANGLADESH': 'BDT',
};

/* Currencies the fund page and the create route accept. */
const FUND_CURRENCIES = [
  'USD', 'BRL', 'EUR', 'GBP', 'NGN', 'CAD', 'AUD', 'INR',
  'MXN', 'ARS', 'CLP', 'COP', 'PEN', 'ZAR', 'AED', 'TRY', 'JPY', 'KRW',
  'SGD', 'HKD', 'NZD', 'PHP', 'IDR', 'MYR', 'THB', 'VND', 'PKR', 'BDT', 'LKR',
];

function currencyForCountry(country, fallback) {
  const raw = String(country || '').trim();
  if (!raw) return fallback || 'USD';
  const upper = raw.toUpperCase();
  if (upper.length === 2 || upper.length === 3) {
    const iso = upper === 'USA' ? 'US' : upper === 'GBR' ? 'GB' : upper === 'BRA' ? 'BR' : upper;
    if (COUNTRY_CURRENCY[iso]) return COUNTRY_CURRENCY[iso];
  }
  if (COUNTRY_NAME_CURRENCY[upper]) return COUNTRY_NAME_CURRENCY[upper];
  return fallback || 'USD';
}

function currencyForUserOrCountry(user, geoCountry) {
  const registered = user && user.country ? String(user.country).trim() : '';
  const cur = currencyForCountry(registered || geoCountry, 'USD');
  return {
    country: registered || String(geoCountry || '').toUpperCase() || null,
    currency: FUND_CURRENCIES.includes(cur) ? cur : 'USD',
    source: registered ? 'account_country' : (geoCountry ? 'visitor_location' : 'default'),
  };
}

function onrampFrame(providerId, baseUrl, assetKey, amount, currency, wallet, env) {
  const a = ONRAMP_ASSETS[assetKey] || ONRAMP_ASSETS.USDT;
  const amt = String(Math.max(1, Math.round(Number(amount) || 0)));
  const cur = String(currency || 'USD').toUpperCase();
  const e = env || {};
  const q = (u, k, v) => { if (v !== undefined && v !== null && v !== '') u.searchParams.set(k, String(v)); return u; };
  const key = (name) => String((e && e[name]) || '').trim();

  if (providerId === 'transak') {
    /* Transak's hosted widget is the only Transak checkout that tolerates a
       frame, and it only does so for a partner apiKey. Without the key the
       public global.transak.com page is used and the page shows the in-app
       manual-payout panel (Transak sends X-Frame-Options on the public page). */
    const apiKey = key('TRANSAK_API_KEY');
    const u = new URL(apiKey ? 'https://global.transak.com/' : 'https://global.transak.com/');
    if (apiKey) q(u, 'apiKey', apiKey);
    q(u, 'defaultFiatCurrency', cur);
    q(u, 'defaultFiatAmount', amt);
    q(u, 'fiatCurrency', cur);
    q(u, 'fiatAmount', amt);
    q(u, 'defaultCryptoCurrency', a.ticker);
    q(u, 'cryptoCurrencyCode', a.ticker);
    q(u, 'networks', a.ticker === 'BTC' ? 'bitcoin' : 'tron');
    q(u, 'network', a.ticker === 'BTC' ? 'bitcoin' : 'tron');
    q(u, 'walletAddress', wallet);
    q(u, 'disableWalletAddressForm', 'true');
    q(u, 'productsAvailed', 'buy');
    q(u, 'themeColor', '10b981');
    q(u, 'hideMenu', 'true');
    return { url: u.toString(), mode: apiKey ? 'widget' : 'hosted' };
  }

  if (providerId === 'guardarian') {
    const token = key('GUARDARIAN_WIDGET_TOKEN');
    let u;
    if (token) {
      u = new URL('https://guardarian.com/calculator/v2');
      if (token.includes(':')) {
        const i = token.indexOf(':');
        q(u, 'partner_id', token.slice(0, i));
        q(u, 'signature', token.slice(i + 1));
      } else {
        q(u, 'partner_id', token);
      }
      q(u, 'theme', 'dark');
    } else {
      u = new URL(baseUrl || `https://guardarian.com/${a.ticker === 'BTC' ? 'buy-btc' : 'buy-usdt'}`);
    }
    q(u, 'default_fiat_currency', cur);
    q(u, 'default_from_amount', amt);
    q(u, 'from_amount', amt);
    q(u, 'default_crypto_currency', a.ticker);
    q(u, 'default_crypto_network', a.network);
    q(u, 'payout_address', wallet);
    return { url: u.toString(), mode: token ? 'widget' : 'hosted' };
  }

  if (providerId === 'moonpay') {
    const apiKey = key('MOONPAY_API_KEY');
    const u = apiKey
      ? new URL('https://buy.moonpay.com/')
      : new URL(a.ticker === 'BTC' ? 'https://www.moonpay.com/buy/btc' : 'https://www.moonpay.com/buy/usdt');
    if (apiKey) q(u, 'apiKey', apiKey);
    q(u, 'currencyCode', a.moonpay);
    q(u, 'baseCurrencyCode', cur.toLowerCase());
    q(u, 'baseCurrencyAmount', amt);
    q(u, 'walletAddress', wallet);
    return { url: u.toString(), mode: apiKey ? 'widget' : 'hosted' };
  }

  if (providerId === 'mercuryo') {
    const widgetId = key('MERCURYO_WIDGET_ID');
    const u = new URL('https://exchange.mercuryo.io/');
    if (widgetId) q(u, 'widget_id', widgetId);
    q(u, 'type', 'buy');
    q(u, 'fiat_currency', cur);
    q(u, 'fiat_amount', amt);
    q(u, 'currency', a.ticker);
    q(u, 'network', a.ticker === 'BTC' ? 'BITCOIN' : 'TRON');
    q(u, 'address', wallet);
    return { url: u.toString(), mode: widgetId ? 'widget' : 'hosted' };
  }

  if (providerId === 'ramp') {
    const hostKey = key('RAMP_HOST_KEY');
    const u = hostKey ? new URL('https://buy.ramp.network/') : new URL('https://app.rampnetwork.com/');
    if (hostKey) q(u, 'hostApiKey', hostKey);
    q(u, 'fiatCurrency', cur);
    q(u, 'fiatValue', amt);
    q(u, 'swapAsset', a.ramp);
    q(u, 'userAddress', wallet);
    return { url: u.toString(), mode: hostKey ? 'widget' : 'hosted' };
  }

  if (providerId === 'switchere') {
    const u = new URL(cur === 'BRL' ? 'https://switchere.com/pix' : 'https://switchere.com/');
    q(u, 'from', cur);
    q(u, 'to', a.ticker);
    q(u, 'amount', amt);
    q(u, 'address', wallet);
    return { url: u.toString(), mode: 'hosted' };
  }
  return { url: baseUrl || '', mode: 'hosted' };
}

/* Fund-page context, answered at the edge so it works even before the API
   Worker is redeployed: read the signed-in user's own row through /api/me and
   turn the registered country into the page's default fiat currency. */
async function fundContext(request, env, url) {
  let user = null;
  try {
    const r = await proxy(new Request(new URL('/api/me', url.origin).toString(), {
      method: 'GET',
      headers: request.headers,
    }), new URL('/api/me', url.origin), env);
    if (r && r.status === 200) {
      const j = await r.json().catch(() => null);
      user = (j && j.user) || null;
    }
  } catch (_) { user = null; }
  const geo = String(request.headers.get('cf-ipcountry') || '').toUpperCase();
  const ctx = currencyForUserOrCountry(user, geo);
  const headers = {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
  };
  return new Response(JSON.stringify({
    ok: true,
    signed_in: !!user,
    country: ctx.country,
    currency: ctx.currency,
    source: ctx.source,
    asset: 'USDT',
    provider: 'transak',
    currencies: FUND_CURRENCIES,
    note: ctx.source === 'account_country'
      ? 'Your currency was pre-selected from the country on your AssetPulse account — change it any time.'
      : 'Your currency was pre-selected from your location — change it any time.',
  }), { status: 200, headers });
}

async function withOnrampFrames(request, env) {
  const upstream = await proxy(request, new URL(request.url), env);
  if (!upstream || upstream.status !== 200) return upstream;
  let data;
  try { data = await upstream.clone().json(); } catch (_) { return upstream; }
  if (!data || !Array.isArray(data.providers)) return upstream;
  const url = new URL(request.url);
  const currency = String(url.searchParams.get('currency') || data.currency || 'USD').toUpperCase();
  const amount = Number(url.searchParams.get('amount') || data.amount) || 100;
  const asset = String(url.searchParams.get('asset') || data.asset || 'USDT').toUpperCase();
  const a = ONRAMP_ASSETS[asset] || ONRAMP_ASSETS.USDT;
  const wallet = String((env && env.ADMIN_TRON_WALLET) || 'TRDoyv5KV1DgVzcy9c7DHrfH7x1binbdfs').trim();

  /* Transak first, then whatever the Worker returned, then any provider the
     edge table knows that the API omitted — so the page always shows all six
     and the default is stable across deploys. */
  const byId = new Map();
  for (const p of data.providers) if (p && p.id) byId.set(String(p.id).toLowerCase(), p);
  const ordered = [];
  for (const p of ONRAMP_PROVIDERS) {
    const up = byId.get(p.id);
    if (up) { ordered.push(Object.assign({}, up, { tag: p.tag, desc: p.desc, rails: p.rails })); byId.delete(p.id); }
    else ordered.push(Object.assign({}, p, { url: '' }));
  }
  for (const p of byId.values()) ordered.push(p);

  data.default_provider = 'transak';
  data.providers = ordered.map((p) => {
    const f = onrampFrame(p.id, p.url, asset, amount, currency, wallet, env);
    const keyed = f.mode === 'widget';
    return Object.assign({}, p, {
      frame_url: f.url,
      embed_mode: f.mode,
      /* Browser-measured on 2026-12-14: every public hosted checkout refuses the
         frame (MoonPay and Mercuryo answer the header probe but the browser
         still aborts with ERR_BLOCKED_BY_RESPONSE). Only the widget endpoints
         are built for embedding, so without a merchant key the page must show
         the in-app manual-payout panel, never a broken iframe. */
      probe_embeddable: p.embeddable,
      needs_key: !keyed,
      embeddable: keyed,
      blocked_by: keyed ? null : 'measured-browser',
      key_env: keyed ? null : (p.id === 'transak' ? 'TRANSAK_API_KEY'
        : p.id === 'guardarian' ? 'GUARDARIAN_WIDGET_TOKEN'
        : p.id === 'moonpay' ? 'MOONPAY_API_KEY'
        : p.id === 'mercuryo' ? 'MERCURYO_WIDGET_ID'
        : p.id === 'ramp' ? 'RAMP_HOST_KEY'
        : 'Switchere hosted checkout'),
      prefill: {
        fiat_currency: currency,
        fiat_amount: amount,
        asset: a.ticker,
        network: a.network,
        payout_address: wallet,
        applied_by: f.mode === 'widget' ? 'widget-parameters' : 'hosted-parameters',
      },
    });
  });
  data.embedding_note = 'Every public hosted checkout refuses framing; a merchant widget key enables the in-app embed. Keys: TRANSAK_API_KEY, GUARDARIAN_WIDGET_TOKEN, MOONPAY_API_KEY, MERCURYO_WIDGET_ID, RAMP_HOST_KEY. Switchere has no embeddable widget. Keys are runtime secrets and are never returned to the browser by AssetPulse.';
  const headers = new Headers(upstream.headers);
  headers.delete('content-length');
  headers.delete('content-encoding');
  headers.set('content-type', 'application/json; charset=utf-8');
  headers.set('cache-control', 'no-store');
  return new Response(JSON.stringify(data), { status: 200, headers });
}

/* Crypto wire — newsdata.io, read at the edge with a ten-minute memory cache so
   the free tier (200 credits/day) is never touched by page refreshes. This sits
   behind the Worker's own cached wire: if the Worker's key is exhausted or its
   cache is cold, the newsroom still has live crypto headlines. */
const NEWS_TTL = 10 * 60 * 1000;
let newsCache = { at: 0, data: null };

function newsJson(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=60' },
  });
}

async function cryptoWire(env) {
  if (newsCache.data && Date.now() - newsCache.at < NEWS_TTL) return newsJson(newsCache.data);
  const key = (env && env.NEWSDATA) || '';
  if (!key) return newsJson({ ok: false, error: 'newsdata_not_configured' }, 503);
  const u = new URL('https://newsdata.io/api/1/crypto');
  u.searchParams.set('apikey', key);
  u.searchParams.set('q', 'crypto');
  u.searchParams.set('language', 'en');
  let j = null;
  try {
    const r = await fetch(u.toString(), { headers: { accept: 'application/json' } });
    j = await r.json();
  } catch (_) {
    return newsJson({ ok: false, error: 'wire_unreachable', articles: [] }, 502);
  }
  if (!j || j.status !== 'success' || !Array.isArray(j.results)) {
    return newsJson({ ok: false, error: (j && (j.message || j.status)) || 'wire_empty', articles: [] }, 200);
  }
  const articles = j.results.slice(0, 24).map((a) => {
    const ms = Date.parse(String(a.pubDate || '').replace(' ', 'T') + 'Z') || Date.now();
    return {
      id: a.article_id || a.link,
      title: a.title || '',
      description: a.description || '',
      link: a.link || '',
      image: a.image_url || null,
      source: a.source_name || a.source_id || 'newsdata.io',
      published_at: String(a.pubDate || '').replace('T', ' ').slice(0, 19),
      published_ms: ms,
      sentiment: a.sentiment || null,
    };
  }).filter((a) => a.title && a.link);
  const pos = articles.filter((a) => a.sentiment === 'positive').length;
  const neg = articles.filter((a) => a.sentiment === 'negative').length;
  const neu = articles.length - pos - neg;
  const pct = (n) => (articles.length ? Math.round((n / articles.length) * 100) : 0);
  const data = {
    ok: true,
    updated_at: new Date().toISOString(),
    source: 'newsdata.io',
    articles,
    insights: {
      total: articles.length,
      tone: pos > neg ? 'constructive' : neg > pos ? 'cautious' : 'mixed',
      positive: pct(pos), neutral: pct(neu), negative: pct(neg),
      top_coins: [],
    },
  };
  newsCache = { at: Date.now(), data };
  return newsJson(data);
}

/* Profile pictures live in D1, but a signed-in session carries a snapshot of
   the account taken at sign-in, so a picture uploaded afterwards never appeared
   in the app. /api/me is answered from that snapshot; this puts the CURRENT
   avatar from D1 in front of it (one indexed read per user per 15 s, and the
   cache is dropped the moment a profile is saved). */
const AVATAR_TTL = 15000;
const avatarCache = new Map();

async function withLiveAvatar(request, response, env) {
  if (!env || !env.DB || request.method !== 'GET' || response.status !== 200) return response;
  let data;
  try { data = await response.clone().json(); } catch (_) { return response; }
  if (!data || !data.user || !data.user.id) return response;
  const id = Number(data.user.id) || 0;
  if (!id || id < 0) return response;
  let hit = avatarCache.get(id);
  if (!hit || Date.now() - hit.at > AVATAR_TTL) {
    try {
      const row = await env.DB.prepare('SELECT avatar FROM users WHERE id = ?').bind(id).first();
      hit = { v: (row && row.avatar) || null, at: Date.now() };
      avatarCache.set(id, hit);
    } catch (_) { return response; }
  }
  if (!hit.v || data.user.avatar === hit.v) return response;
  data.user.avatar = hit.v;
  const headers = new Headers(response.headers);
  headers.delete('content-length');
  headers.set('content-type', 'application/json; charset=utf-8');
  return new Response(JSON.stringify(data), { status: response.status, headers });
}

/* ---------------------------------------------------------------------------
   Passkeys (WebAuthn) — register in Settings, sign in with a fingerprint /
   face / device PIN from the login page. The session it creates is the same
   `ap_session` cookie the app already uses, so nothing else changes.
   Only ES256 (P-256) authenticators are accepted, which is what Windows Hello,
   Touch ID, Android and iCloud Keychain all provide.
--------------------------------------------------------------------------- */

const PK_RP_NAME = 'Assetpulse';
const PK_CHALLENGE_TTL = 5 * 60;           /* seconds */
const te = new TextEncoder();

const b64u = {
  enc(buf) {
    const b = new Uint8Array(buf);
    let s = '';
    for (let i = 0; i < b.length; i += 1) s += String.fromCharCode(b[i]);
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  },
  dec(str) {
    let s = String(str || '').replace(/-/g, '+').replace(/_/g, '/');
    while (s.length % 4) s += '=';
    const bin = atob(s);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i += 1) out[i] = bin.charCodeAt(i);
    return out;
  },
};

function pkJson(obj, status = 200, extra = {}) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...extra },
  });
}

async function sha256(buf) {
  return new Uint8Array(await crypto.subtle.digest('SHA-256', buf));
}

function sameBytes(a, b) {
  if (!a || !b || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a[i] ^ b[i];
  return diff === 0;
}

/* Minimal CBOR reader — enough for an attestation object and a COSE key. */
function cborDecode(buf, offset = 0) {
  const b = new Uint8Array(buf);
  const readLen = (info, pos) => {
    if (info < 24) return [info, pos];
    if (info === 24) return [b[pos], pos + 1];
    if (info === 25) return [(b[pos] << 8) | b[pos + 1], pos + 2];
    if (info === 26) return [((b[pos] << 24) >>> 0) + (b[pos + 1] << 16) + (b[pos + 2] << 8) + b[pos + 3], pos + 4];
    if (info === 27) return [Number((BigInt(b[pos]) << 56n) | (BigInt(b[pos + 1]) << 48n) | (BigInt(b[pos + 2]) << 40n) | (BigInt(b[pos + 3]) << 32n) | BigInt((b[pos + 4] << 24) >>> 0) + BigInt((b[pos + 5] << 16) | (b[pos + 6] << 8) | b[pos + 7])), pos + 8];
    return [0, pos];
  };
  const major = b[offset] >> 5;
  const info = b[offset] & 31;
  let [len, pos] = readLen(info, offset + 1);
  if (major === 0) return [len, pos];
  if (major === 1) return [-1 - len, pos];
  if (major === 2) return [b.slice(pos, pos + len), pos + len];
  if (major === 3) return [new TextDecoder().decode(b.slice(pos, pos + len)), pos + len];
  if (major === 4) {
    const arr = [];
    for (let i = 0; i < len; i += 1) { const [v, p] = cborDecode(b, pos); arr.push(v); pos = p; }
    return [arr, pos];
  }
  if (major === 5) {
    const map = {};
    for (let i = 0; i < len; i += 1) {
      const [k, p1] = cborDecode(b, pos);
      const [v, p2] = cborDecode(b, p1);
      map[String(k)] = v;
      pos = p2;
    }
    return [map, pos];
  }
  if (major === 6) { const [, p] = cborDecode(b, pos); return cborDecode(b, p); }
  if (major === 7) return [null, pos];
  throw new Error('cbor');
}

function parseAuthData(buf) {
  const b = new Uint8Array(buf);
  const rpIdHash = b.slice(0, 32);
  const flags = b[32];
  const signCount = (b[33] << 24) | (b[34] << 16) | (b[35] << 8) | b[36];
  let credentialId = null;
  let cose = null;
  if (flags & 0x40) {
    const credIdLen = (b[53] << 8) | b[54];
    credentialId = b.slice(55, 55 + credIdLen);
    const coseStart = 55 + credIdLen;
    cose = cborDecode(b, coseStart)[0];
  }
  return { rpIdHash, flags, signCount, credentialId, cose };
}

function coseToJwk(cose) {
  const kty = Number(cose['1']);
  const crv = Number(cose['-1']);
  const alg = Number(cose['3']);
  if (kty !== 2 || crv !== 1 || alg !== -7) return null;
  const x = cose['-2'], y = cose['-3'];
  if (!x || !y) return null;
  return { kty: 'EC', crv: 'P-256', x: b64u.enc(x), y: b64u.enc(y), ext: true };
}

function derToRaw(der) {
  const b = new Uint8Array(der);
  let i = 0;
  if (b[i++] !== 0x30) throw new Error('sig');
  let len = b[i++];
  if (len & 0x80) { const n = len & 0x7f; len = 0; for (let k = 0; k < n; k += 1) len = (len << 8) | b[i++]; }
  if (b[i++] !== 0x02) throw new Error('sig');
  const rlen = b[i++];
  const r = b.slice(i, i + rlen); i += rlen;
  if (b[i++] !== 0x02) throw new Error('sig');
  const slen = b[i++];
  const s = b.slice(i, i + slen);
  const pad = (v) => {
    let out = v;
    while (out.length > 32 && out[0] === 0) out = out.slice(1);
    if (out.length === 32) return out;
    const p = new Uint8Array(32);
    p.set(out, 32 - out.length);
    return p;
  };
  const raw = new Uint8Array(64);
  raw.set(pad(r), 0);
  raw.set(pad(s), 32);
  return raw;
}

async function pkEnsure(env) {
  await env.DB.batch([
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS passkeys (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      credential_id TEXT NOT NULL UNIQUE,
      public_key TEXT NOT NULL,
      counter INTEGER NOT NULL DEFAULT 0,
      transports TEXT,
      label TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      last_used_at TEXT
    )`),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS passkey_challenges (
      challenge TEXT PRIMARY KEY,
      kind TEXT NOT NULL,
      user_id INTEGER,
      expires_at TEXT NOT NULL
    )`),
    env.DB.prepare('CREATE INDEX IF NOT EXISTS idx_passkeys_user ON passkeys(user_id)'),
  ]);
}

async function pkStoreChallenge(env, kind, userId) {
  const ch = b64u.enc(crypto.getRandomValues(new Uint8Array(32)));
  await env.DB.prepare(
    `INSERT INTO passkey_challenges (challenge, kind, user_id, expires_at)
     VALUES (?, ?, ?, datetime('now', '+${PK_CHALLENGE_TTL} seconds'))`,
  ).bind(ch, kind, userId || null).run();
  try { await env.DB.prepare(`DELETE FROM passkey_challenges WHERE expires_at < datetime('now')`).run(); } catch (_) {}
  return ch;
}

async function pkTakeChallenge(env, challenge, kind, userId) {
  const row = await env.DB.prepare(
    `SELECT challenge, kind, user_id FROM passkey_challenges
      WHERE challenge = ? AND kind = ? AND expires_at > datetime('now')`,
  ).bind(String(challenge || ''), kind).first();
  if (!row) return false;
  if (kind === 'register' && Number(row.user_id) !== Number(userId)) return false;
  await env.DB.prepare('DELETE FROM passkey_challenges WHERE challenge = ?').bind(row.challenge).run();
  return true;
}

async function pkUserFromCookie(request, env) {
  try {
    const res = await fetch(UPSTREAM + '/api/me', { headers: { cookie: request.headers.get('cookie') || '' } });
    if (!res.ok) return null;
    const j = await res.json();
    return j && j.user && j.user.id ? j.user : null;
  } catch (_) { return null; }
}

async function pkSession(env, userId, user) {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  const token = b64u.enc(bytes);
  await env.DB.prepare(
    `INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, datetime('now', '+14 days'))`,
  ).bind(token, userId).run();
  const cookie = `ap_session=${encodeURIComponent(token)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${14 * 86400}`;
  return { token, cookie };
}

async function pkRoutes(request, env, url) {
  const origin = url.origin;
  const host = url.hostname;

  if (url.pathname === '/api/passkey/register/options' && request.method === 'GET') {
    const user = await pkUserFromCookie(request, env);
    if (!user) return pkJson({ ok: false, error: 'Please sign in again.' }, 401);
    await pkEnsure(env);
    const { results: existing } = await env.DB.prepare('SELECT credential_id, label FROM passkeys WHERE user_id = ?').bind(user.id).all();
    const challenge = await pkStoreChallenge(env, 'register', user.id);
    return pkJson({
      ok: true,
      challenge,
      rp: { id: host, name: PK_RP_NAME },
      user: { id: b64u.enc(te.encode(String(user.id))), name: user.email || user.username || String(user.id), displayName: user.fullName || user.username || 'Assetpulse investor' },
      pubKeyCredParams: [{ type: 'public-key', alg: -7 }],
      timeout: 60000,
      attestation: 'none',
      authenticatorSelection: { residentKey: 'required', requireResidentKey: true, userVerification: 'required' },
      excludeCredentials: (existing || []).map((c) => ({ type: 'public-key', id: c.credential_id, transports: ['internal'] })),
    });
  }

  if (url.pathname === '/api/passkey/register' && request.method === 'POST') {
    const user = await pkUserFromCookie(request, env);
    if (!user) return pkJson({ ok: false, error: 'Please sign in again.' }, 401);
    await pkEnsure(env);
    let body;
    try { body = await request.json(); } catch (_) { return pkJson({ ok: false, error: 'Bad request.' }, 400); }
    const cred = body && body.credential;
    if (!cred || !cred.response) return pkJson({ ok: false, error: 'No passkey was returned.' }, 400);
    let clientData;
    try { clientData = JSON.parse(new TextDecoder().decode(b64u.dec(cred.response.clientDataJSON))); }
    catch (_) { return pkJson({ ok: false, error: 'Could not read the passkey response.' }, 400); }
    if (clientData.type !== 'webauthn.create') return pkJson({ ok: false, error: 'Wrong passkey ceremony.' }, 400);
    if (clientData.origin !== origin) return pkJson({ ok: false, error: 'Passkey origin mismatch.' }, 400);
    if (!(await pkTakeChallenge(env, clientData.challenge, 'register', user.id))) {
      return pkJson({ ok: false, error: 'This passkey request expired — try again.' }, 400);
    }
    let att;
    try { att = cborDecode(b64u.dec(cred.response.attestationObject))[0]; }
    catch (_) { return pkJson({ ok: false, error: 'Could not read the attestation.' }, 400); }
    const auth = parseAuthData(att.authData);
    if (!auth.credentialId || !auth.cose) return pkJson({ ok: false, error: 'That authenticator did not send a credential.' }, 400);
    const rpHash = await sha256(te.encode(host));
    if (!sameBytes(auth.rpIdHash, rpHash)) return pkJson({ ok: false, error: 'This passkey belongs to another site.' }, 400);
    const jwk = coseToJwk(auth.cose);
    if (!jwk) return pkJson({ ok: false, error: 'Only fingerprint / face / device-PIN passkeys are supported.' }, 400);
    const credId = b64u.enc(auth.credentialId);
    try {
      await env.DB.prepare(
        `INSERT INTO passkeys (user_id, credential_id, public_key, counter, label)
         VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(credential_id) DO UPDATE SET user_id = excluded.user_id, public_key = excluded.public_key`,
      ).bind(user.id, credId, JSON.stringify(jwk), auth.signCount || 0, String(cred.label || 'This device').slice(0, 60)).run();
    } catch (e) {
      return pkJson({ ok: false, error: 'Could not save that passkey.' }, 500);
    }
    return pkJson({ ok: true, message: 'Passkey added — you can sign in with your fingerprint from now on.' });
  }

  if (url.pathname === '/api/passkey/login/options' && request.method === 'GET') {
    await pkEnsure(env);
    const challenge = await pkStoreChallenge(env, 'login', null);
    return pkJson({
      ok: true,
      challenge,
      rpId: host,
      timeout: 60000,
      userVerification: 'required',
      allowCredentials: [],
    });
  }

  if (url.pathname === '/api/passkey/login' && request.method === 'POST') {
    await pkEnsure(env);
    let body;
    try { body = await request.json(); } catch (_) { return pkJson({ ok: false, error: 'Bad request.' }, 400); }
    const cred = body && body.credential;
    if (!cred || !cred.rawId) return pkJson({ ok: false, error: 'No passkey was returned.' }, 400);
    const credId = String(cred.rawId);
    const row = await env.DB.prepare('SELECT * FROM passkeys WHERE credential_id = ?').bind(credId).first();
    if (!row) return pkJson({ ok: false, error: 'This device is not registered. Add a passkey in Settings first.' }, 404);
    let clientData;
    try { clientData = JSON.parse(new TextDecoder().decode(b64u.dec(cred.response.clientDataJSON))); }
    catch (_) { return pkJson({ ok: false, error: 'Could not read the passkey response.' }, 400); }
    if (clientData.type !== 'webauthn.get') return pkJson({ ok: false, error: 'Wrong passkey ceremony.' }, 400);
    if (clientData.origin !== origin) return pkJson({ ok: false, error: 'Passkey origin mismatch.' }, 400);
    if (!(await pkTakeChallenge(env, clientData.challenge, 'login', null))) {
      return pkJson({ ok: false, error: 'This sign-in request expired — try again.' }, 400);
    }
    const authBuf = b64u.dec(cred.response.authenticatorData);
    const auth = parseAuthData(authBuf);
    const rpHash = await sha256(te.encode(host));
    if (!sameBytes(auth.rpIdHash, rpHash)) return pkJson({ ok: false, error: 'This passkey belongs to another site.' }, 400);
    const signed = new Uint8Array(authBuf.length + 32);
    signed.set(new Uint8Array(authBuf), 0);
    signed.set(await sha256(b64u.dec(cred.response.clientDataJSON)), authBuf.length);
    let ok = false;
    try {
      const jwk = JSON.parse(row.public_key);
      const key = await crypto.subtle.importKey('jwk', jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
      ok = await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, key, derToRaw(b64u.dec(cred.response.signature)), signed);
    } catch (_) { ok = false; }
    if (!ok) return pkJson({ ok: false, error: 'That passkey did not verify. Try again or use your password.' }, 401);

    const user = await env.DB.prepare('SELECT id, email, username, full_name, status FROM users WHERE id = ?').bind(row.user_id).first();
    if (!user) return pkJson({ ok: false, error: 'Account not found.' }, 404);
    if (user.status === 'disabled') return pkJson({ ok: false, error: 'This account is disabled. Contact support.' }, 403);

    const { cookie } = await pkSession(env, user.id, user);
    try {
      await env.DB.prepare(
        `UPDATE passkeys SET counter = ?, last_used_at = datetime('now') WHERE id = ?`,
      ).bind(Math.max(Number(row.counter) || 0, auth.signCount || 0), row.id).run();
    } catch (_) {}

    return pkJson({ ok: true, redirect: '/dashboard', user: { id: user.id, username: user.username } }, 200, { 'set-cookie': cookie });
  }

  if (url.pathname === '/api/passkey/list' && request.method === 'GET') {
    const user = await pkUserFromCookie(request, env);
    if (!user) return pkJson({ ok: false, error: 'Please sign in again.' }, 401);
    await pkEnsure(env);
    const { results } = await env.DB.prepare(
      'SELECT id, label, created_at, last_used_at FROM passkeys WHERE user_id = ? ORDER BY id DESC',
    ).bind(user.id).all();
    return pkJson({ ok: true, passkeys: results || [] });
  }

  if (url.pathname === '/api/passkey/remove' && request.method === 'POST') {
    const user = await pkUserFromCookie(request, env);
    if (!user) return pkJson({ ok: false, error: 'Please sign in again.' }, 401);
    let body;
    try { body = await request.json(); } catch (_) { return pkJson({ ok: false, error: 'Bad request.' }, 400); }
    await pkEnsure(env);
    await env.DB.prepare('DELETE FROM passkeys WHERE id = ? AND user_id = ?').bind(Number(body.id) || 0, user.id).run();
    return pkJson({ ok: true, message: 'Passkey removed.' });
  }

  return null;
}

/* Profile pictures on the lists that name people — the support inbox, the
   referral network and the admin console. One indexed lookup per list, cached
   for a minute, so a list of 200 users costs a single read. */
const avatarListCache = new Map();
const AVATAR_LISTS = {
  '/api/referrals': ['referrals', 'user_id'],
  '/api/admin/users': ['users', 'id'],
  '/api/admin/chat': ['threads', 'user_id'],
};

async function avatarsFor(env, ids) {
  const now = Date.now();
  const out = {};
  const need = [];
  ids.forEach((raw) => {
    const id = Number(raw) || 0;
    if (!id) return;
    const hit = avatarListCache.get(id);
    if (hit && now - hit.at < 60000) { if (hit.v) out[id] = hit.v; }
    else need.push(id);
  });
  if (need.length && env && env.DB) {
    const uniq = [...new Set(need)].slice(0, 300);
    try {
      const q = uniq.map(() => '?').join(',');
      const { results } = await env.DB.prepare(`SELECT id, avatar FROM users WHERE id IN (${q})`).bind(...uniq).all();
      const found = {};
      (results || []).forEach((r) => { found[r.id] = r.avatar || null; });
      uniq.forEach((id) => {
        avatarListCache.set(id, { v: found[id] || null, at: now });
        if (found[id]) out[id] = found[id];
      });
    } catch (_) {}
  }
  return out;
}

async function withUserAvatars(response, env, listKey, idField) {
  if (!response || response.status !== 200) return response;
  let data;
  try { data = await response.clone().json(); } catch (_) { return response; }
  const list = data && data[listKey];
  if (!Array.isArray(list) || !list.length) return response;
  const map = await avatarsFor(env, list.map((x) => x && x[idField]));
  if (!Object.keys(map).length) return response;
  list.forEach((x) => { const a = x && map[Number(x[idField])]; if (a) x.avatar = a; });
  const headers = new Headers(response.headers);
  headers.delete('content-length');
  headers.set('content-type', 'application/json; charset=utf-8');
  return new Response(JSON.stringify(data), { status: response.status, headers });
}


/* ---------------------------------------------------------------------------
   Telegram verification delivery.
   Telegram forbids a bot from opening a chat: sendMessage only reaches a chat
   that has started the bot. So the app sends Immediately when it already knows
   the chat id (this account, or the same Telegram handle on an earlier account),
   and otherwise hands back the official deep link — which the sign-up screen
   opens by itself, so the investor never presses an "Open Telegram" button.
--------------------------------------------------------------------------- */

const TG_API = 'https://api.telegram.org/bot';

async function tgSendMessage(env, chatId, text, buttonUrl) {
  const token = (env && env.TELEGRAM_BOT_TOKEN) || '';
  if (!token) return { ok: false, error: 'telegram_token_missing' };
  const body = {
    chat_id: chatId,
    text,
    parse_mode: 'HTML',
    disable_web_page_preview: true,
  };
  if (buttonUrl) body.reply_markup = { inline_keyboard: [[{ text: '✅ Verify my account', url: buttonUrl }]] };
  try {
    const res = await fetch(TG_API + token + '/sendMessage', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });
    const j = await res.json().catch(() => ({}));
    return { ok: !!j.ok, error: j.ok ? null : (j.description || 'send_failed') };
  } catch (e) {
    return { ok: false, error: String((e && e.message) || e) };
  }
}

async function botHandle(env) {
  try {
    const row = await env.DB.prepare("SELECT value FROM settings WHERE key = 'tg_bot_username'").first();
    if (row && row.value) return String(row.value);
  } catch (_) {}
  return 'Assetpulse_infobot';
}

/* POST /api/verify/push — called by the sign-up screen right after the account
   exists. Signed-in only; it can only ever send to the caller's own Telegram. */
async function verifyPush(request, env, origin) {
  const me = await pkUserFromCookie(request, env);
  if (!me) return pkJson({ ok: false, error: 'sign_in_required' }, 401);
  const u = await env.DB.prepare(
    'SELECT id, full_name, verify_token, telegram_chat_id, telegram_username, email_verified FROM users WHERE id = ?',
  ).bind(me.id).first();
  if (!u) return pkJson({ ok: false, error: 'account_not_found' }, 404);
  if (Number(u.email_verified) === 1) return pkJson({ ok: true, sent: false, already_verified: true });
  if (!u.verify_token) return pkJson({ ok: true, sent: false, error: 'no_token' });

  const link = `${origin}/verify?token=${u.verify_token}`;
  const deepLink = `https://t.me/${await botHandle(env)}?start=verify_${u.verify_token}`;
  const first = String(u.full_name || '').split(' ')[0] || 'investor';

  let chatId = u.telegram_chat_id ? String(u.telegram_chat_id) : '';
  if (!chatId && u.telegram_username) {
    /* the same Telegram handle may already be linked on an earlier account —
       that is the same person, so their chat id can receive this link */
    const alt = await env.DB.prepare(
      'SELECT telegram_chat_id FROM users WHERE telegram_username = ? AND telegram_chat_id IS NOT NULL AND telegram_chat_id != ? LIMIT 1',
    ).bind(String(u.telegram_username), '').first().catch(() => null);
    if (alt && alt.telegram_chat_id) chatId = String(alt.telegram_chat_id);
  }
  if (!chatId) return pkJson({ ok: true, sent: false, needs_start: true, deepLink });

  const sent = await tgSendMessage(
    env,
    chatId,
    [
      '🔐 <b>Verify your Assetpulse account</b>',
      '',
      `Hello ${String(first).replace(/[<>&]/g, '')} — tap the button below to verify your account. The link is valid for 24 hours and works once.`,
      '',
      `<a href="${link}">${link}</a>`,
    ].join('\n'),
    link,
  );
  try {
    await env.DB.prepare(
      `UPDATE verify_deliveries SET status = ?, telegram_chat_id = ?, sent_at = datetime('now'), detail = ?
        WHERE user_id = ? AND channel = 'telegram' AND status IN ('pending','awaiting_start')`,
    ).bind(sent.ok ? 'sent' : 'failed', chatId, sent.ok ? null : String(sent.error || '').slice(0, 200), u.id).run();
  } catch (_) {}
  if (sent.ok) return pkJson({ ok: true, sent: true, deepLink: null });
  return pkJson({ ok: true, sent: false, needs_start: true, deepLink, error: sent.error });
}

function pokeCycleKeeper(env, ctx) {
  if (Date.now() - lastCyclePing < 3600000) return;
  lastCyclePing = Date.now();
  try {
    const p = fetch(CYCLE_KEEPER, {
      method: 'POST',
      headers: { 'x-cycle-token': String((env && env.CYCLE_TOKEN) || '') },
    }).catch(() => {});
    if (ctx && typeof ctx.waitUntil === 'function') ctx.waitUntil(p);
  } catch (_) {}
}

/* ---------------------------------------------------------------------------
   Telegram visitor notifications.

   Every visit to the app posts one message to the support chat. When the
   visitor is signed in, the identity (name, phone, email, telegram handle) is
   read server-side from the D1 `users` row behind the `ap_session` cookie —
   never from the beacon body, so a visitor cannot forge another account.

   Target chat: env.TELEGRAM_VISIT_CHAT_ID if set, otherwise the D1 row whose
   telegram_username matches env.TELEGRAM_VISIT_CHAT_USERNAME (default
   `Assetpulse_support`). A bot cannot message "@handle" directly, and a
   personal account has no public chat — the stored chat id is the one that
   works, and it only exists because that account started the bot once.

   Dedupe: one anonymous message per (ip + user-agent) hash per 30 minutes, and
   one "signed in as" message per account per 30 minutes. The dedupe state is a
   module-scope Map, because this Pages project has no KV binding — it is per
   isolate, so a cold start may repeat a single notification. Telegram is
   always fired after the response (ctx.waitUntil) and a Telegram failure can
   never break the page or the API.
--------------------------------------------------------------------------- */

const TG_SEND = 'https://api.telegram.org/bot';
const VISIT_DEDUPE_MS = 30 * 60 * 1000;
const VISIT_TARGET_HANDLE = 'Assetpulse_support';
const visitSeen = new Map();
const visitLog = [];

function visitHash(str) {
  let h = 2166136261;
  const s = String(str || '');
  for (let i = 0; i < s.length; i += 1) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0).toString(36);
}

function visitEsc(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function visitFlag(cc) {
  const code = String(cc || '').toUpperCase();
  if (!/^[A-Z]{2}$/.test(code)) return '';
  try {
    return String.fromCodePoint(0x1f1e6 + code.charCodeAt(0) - 65, 0x1f1e6 + code.charCodeAt(1) - 65);
  } catch (_) { return ''; }
}

function visitCountryName(cc) {
  const code = String(cc || '').toUpperCase();
  if (!/^[A-Z]{2}$/.test(code)) return '';
  try {
    const n = new Intl.DisplayNames(['en'], { type: 'region' }).of(code);
    if (n && n !== code) return String(n);
  } catch (_) {}
  return code;
}

/* Server-side device parser. Client hints (model / platformVersion from
   navigator.userAgentData, screen size) are only used to fill gaps. */
function visitDevice(uaRaw, hints) {
  const ua = String(uaRaw || '');
  const h = hints && typeof hints === 'object' ? hints : {};
  const out = { device: '', os: '', browser: '', kind: 'Desktop' };

  const v = (re) => { const m = ua.match(re); return m ? String(m[1]).replace(/_/g, '.') : ''; };

  /* operating system */
  if (/iPhone|iPod/.test(ua)) {
    out.os = 'iOS' + (v(/OS (\d+(?:_\d+)*)/) ? ' ' + v(/OS (\d+(?:_\d+)*)/) : '');
  } else if (/iPad/.test(ua)) {
    out.os = 'iPadOS' + (v(/OS (\d+(?:_\d+)*)/) ? ' ' + v(/OS (\d+(?:_\d+)*)/) : '');
  } else if (/Android/.test(ua)) {
    out.os = 'Android' + (v(/Android[\s/]([\d.]+)/) ? ' ' + v(/Android[\s/]([\d.]+)/) : '');
  } else if (/Windows NT 10\.0/.test(ua)) {
    out.os = 'Windows 10/11';
  } else if (/Windows NT 6\.3/.test(ua)) {
    out.os = 'Windows 8.1';
  } else if (/Windows NT 6\.1/.test(ua)) {
    out.os = 'Windows 7';
  } else if (/Windows/.test(ua)) {
    out.os = 'Windows';
  } else if (/Mac OS X/.test(ua)) {
    const mv = v(/Mac OS X (\d+(?:_\d+)*)/);
    out.os = 'macOS' + (mv ? ' ' + mv : '');
  } else if (/CrOS/.test(ua)) {
    out.os = 'ChromeOS';
  } else if (/Linux/.test(ua)) {
    out.os = 'Linux';
  } else {
    out.os = String(h.platform || 'Unknown OS').slice(0, 40);
  }

  /* browser (order matters: the derived engines identify themselves first) */
  const browsers = [
    [/Edg(?:A|iOS)?\/([\d.]+)/, 'Edge'],
    [/OPR\/([\d.]+)/, 'Opera'],
    [/SamsungBrowser\/([\d.]+)/, 'Samsung Internet'],
    [/YaBrowser\/([\d.]+)/, 'Yandex'],
    [/UCBrowser\/([\d.]+)/, 'UC Browser'],
    [/Firefox\/([\d.]+)/, 'Firefox'],
    [/FxiOS\/([\d.]+)/, 'Firefox'],
    [/CriOS\/([\d.]+)/, 'Chrome'],
    [/Chrome\/([\d.]+)/, 'Chrome'],
    [/Version\/([\d.]+).*Safari/, 'Safari'],
    [/Safari\/([\d.]+)/, 'Safari'],
  ];
  for (const [re, name] of browsers) {
    const m = ua.match(re);
    if (m) { out.browser = name + ' ' + String(m[1]).split('.')[0]; break; }
  }
  if (!out.browser) out.browser = 'Unknown browser';

  /* device model */
  const clientModel = h.model && String(h.model).trim();
  const androidModel = (ua.match(/Android[^;]*;\s*([^;)]+?)(?:\s+Build\/|[;)])/) || [])[1];
  if (/iPad/.test(ua)) out.device = 'Apple iPad';
  else if (/iPhone/.test(ua)) out.device = 'Apple iPhone';
  else if (/iPod/.test(ua)) out.device = 'Apple iPod';
  else if (clientModel && !/^(k|generic|unknown)$/i.test(clientModel)) out.device = String(clientModel).slice(0, 48);
  else if (androidModel && !/^(wv|mobile|Tablet)$/i.test(androidModel.trim())) out.device = androidModel.trim().slice(0, 48);
  else if (/Android/.test(ua)) out.device = 'Android device';
  else if (/Macintosh/.test(ua)) out.device = 'Apple Mac';
  else if (/Windows/.test(ua)) out.device = 'Windows PC';
  else if (/CrOS/.test(ua)) out.device = 'Chromebook';
  else if (/Linux/.test(ua)) out.device = 'Linux PC';
  else out.device = 'Unknown device';

  if (/iPad|Tablet/i.test(ua) || (/Android/.test(ua) && !/Mobile/.test(ua))) out.kind = 'Tablet';
  else if (/Mobi|iPhone|iPod|Android|Windows Phone/.test(ua)) out.kind = 'Mobile';

  return out;
}

function visitGeo(request) {
  const cf = (request && request.cf) || {};
  const ip = request.headers.get('cf-connecting-ip') || request.headers.get('x-forwarded-for') || '';
  const country = cf.country || request.headers.get('cf-ipcountry') || '';
  return {
    ip: String(ip).split(',')[0].trim(),
    country: String(country || '').toUpperCase(),
    countryName: visitCountryName(country),
    flag: visitFlag(country),
    city: cf.city || '',
    region: cf.region || '',
    regionCode: cf.regionCode || '',
    timezone: cf.timezone || '',
    asn: cf.asn || '',
    asOrg: cf.asOrganization || '',
    colo: cf.colo || '',
  };
}

async function visitChatId(env) {
  if (env && env.TELEGRAM_VISIT_CHAT_ID) return String(env.TELEGRAM_VISIT_CHAT_ID).trim();
  if (!env || !env.DB) return '';
  const handle = String((env && env.TELEGRAM_VISIT_CHAT_USERNAME) || VISIT_TARGET_HANDLE).replace(/^@/, '');
  try {
    const row = await env.DB.prepare(
      "SELECT telegram_chat_id FROM users WHERE lower(telegram_username) = lower(?) AND telegram_chat_id IS NOT NULL AND telegram_chat_id != '' ORDER BY id LIMIT 1",
    ).bind(handle).first();
    if (row && row.telegram_chat_id) return String(row.telegram_chat_id);
  } catch (_) {}
  return '';
}

async function visitTelegram(env, text) {
  const token = (env && env.TELEGRAM_BOT_TOKEN) || '';
  if (!token) return { ok: false, status: 0, description: 'telegram_token_missing', message_id: null };
  const chat = await visitChatId(env);
  if (!chat) return { ok: false, status: 0, description: 'visit_chat_not_configured', message_id: null };
  let res;
  try {
    res = await fetch(TG_SEND + token + '/sendMessage', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ chat_id: chat, text, parse_mode: 'HTML', disable_web_page_preview: true }),
    });
  } catch (e) {
    return { ok: false, status: 0, description: 'unreachable: ' + String((e && e.message) || e).slice(0, 160), message_id: null, chat_id: chat };
  }
  let j = {};
  try { j = await res.json(); } catch (_) {}
  return {
    ok: !!(j && j.ok === true),
    status: res.status,
    description: (j && j.description) || (res.ok ? null : 'telegram_' + res.status),
    message_id: (j && j.result && j.result.message_id) || null,
    chat_id: chat,
    chat_title: (j && j.result && j.result.chat && (j.result.chat.title || j.result.chat.username)) || null,
  };
}

/* Signed-in visitor, resolved from the session cookie → D1 sessions → users. */
async function visitUser(request, env) {
  if (!env || !env.DB) return null;
  const raw = request.headers.get('cookie') || '';
  const m = raw.match(/(?:^|;\s*)ap_session=([^;]+)/);
  if (!m) return null;
  let token = '';
  try { token = decodeURIComponent(m[1]); } catch (_) { token = m[1]; }
  if (!token || token.length > 200) return null;
  try {
    const row = await env.DB.prepare(
      `SELECT u.id, u.full_name, u.username, u.phone, u.email, u.telegram_username, u.country, u.tier
         FROM sessions s JOIN users u ON u.id = s.user_id
        WHERE s.token = ? AND s.expires_at > datetime('now') LIMIT 1`,
    ).bind(token).first();
    return row && row.id ? row : null;
  } catch (_) {
    return null;
  }
}

function visitText(kind, user, geo, dev, body, url) {
  const when = new Date().toISOString().replace('T', ' ').slice(0, 16) + ' UTC';
  const place = [geo.city, geo.region, geo.countryName].filter(Boolean).join(', ') || 'Unknown location';
  const flag = geo.flag ? ' ' + geo.flag : '';
  const asn = geo.asn ? 'AS' + geo.asn + (geo.asOrg ? ' ' + geo.asOrg : '') : '';
  const page = String((body && body.path) || url.pathname || '/').slice(0, 120);
  const screen = body && body.screen ? String(body.screen).slice(0, 20) : '';
  const lines = [];

  if (kind === 'identify' && user) {
    lines.push('🔓 <b>Signed-in visitor on Assetpulse</b>');
    lines.push('');
    lines.push('👤 <b>' + visitEsc(String(user.full_name || user.username || ('user #' + user.id)).slice(0, 80)) + '</b>' +
      (user.username ? ' (@' + visitEsc(String(user.username).slice(0, 40)) + ')' : ''));
    lines.push('📞 Phone: ' + (user.phone ? visitEsc(String(user.phone).slice(0, 40)) : '—'));
    lines.push('✉️ Email: ' + (user.email ? visitEsc(String(user.email).slice(0, 80)) : '—'));
    lines.push('💬 Telegram: ' + (user.telegram_username ? '@' + visitEsc(String(user.telegram_username).slice(0, 40)) : '—'));
    if (user.tier) lines.push('⭐️ Tier: ' + visitEsc(String(user.tier).slice(0, 24)));
    lines.push('🆔 Account: #' + visitEsc(user.id));
  } else {
    lines.push('👀 <b>New visitor on Assetpulse</b>');
    lines.push('');
  }

  lines.push('📱 Device: ' + visitEsc(dev.device) + ' · ' + visitEsc(dev.os) + ' · ' + visitEsc(dev.browser) + ' · ' + visitEsc(dev.kind) + (screen ? ' · ' + visitEsc(screen) : ''));
  lines.push('🌍 Location: ' + visitEsc(place) + flag + (geo.timezone ? ' · ' + visitEsc(String(geo.timezone)) : ''));
  lines.push('🌐 IP: ' + (geo.ip ? '<code>' + visitEsc(geo.ip) + '</code>' : 'unknown') + (asn ? ' · ' + visitEsc(asn) : '') + (geo.colo ? ' · ' + visitEsc(String(geo.colo)) : ''));
  lines.push('🔗 Page: ' + visitEsc(page));
  lines.push('🕒 ' + when);
  if (kind !== 'identify') lines.push('🆔 Visitor: ' + visitHash(geo.ip + '|' + (body && body.ua || '')));
  return lines.join('\n');
}

async function visitProbeKey(env) {
  const token = (env && env.TELEGRAM_BOT_TOKEN) || '';
  if (!token) return '';
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('ap-visit-probe:' + token));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 24);
}

function visitRemember(entry) {
  visitLog.push(entry);
  if (visitLog.length > 20) visitLog.shift();
}

async function visit(request, env, ctx, url) {
  const probe = url.searchParams.get('probe') || '';
  const isProbe = probe && probe === (await visitProbeKey(env));

  if (url.pathname === '/api/visit/status' && request.method === 'GET') {
    if (!isProbe) return new Response('not found', { status: 404 });
    return new Response(JSON.stringify({
      ok: true,
      chat_id: await visitChatId(env),
      token_configured: !!(env && env.TELEGRAM_BOT_TOKEN),
      dedupe: 'memory-map, 30min per ip+ua and per account',
      recent: visitLog,
    }, null, 2), {
      status: 200,
      headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
    });
  }

  let body = {};
  try { body = await request.json(); } catch (_) {}
  if (!body || typeof body !== 'object') body = {};

  const ua = request.headers.get('user-agent') || '';
  /* Bots, uptime checks and link previews must not page support. */
  const isBot = /(bot\b|crawler|spider|crawling|facebookexternalhit|slurp|bingpreview|headlesschrome|python-requests|curl\/|wget\/|uptime|monitor)/i.test(ua)
    || !ua;

  const identify = url.pathname === '/api/visit/identify';
  const user = isBot ? null : await visitUser(request, env);
  const kind = identify || user ? 'identify' : 'anon';

  if (isBot) return new Response(null, { status: 204, headers: { 'cache-control': 'no-store' } });

  /* dedupe */
  const geo = visitGeo(request);
  const dedupeKey = user ? 'u:' + user.id : 'v:' + visitHash(geo.ip + '|' + ua);
  const now = Date.now();
  const last = visitSeen.get(dedupeKey) || 0;
  if (!isProbe && now - last < VISIT_DEDUPE_MS) {
    return new Response(null, { status: 204, headers: { 'cache-control': 'no-store', 'x-ap-visit': 'deduped' } });
  }
  visitSeen.set(dedupeKey, now);
  if (visitSeen.size > 5000) {
    for (const [k, ts] of visitSeen) if (now - ts > VISIT_DEDUPE_MS) visitSeen.delete(k);
  }
  /* an identified account also resets its anonymous key, so the 30-minute
     window does not start again on the next page view */
  if (user) visitSeen.set('v:' + visitHash(geo.ip + '|' + ua), now);

  const dev = visitDevice(ua, { model: body.model, platform: body.platform });
  const text = visitText(kind, user, geo, dev, { ...body, ua }, url);
  const job = visitTelegram(env, text).then((res) => {
    visitRemember({
      at: new Date().toISOString(),
      kind,
      path: String(url.pathname),
      user_id: user ? user.id : null,
      ok: res.ok,
      status: res.status,
      description: res.description,
      message_id: res.message_id,
    });
    return res;
  }).catch(() => null);

  if (!isProbe && ctx && typeof ctx.waitUntil === 'function') {
    ctx.waitUntil(job);
    return new Response(null, { status: 204, headers: { 'cache-control': 'no-store', 'x-ap-visit': kind } });
  }
  const res = await job;
  return new Response(JSON.stringify({
    ok: true,
    kind,
    chat_id: res && res.chat_id,
    telegram: res ? { ok: res.ok, status: res.status, description: res.description, message_id: res.message_id } : null,
  }, null, 2), {
    status: 200,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });
}

function upstreamFor(env) {
  return (env && env.FAILOVER_UPSTREAM) || UPSTREAM;
}

async function proxy(request, url, env) {
  const target = new URL(url.pathname + url.search, upstreamFor(env));
  const headers = new Headers(request.headers);
  headers.set('x-forwarded-host', url.host);
  headers.set('x-forwarded-proto', 'https');

  const init = { method: request.method, headers, redirect: 'manual' };
  if (request.method !== 'GET' && request.method !== 'HEAD') init.body = await request.arrayBuffer();

  let upstream;
  try {
    upstream = await fetch(new Request(target.toString(), init));
  } catch (e) {
    return new Response(JSON.stringify({ ok: false, error: 'upstream_unreachable' }), {
      status: 502,
      headers: { 'content-type': 'application/json; charset=utf-8' },
    });
  }

  const out = new Headers(upstream.headers);
  out.delete('content-encoding');
  out.delete('content-length');
  out.set('x-ap-via', 'pages');
  return new Response(upstream.body, { status: upstream.status, headers: out });
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    /* visitor beacons: answered here, never proxied upstream */
    if (url.pathname === '/api/visit' || url.pathname === '/api/visit/identify' || url.pathname === '/api/visit/status') {
      return visit(request, env, ctx, url);
    }
    if (url.pathname === '/api/me' && request.method === 'GET') {
      pokeCycleKeeper(env, ctx);
      return withLiveAvatar(request, await proxy(request, url, env), env);
    }
    if (url.pathname === '/api/verify/push' && request.method === 'POST') return verifyPush(request, env, url.origin);
    /* /api/news/crypto is served by the app Worker: it owns the CryptoPanic
       key + sentiment/breaking normalisation the newsroom renders. */
    /* Passkeys live with the app Worker: it writes user_passkeys and sessions
       to the live database. The edge copy below writes to the old D1 database,
       which the app cannot read — that is what produced "sign in required"
       right after a successful fingerprint scan. */
    if (url.pathname === '/api/profile' && request.method === 'POST') {
      const res = await proxy(request, url, env);
      if (res.ok) avatarCache.clear();
      return res;
    }
    if (url.pathname === '/verify' && request.method === 'GET') {
      const token = url.searchParams.get('token') || '';
      let owner = null;
      if (token && env.DB) {
        owner = await env.DB.prepare('SELECT id, email, username, full_name FROM users WHERE verify_token = ?').bind(token).first().catch(() => null);
      }
      /* let the Worker perform the verification exactly as before */
      const upstream = await fetch(new URL('/verify' + url.search, UPSTREAM).toString(), { redirect: 'manual', headers: { cookie: request.headers.get('cookie') || '' } }).catch(() => null);
      const location = upstream && upstream.headers.get('location');
      const loc = String(location || '');
      /* a link that cannot be used keeps the Worker's own message */
      if (!upstream || upstream.status >= 400 || loc.indexOf('state=invalid') !== -1) {
        return new Response(null, { status: 302, headers: { location: '/verified?state=invalid', 'cache-control': 'no-store' } });
      }
      if (loc.indexOf('/verify-notice') !== -1) {
        return new Response(null, { status: 302, headers: { location: loc, 'cache-control': 'no-store' } });
      }
      let cookie = '';
      if (owner && owner.id) {
        try {
          const sess = await pkSession(env, owner.id, owner);
          cookie = sess.cookie;
        } catch (_) {}
      }
      const dest = cookie ? '/dashboard?verified=1' : '/login?verified=1';
      const headers = new Headers({ location: dest, 'cache-control': 'no-store' });
      if (cookie) headers.append('set-cookie', cookie);
      return new Response(null, { status: 302, headers });
    }

    /* Emran training + AI-engine admin routes are owned by the app Worker
       (D1 `settings`, `emran_instructions`, `support_knowledge`). They are
       forwarded explicitly and never cached, so the Worker-training tab works
       on the Pages origin exactly as it does on the Worker origin. */
    if (url.pathname === '/api/admin/emran-ai' || url.pathname === '/api/admin/emran-ai/test'
      || url.pathname === '/api/admin/emran-instructions'
      || url.pathname === '/api/admin/emran-instructions/save') {
      const res = await proxy(request, url, env);
      const headers = new Headers(res.headers);
      headers.set('cache-control', 'no-store');
      headers.set('x-ap-via', 'pages-emran-admin');
      return new Response(res.body, { status: res.status, headers });
    }
    const avatarList = AVATAR_LISTS[url.pathname];
    if (avatarList && request.method === 'GET') {
      return withUserAvatars(await proxy(request, url, env), env, avatarList[0], avatarList[1]);
    }
    if (url.pathname === '/api/checkout/swapper' && request.method === 'GET') {
      return new Response(JSON.stringify(swapperConfig(env)), {
        headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
      });
    }
    if (url.pathname === '/api/pix/fund-context' && request.method === 'GET') {
      return fundContext(request, env, url);
    }
    if (url.pathname === '/api/deposits/pix/providers' && request.method === 'GET') {
      return withOnrampFrames(request, env);
    }
    if (url.pathname.startsWith('/api/')) return proxy(request, url, env);
    /* tawk.to was removed in favour of the Zoho SalesIQ widget. Keep the old
       bootstrap path from silently returning the SPA shell as JavaScript. */
    if (url.pathname === '/tawk.js') {
      return new Response('// tawk.to removed — live chat is Zoho', {
        status: 404,
        headers: { 'content-type': 'text/javascript; charset=utf-8', 'cache-control': 'no-store' },
      });
    }
    /* /admin/tracker is the live visitor dashboard. Pages has no file with that
       extensionless name, so serve admin/tracker.html as HTML, never cached. */
    if (url.pathname === '/admin/tracker') {
      /* Pages rewrites /admin/tracker.html to the clean URL with a 308, so ask
         the asset layer for the clean path itself (it resolves tracker.html). */
      const page = await env.ASSETS.fetch(new Request(new URL('/admin/tracker', url.origin).toString(), {
        method: 'GET',
        headers: { accept: 'text/html' },
      }));
      if (page.status === 200) {
        const h = new Headers(page.headers);
        h.set('content-type', 'text/html; charset=utf-8');
        h.set('cache-control', 'no-store');
        return new Response(page.body, { status: 200, headers: h });
      }
    }
    /* The removed embedded-wallet console has no route any more. */
    if (url.pathname === '/signup') {
      const page = await env.ASSETS.fetch(new Request(new URL('/login.html', url.origin).toString(), request));
      const h = new Headers(page.headers);
      h.set('content-type', 'text/html; charset=utf-8');
      h.set('cache-control', 'no-store');
      return new Response(page.body, { status: page.status, headers: h });
    }
    /* /team/<slug> is a client-rendered profile, but Pages has no file with that
       extensionless name and would answer it as an octet-stream download. Serve
       the profile shell as HTML so the router can read the slug. */
    if (url.pathname.startsWith('/team/')) {
      const shell = await env.ASSETS.fetch(new Request(new URL('/team-profile', url.origin).toString(), request));
      const h = new Headers(shell.headers);
      h.set('content-type', 'text/html; charset=utf-8');
      h.set('cache-control', 'no-store');
      return new Response(shell.body, { status: shell.status, headers: h });
    }
    /* ---- removed embedded-wallet surfaces --------------------------------
       The files are gone from the build, but Cloudflare still had the old
       /admin/privy page and the 5.7 MB wallet bundle in its 7-day edge cache.
       Answer those exact paths at the edge (no-store) so a stale cache entry or
       an old installed PWA can never load them again. */
    if (url.pathname === '/admin/privy' || url.pathname === '/admin/privy.html'
      || url.pathname === '/assets/privy-app.js' || url.pathname === '/assets/privy-admin.js'
      || url.pathname === '/assets/privy.css' || url.pathname.startsWith('/assets/privy-')) {
      return new Response('Gone — this page was removed from AssetPulse.', {
        status: 410,
        headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' },
      });
    }
    if (env && env.ASSETS) return env.ASSETS.fetch(request);
    return new Response('Not found', { status: 404 });
  },
};
