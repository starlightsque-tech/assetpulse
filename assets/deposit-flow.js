/* AssetPulse — Fund Account two-step checkout.
   Step 1: country/currency, payment method (coin), network, USD amount with
   live local-currency equivalent (/api/fx). Step 2: Secure Payment Request
   with provider dropdown (onramp opens inside AssetPulse internal tab; direct
   crypto shows admin address), payment slip upload + verification. */
import { api, toast, esc, fmtUSD } from './app.js?v=76';
import {
  PROVIDER_DEFAULTS, normalizeProviders, createProviderDropdown, providerLogoHtml,
  injectDepositStyles, copyToClipboard, buildProviderTargetUrl, tDep
} from './deposit-ui.js?v=30';
import { CURRENCIES, findCurrencyForCountry, createCurrencyDropdown } from './currencies.js?v=4';
import { openInternalBrowserTab } from './internal-browser.js?v=13';
import { resolveLang } from './lang.js?v=1';

const FALLBACK = {
  trc20: '',
  arb: '0xC52848f92e2a778E3099908F3e9c01c2106375E0',
  btc: 'bc1q9kagvcva7wu35rwpcvh28f6vjp3xrxc6n7wxyt'
};
const COINS = [
  { value: 'USDT', label: 'USDT', sub: 'Tether USD' },
  { value: 'BTC', label: 'BTC', sub: 'Bitcoin' },
  { value: 'ETH', label: 'ETH', sub: 'Ethereum' },
  { value: '1SHOT', label: '1Shot wallet', sub: 'Embedded wallet · Arbitrum' }
];
const NETWORKS = {
  USDT: [
    { value: 'trc20', label: 'TRC20', sub: 'Tron (default)', icon: 'TR' },
    { value: 'arb', label: 'Arbitrum One', sub: 'USDT · ARB', icon: 'AR' },
    { value: 'base', label: 'Base', sub: 'USDT · Base', icon: 'BA' },
    { value: 'polygon', label: 'Polygon', sub: 'USDT · Polygon', icon: 'PO' },
    { value: 'ethereum', label: 'Ethereum', sub: 'USDT · ERC20', icon: 'ET' },
    { value: 'solana', label: 'Solana', sub: 'USDT · SOL', icon: 'SO', requiresSolana: true }
  ],
  BTC: [
    { value: 'btc', label: 'Bitcoin', sub: 'BTC · on-chain', icon: 'BT' }
  ],
  ETH: [
    { value: 'ethereum', label: 'Ethereum', sub: 'ETH · ERC20', icon: 'ET' },
    { value: 'arb', label: 'Arbitrum One', sub: 'ETH · Arbitrum', icon: 'AR' },
    { value: 'base', label: 'Base', sub: 'ETH · Base', icon: 'BA' }
  ],
  '1SHOT': [
    { value: 'arb', label: 'Arbitrum One', sub: 'USDT · 1Shot embedded wallet', icon: '1S' }
  ]
};
const NETWORK_LABEL = {
  trc20: 'TRC20', arb: 'Arbitrum One', base: 'Base', polygon: 'Polygon',
  ethereum: 'Ethereum', btc: 'Bitcoin', solana: 'Solana'
};
const NETWORK_DISPLAY = {
  trc20: 'Trc20', arb: 'Arbitrum', base: 'Base', polygon: 'Polygon',
  ethereum: 'Ethereum', btc: 'Bitcoin', solana: 'Solana'
};

function langOf() {
  return resolveLang(['en', 'pt']);
}
function L(lang, en, pt) { return lang === 'pt' ? pt : en; }
function parseServerTime(v) {
  const str = String(v || '').trim();
  if (!str) return 0;
  const iso = /Z|[+-]\d\d:?\d\d$/.test(str) ? str.replace(' ', 'T') : str.replace(' ', 'T') + 'Z';
  const t = Date.parse(iso);
  return Number.isFinite(t) ? t : 0;
}
function fmtMMSS(sec) {
  const s = Math.max(0, Math.floor(Number(sec) || 0));
  return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
}
function makeOrderId() {
  return 'AP' + Date.now().toString(36).toUpperCase().slice(-6) + Math.random().toString(36).slice(2, 4).toUpperCase();
}

function fmtLocal(amount, code) {
  const n = Number(amount);
  if (!Number.isFinite(n)) return '—';
  const cur = CURRENCIES.find((c) => c.code === code);
  try {
    const s = new Intl.NumberFormat('en-US', { style: 'currency', currency: code, minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);
    return s.replace(/^([^\d-]+)\s*/, '$1 ');
  } catch (_) {
    const sym = cur && cur.symbol ? cur.symbol : '';
    return `${sym} ${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`.trim();
  }
}
function curFlag(code) {
  const c = CURRENCIES.find((x) => x.code === code);
  return c && c.flag ? c.flag : '🌍';
}

/* checkbox-style single-select dropdown (searchable, mobile bottom-sheet) */
function makeSelect(host, opts) {
  const st = { value: opts.value || '', search: '', open: false };
  host.classList.add('ap-dd');
  host.innerHTML = `
    ${opts.label ? `<label class="ap-dep-label">${esc(opts.label)}</label>` : ''}
    <button type="button" class="ap-dd-trigger" aria-haspopup="listbox" aria-expanded="false">
      <span class="ap-dd-trigger-main"></span>
      <span class="ap-dd-chevron">▾</span>
    </button>
    <div class="ap-dd-menu" role="dialog">
      <div class="ap-dd-menu-head"><span>${esc(opts.label || '')}</span><button type="button" class="ap-ib-btn" data-sel-close>✕</button></div>
      ${opts.searchable ? `<div class="ap-dd-search-wrap"><input class="ap-dd-search" type="search" placeholder="${esc(opts.searchPlaceholder || 'Search...')}" autocomplete="off" /></div>` : ''}
      <div class="ap-dd-list" role="listbox"></div>
    </div>`;
  const trigger = host.querySelector('.ap-dd-trigger');
  const main = host.querySelector('.ap-dd-trigger-main');
  const list = host.querySelector('.ap-dd-list');
  const search = host.querySelector('.ap-dd-search');
  const current = () => (opts.options || []).find((o) => String(o.value) === String(st.value)) || (opts.options || [])[0];
  const paintTrigger = () => {
    const o = current();
    if (!o) { main.innerHTML = `<span class="ap-dd-trigger-sub" style="font-size:12.5px">${esc(opts.placeholder || 'Select')}</span>`; return; }
    const icon = o.logoHtml ? o.logoHtml : (o.flag ? `<span class="ap-cur-flag">${o.flag}</span>` : (o.icon ? `<span class="ap-sel-ico">${esc(o.icon)}</span>` : ''));
    main.innerHTML = `${icon}<span class="ap-dd-trigger-text"><span class="ap-dd-trigger-name">${esc(o.label)}</span>${o.sub ? `<span class="ap-dd-trigger-sub">${esc(o.sub)}</span>` : ''}</span>`;
  };
  const paintList = () => {
    const q = st.search.trim().toLowerCase();
    const rows = (opts.options || []).filter((o) => !q || `${o.label} ${o.sub || ''} ${o.search || ''}`.toLowerCase().includes(q));
    if (!rows.length) { list.innerHTML = `<div class="ap-dd-empty">${esc(opts.emptyText || 'No match found.')}</div>`; return; }
    list.innerHTML = rows.map((o) => {
      const sel = String(o.value) === String(st.value);
      const icon = o.logoHtml ? o.logoHtml : (o.flag ? `<span class="ap-cur-flag">${o.flag}</span>` : (o.icon ? `<span class="ap-sel-ico">${esc(o.icon)}</span>` : ''));
      const right = o.right ? `<span class="ap-meta">${esc(o.right)}</span>` : '';
      return `<button type="button" class="ap-dd-row ap-cur-row ${sel ? 'selected' : ''}" role="option" aria-selected="${sel}" data-sel="${esc(o.value)}">
        ${icon}
        <span class="ap-dd-row-main">
          <span class="ap-dd-row-top"><span class="ap-dd-row-name">${esc(o.label)}</span>${right}</span>
          ${o.sub ? `<span class="ap-dd-row-best">${esc(o.sub)}</span>` : ''}
        </span>
        <span class="ap-cur-check" aria-hidden="true">${sel ? '✓' : ''}</span>
      </button>`;
    }).join('');
  };
  const setOpen = (v) => {
    st.open = v; host.classList.toggle('open', v);
    trigger.setAttribute('aria-expanded', v ? 'true' : 'false');
    if (v) { paintList(); if (search) setTimeout(() => { try { search.focus({ preventScroll: true }); } catch (_) {} }, 30); }
  };
  trigger.onclick = (e) => { e.stopPropagation(); setOpen(!st.open); };
  host.querySelector('[data-sel-close]').onclick = (e) => { e.stopPropagation(); setOpen(false); };
  if (search) search.oninput = () => { st.search = search.value; paintList(); };
  list.onclick = (e) => {
    const row = e.target.closest('[data-sel]');
    if (!row) return;
    st.value = row.dataset.sel;
    paintTrigger(); setOpen(false);
    if (typeof opts.onChange === 'function') opts.onChange(st.value);
  };
  const onDoc = (e) => { if (st.open && !host.contains(e.target)) setOpen(false); };
  const onKey = (e) => { if (e.key === 'Escape' && st.open) setOpen(false); };
  document.addEventListener('click', onDoc);
  document.addEventListener('keydown', onKey);
  paintTrigger();
  return {
    getValue: () => st.value,
    setValue: (v) => { st.value = v || ''; paintTrigger(); paintList(); },
    setOptions: (list, value) => { opts.options = list || []; if (value !== undefined) st.value = value; if (!opts.options.some((o) => String(o.value) === String(st.value))) st.value = (opts.options[0] || {}).value || ''; paintTrigger(); paintList(); }
  };
}

function injectV2Styles() {
  if (document.getElementById('ap-fund-v2-style')) return;
  const st = document.createElement('style');
  st.id = 'ap-fund-v2-style';
  st.textContent = `
  .ap-fund-v2{background:#0f172a;color:#e5e7eb;border-radius:20px;padding:14px 14px 26px;margin:-4px 0 0;box-shadow:inset 0 0 0 1px rgba(255,255,255,.04)}
  .ap-fund-v2 .ap-fund-hero{background:radial-gradient(60rem 22rem at 80% -30%,rgba(59,130,246,.35),transparent 60%),linear-gradient(135deg,#1e2547 0%,#232a4f 50%,#151a2e 100%);border:1px solid rgba(255,255,255,.06);border-radius:20px;padding:36px 18px 38px;margin-bottom:16px;text-align:center}
  .ap-fund-v2 .ap-fund-hero h1{font-family:Georgia,'Times New Roman',serif;font-weight:700;font-size:clamp(30px,5vw,42px);letter-spacing:-.01em;color:#fff;margin:0}
  .ap-fund-v2 .ap-fund-hero p{max-width:520px;margin:12px auto 0;color:#c7cfe0;font-size:14px;line-height:1.55}
  .ap-fund-v2 .ap-fund-back{display:inline-flex;align-items:center;gap:6px;color:#cbd5e1;font-size:13px;text-decoration:none;margin:0 0 14px 4px}
  .ap-fund-v2 .ap-fund-back:hover{color:#fff}
  .ap-fund-v2 .ap-fund-card{background:#fff;color:#111418;border-radius:22px;padding:20px 18px;max-width:760px;margin:0 auto;box-shadow:0 24px 60px -30px rgba(0,0,0,.6)}
  .ap-fund-v2 .ap-fund-card .ap-dd{margin-bottom:16px}
  .ap-fund-v2 .ap-dd-trigger{border-radius:14px;padding:14px 14px;border:1.5px solid #e2e6ee;background:#fff}
  .ap-fund-v2 .ap-dd-trigger:focus{outline:none}
  .ap-fund-v2 .ap-dd.open .ap-dd-trigger{border-color:#7c3aed;box-shadow:0 0 0 4px rgba(124,58,237,.22),0 0 0 1.5px #7c3aed}
  .ap-fund-v2 .ap-dd-trigger-name{font-size:15px;font-weight:700;color:#111418}
  .ap-fund-v2 .ap-dd-trigger-sub{font-size:12px;color:#64748b}
  .ap-fund-v2 .ap-dep-label{font-size:11.5px;letter-spacing:.08em;color:#64748b;margin-bottom:8px}
  .ap-sel-ico{width:28px;height:28px;min-width:28px;border-radius:9px;background:#eef2ff;color:#4f46e5;font:800 10px/28px Inter,sans-serif;text-align:center;display:inline-block}
  .ap-fund-v2 .ap-amt-box{display:flex;align-items:center;gap:8px;border:1.5px solid #e2e6ee;border-radius:14px;padding:12px 14px;background:#fff}
  .ap-fund-v2 .ap-amt-box:focus-within{border-color:#7c3aed;box-shadow:0 0 0 4px rgba(124,58,237,.16)}
  .ap-fund-v2 .ap-amt-box span{font-size:16px;font-weight:700;color:#475569}
  .ap-fund-v2 .ap-amt-box input{flex:1;border:0;outline:none;font-size:18px;font-weight:700;color:#111418;background:transparent;min-width:0}
  .ap-fund-v2 .ap-fx-line{margin-top:8px;font-size:13px;font-weight:600;color:#4f46e5;min-height:18px}
  .ap-fund-v2 .ap-fx-line small{display:block;font-weight:500;color:#64748b;font-size:11px;margin-top:2px}
  .ap-fund-v2 .ap-fund-btn{margin-top:18px;border-radius:14px;padding:15px 18px;font-size:15px;font-weight:700}
  .ap-fund-v2 .ap-fund-secondary{width:100%;margin-top:10px;border-radius:14px;padding:12px 14px;font-size:13px;font-weight:700;border:1.5px solid #c9b8f7;color:#5b21b6;background:#faf8ff;cursor:pointer}
  .ap-fund-v2 .ap-fund-links{max-width:760px;margin:12px auto 0;display:flex;flex-wrap:wrap;gap:10px;justify-content:center}
  .ap-fund-v2 .ap-fund-links a,.ap-fund-v2 .ap-fund-links button{background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.12);color:#cbd5e1;border-radius:999px;padding:8px 14px;font-size:12px;font-weight:600;cursor:pointer;text-decoration:none}
  /* step 2 */
  .ap-fund-v2 .ap-pay-top{display:flex;align-items:center;justify-content:center;gap:10px;color:#fff;margin:2px 0 14px}
  .ap-fund-v2 .ap-pay-top .ap-pay-logo{width:38px;height:38px;border-radius:12px;background:#0b1020;border:1px solid rgba(255,255,255,.14);display:grid;place-items:center;overflow:hidden}
  .ap-fund-v2 .ap-pay-top .ap-pay-logo img{width:100%;height:100%;object-fit:contain}
  .ap-fund-v2 .ap-pay-top b{font-size:17px;font-weight:700}
  .ap-fund-v2 .ap-pay-card{background:#fff;color:#1f2937;border-radius:22px;padding:24px 18px 20px;max-width:620px;margin:0 auto;text-align:center;box-shadow:0 24px 60px -30px rgba(0,0,0,.65)}
  .ap-fund-v2 .ap-pay-icon{width:56px;height:56px;border-radius:99px;background:linear-gradient(180deg,#6d5df6,#5b4ae8);display:grid;place-items:center;margin:0 auto 12px;box-shadow:0 10px 22px -10px rgba(91,74,232,.8)}
  .ap-fund-v2 .ap-pay-kicker{font-size:11.5px;font-weight:700;letter-spacing:.14em;color:#5b4ae8;text-transform:uppercase}
  .ap-fund-v2 .ap-pay-amount{font-size:26px;font-weight:700;color:#1f2937;margin-top:8px}
  .ap-fund-v2 .ap-pay-usd{font-size:12px;color:#6b7280;margin-top:2px}
  .ap-fund-v2 .ap-pay-meta{margin-top:10px;font-size:15px;color:#374151;line-height:1.6}
  .ap-fund-v2 .ap-pay-order{font-size:12px;color:#6b7280;margin-top:10px}
  .ap-fund-v2 .ap-pay-order b{color:#374151;font-weight:700}
  .ap-fund-v2 .ap-pay-label{font-size:12px;color:#6b7280;margin:14px 0 8px;text-align:left}
  .ap-fund-v2 .ap-pay-card .ap-dd{margin-bottom:12px;text-align:left}
  .ap-fund-v2 .ap-pay-card .ap-dd-trigger{background:#f3f4f8;border-color:#e5e7eb}
  .ap-fund-v2 .ap-pay-warn{font-size:12.5px;color:#4b5563;line-height:1.5;margin-top:10px}
  .ap-fund-v2 .ap-pay-warn b{font-weight:600}
  .ap-fund-v2 .ap-pay-slip{margin-top:16px;border:1px solid #e5e7eb;background:#fafbfe;border-radius:16px;padding:14px;text-align:left}
  .ap-fund-v2 .ap-pay-slip-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px}
  .ap-fund-v2 .ap-pay-slip-head b{font-size:13px;color:#111827}
  .ap-fund-v2 .ap-pay-badge{font-size:10.5px;font-weight:700;color:#5b4ae8;background:#eef0ff;border-radius:999px;padding:3px 9px}
  .ap-fund-v2 .ap-pay-btns{display:grid;grid-template-columns:1fr 1fr;gap:10px}
  .ap-fund-v2 .ap-pay-btns button{border-radius:12px;padding:12px 8px;font-size:12px;font-weight:700;cursor:pointer;line-height:1.35;border:1px solid #e5e7eb;background:#fff;color:#374151}
  .ap-fund-v2 .ap-pay-btns button.primary{background:linear-gradient(180deg,#6d5df6,#5b4ae8);border-color:#5b4ae8;color:#fff}
  .ap-fund-v2 .ap-pay-slip-status{font-size:12px;margin-top:10px;line-height:1.5;color:#4b5563}
  .ap-fund-v2 .ap-pay-slip-status.ok{color:#047857;font-weight:600}
  .ap-fund-v2 .ap-pay-slip-status.err{color:#b91c1c;font-weight:600}
  .ap-fund-v2 .ap-pay-slip img{max-width:100%;max-height:200px;border-radius:10px;border:1px solid #e5e7eb;margin-top:8px;display:block}
  .ap-fund-v2 .ap-pay-note{font-size:11.5px;color:#6b7280;margin-top:12px}
  .ap-fund-v2 .ap-direct-box{margin-top:14px;border:1px solid #d8c8fb;background:#faf8ff;border-radius:14px;padding:14px;text-align:left}
  .ap-fund-v2 .ap-direct-box .addr{font-family:ui-monospace,Menlo,monospace;font-size:12.5px;font-weight:700;word-break:break-all;background:#fff;border:1px solid #e5e7eb;border-radius:10px;padding:10px;margin:8px 0}
  @media(max-width:640px){.ap-fund-v2{padding:10px 8px 22px;border-radius:14px}.ap-fund-v2 .ap-fund-hero{padding:26px 14px 28px}.ap-fund-v2 .ap-pay-btns{grid-template-columns:1fr}}
  .ap-fund-v2 .ap-intent-box{margin-top:14px;border:1.5px solid #c9b8f7;background:linear-gradient(180deg,#faf8ff,#fff);border-radius:16px;padding:16px;text-align:left}
  .ap-fund-v2 .ap-intent-kicker{font-size:11px;font-weight:800;letter-spacing:.1em;color:#5b21b6;text-transform:uppercase}
  .ap-fund-v2 .ap-intent-amount{font-size:30px;font-weight:800;color:#1f2937;margin-top:6px;font-family:Poppins,Inter,sans-serif;letter-spacing:-.01em}
  .ap-fund-v2 .ap-intent-amount small{font-size:14px;font-weight:700;color:#6b7280;margin-left:4px}
  .ap-fund-v2 .ap-intent-addr{font-family:ui-monospace,Menlo,monospace;font-size:12.5px;font-weight:700;word-break:break-all;background:#fff;border:1px solid #e5e7eb;border-radius:10px;padding:10px;margin:8px 0}
  .ap-fund-v2 .ap-intent-warn{margin-top:10px;border:1px solid #f5d58a;background:#fff8e6;color:#6d5a1d;border-radius:12px;padding:10px 12px;font-size:12px;line-height:1.5}
  .ap-fund-v2 .ap-intent-status{margin-top:10px;font-size:12.5px;font-weight:600;color:#4b5563;line-height:1.5}
  .ap-fund-v2 .ap-intent-status.ok{color:#047857}
  .ap-fund-v2 .ap-intent-status.err{color:#b91c1c}
  .ap-fund-v2 .ap-intent-claim{margin-top:14px;border-top:1px dashed #e5e7eb;padding-top:12px}
  .ap-fund-v2 .ap-intent-claim input{width:100%;border:1.5px solid #e5e7eb;border-radius:10px;padding:10px 12px;font-family:ui-monospace,Menlo,monospace;font-size:11.5px;outline:none}
  .ap-fund-v2 .ap-intent-claim input:focus{border-color:#7c3aed;box-shadow:0 0 0 3px rgba(124,58,237,.14)}
  .ap-fund-v2 .ap-pay-wallet{margin-top:10px;border:1.5px solid #d8c8fb;background:linear-gradient(180deg,#faf8ff,#fff);border-radius:14px;padding:12px;text-align:left}
  .ap-fund-v2 .ap-pay-wallet-label{font-size:10.5px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:#5b21b6;margin-bottom:6px}
  .ap-fund-v2 .ap-pay-wallet-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
  .ap-fund-v2 .ap-pay-wallet-row code{flex:1;min-width:0;font-family:ui-monospace,Menlo,monospace;font-size:12px;font-weight:700;word-break:break-all;background:#fff;border:1px solid #e5e7eb;border-radius:10px;padding:10px;color:#111418}
  .ap-fund-v2 .ap-pay-wallet-row button{border:1px solid #5b21b6;background:#5b21b6;color:#fff;border-radius:10px;padding:10px 14px;font-size:12px;font-weight:800;cursor:pointer;white-space:nowrap}
  .ap-fund-v2 .ap-pay-wallet-row button.copied{background:#16a34a;border-color:#16a34a}
  .ap-fund-v2 .ap-txid-box{margin-top:12px;border-top:1px dashed #e5e7eb;padding-top:12px}
  .ap-fund-v2 .ap-txid-box label{display:block;font-size:12px;font-weight:800;color:#111827;margin-bottom:6px}
  .ap-fund-v2 .ap-txid-box input{width:100%;border:1.5px solid #d1d5db;border-radius:12px;padding:12px;font-family:ui-monospace,Menlo,monospace;font-size:12px;outline:none;background:#fff}
  .ap-fund-v2 .ap-txid-box input:focus{border-color:#7c3aed;box-shadow:0 0 0 4px rgba(124,58,237,.16)}
  .ap-fund-v2 .ap-txid-box .ap-txid-btn{margin-top:10px;width:100%;border:0;border-radius:12px;padding:14px 16px;font-size:14px;font-weight:800;background:linear-gradient(180deg,#6d5df6,#5b4ae8);color:#fff;cursor:pointer}
  .ap-fund-v2 .ap-txid-box .ap-txid-btn:disabled{opacity:.6;cursor:not-allowed}
  .ap-fund-v2 .ap-txid-warn{margin-top:10px;border:1px solid #f5d58a;background:#fff8e6;color:#6d5a1d;border-radius:12px;padding:10px 12px;font-size:11.5px;line-height:1.5}
  .ap-fund-v2 .ap-txid-status{margin-top:10px;border-radius:12px;padding:10px 12px;font-size:12px;line-height:1.5;display:none}
  .ap-fund-v2 .ap-txid-status.ok{display:block;border:1px solid #a7f3d0;background:#ecfdf5;color:#065f46;font-weight:600}
  .ap-fund-v2 .ap-txid-status.err{display:block;border:1px solid #fecaca;background:#fef2f2;color:#991b1b;font-weight:600}
  .ap-fund-v2 .ap-txid-status.pending{display:block;border:1px solid #fde68a;background:#fffbeb;color:#92400e;font-weight:600}
  #ap-trx-overlay.ap-trx-overlay{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:calc(26px + env(safe-area-inset-top,0px)) 22px calc(26px + env(safe-area-inset-bottom,0px));color:#fff;text-align:center;overflow-y:auto;font-family:Inter,system-ui,-apple-system,sans-serif}
  #ap-trx-overlay.ap-trx-blue{background:linear-gradient(160deg,#2563eb 0%,#1a6def 55%,#1557c0 100%)}
  #ap-trx-overlay.ap-trx-green{background:linear-gradient(160deg,#16a34a 0%,#059669 100%)}
  #ap-trx-overlay.ap-trx-red{background:linear-gradient(160deg,#dc2626 0%,#991b1b 100%)}
  #ap-trx-overlay.ap-trx-timeout{background:linear-gradient(160deg,#1e3a8a 0%,#1a6def 100%)}
  #ap-trx-overlay .ap-trx-inner{width:100%;max-width:420px;display:flex;flex-direction:column;align-items:center;gap:14px}
  #ap-trx-overlay .ap-trx-spinner{width:54px;height:54px;border-radius:999px;border:5px solid rgba(255,255,255,.28);border-top-color:#fff;animation:apTrxSpin 1s linear infinite}
  @keyframes apTrxSpin{to{transform:rotate(360deg)}}
  @media (prefers-reduced-motion:reduce){#ap-trx-overlay .ap-trx-spinner{animation:none}}
  #ap-trx-overlay .ap-trx-check,#ap-trx-overlay .ap-trx-icon{width:72px;height:72px;border-radius:999px;background:rgba(255,255,255,.18);border:2px solid rgba(255,255,255,.55);display:grid;place-items:center;font-size:38px;font-weight:800;line-height:1}
  #ap-trx-overlay .ap-trx-title{margin:0;font-family:Poppins,Inter,sans-serif;font-size:clamp(23px,6.2vw,30px);font-weight:800;line-height:1.22;color:#fff;letter-spacing:-.01em}
  #ap-trx-overlay .ap-trx-countdown{font-family:ui-monospace,Menlo,Consolas,monospace;font-size:46px;font-weight:800;letter-spacing:.03em;color:#fff;background:rgba(255,255,255,.14);border:1px solid rgba(255,255,255,.28);border-radius:18px;padding:10px 22px;min-width:180px}
  #ap-trx-overlay .ap-trx-amount{font-family:Poppins,Inter,sans-serif;font-size:30px;font-weight:800;color:#fff}
  #ap-trx-overlay .ap-trx-sub{font-size:14px;line-height:1.55;color:rgba(255,255,255,.9);max-width:360px}
  #ap-trx-overlay .ap-trx-txid{font-family:ui-monospace,Menlo,monospace;font-size:10.5px;line-height:1.5;word-break:break-all;color:rgba(255,255,255,.78);background:rgba(255,255,255,.1);border-radius:10px;padding:8px 10px;max-width:100%}
  #ap-trx-overlay .ap-trx-actions{width:100%;display:flex;flex-direction:column;gap:10px;margin-top:8px}
  #ap-trx-overlay .ap-trx-btn{display:flex;align-items:center;justify-content:center;width:100%;min-height:50px;border-radius:14px;padding:13px 18px;font-size:15px;font-weight:800;text-decoration:none;cursor:pointer;border:2px solid transparent;box-sizing:border-box}
  #ap-trx-overlay .ap-trx-btn-primary{background:#fff;color:#111827}
  #ap-trx-overlay.ap-trx-blue .ap-trx-btn-primary{color:#1a6def}
  #ap-trx-overlay.ap-trx-green .ap-trx-btn-primary{color:#059669}
  #ap-trx-overlay .ap-trx-btn-secondary{background:rgba(255,255,255,.12);border-color:rgba(255,255,255,.7);color:#fff}
  #ap-trx-overlay .ap-trx-btn-ghost{background:transparent;border-color:transparent;color:rgba(255,255,255,.85);font-weight:700;min-height:42px}
  `;
  document.head.appendChild(st);
}

function compressImage(file, maxDim = 1400, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onerror = () => reject(new Error('read_failed'));
    fr.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('decode_failed'));
      img.onload = () => {
        let w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
        const scale = Math.min(1, maxDim / Math.max(w, h));
        w = Math.max(1, Math.round(w * scale)); h = Math.max(1, Math.round(h * scale));
        const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
        const cx = cv.getContext('2d'); cx.drawImage(img, 0, 0, w, h);
        resolve(cv.toDataURL('image/jpeg', quality));
      };
      img.src = String(fr.result || '');
    };
    fr.readAsDataURL(file);
  });
}
function readFileDataUrl(file) {
  return new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onerror = () => reject(new Error('read_failed'));
    fr.onload = () => resolve(String(fr.result || ''));
    fr.readAsDataURL(file);
  });
}
async function clientOcr(dataUrl) {
  const lib = await new Promise((resolve, reject) => {
    if (window.Tesseract && typeof window.Tesseract.recognize === 'function') return resolve(window.Tesseract);
    const ex = document.querySelector('script[data-ap-tesseract]');
    if (ex) { ex.addEventListener('load', () => resolve(window.Tesseract)); ex.addEventListener('error', () => reject(new Error('ocr_load_failed'))); return; }
    const sc = document.createElement('script');
    sc.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';
    sc.async = true; sc.setAttribute('data-ap-tesseract', '1');
    sc.onload = () => resolve(window.Tesseract);
    sc.onerror = () => reject(new Error('ocr_load_failed'));
    document.head.appendChild(sc);
  });
  if (!lib || typeof lib.recognize !== 'function') throw new Error('ocr_unavailable');
  const timeout = new Promise((_, rej) => setTimeout(() => rej(new Error('ocr_timeout')), 28000));
  const res = await Promise.race([lib.recognize(dataUrl, 'eng', { logger: () => {} }), timeout]);
  return String(res && res.data && res.data.text || '').slice(0, 6000);
}

export async function renderDepositView() {
  injectDepositStyles();
  injectV2Styles();
  const host = document.querySelector('#view');
  if (!host) return;
  const lang = langOf();
  host.innerHTML = '<div class="mx-auto max-w-md space-y-3"><div class="h-20 skeleton"></div><div class="h-40 skeleton"></div></div>';

  let me;
  try { me = await api('/api/me', { fresh: true }); } catch (err) {
    host.innerHTML = `<div class="mx-auto max-w-md"><div class="card card-pad text-center"><h1 class="display text-[18px] font-bold">${esc(L(lang, 'Could not load your account', 'Não foi possível carregar sua conta'))}</h1><p class="mt-2 text-[12.5px] text-muted">${esc(err && err.message || L(lang, 'Please try again.', 'Tente novamente.'))}</p><button class="btn btn-dark btn-sm mt-4" onclick="location.reload()">${esc(L(lang, 'Retry', 'Tentar novamente'))}</button></div></div>`;
    return;
  }
  if (!me || !me.user) {
    host.innerHTML = `<div class="mx-auto max-w-md"><div class="card card-pad text-center"><h1 class="display text-[18px] font-bold">${esc(L(lang, 'Sign in required', 'Login necessário'))}</h1><p class="mt-2 text-[12.5px] text-muted">${esc(L(lang, 'Please sign in to open your account.', 'Faça login para acessar sua conta.'))}</p><div class="mt-5 flex justify-center gap-2"><a class="btn btn-dark btn-sm" href="/login">${esc(L(lang, 'Sign in', 'Entrar'))}</a><a class="btn btn-ghost btn-sm" href="/signup">${esc(L(lang, 'Create account', 'Criar conta'))}</a></div></div></div>`;
    return;
  }
  const user = me.user;
  if (!user.canTransact && !user.emailVerified) {
    const verifyMsg = L(lang,
      `Deposits unlock once your account is verified on the channel you chose at sign-up. Open the verification link sent to ${user.email} or start the Telegram bot.`,
      `Os depósitos são liberados quando sua conta é verificada no canal escolhido no cadastro. Abra o link de verificação enviado para ${user.email} ou inicie o bot do Telegram.`);
    host.innerHTML = `<div class="mx-auto max-w-md"><div class="card card-pad text-center"><h1 class="display text-[18px] font-bold">${esc(L(lang, 'Verify your account first', 'Verifique sua conta primeiro'))}</h1><p class="mt-2 text-[12.5px] text-muted">${esc(verifyMsg)}</p><a class="btn btn-dark btn-sm mt-4 inline-block" href="/dashboard">${esc(L(lang, 'Back to dashboard', 'Voltar ao painel'))}</a></div></div>`;
    return;
  }
  const tr = (k, vars) => tDep(lang, k, vars || {});
  let providerResp = null;
  try { providerResp = await api('/api/providers', { fresh: true }); } catch (_) { providerResp = null; }
  let pubSettings = null;
  try { pubSettings = await api('/api/public-settings'); } catch (_) { pubSettings = null; }
  const slipHidden = !!(pubSettings && pubSettings.deposit_slip_hidden);
  const rawList = providerResp && Array.isArray(providerResp.providers) ? providerResp.providers : PROVIDER_DEFAULTS;
  const allProviders = normalizeProviders(rawList.length ? rawList : PROVIDER_DEFAULTS).filter((p) => p.enabled);
  const walletTrc20 = String((providerResp && (providerResp.admin_usdt_trc20 || providerResp.admin_trc20_address || providerResp.admin_wallet_address)) || FALLBACK.trc20).trim();
  const walletArb = String((providerResp && (providerResp.admin_usdt_arb || providerResp.admin_usdt_evm || providerResp.admin_evm_address)) || FALLBACK.arb).trim();
  const walletBtc = String((providerResp && (providerResp.admin_btc_address || providerResp.admin_btc || providerResp.admin_btc_wallet)) || FALLBACK.btc).trim();
  const walletSolana = String((providerResp && providerResp.admin_usdt_solana) || '').trim();

  /* default currency = account country currency, else locale, else USD */
  let defaultCur = 'USD';
  try {
    const mapped = findCurrencyForCountry(user.country || '');
    if (mapped && CURRENCIES.some((c) => c.code === mapped)) defaultCur = mapped;
  } catch (_) {}
  if (defaultCur === 'USD') {
    try {
      const reg = (new Intl.Locale(navigator.language || 'en-US')).region || '';
      const m2 = reg ? findCurrencyForCountry(reg) : '';
      if (m2 && CURRENCIES.some((c) => c.code === m2)) defaultCur = m2;
    } catch (_) {}
  }

  const state = {
    step: 1,
    currency: defaultCur,
    coin: 'USDT',
    network: 'trc20',
    amountUsd: '',
    provider: slipHidden ? 'direct' : (allProviders.some((p) => p.id === 'bitget') ? 'bitget' : (allProviders[0] ? allProviders[0].id : 'direct')),
    orderId: (() => {
      try {
        const k = 'ap_fund_order_v2';
        const saved = sessionStorage.getItem(k);
        if (saved) return saved;
        const id = 'AP' + Date.now().toString(36).toUpperCase().slice(-6) + Math.random().toString(36).slice(2, 4).toUpperCase();
        sessionStorage.setItem(k, id);
        return id;
      } catch (_) { return 'AP' + Math.random().toString(36).slice(2, 9).toUpperCase(); }
    })(),
    rate: null,
    fxMeta: null,
    slip: null,
    slipHidden,
    slipName: '',
    slipType: '',
    detectedAmount: 0,
    directRevealed: false,
    verify: false,
    intent: null,
    intentLoading: false,
    intentError: '',
    intentPollTimer: null,
    intentCountdownTimer: null,
    claimTx: '',
    claimBusy: false,
    claimMsg: '',
    claimOk: false,
    txidInput: '',
    txMsg: '',
    txKind: '',
    txBusy: false,
    verifying: false,
    verifyDeadline: 0,
    verifyError: '',
    verifyTimedOut: false,
    verifyTickTimer: null,
    balanceUsdt: null
  };
  const STATE_KEY = 'ap_deposit_state_v3';
  try {
    const rawSaved = sessionStorage.getItem(STATE_KEY);
    if (rawSaved) {
      const sv = JSON.parse(rawSaved);
      if (sv && Date.now() - Number(sv.ts || 0) < 45 * 60 * 1000) {
        if (sv.currency && CURRENCIES.some((c) => c.code === sv.currency)) state.currency = sv.currency;
        if (['USDT', 'BTC', 'ETH', '1SHOT'].includes(sv.coin)) state.coin = sv.coin;
        if (sv.network) state.network = sv.network;
        if (sv.amountUsd) state.amountUsd = String(sv.amountUsd);
        if (sv.provider) state.provider = sv.provider;
        if (sv.orderId) state.orderId = sv.orderId;
        if (sv.intent && typeof sv.intent === 'object') state.intent = sv.intent;
        if (sv.txid) state.txidInput = String(sv.txid);
        if (sv.txMsg) state.txMsg = String(sv.txMsg);
        if (sv.txKind) state.txKind = String(sv.txKind);
        if (sv.verifying && sv.intent && String(sv.intent.status || '') === 'pending' && sv.txid) state.verifying = true;
        if (Number(sv.verifyDeadline) > 0) state.verifyDeadline = Number(sv.verifyDeadline);
        state.directRevealed = !!sv.directRevealed;
        state._resumeStep = Number(sv.step) === 2 ? 2 : 1;
      }
    }
  } catch (_) {}
  if (me.user) {
    try {
      const fp = String(me.user.favProvider || '').toLowerCase();
      if (fp && allProviders.some((p) => p.id === fp)) state.provider = fp;
      const fm = String(me.user.favPaymentMethod || '').toUpperCase();
      if (fm === 'USDT') { state.coin = 'USDT'; state.network = 'trc20'; }
      else if (fm === 'BTC') { state.coin = 'BTC'; state.network = 'btc'; }
      else if (fm === 'ETH') { state.coin = 'ETH'; state.network = 'ethereum'; }
    } catch (_) {}
  }
  if (slipHidden) {
    if (!['USDT', 'BTC', 'ETH'].includes(state.coin)) state.coin = 'USDT';
    const allowedNets = networksForCoin(state.coin).map((n) => n.value);
    if (!allowedNets.includes(state.network)) state.network = allowedNets[0] || 'trc20';
    state.provider = 'direct';
    state.directRevealed = true;
  }
  const removeTrxOverlay = () => { const el = document.getElementById('ap-trx-overlay'); if (el) el.remove(); };
  const stopIntentTimers = () => {
    if (state.intentPollTimer) { clearInterval(state.intentPollTimer); state.intentPollTimer = null; }
    if (state.intentCountdownTimer) { clearInterval(state.intentCountdownTimer); state.intentCountdownTimer = null; }
    if (state.txPollTimer) { clearInterval(state.txPollTimer); state.txPollTimer = null; }
    if (state.verifyTickTimer) { clearInterval(state.verifyTickTimer); state.verifyTickTimer = null; }
  };
  const isTronDirect = () => state.provider === 'direct' && state.coin === 'USDT' && state.network === 'trc20';
  const isTrcUsdt = () => state.coin === 'USDT' && state.network === 'trc20';
  const saveState = () => {
    try {
      sessionStorage.setItem(STATE_KEY, JSON.stringify({
        ts: Date.now(), step: state.step, currency: state.currency, coin: state.coin,
        network: state.network, amountUsd: state.amountUsd, provider: state.provider,
        orderId: state.orderId, directRevealed: state.directRevealed,
        intent: state.intent, txid: state.txidInput || '', txMsg: state.txMsg || '', txKind: state.txKind || '',
        verifying: !!state.verifying, verifyDeadline: state.verifyDeadline || 0
      }));
    } catch (_) {}
  };
  const clearSavedState = () => { try { sessionStorage.removeItem(STATE_KEY); } catch (_) {} };

  const walletFor = (net) => {
    if (net === 'trc20') return walletTrc20;
    if (net === 'btc') return walletBtc;
    if (net === 'solana') return walletSolana || walletTrc20;
    return walletArb;
  };
  const coinsList = () => slipHidden ? COINS.filter((c) => ['USDT', 'BTC', 'ETH'].includes(c.value)) : COINS;
  /* A function declaration on purpose: it is hoisted, so the initial state
     setup above can call it. As a `const` arrow it threw
     "Cannot access 'networksForCoin' before initialization" and the whole
     Deposit page stayed on its loading skeleton. */
  function networksForCoin(coin) {
    let list = (NETWORKS[coin] || NETWORKS.USDT).filter((n) => !n.requiresSolana || walletSolana);
    if (slipHidden) {
      if (coin === 'USDT') list = list.filter((n) => ['trc20', 'arb'].includes(n.value));
      else if (coin === 'BTC') list = list.filter((n) => n.value === 'btc');
      else if (coin === 'ETH') list = list.filter((n) => n.value === 'ethereum');
    }
    return list;
  }
  const slipNetwork = (net) => (net === 'btc' ? 'btc' : net === 'trc20' || net === 'solana' ? 'trc20' : 'arb');

  /* ---- live FX via worker /api/fx ---- */
  let fxSeq = 0;
  const fxCache = {};
  async function loadFx(currency) {
    const code = String(currency || 'USD').toUpperCase();
    if (code === 'USD') { state.rate = 1; state.fxMeta = { source: 'USD', updated_at: new Date().toISOString() }; return 1; }
    if (fxCache[code]) { state.rate = fxCache[code].rate; state.fxMeta = fxCache[code]; return state.rate; }
    const seq = ++fxSeq;
    try {
      const r = await api(`/api/fx?from=USD&to=${encodeURIComponent(code)}`);
      if (seq !== fxSeq) return state.rate;
      if (r && r.ok && Number(r.rate) > 0) {
        fxCache[code] = { rate: Number(r.rate), source: r.source || '', updated_at: r.updated_at || '' };
        state.rate = Number(r.rate);
        state.fxMeta = fxCache[code];
        return state.rate;
      }
    } catch (_) {}
    return state.rate;
  }
  function fxLineHtml() {
    const usd = Number(state.amountUsd) || 0;
    const cur = state.currency;
    if (!(usd > 0)) return L(lang, 'Enter an amount to see the local-currency equivalent.', 'Digite um valor para ver o equivalente em moeda local.');
    if (!state.rate) return L(lang, 'Fetching live exchange rate…', 'Buscando cotação ao vivo…');
    const local = usd * state.rate;
    const meta = state.fxMeta || {};
    return `≈ ${esc(fmtLocal(local, cur))}<small>1 USD = ${Number(state.rate).toFixed(4)} ${esc(cur)} · ${esc(L(lang, 'live rate', 'cotação ao vivo'))}${meta.source ? ' · ' + esc(meta.source) : ''}</small>`;
  }
  function paintFxLine() {
    const el = host.querySelector('[data-fx-line]');
    if (el) el.innerHTML = fxLineHtml();
  }

  /* ------------------------------------------------------------- STEP 1 */
  function renderStep1() {
    stopIntentTimers();
    removeTrxOverlay();
    state.step = 1;
    state.verify = false;
    const isOneShot = state.coin === '1SHOT';
    const nets = networksForCoin(state.coin);
    if (!nets.some((n) => n.value === state.network)) state.network = nets[0].value;
    if (isOneShot) {
      host.innerHTML = `<div class="ap-fund-page ap-fund-v2">
        <section class="ap-fund-hero" data-oneshot-hero></section>
        <a class="ap-fund-back" href="/dashboard">← ${esc(L(lang, 'Dashboard', 'Painel'))}</a>
        <div class="ap-fund-card" data-oneshot-only>
          <div data-coin-host></div>
          <div class="ap-dep-note" style="margin-top:12px;text-align:center">${esc(L(lang, 'Top up USDC on Arbitrum One inside your own 1Shot wallet with card or bank transfer, then send it to AssetPulse (minimum 10 USDC).', 'Adicione USDC na Arbitrum One na sua própria carteira 1Shot com cartão ou transferência bancária e depois envie para a AssetPulse (mínimo 10 USDC).'))}</div>
          <button type="button" class="ap-dep-purple ap-fund-btn" data-open-oneshot-wallet style="margin-top:12px">${esc(L(lang, 'Top up', 'Adicionar fundos'))}</button>
        </div>
      </div>`;
    } else {
      host.innerHTML = `<div class="ap-fund-page ap-fund-v2">
        <section class="ap-fund-hero" data-oneshot-hero></section>
        <a class="ap-fund-back" href="/dashboard">← ${esc(L(lang, 'Dashboard', 'Painel'))}</a>
        <div class="ap-fund-card">
          <div data-cur-host></div>
          <div data-coin-host></div>
          <div data-net-host></div>
          <label class="ap-dep-label" for="ap-usd-input">${esc(L(lang, 'AMOUNT (USD)', 'VALOR (USD)'))}</label>
          <div class="ap-amt-box"><span>$</span><input id="ap-usd-input" data-usd-input type="number" min="1" step="0.01" inputmode="decimal" placeholder="500" value="${esc(state.amountUsd)}" /></div>
          <div class="ap-fx-line" data-fx-line></div>
          <button type="button" class="ap-dep-purple ap-fund-btn" data-step1-continue>${esc(L(lang, 'Continue', 'Continuar'))}</button>
          <button type="button" class="ap-fund-secondary" data-crypto-slip>${esc(L(lang, 'I will send with crypto deposit', 'Vou enviar com depósito em cripto'))}</button>
        </div>
        <div class="ap-fund-links">
          <a href="/history">${esc(L(lang, 'Deposit history', 'Histórico de depósitos'))}</a>
          <button type="button" data-open-verify>${esc(L(lang, 'I have sent — Verify deposit', 'Já enviei — Verificar depósito'))}</button>
        </div>
      </div>`;
    }

    makeSelect(host.querySelector('[data-coin-host]'), {
      label: L(lang, 'PAYMENT METHOD', 'MÉTODO DE PAGAMENTO'),
      placeholder: L(lang, 'Select payment method', 'Selecione o método'),
      searchPlaceholder: L(lang, 'Search...', 'Buscar...'),
      emptyText: L(lang, 'No match found.', 'Nenhum resultado encontrado.'),
      options: coinsList(),
      value: state.coin,
      onChange: (v) => {
        state.coin = v;
        const list = networksForCoin(v);
        state.network = list[0].value;
        state._osAutoOpened = v === '1SHOT';
        renderStep1();
        if (v === '1SHOT') {
          try { window.dispatchEvent(new CustomEvent('ap:oneshot-topup')); } catch (_) {}
        }
      }
    });

    if (isOneShot) {
      const openBtn = host.querySelector('[data-open-oneshot-wallet]');
      if (openBtn) openBtn.onclick = () => { try { window.dispatchEvent(new CustomEvent('ap:oneshot-topup')); } catch (_) {} };
      saveState();
      return;
    }

    createCurrencyDropdown(host.querySelector('[data-cur-host]'), {
      label: L(lang, 'COUNTRY', 'PAÍS'),
      searchPlaceholder: L(lang, 'Search currencies...', 'Buscar moedas...'),
      emptyText: L(lang, 'No currency matches your search.', 'Nenhuma moeda encontrada.'),
      globalText: L(lang, 'Global', 'Global'),
      value: state.currency,
      onChange: async (code) => {
        state.currency = String(code || 'USD').toUpperCase();
        try { localStorage.setItem('ap_deposit_currency', state.currency); } catch (_) {}
        state.rate = null;
        paintFxLine();
        await loadFx(state.currency);
        paintFxLine();
      }
    });
    makeSelect(host.querySelector('[data-net-host]'), {
      label: L(lang, 'NETWORK', 'REDE'),
      placeholder: L(lang, 'Select network', 'Selecione a rede'),
      searchPlaceholder: L(lang, 'Search...', 'Buscar...'),
      emptyText: L(lang, 'No match found.', 'Nenhum resultado encontrado.'),
      options: nets.map((n) => ({
        value: n.value, label: n.label, icon: n.icon,
        sub: n.value === 'trc20' ? L(lang, n.sub, 'Tron (padrão)') : n.value === 'btc' ? L(lang, n.sub, 'BTC · on-chain') : n.sub
      })),
      value: state.network,
      onChange: (v) => { state.network = v; }
    });
    const amt = host.querySelector('[data-usd-input]');
    amt.oninput = () => { state.amountUsd = amt.value; paintFxLine(); };
    paintFxLine();
    if (!state.rate) loadFx(state.currency).then(paintFxLine);
    host.querySelector('[data-step1-continue]').onclick = async () => {
      const usd = Number(amt.value);
      if (!(usd > 0)) { toast(L(lang, 'Enter the amount in USD.', 'Digite o valor em USD.'), 'err'); amt.focus(); return; }
      state.amountUsd = String(usd);
      if (!state.rate) await loadFx(state.currency);
      renderStep2();
    };
    host.querySelector('[data-crypto-slip]').onclick = async () => {
      const usd = Number(amt.value);
      if (usd > 0) state.amountUsd = String(usd);
      if (!state.rate) await loadFx(state.currency);
      state.provider = 'direct';
      state.directRevealed = true;
      renderStep2();
    };
    host.querySelector('[data-open-verify]').onclick = () => renderVerify(null);
    saveState();
  }

  /* ------------------------------------------------------------- STEP 2 */
  function providerOptions() {
    const opts = [{
      value: 'direct',
      label: L(lang, 'Direct crypto deposit', 'Depósito direto em cripto'),
      logoHtml: `<span class="ap-sel-ico" style="background:#ede9fe;color:#5b21b6">AP</span>`,
      search: 'direct crypto deposit admin address'
    }];
    if (slipHidden) return opts;
    for (const p of allProviders) {
      opts.push({
        value: p.id,
        label: p.name,
        logoHtml: providerLogoHtml(p, 30),
        search: `${p.name} ${p.best_for || ''} ${p.methods || ''} ${p.countries || ''}`
      });
    }
    return opts;
  }

  function renderStep2() {
    stopIntentTimers();
    removeTrxOverlay();
    if (state.intent && (String(state.intent.requested_amount) !== String(Number(state.amountUsd)) || state.intent.network !== 'TRC20')) {
      state.intent = null;
    }
    state.step = 2;
    state.verify = false;
    if (slipHidden) { state.provider = 'direct'; state.directRevealed = true; }
    state.directRevealed = state.provider === 'direct' ? state.directRevealed : false;
    const usd = Number(state.amountUsd) || 0;
    const rate = state.rate || 1;
    const local = usd * rate;
    const netLabel = NETWORK_DISPLAY[state.network] || state.network;
    const netFull = NETWORK_LABEL[state.network] || netLabel;
    const netAddr = walletFor(state.network);
    host.innerHTML = `<div class="ap-fund-page ap-fund-v2">
      <div class="ap-pay-top"><span class="ap-pay-logo"><img src="/assets/app-icon.png" alt="Assetpulse" /></span><b>Assetpulse</b></div>
      <div class="ap-pay-card">
        <div class="ap-pay-icon"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round"><rect x="2.5" y="5" width="19" height="14" rx="2.5"/><path d="M2.5 9.5h19"/><path d="M6 15h4"/></svg></div>
        <div class="ap-pay-kicker">${esc(L(lang, 'SECURE PAYMENT REQUEST', 'SOLICITAÇÃO DE PAGAMENTO SEGURA'))}</div>
        ${isTrcUsdt() ? `<div data-intent-top></div>` : `
        <div class="ap-pay-amount">${esc(L(lang, 'Amount', 'Valor'))}: ${esc(fmtLocal(local, state.currency))}</div>
        <div class="ap-pay-usd">≈ ${esc(fmtUSD(usd))} USD · ${esc(state.currency)}</div>
        <div class="ap-pay-meta">${esc(L(lang, 'Crypto', 'Cripto'))}: ${esc(state.coin)}<br/>${esc(L(lang, 'Network', 'Rede'))}: ${esc(netLabel)}</div>`}
        <div class="ap-pay-order">${esc(L(lang, 'Order', 'Pedido'))} <b>#${esc(state.orderId)}</b> · ${esc(L(lang, 'Awaiting payment', 'Aguardando pagamento'))}</div>
        ${isTrcUsdt() ? '' : `
        <div class="ap-pay-wallet" data-pay-wallet>
          <div class="ap-pay-wallet-label">${esc(L(lang, 'Admin receiving address', 'Endereço admin de recebimento'))} · ${esc(netLabel)}</div>
          <div class="ap-pay-wallet-row">
            <code data-pay-addr>${esc(netAddr)}</code>
            <button type="button" data-pay-copy>${esc(L(lang, 'Copy', 'Copiar'))}</button>
          </div>
        </div>`}
        ${slipHidden ? '' : `<div class="ap-pay-label">${esc(L(lang, 'Choose a payment provider:', 'Escolha um provedor de pagamento:'))}</div>
        <div data-prov-host></div>
        <button type="button" class="ap-ib-btn" data-fav-provider style="margin-top:6px">★ ${esc(L(lang, 'Star this provider as favorite', 'Marcar provedor como favorito'))}</button>
        <button type="button" class="ap-dep-purple ap-fund-btn" data-pay-continue>${esc(L(lang, 'Continue to payment', 'Continuar para pagamento'))}</button>`}
        <div data-offramp-note style="display:none;margin-top:10px;border:1px solid #c9b8f7;background:#faf8ff;border-radius:12px;padding:11px 12px;font-size:11.5px;line-height:1.55;color:#3b2a66"></div>
        <div class="ap-pay-warn">⚠ <b>${esc(L(lang, 'warning', 'aviso'))}</b><br/>${esc(L(lang, `Send only ${netFull} network to the ${state.coin.toLowerCase()} admin address`, `Envie somente pela rede ${netFull} para o endereço admin de ${state.coin.toLowerCase()}`))}</div>
        <div data-direct-host></div>
        <div class="ap-pay-slip" data-pay-verify>
          <div class="ap-pay-slip-head"><b>${esc(L(lang, 'Payment verification', 'Verificação de pagamento'))}</b><span class="ap-pay-badge">${slipHidden ? esc(L(lang, 'Auto-verify', 'Verificação automática')) : esc(L(lang, 'TXID + slip', 'TXID + comprovante'))}</span></div>
          <div data-trx-host></div>
          <div class="ap-txid-box" data-slip-txid-box style="${isTrcUsdt() ? 'display:none' : ''}">
            <label for="ap-slip-txid-input">${esc(L(lang, 'Paste TXID to verify & credit', 'Cole o TXID para verificar e creditar'))}</label>
            <input id="ap-slip-txid-input" data-slip-txid type="text" autocomplete="off" spellcheck="false" placeholder="${esc(L(lang, 'Paste the transaction hash / TXID here', 'Cole o hash da transação / TXID aqui'))}" />
            <button type="button" class="ap-txid-btn" data-slip-txid-verify>${esc(L(lang, 'Submit TXID & Verify', 'Enviar TXID e verificar'))}</button>
            <div class="ap-txid-status" data-slip-txid-status></div>
          </div>
          <div data-slip-card style="${slipHidden ? 'display:none' : ''};margin-top:14px;border-top:1px dashed #e5e7eb;padding-top:14px">
            <div class="ap-pay-slip-head"><b>${esc(L(lang, 'Upload payment slip', 'Enviar comprovante'))}</b><span class="ap-pay-badge">${esc(L(lang, 'Required', 'Obrigatório'))}</span></div>
            <input type="file" accept="image/*" capture="environment" data-slip-photo style="display:none" />
            <input type="file" accept="image/png,image/jpeg,image/webp,application/pdf" data-slip-file style="display:none" />
            <div class="ap-pay-btns">
              <button type="button" class="primary" data-slip-take>${esc(L(lang, 'Take photo of slip', 'Tirar foto do comprovante'))}</button>
              <button type="button" data-slip-choose>${esc(L(lang, 'Choose file', 'Escolher arquivo'))}<br/><span style="font-weight:600;font-size:11px">(JPG/PNG/WebP/PDF)</span></button>
            </div>
            <div data-slip-name style="font-size:11.5px;color:#4b5563;margin-top:8px"></div>
            <div data-slip-preview></div>
            <div class="ap-pay-slip-status" data-slip-status style="display:none"></div>
            <button type="button" class="ap-dep-purple ap-fund-btn" data-slip-submit style="display:none;margin-top:12px;padding:12px 14px;font-size:13px">${esc(L(lang, 'Upload slip for confirmation', 'Enviar comprovante para confirmação'))}</button>
          </div>
        </div>
        <div class="ap-pay-note">${esc(L(lang, 'Notifications enabled for payment updates.', 'Notificações ativadas para atualizações do pagamento.'))}</div>
        <div style="margin-top:12px;display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap">
          <button type="button" class="ap-ib-btn" data-step2-back>← ${esc(L(lang, 'Back', 'Voltar'))}</button>
          <button type="button" class="ap-ib-btn" data-open-verify2>${esc(L(lang, "I've already sent it", 'Já enviei'))}</button>
        </div>
      </div>
    </div>`;

    const payCopyBtn = host.querySelector('[data-pay-copy]');
    if (payCopyBtn) payCopyBtn.onclick = async () => {
      const ok = await copyToClipboard(netAddr);
      toast(ok ? L(lang, 'Address copied.', 'Endereço copiado.') : L(lang, 'Copy failed.', 'Falha ao copiar.'), ok ? 'ok' : 'err');
      if (ok) { payCopyBtn.textContent = '✓ ' + L(lang, 'Copied', 'Copiado'); payCopyBtn.classList.add('copied'); }
    };
    /* With the slip hidden (auto-verify mode) the provider picker is not in the
       template, so it must be built only when its host exists — makeSelect on a
       null host threw and left step 2 half-painted. */
    const provHost = host.querySelector('[data-prov-host]');
    const sel = provHost ? makeSelect(provHost, {
      placeholder: L(lang, 'Select a payment provider', 'Selecione um provedor de pagamento'),
      searchPlaceholder: L(lang, 'Search provider...', 'Buscar provedor...'),
      options: providerOptions(),
      value: state.provider,
      searchable: true,
      emptyText: L(lang, 'No provider matches your search.', 'Nenhum provedor encontrado.'),
      onChange: (v) => {
        state.provider = v;
        state.directRevealed = v === 'direct';
        paintDirect();
        saveState();
      }
    }) : null;
    state._providerSelect = sel;
    const favProvBtn = host.querySelector('[data-fav-provider]');
    if (favProvBtn) favProvBtn.onclick = async () => {
      try {
        const cur = String((me.user && me.user.favProvider) || '');
        const next = cur === state.provider ? '' : state.provider;
        await api('/api/prefs/favorite', { method: 'POST', body: JSON.stringify({ kind: 'provider', value: next }) });
        if (me.user) me.user.favProvider = next || null;
        favProvBtn.textContent = next ? '★ ' + L(lang, 'Favorite provider saved', 'Provedor favorito salvo') : '★ ' + L(lang, 'Star this provider as favorite', 'Marcar provedor como favorito');
        toast(next ? L(lang, 'Provider starred as favorite.', 'Provedor marcado como favorito.') : L(lang, 'Favorite removed.', 'Favorito removido.'), 'ok');
      } catch (e) { toast((e && e.message) || 'Could not save favorite.', 'err'); }
    };

    const directHost = host.querySelector('[data-direct-host]');
    const trxHost = host.querySelector('[data-trx-host]');
    const stopIntentPolling = () => {
      if (state.intentPollTimer) { clearInterval(state.intentPollTimer); state.intentPollTimer = null; }
      if (state.intentCountdownTimer) { clearInterval(state.intentCountdownTimer); state.intentCountdownTimer = null; }
    };
    const stopTxPolling = () => { if (state.txPollTimer) { clearInterval(state.txPollTimer); state.txPollTimer = null; } };
    const stopVerifyTick = () => { if (state.verifyTickTimer) { clearInterval(state.verifyTickTimer); state.verifyTickTimer = null; } };
    const hideOverlay = () => { removeTrxOverlay(); };
    const getOverlay = () => {
      let el = document.getElementById('ap-trx-overlay');
      if (!el) { el = document.createElement('div'); el.id = 'ap-trx-overlay'; document.body.appendChild(el); }
      return el;
    };
    const updateOverlayCountdown = () => {
      const el = document.getElementById('ap-trx-overlay');
      if (!el) return;
      const cd = el.querySelector('[data-verify-countdown]');
      if (!cd) return;
      const remaining = Math.max(0, Math.ceil((Number(state.verifyDeadline || 0) - Date.now()) / 1000));
      cd.textContent = fmtMMSS(remaining);
      if (remaining <= 0 && state.verifying) renderTimeoutOverlay();
    };
    const startVerifyTick = () => {
      stopVerifyTick();
      state.verifyTickTimer = setInterval(updateOverlayCountdown, 1000);
      updateOverlayCountdown();
    };
    const renderProcessingOverlay = () => {
      const el = getOverlay();
      el.className = 'ap-trx-overlay ap-trx-blue';
      const remaining = Math.max(0, Math.ceil((Number(state.verifyDeadline || 0) - Date.now()) / 1000));
      el.innerHTML = `<div class="ap-trx-inner">
        <div class="ap-trx-spinner" aria-hidden="true"></div>
        <h2 class="ap-trx-title">${esc(L(lang, 'Please wait while your payment is processing....', 'Aguarde enquanto seu pagamento está sendo processado....'))}</h2>
        <div class="ap-trx-countdown" data-verify-countdown>${fmtMMSS(remaining)}</div>
        <div class="ap-trx-sub">${esc(L(lang, 'We are checking your transaction on Tronscan. Keep this screen open.', 'Estamos verificando sua transação no Tronscan. Mantenha esta tela aberta.'))}</div>
        ${state.txidInput ? `<div class="ap-trx-txid">${esc(state.txidInput)}</div>` : ''}
      </div>`;
    };
    const resetForMoreDeposit = () => {
      stopIntentTimers();
      hideOverlay();
      state.intent = null;
      state.intentLoading = false;
      state.intentError = '';
      state.txidInput = '';
      state.txMsg = '';
      state.txKind = '';
      state.txBusy = false;
      state.verifying = false;
      state.verifyDeadline = 0;
      state.verifyError = '';
      state.verifyTimedOut = false;
      state.balanceUsdt = null;
      state.amountUsd = '';
      state.directRevealed = false;
      state.verify = false;
      state.orderId = makeOrderId();
      try { sessionStorage.setItem('ap_fund_order_v2', state.orderId); } catch (_) {}
      state.step = 1;
      renderStep1();
      saveState();
      try { window.scrollTo(0, 0); } catch (_) {}
      try { document.documentElement.scrollTop = 0; document.body.scrollTop = 0; } catch (_) {}
      try { host.scrollIntoView({ behavior: 'auto', block: 'start' }); } catch (_) {}
    };
    /* A deposit is only shown as "credited" when the server-computed USDT
       balance actually includes it. Otherwise the payment is verified but the
       balance update is still pending, and the UI must say so honestly. */
    const creditBalanceOk = (amount, balance) => {
      const a = Number(String(amount == null ? '' : amount).replace(/,/g, ''));
      const b = balance === null || balance === undefined || balance === '' ? NaN : Number(balance);
      if (!(a > 0) || !Number.isFinite(b)) return false;
      return b + 1e-6 >= a;
    };
    const renderCreditPendingOverlay = (msg) => {
      const el = getOverlay();
      el.className = 'ap-trx-overlay ap-trx-blue';
      el.innerHTML = `<div class="ap-trx-inner">
        <div class="ap-trx-spinner" aria-hidden="true"></div>
        <h2 class="ap-trx-title">${esc(L(lang, 'Payment verified on-chain', 'Pagamento verificado na blockchain'))}</h2>
        <div class="ap-trx-sub" data-credit-pending-msg>${esc(msg || L(lang, 'Your payment was found on-chain. Your USDT balance is being updated — this page will refresh it automatically.', 'Seu pagamento foi encontrado na blockchain. Seu saldo USDT está sendo atualizado — esta página vai atualizar automaticamente.'))}</div>
        ${state.txidInput ? `<div class="ap-trx-txid">${esc(state.txidInput)}</div>` : ''}
      </div>`;
    };
    const renderSuccessOverlay = (info) => {
      stopVerifyTick(); stopTxPolling(); stopIntentPolling();
      state.verifying = false;
      state.verifyTimedOut = false;
      state.verifyError = '';
      const el = getOverlay();
      el.className = 'ap-trx-overlay ap-trx-green';
      const amt = info && info.amount ? String(info.amount) : '';
      const bal = info ? info.balance : undefined;
      const amtLine = amt ? `<div class="ap-trx-amount">${esc(amt)} USDT</div>` : '';
      const balLine = (bal !== undefined && bal !== null && bal !== '' && Number.isFinite(Number(bal)))
        ? `<div class="ap-trx-sub">${esc(L(lang, 'Current USDT balance', 'Saldo USDT atual'))}: ${esc(Number(bal).toFixed(6).replace(/0+$/, '').replace(/\.$/, ''))}</div>` : '';
      el.innerHTML = `<div class="ap-trx-inner">
        <div class="ap-trx-check" aria-hidden="true">✓</div>
        <h2 class="ap-trx-title">${esc(L(lang, 'Payment successful', 'Pagamento bem-sucedido'))}</h2>
        ${amtLine}
        <div class="ap-trx-sub">${esc(L(lang, 'Your payment has been verified and credited to your balance.', 'Seu pagamento foi verificado e creditado ao seu saldo.'))}</div>
        ${balLine}
        <div class="ap-trx-actions">
          <button type="button" class="ap-trx-btn ap-trx-btn-primary" data-more-deposit>${esc(L(lang, 'More deposit', 'Mais depósito'))}</button>
          <a class="ap-trx-btn ap-trx-btn-secondary" data-return-dashboard href="/dashboard">${esc(L(lang, 'Return to dashboard', 'Voltar ao painel'))}</a>
        </div>
      </div>`;
      const more = el.querySelector('[data-more-deposit]');
      if (more) more.onclick = () => resetForMoreDeposit();
      const dash = el.querySelector('[data-return-dashboard]');
      if (dash) dash.onclick = (e) => { e.preventDefault(); try { location.href = '/dashboard'; } catch (_) {} };
      saveState();
    };
    const renderErrorOverlay = (msg) => {
      stopVerifyTick(); stopTxPolling();
      state.verifying = false;
      state.verifyError = msg || '';
      const el = getOverlay();
      el.className = 'ap-trx-overlay ap-trx-red';
      el.innerHTML = `<div class="ap-trx-inner">
        <div class="ap-trx-icon" aria-hidden="true">!</div>
        <h2 class="ap-trx-title">${esc(L(lang, 'Verification failed', 'Falha na verificação'))}</h2>
        <div class="ap-trx-sub">${esc(msg || L(lang, 'We could not verify that TXID. Please check it and try again.', 'Não foi possível verificar esse TXID. Confira e tente novamente.'))}</div>
        <div class="ap-trx-actions">
          <button type="button" class="ap-trx-btn ap-trx-btn-secondary" data-overlay-back>${esc(L(lang, 'Back', 'Voltar'))}</button>
          <button type="button" class="ap-trx-btn ap-trx-btn-primary" data-overlay-retry>${esc(L(lang, 'Retry', 'Tentar novamente'))}</button>
        </div>
      </div>`;
      const back = el.querySelector('[data-overlay-back]');
      if (back) back.onclick = () => {
        hideOverlay(); state.verifyError = ''; state.txKind = 'err'; state.txMsg = msg || '';
        saveState(); paintIntentBox(); paintTxStatus();
      };
      const retry = el.querySelector('[data-overlay-retry]');
      if (retry) retry.onclick = () => { hideOverlay(); submitTxid(false); };
      saveState();
    };
    const renderTimeoutOverlay = () => {
      if (!state.verifying) return;
      stopVerifyTick(); stopTxPolling();
      state.verifying = false;
      state.verifyTimedOut = true;
      const el = getOverlay();
      el.className = 'ap-trx-overlay ap-trx-timeout';
      el.innerHTML = `<div class="ap-trx-inner">
        <div class="ap-trx-icon" aria-hidden="true">⏱</div>
        <h2 class="ap-trx-title">${esc(L(lang, 'Verification timed out', 'Tempo de verificação esgotado'))}</h2>
        <div class="ap-trx-sub">${esc(L(lang, 'We have not seen your transaction confirmed yet. Your deposit intent is still saved — retry verification or contact support.', 'Ainda não vimos sua transação confirmada. Sua intenção de depósito continua salva — tente verificar novamente ou fale com o suporte.'))}</div>
        <div class="ap-trx-actions">
          <button type="button" class="ap-trx-btn ap-trx-btn-primary" data-overlay-retry>${esc(L(lang, 'Retry verification', 'Verificar novamente'))}</button>
          <a class="ap-trx-btn ap-trx-btn-secondary" href="/support">${esc(L(lang, 'Contact support', 'Falar com suporte'))}</a>
          <button type="button" class="ap-trx-btn ap-trx-btn-ghost" data-overlay-back>${esc(L(lang, 'Back to payment', 'Voltar ao pagamento'))}</button>
        </div>
      </div>`;
      const retry = el.querySelector('[data-overlay-retry]');
      if (retry) retry.onclick = () => { hideOverlay(); submitTxid(false); };
      const back = el.querySelector('[data-overlay-back]');
      if (back) back.onclick = () => { hideOverlay(); saveState(); paintIntentBox(); };
      saveState();
    };
    const focusTxInput = () => {
      try {
        const el = trxHost && trxHost.querySelector('[data-txid-input]');
        if (el) { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); setTimeout(() => { try { el.focus(); } catch (_) {} }, 250); }
      } catch (_) {}
    };
    const paintIntentBox = () => {
      if (!isTrcUsdt()) return;
      const topHost = host.querySelector('[data-intent-top]');
      const txidHost = trxHost && trxHost.querySelector('[data-txid-host]');
      if (!topHost) return;
      let box = topHost.querySelector('[data-intent-box]');
      if (!box) { topHost.innerHTML = '<div data-intent-box class="ap-intent-box" style="margin-top:12px"></div>'; box = topHost.querySelector('[data-intent-box]'); }
      const clearTxBox = () => { if (txidHost && txidHost.dataset.sig !== '') { txidHost.innerHTML = ''; txidHost.dataset.sig = ''; } };
      const it = state.intent;
      if (state.intentLoading) {
        box.innerHTML = `<div class="ap-intent-kicker">${esc(L(lang, 'Send exactly this amount', 'Envie exatamente este valor'))}</div><div class="ap-intent-status" data-intent-loading>${esc(L(lang, 'Generating your unique exact amount…', 'Gerando seu valor exato exclusivo…'))}</div>`;
        clearTxBox();
        return;
      }
      if (state.intentError && !it) {
        box.innerHTML = `<div class="ap-intent-kicker">${esc(L(lang, 'Send exactly this amount', 'Envie exatamente este valor'))}</div><div class="ap-intent-status err">${esc(state.intentError)}</div><button type="button" class="ap-ib-btn" data-intent-retry style="margin-top:8px">${esc(L(lang, 'Retry', 'Tentar novamente'))}</button>`;
        const rt = box.querySelector('[data-intent-retry]'); if (rt) rt.onclick = () => ensureIntent(true);
        clearTxBox();
        return;
      }
      if (!it) { box.innerHTML = ''; clearTxBox(); return; }
      const creditedRaw = it.status === 'completed' || it.credited;
      const credited = creditedRaw && creditBalanceOk(it.credited_amount || it.expected_exact_amount, state.balanceUsdt);
      const pendingCredit = creditedRaw && !credited;
      const expired = it.status === 'expired';
      const defaultWarnEn = `If withdrawing from Binance, Bybit, or another exchange, include their withdrawal fee so that the exact amount received by Assetpulse is ${it.expected_exact_amount} USDT (e.g., withdraw ${(Number(it.expected_exact_amount) + 1).toFixed(4)} USDT if the fee is 1 USDT).`;
      const defaultWarnPt = `Se sacar da Binance, Bybit ou outra exchange, inclua a taxa de saque para que o valor exato recebido pela Assetpulse seja ${it.expected_exact_amount} USDT (ex.: saque ${(Number(it.expected_exact_amount) + 1).toFixed(4)} USDT se a taxa for 1 USDT).`;
      const rawWarn = String(it.warning || '').trim();
      const isDefaultWarn = !rawWarn || /^If withdrawing from Binance, Bybit/i.test(rawWarn) || /include their withdrawal fee/i.test(rawWarn);
      const warning = isDefaultWarn ? L(lang, defaultWarnEn, defaultWarnPt) : rawWarn;
      const statusCls = credited ? ' ok' : (expired || state.intentError ? ' err' : '');
      let statusMsg;
      if (credited) statusMsg = L(lang, `Credited ✓ ${it.credited_amount || it.expected_exact_amount} USDT added to your deposit balance.`, `Creditado ✓ ${it.credited_amount || it.expected_exact_amount} USDT adicionados ao seu saldo.`);
      else if (pendingCredit) statusMsg = L(lang, `Payment verified on-chain ✓ ${it.credited_amount || it.expected_exact_amount} USDT — your USDT balance is being updated.`, `Pagamento verificado na blockchain ✓ ${it.credited_amount || it.expected_exact_amount} USDT — seu saldo USDT está sendo atualizado.`);
      else if (expired) statusMsg = L(lang, 'This intent expired. Paste your TXID below to verify, or generate a new exact amount.', 'Esta intenção expirou. Cole seu TXID abaixo para verificar ou gere um novo valor exato.');
      else statusMsg = L(lang, 'Send the exact amount, then paste your TXID below to verify.', 'Envie o valor exato e depois cole seu TXID abaixo para verificar.');
      const balLine = state.balanceUsdt !== null && state.balanceUsdt !== undefined ? `<div style="margin-top:8px;font-size:12px;color:#065f46;font-weight:700">${esc(L(lang, 'USDT balance', 'Saldo USDT'))}: ${esc(Number(state.balanceUsdt).toFixed(6).replace(/0+$/, '').replace(/\.$/, ''))}</div>` : '';
      box.innerHTML = `
        <div class="ap-intent-kicker">${esc(L(lang, 'Send exactly this amount', 'Envie exatamente este valor'))}</div>
        <div class="ap-intent-amount" data-intent-amount>${esc(it.expected_exact_amount)}<small>USDT</small></div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px">
          <button type="button" class="ap-ib-btn" data-intent-copy-amount style="border-color:#c9b8f7;color:#5b21b6;background:#fff;font-weight:700">${esc(L(lang, 'Copy exact value', 'Copiar valor exato'))}</button>
          <button type="button" class="ap-ib-btn" data-intent-copy-addr style="border-color:#c9b8f7;color:#5b21b6;background:#fff;font-weight:700">${esc(L(lang, 'Copy address', 'Copiar endereço'))}</button>
        </div>
        <div class="ap-intent-kicker" style="margin-top:14px">${esc(L(lang, 'Delivery address (TRC20)', 'Endereço de entrega (TRC20)'))}</div>
        <div class="ap-intent-addr" data-intent-addr>${esc(it.address || walletTrc20)}</div>
        <div class="ap-intent-warn">${esc(warning)}</div>
        <div class="ap-intent-status${statusCls}" data-intent-status>${esc(statusMsg)}</div>
        ${credited ? `<div style="margin-top:10px"><a class="btn btn-dark btn-sm" href="/dashboard">${esc(L(lang, 'Open dashboard', 'Abrir painel'))}</a></div>${balLine}` : ''}`;
      const cpA = box.querySelector('[data-intent-copy-amount]');
      if (cpA) cpA.onclick = async () => { const ok = await copyToClipboard(String(it.expected_exact_amount)); toast(ok ? L(lang, 'Exact amount copied.', 'Valor exato copiado.') : L(lang, 'Copy failed.', 'Falha ao copiar.'), ok ? 'ok' : 'err'); if (ok) cpA.textContent = '✓ ' + L(lang, 'Copied', 'Copiado'); };
      const cpB = box.querySelector('[data-intent-copy-addr]');
      if (cpB) cpB.onclick = async () => { const ok = await copyToClipboard(String(it.address || walletTrc20)); toast(ok ? L(lang, 'Address copied.', 'Endereço copiado.') : L(lang, 'Copy failed.', 'Falha ao copiar.'), ok ? 'ok' : 'err'); if (ok) cpB.textContent = '✓ ' + L(lang, 'Copied', 'Copiado'); };
      if (!txidHost) return;
      if (credited) { clearTxBox(); return; }
      const txSig = `${it.id || ''}|${expired ? 1 : 0}`;
      if (txidHost.dataset.sig !== txSig) {
        txidHost.dataset.sig = txSig;
        txidHost.innerHTML = `
        <div class="ap-txid-box">
          <label for="ap-txid-input">${esc(L(lang, 'Paste TXID / Transaction Hash', 'Cole o TXID / Hash da transação'))}</label>
          <input id="ap-txid-input" data-txid-input type="text" autocomplete="off" spellcheck="false" placeholder="${esc(L(lang, 'Paste the 64-character TRON TXID here', 'Cole aqui o TXID TRON de 64 caracteres'))}" value="${esc(state.txidInput || '')}" />
          <button type="button" class="ap-txid-btn" data-txid-submit ${state.txBusy ? 'disabled' : ''}>${esc(state.txBusy ? L(lang, 'Verifying on Tronscan…', 'Verificando no Tronscan…') : L(lang, 'Submit TXID & Verify', 'Enviar TXID e verificar'))}</button>
          <div class="ap-txid-warn">⚠ ${esc(L(lang, 'Delayed TXID: if your exchange shows Pending / Processing, wait 1–5 minutes until it shows Completed, then copy the actual blockchain TXID (Transaction Hash) — not the exchange’s internal withdrawal ID.', 'TXID com atraso: se a exchange mostrar Pendente / Processando, aguarde 1–5 minutos até aparecer Concluído e copie o TXID real da blockchain (Transaction Hash) — não o ID interno de saque da exchange.'))}</div>
          <div class="ap-txid-status${state.txMsg ? ' ' + (state.txKind || 'pending') : ''}" data-tx-status>${esc(state.txMsg || '')}</div>
          <div style="margin-top:10px"><button type="button" class="ap-ib-btn" data-intent-new style="border-color:#c9b8f7;color:#5b21b6;font-weight:700">${esc(L(lang, 'Generate new exact amount', 'Gerar novo valor exato'))}</button></div>
        </div>`;
        const nw = txidHost.querySelector('[data-intent-new]');
        if (nw) nw.onclick = () => ensureIntent(true);
        const inp = txidHost.querySelector('[data-txid-input]');
        if (inp) {
          inp.oninput = () => { state.txidInput = inp.value; saveState(); };
          inp.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); submitTxid(); } };
        }
        const sub = txidHost.querySelector('[data-txid-submit]');
        if (sub) sub.onclick = () => submitTxid();
      }
    };
    const paintTxStatus = () => {
      const txidHost = trxHost && trxHost.querySelector('[data-txid-host]');
      if (!txidHost) return;
      const st = txidHost.querySelector('[data-tx-status]');
      if (st) { st.className = 'ap-txid-status' + (state.txMsg ? ' ' + (state.txKind || 'pending') : ''); st.textContent = state.txMsg || ''; }
      const sub = txidHost.querySelector('[data-txid-submit]');
      if (sub) { sub.disabled = !!state.txBusy; sub.textContent = state.txBusy ? L(lang, 'Verifying on Tronscan…', 'Verificando no Tronscan…') : L(lang, 'Submit TXID & Verify', 'Enviar TXID e verificar'); }
    };
    const submitTxid = async (silent) => {
      if (!isTrcUsdt()) return;
      const tx = String(state.txidInput || '').trim();
      if (!/^[0-9a-fA-F]{64}$/.test(tx.replace(/^0x/i, ''))) {
        const msg = L(lang, 'Enter a valid 64-character TRON transaction hash (TXID).', 'Digite um TXID TRON válido de 64 caracteres.');
        state.txKind = 'err'; state.txMsg = msg;
        paintTxStatus();
        if (!silent) renderErrorOverlay(msg);
        return;
      }
      if (state.txBusy) return;
      if (!silent) {
        stopTxPolling();
        state.txBusy = true;
        state.verifying = true;
        state.verifyTimedOut = false;
        state.verifyError = '';
        state.txKind = ''; state.txMsg = '';
        state.txidInput = tx;
        state.verifyDeadline = Date.now() + 30 * 60 * 1000;
        saveState();
        renderProcessingOverlay();
        startVerifyTick();
      } else {
        state.txBusy = true;
      }
      paintTxStatus();
      try {
        const body = { tx_hash: tx, intent_id: state.intent && state.intent.id ? state.intent.id : undefined };
        if (silent) body.poll = true;
        const r = await api('/api/deposits/submit-txid', { method: 'POST', body: JSON.stringify(body) });
        state.txBusy = false;
        const status = String(r && r.status || '').toLowerCase();
        if (status === 'credited') {
          const credAmt = (r && (r.credited_amount || r.amount)) || '';
          const balNow = r && r.balance_usdt !== undefined && r.balance_usdt !== null ? Number(r.balance_usdt) : NaN;
          if (Number.isFinite(balNow)) state.balanceUsdt = balNow;
          const balOk = r && r.balance_ok === true ? true : creditBalanceOk(credAmt, balNow);
          if (!balOk) {
            /* Verified on-chain, but the balance does not include it yet:
               honest pending state, keep polling until the credit lands. */
            state.txKind = 'pending';
            state.txMsg = L(lang,
              'Payment verified on-chain. Your USDT deposit balance is still being updated — this page will refresh it automatically in a few seconds.',
              'Pagamento verificado na blockchain. Seu saldo de depósito USDT ainda está sendo atualizado — esta página vai atualizar automaticamente em alguns segundos.');
            state.txidInput = tx;
            paintTxStatus(); saveState();
            if (!silent) renderCreditPendingOverlay(state.txMsg);
            startVerifyTick();
            if (!state.txPollTimer) {
              state.txPollTimer = setInterval(() => {
                if (state.txidInput === tx && state.verifying) submitTxid(true);
              }, 10000);
            }
            return;
          }
          stopTxPolling(); stopIntentPolling();
          state.verifying = false; state.verifyTimedOut = false; state.verifyError = '';
          state.txKind = 'ok';
          state.txMsg = L(lang, (r && r.message) || `Credited ${r && r.amount || ''} USDT to your deposit balance.`, `Creditado ${r && r.amount || ''} USDT ao seu saldo.`);
          if (r && r.balance_usdt !== undefined) state.balanceUsdt = r.balance_usdt;
          const amt = (r && (r.credited_amount || r.amount)) || (state.intent && state.intent.expected_exact_amount) || '';
          state.intent = state.intent
            ? { ...state.intent, status: 'completed', credited: true, credited_amount: amt, tx_hash: tx, expires_in_seconds: 0 }
            : { expected_exact_amount: amt, address: walletTrc20, status: 'completed', credited: true, credited_amount: amt, tx_hash: tx };
          state.txidInput = tx;
          paintIntentBox();
          renderSuccessOverlay({ amount: amt, balance: state.balanceUsdt });
          try { api('/api/chat/deposit-submitted', { method: 'POST', body: JSON.stringify({ amount: Number(amt) || 0, asset: 'USDT', network: 'trc20' }) }).catch(() => {}); } catch (_) {}
          return;
        }
        if (status === 'pending') {
          state.txKind = 'pending';
          state.txMsg = L(lang, (r && r.message) || 'Transaction not found yet. If your exchange shows Pending/Processing, wait 1–5 minutes until it shows Completed, then paste the actual blockchain TXID (not the exchange withdrawal ID).', 'Transação ainda não encontrada. Se a exchange mostrar Pendente/Processando, aguarde 1–5 minutos até aparecer Concluído e cole o TXID real da blockchain (não o ID de saque da exchange).');
          const exp = parseServerTime(r && r.expires_at);
          const now = Date.now();
          if (exp > now && exp <= now + 31 * 60 * 1000) state.verifyDeadline = exp;
          else if (r && Number(r.expires_in_seconds) > 0 && Number(r.expires_in_seconds) <= 31 * 60) state.verifyDeadline = Date.now() + Number(r.expires_in_seconds) * 1000;
          if (!silent) { renderProcessingOverlay(); startVerifyTick(); }
          paintTxStatus(); saveState();
          if (!state.txPollTimer) {
            state.txPollTimer = setInterval(() => {
              if (state.txidInput === tx && !(state.intent && state.intent.credited) && state.verifying) submitTxid(true);
              else if (state.intent && state.intent.credited) stopTxPolling();
            }, 10000);
          }
          return;
        }
        const msg = L(lang, (r && r.message) || 'Could not verify that TXID. Please check it and try again.', 'Não foi possível verificar esse TXID. Confira e tente novamente.');
        state.txKind = 'err'; state.txMsg = msg;
        paintTxStatus(); saveState();
        if (!silent || state.verifying) renderErrorOverlay(msg);
      } catch (err) {
        state.txBusy = false;
        const msg = L(lang, (err && err.message) || 'Could not verify that TXID right now. Please try again.', 'Não foi possível verificar esse TXID agora. Tente novamente.');
        state.txKind = 'err'; state.txMsg = msg;
        paintTxStatus(); saveState();
        if (!silent || (err && err.status && err.status >= 400 && err.status < 500)) renderErrorOverlay(msg);
      }
    };
    const ensureIntent = async (force) => {
      if (!isTrcUsdt()) return;
      const usd = Number(state.amountUsd) || 0;
      if (!(usd > 0)) return;
      if (!force && state.intent && (state.intent.status === 'pending' || state.intent.status === 'expired') && String(state.intent.requested_amount) === String(usd)) {
        paintIntentBox();
        startIntentPolling();
        return;
      }
      if (!force && state.intent && state.intent.status === 'completed') {
        paintIntentBox();
        const amtE = state.intent.credited_amount || state.intent.expected_exact_amount;
        if (creditBalanceOk(amtE, state.balanceUsdt)) {
          state.verifying = false;
          renderSuccessOverlay({ amount: amtE, balance: state.balanceUsdt });
        } else {
          state.verifying = true;
          renderCreditPendingOverlay(L(lang, 'Payment verified on-chain. Your USDT deposit balance is still being updated — this page will refresh it automatically in a few seconds.', 'Pagamento verificado na blockchain. Seu saldo de depósito USDT ainda está sendo atualizado — esta página vai atualizar automaticamente em alguns segundos.'));
          startIntentPolling();
        }
        return;
      }
      stopIntentPolling();
      stopTxPolling();
      stopVerifyTick();
      hideOverlay();
      state.intent = null; state.intentError = ''; state.intentLoading = true;
      state.verifying = false; state.verifyDeadline = 0; state.verifyTimedOut = false; state.verifyError = '';
      paintIntentBox();
      try {
        const r = await api('/api/deposits/create-intent', { method: 'POST', body: JSON.stringify({ amount: usd }) });
        state.intentLoading = false;
        state.intent = {
          id: r.intent_id || r.id,
          requested_amount: r.requested_amount,
          expected_exact_amount: r.expected_exact_amount,
          expected_micro: r.expected_micro,
          address: r.address || walletTrc20,
          network: r.network || 'TRC20',
          status: r.status || 'pending',
          expires_at: r.expires_at,
          expires_in_seconds: r.expires_in_seconds !== undefined ? Number(r.expires_in_seconds) : 7 * 24 * 3600,
          warning: r.warning,
          credited: false
        };
        state.txMsg = ''; state.txKind = '';
        paintIntentBox();
        saveState();
        startIntentPolling();
      } catch (err) {
        state.intentLoading = false;
        state.intentError = L(lang, (err && err.message) || 'Could not create a deposit intent. Please try again.', 'Não foi possível criar a intenção de depósito. Tente novamente.');
        paintIntentBox();
      }
    };
    const startIntentPolling = () => {
      stopIntentPolling();
      if (!state.intent || !state.intent.id) return;
      const typingTx = () => { try { const a = document.activeElement; return !!(a && a.matches && a.matches('[data-txid-input]')); } catch (_) { return false; } };
      state.intentPollTimer = setInterval(async () => {
        if (!state.intent || !state.intent.id) return;
        try {
          const r = await api(`/api/deposits/intent-status?id=${encodeURIComponent(state.intent.id)}`);
          if (r && r.intent) {
            state.intent = { ...state.intent, ...r.intent, credited: !!(r.credited || r.intent.status === 'completed'), credited_amount: r.intent.credited_amount || (r.deposit && r.deposit.confirmed_amount_usdt) || state.intent.credited_amount, tx_hash: r.intent.tx_hash || (r.deposit && r.deposit.tx_hash) || state.intent.tx_hash, warning: state.intent.warning };
            if (r.balance_usdt !== undefined) state.balanceUsdt = r.balance_usdt;
            if (state.verifying) {
              const exp = parseServerTime(r.intent.expires_at);
              if (exp > 0 && exp <= Date.now() + 31 * 60 * 1000) state.verifyDeadline = exp;
            }
            try { const a = document.activeElement; if (!(a && a.matches && a.matches('[data-txid-input]')) || state.intent.credited) { if (!state.verifying || state.intent.credited) paintIntentBox(); } } catch (_) { if (!state.verifying) paintIntentBox(); }
            saveState();
            if (state.intent.credited || state.intent.status === 'completed') {
              const amtC = state.intent.credited_amount || (r.deposit && r.deposit.confirmed_amount_usdt) || state.intent.expected_exact_amount;
              if (!creditBalanceOk(amtC, state.balanceUsdt)) {
                /* verified on-chain but the USDT balance is not updated yet */
                state.verifying = true;
                paintIntentBox();
                saveState();
                if (!state.txPollTimer && state.intent && state.intent.tx_hash) {
                  state.txidInput = state.intent.tx_hash;
                  state.txPollTimer = setInterval(() => {
                    if (state.txidInput && state.verifying) submitTxid(true);
                  }, 10000);
                }
                return;
              }
              stopIntentPolling(); stopTxPolling(); stopVerifyTick();
              state.verifying = false;
              paintIntentBox();
              renderSuccessOverlay({ amount: amtC, balance: state.balanceUsdt });
              return;
            }
            if (state.intent.status === 'expired') {
              stopIntentPolling();
              if (state.verifying) updateOverlayCountdown();
            }
          }
        } catch (_) {}
      }, 8000);
    };
    const paintDirect = () => {
      if (!directHost) return;
      if (state.provider !== 'direct' || !state.directRevealed) { directHost.innerHTML = ''; return; }
      if (isTrcUsdt()) { directHost.innerHTML = ''; return; }
      directHost.innerHTML = `<div class="ap-direct-box">
        <div style="font-size:12px;font-weight:800;color:#5b21b6">${esc(L(lang, 'AssetPulse Secure Wallet', 'Carteira Segura AssetPulse'))}</div>
        <div class="ap-dep-note" style="margin-top:4px">${esc(L(lang, `Send ${state.coin} on ${netFull} to this address:`, `Envie ${state.coin} na rede ${netFull} para este endereço:`))}</div>
        <div class="addr" data-direct-addr>${esc(netAddr)}</div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button type="button" class="ap-ib-btn" data-direct-copy style="border-color:#c9b8f7;color:#5b21b6;background:#fff;font-weight:700">${esc(L(lang, 'Copy address', 'Copiar endereço'))}</button>
        </div>
        <div class="ap-dep-warn" style="margin-top:10px">${esc(L(lang, `Send ONLY ${state.coin} on ${netFull} (${netLabel}), or funds will be lost.`, `Envie SOMENTE ${state.coin} na rede ${netFull} (${netLabel}), ou os fundos serão perdidos.`))}</div>
        <div class="ap-dep-note" style="margin-top:8px">${esc(slipHidden ? L(lang, 'After sending, paste the TXID below to verify on-chain and get credited automatically.', 'Após enviar, cole o TXID abaixo para verificar na blockchain e receber o crédito automaticamente.') : L(lang, 'After sending, upload your payment slip below so we can confirm the exact amount. Manual admin approval is required for this method.', 'Após enviar, envie o comprovante abaixo para confirmarmos o valor exato. Este método requer aprovação manual do admin.'))}</div>
      </div>`;
      const cp = directHost.querySelector('[data-direct-copy]');
      if (cp) cp.onclick = async () => {
        const ok = await copyToClipboard(netAddr);
        toast(ok ? L(lang, 'Address copied.', 'Endereço copiado.') : L(lang, 'Copy failed.', 'Falha ao copiar.'), ok ? 'ok' : 'err');
        if (ok) cp.textContent = '✓ ' + L(lang, 'Copied', 'Copiado');
      };
    };
    if (isTrcUsdt()) {
      trxHost.innerHTML = `<div class="ap-direct-box" style="border-color:#c9b8f7;background:#fff;margin-top:12px">
        <div style="font-size:12px;font-weight:800;color:#5b21b6">${esc(L(lang, 'USDT TRC20 — automatic verification', 'USDT TRC20 — verificação automática'))}</div>
        <div class="ap-dep-note" style="margin-top:4px">${esc(L(lang, 'Send the exact amount above to the admin address, then paste the TXID to verify on Tronscan and get credited automatically. No payment slip needed.', 'Envie o valor exato acima para o endereço admin e cole o TXID para verificar no Tronscan e receber o crédito automaticamente. Não precisa de comprovante.'))}</div>
        <div data-txid-host></div>
        <div class="ap-intent-warn" style="margin-top:10px">${esc(L(lang, 'Send ONLY USDT on TRC20 (Tron), not another network, or funds will be lost.', 'Envie SOMENTE USDT na rede TRC20 (Tron), não em outra rede, ou os fundos serão perdidos.'))}</div>
      </div>`;
      paintIntentBox();
      ensureIntent(false).then(() => {
        if (state.verifying && state.txidInput && state.intent && !state.intent.credited) {
          if (!state.verifyDeadline || state.verifyDeadline <= Date.now()) state.verifyDeadline = Date.now() + 30 * 60 * 1000;
          renderProcessingOverlay();
          startVerifyTick();
          submitTxid(false);
        }
      });
    } else {
      trxHost.innerHTML = '';
    }
    paintDirect();

    /* provider continue — opens inside AssetPulse (internal browser overlay),
       never a new tab; closing returns to this exact Secure Payment Request.
       In auto-verify mode (slip hidden) there is no provider picker and no
       Continue button, so bind it only when it is really on the page. */
    const payContinueBtn = host.querySelector('[data-pay-continue]');
    if (payContinueBtn) payContinueBtn.onclick = () => {
      if (!(usd > 0)) { toast(L(lang, 'Enter the amount in USD on the previous step.', 'Digite o valor em USD na etapa anterior.'), 'err'); return; }
      saveState();
      if (state.provider === 'direct') {
        if (isTrcUsdt()) {
          try { trxHost.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (_) {}
          focusTxInput();
        } else {
          state.directRevealed = true;
          paintDirect();
          try { directHost.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (_) {}
        }
        saveState();
        return;
      }
      const p = allProviders.find((x) => x.id === state.provider);
      if (!p) { toast(L(lang, 'Choose a payment provider.', 'Escolha um provedor de pagamento.'), 'err'); return; }
      const mappedNet = slipNetwork(state.network);
      let target = '';
      try {
        target = buildProviderTargetUrl(p, {
          address: netAddr, network: mappedNet,
          walletTrc20, walletArb, walletBtc, walletSolana,
          fiatCurrency: state.currency, currency: state.currency,
          fiatAmount: Math.round(local * 100) / 100, amount: usd, lang
        });
      } catch (_) {}
      const prov = target && /^https?:\/\//i.test(target) ? { ...p, launch_url: target, website: target } : p;
      const isOfframp = String(p.type || p.provider_type || '').toLowerCase() === 'offramp';
      const noteEl = host.querySelector('[data-offramp-note]');
      if (isOfframp) {
        /* Off-ramp / exchange providers (Bitget, Binance, Bybit, or any provider
           the admin marked off-ramp) open directly in an external browser tab
           so the user can complete the payment on the provider's website and
           then come back to this same AssetPulse page to upload the slip/TXID. */
        const externalUrl = String(target || p.launch_url || p.website || '').trim();
        if (!externalUrl || !/^https?:\/\//i.test(externalUrl)) {
          toast(L(lang, 'This provider has no website configured yet.', 'Este provedor ainda não tem site configurado.'), 'err');
          return;
        }
        let opened = null;
        try { opened = window.open(externalUrl, '_blank', 'noopener,noreferrer'); } catch (_) { opened = null; }
        if (!opened) {
          try {
            const a = document.createElement('a');
            a.href = externalUrl; a.target = '_blank'; a.rel = 'noopener noreferrer';
            document.body.appendChild(a); a.click(); a.remove();
          } catch (_) {}
        }
        if (noteEl) {
          const pname = p.name || 'the provider';
          noteEl.style.display = 'block';
          noteEl.innerHTML = `<b>${esc(pname)}</b> ${esc(L(lang, 'opened in a new browser tab. Complete your payment there, then return here to upload your payment slip or TXID for verification.', `${pname} foi aberto em uma nova aba do navegador. Conclua o pagamento lá e volte aqui para enviar seu comprovante ou TXID para verificação.`))}<div style="margin-top:8px"><button type="button" class="ap-ib-btn" data-offramp-return style="border-color:#c9b8f7;color:#5b21b6;background:#fff;font-weight:700">${esc(L(lang, 'Return & upload payment slip / TXID', 'Voltar e enviar comprovante / TXID'))}</button></div>`;
          const retBtn = noteEl.querySelector('[data-offramp-return]');
          if (retBtn) retBtn.onclick = () => {
            if (isTrcUsdt()) { try { trxHost.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (_) {} focusTxInput(); }
            else {
              const card = host.querySelector('[data-slip-card]');
              if (card) { card.style.display = ''; try { card.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (_) {} }
            }
          };
        }
        saveState();
        return;
      }
      openInternalBrowserTab({
        provider: prov,
        walletAddress: netAddr,
        network: mappedNet,
        walletTrc20, walletArb, walletBtc, walletSolana,
        lang,
        fiatCurrency: state.currency,
        amount: usd,
        onClose: () => { saveState(); },
        onSent: (used) => {
          saveState();
          if (isTrcUsdt()) { try { trxHost.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (_) {} focusTxInput(); }
          else renderVerify(used || p);
        }
      });
    };

    /* slip upload */
    const photoInput = host.querySelector('[data-slip-photo]');
    const fileInput = host.querySelector('[data-slip-file]');
    const nameEl = host.querySelector('[data-slip-name]');
    const previewEl = host.querySelector('[data-slip-preview]');
    const statusEl = host.querySelector('[data-slip-status]');
    const submitBtn = host.querySelector('[data-slip-submit]');
    const setSlipStatus = (kind, msg) => {
      statusEl.style.display = msg ? 'block' : 'none';
      statusEl.className = 'ap-pay-slip-status' + (kind === 'ok' ? ' ok' : kind === 'err' ? ' err' : '');
      statusEl.textContent = msg || '';
    };
    const scanSlip = async (extra) => api('/api/crypto-slip-deposits/scan', {
      method: 'POST',
      body: JSON.stringify({ network: slipNetwork(state.network), slip: state.slip, ...(extra || {}) })
    });
    const handleSlip = async (file) => {
      if (!file) return;
      const isPdf = /pdf$/i.test(file.type || '') || /\.pdf$/i.test(file.name || '');
      const isImg = /^image\/(png|jpe?g|webp)$/i.test(file.type || '') || /\.(png|jpe?g|webp)$/i.test(file.name || '');
      if (!isPdf && !isImg) { setSlipStatus('err', L(lang, 'Choose a JPG, PNG, WebP image or a PDF file.', 'Escolha uma imagem JPG, PNG, WebP ou um PDF.')); return; }
      try {
        state.slipName = file.name || (isPdf ? 'payment-slip.pdf' : 'payment-slip.jpg');
        state.slipType = isPdf ? 'application/pdf' : 'image/jpeg';
        state.detectedAmount = 0;
        nameEl.textContent = state.slipName;
        if (isPdf) {
          if (file.size > 8 * 1024 * 1024) { setSlipStatus('err', L(lang, 'That PDF is too large — keep it under 8 MB.', 'Esse PDF é muito grande — mantenha abaixo de 8 MB.')); return; }
          state.slip = await readFileDataUrl(file);
          previewEl.innerHTML = '';
          submitBtn.style.display = 'block';
          setSlipStatus('', L(lang, 'PDF attached. Tap “Upload slip for confirmation”.', 'PDF anexado. Toque em “Enviar comprovante para confirmação”.'));
          return;
        }
        state.slip = await compressImage(file, 1400, 0.82);
        previewEl.innerHTML = `<img src="${state.slip}" alt="${esc(L(lang, 'Payment slip preview', 'Prévia do comprovante'))}" />`;
        submitBtn.style.display = 'block';
        setSlipStatus('', L(lang, 'Reading the slip amount…', 'Lendo o valor do comprovante…'));
        let scan = null;
        try { scan = await scanSlip(); } catch (err1) {
          const m1 = String(err1 && err1.message || '');
          if (!/amount|clearer|visible|read|scan|slip|try again|moment|network|internal|save/i.test(m1)) throw err1;
          try {
            const ocr = await clientOcr(state.slip);
            if (!ocr || !ocr.trim()) throw err1;
            scan = await scanSlip({ ocr_text: ocr });
          } catch (err2) { throw err2 && err2.status === 422 ? err2 : err1; }
        }
        const det = Number(scan && scan.amount || 0);
        if (det > 0) {
          state.detectedAmount = det;
          setSlipStatus('ok', L(lang, `Amount detected: ${det.toFixed(2)} ${state.coin === 'BTC' ? 'BTC' : 'USDT'}. Tap “Upload slip for confirmation”.`, `Valor detectado: ${det.toFixed(2)} ${state.coin === 'BTC' ? 'BTC' : 'USDT'}. Toque em “Enviar comprovante para confirmação”.`));
        } else {
          setSlipStatus('', L(lang, 'Tap “Upload slip for confirmation”.', 'Toque em “Enviar comprovante para confirmação”.'));
        }
      } catch (err) {
        const m = String(err && err.message || '');
        setSlipStatus('err', /amount|clearer|visible|read|scan|slip/i.test(m)
          ? L(lang, 'We could not see the amount in that picture. Please upload a clearer picture that shows the deposit amount.', 'Não conseguimos ver o valor nessa imagem. Envie uma foto mais nítida mostrando o valor do depósito.')
          : L(lang, (m && !/internal error/i.test(m)) ? m : 'Could not read that file. Please try another one.', 'Não foi possível ler esse arquivo. Tente outro.'));
      }
    };
    host.querySelector('[data-slip-take]').onclick = () => photoInput.click();
    host.querySelector('[data-slip-choose]').onclick = () => fileInput.click();
    photoInput.onchange = () => { const f = photoInput.files && photoInput.files[0]; photoInput.value = ''; handleSlip(f); };
    fileInput.onchange = () => { const f = fileInput.files && fileInput.files[0]; fileInput.value = ''; handleSlip(f); };

    submitBtn.onclick = async () => {
      if (!state.slip) { setSlipStatus('err', L(lang, 'Choose a payment slip first.', 'Escolha um comprovante primeiro.')); return; }
      submitBtn.disabled = true;
      const oldText = submitBtn.textContent;
      submitBtn.textContent = L(lang, 'Uploading…', 'Enviando…');
      try {
        let res;
        const provObj = allProviders.find((x) => x.id === state.provider);
        const provName = state.provider === 'direct' ? L(lang, 'Crypto deposit', 'Depósito em cripto') : (provObj ? provObj.name : L(lang, 'Crypto deposit', 'Depósito em cripto'));
        if (state.slipType === 'application/pdf') {
          res = await api('/api/provider-deposits', {
            method: 'POST',
            body: JSON.stringify({
              provider: provName, provider_id: state.provider === 'direct' ? '' : state.provider,
              network: slipNetwork(state.network), asset: state.coin === 'BTC' ? 'BTC' : state.coin,
              amount: state.detectedAmount > 0 ? state.detectedAmount : usd,
              fiat_amount: Math.round(local * 100) / 100, fiat_currency: state.currency,
              slip: state.slip, slip_name: state.slipName
            })
          });
        } else {
          let ocr = '';
          if (!(state.detectedAmount > 0)) { try { ocr = await clientOcr(state.slip); } catch (_) {} }
          try {
            res = await api('/api/crypto-slip-deposits', {
              method: 'POST',
              body: JSON.stringify({
                network: slipNetwork(state.network),
                slip: state.slip,
                ...(state.detectedAmount > 0 ? { amount: state.detectedAmount } : (usd > 0 ? { amount: usd } : {})),
                ...(ocr ? { ocr_text: ocr } : {})
              })
            });
          } catch (e1) {
            const m1 = String(e1 && e1.message || '');
            if (!/amount|clearer|visible|read|scan|slip|try again|moment|network/i.test(m1) || !ocr) throw e1;
            res = await api('/api/provider-deposits', {
              method: 'POST',
              body: JSON.stringify({
                provider: provName, provider_id: state.provider === 'direct' ? '' : state.provider,
                network: slipNetwork(state.network), asset: state.coin === 'BTC' ? 'BTC' : state.coin,
                amount: usd, fiat_amount: Math.round(local * 100) / 100, fiat_currency: state.currency,
                slip: state.slip, slip_name: state.slipName
              })
            });
          }
        }
        const det = Number(res && res.deposit && res.deposit.amount || res && res.amount || state.detectedAmount || usd);
        setSlipStatus('ok', L(lang, `Payment slip received${det > 0 ? ` (${det.toFixed(2)} ${state.coin === 'BTC' ? 'BTC' : 'USDT'})` : ''}. Your deposit is pending admin approval — you will be notified once it is credited.`, `Comprovante recebido${det > 0 ? ` (${det.toFixed(2)} ${state.coin === 'BTC' ? 'BTC' : 'USDT'})` : ''}. Seu depósito está aguardando aprovação do admin — você será notificado quando for creditado.`));
        submitBtn.style.display = 'none';
        try { api('/api/chat/deposit-submitted', { method: 'POST', body: JSON.stringify({ amount: det, asset: state.coin === 'BTC' ? 'BTC' : 'USDT', network: slipNetwork(state.network) }) }).catch(() => {}); } catch (_) {}
      } catch (err) {
        const m = String(err && err.message || '');
        setSlipStatus('err', /amount|clearer|visible|read|scan|slip/i.test(m)
          ? L(lang, 'We could not see the deposit amount in that picture. Please upload a clearer picture that clearly shows the amount you sent.', 'Não conseguimos ver o valor do depósito nessa imagem. Envie uma foto mais nítida mostrando o valor enviado.')
          : L(lang, m || 'Could not upload the slip. Please try again.', 'Não foi possível enviar o comprovante. Tente novamente.'));
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = oldText;
      }
    };

    const slipTxBtn = host.querySelector('[data-slip-txid-verify]');
    if (slipTxBtn) {
      const slipTxInput = host.querySelector('[data-slip-txid]');
      const slipTxStatus = host.querySelector('[data-slip-txid-status]');
      const paintSlipTx = (kind, msg) => { if (!slipTxStatus) return; slipTxStatus.className = 'ap-txid-status' + (msg ? ' ' + kind : ''); slipTxStatus.textContent = msg || ''; };
      slipTxBtn.onclick = async () => {
        const tx = String(slipTxInput && slipTxInput.value || '').trim();
        if (!tx) { paintSlipTx('err', L(lang, 'Paste the TXID / transaction hash first.', 'Cole o TXID / hash da transação primeiro.')); return; }
        const isEthCoin = state.coin === 'ETH';
        const mappedNet = state.network === 'btc' ? 'BTC' : (state.network === 'trc20' ? 'TRC20' : (state.network === 'arb' ? 'ARB' : 'ARB'));
        const okTx = mappedNet === 'BTC' ? /^[0-9a-fA-F]{64}$/.test(tx) : /^0x[0-9a-fA-F]{64}$/.test(tx);
        if (!okTx) { paintSlipTx('err', mappedNet === 'BTC' ? L(lang, 'Enter a valid Bitcoin transaction ID (64 hex characters).', 'Digite um ID de transação Bitcoin válido (64 caracteres hex).') : L(lang, 'Enter a valid transaction hash (0x + 64 hex).', 'Digite um hash de transação válido (0x + 64 hex).')); return; }
        slipTxBtn.disabled = true; const oldTxt = slipTxBtn.textContent; slipTxBtn.textContent = L(lang, 'Verifying on-chain…', 'Verificando na blockchain…');
        paintSlipTx('pending', L(lang, 'Checking the transaction on-chain…', 'Verificando a transação na blockchain…'));
        try {
          const r = (isEthCoin || mappedNet === 'BTC')
            ? await api('/api/deposits/direct/submit', { method: 'POST', body: JSON.stringify({ asset: isEthCoin ? 'ETH' : 'BTC', network: isEthCoin ? 'ETH' : 'BTC', txHash: tx }) })
            : await api('/api/verify-manual-deposit', { method: 'POST', body: JSON.stringify({ provider: 'Crypto deposit', amount: Number(usd) || 0, txHash: tx, network: mappedNet }) });
          if (r && (r.status === 'COMPLETED' || r.status === 'APPROVED' || r.ok === true)) {
            paintSlipTx('ok', L(lang, (r.message || 'Deposit verified and credited.') + ' Your balance has been updated.', (r.message || 'Depósito verificado e creditado.') + ' Seu saldo foi atualizado.'));
            slipTxBtn.style.display = 'none';
          } else if (r && r.status === 'FAILED') {
            paintSlipTx('err', (r.message || L(lang, 'Verification failed.', 'Falha na verificação.')));
          } else {
            paintSlipTx('pending', (r && r.message) || L(lang, 'Transaction not found yet — wait a minute and tap Submit TXID & Verify again.', 'Transação ainda não encontrada — aguarde um minuto e toque em Enviar TXID e verificar novamente.'));
          }
        } catch (err) {
          paintSlipTx('err', (err && err.message) || L(lang, 'Could not verify that TXID. Please try again.', 'Não foi possível verificar esse TXID. Tente novamente.'));
        } finally { slipTxBtn.disabled = false; slipTxBtn.textContent = oldTxt; }
      };
    }
    host.querySelector('[data-step2-back]').onclick = () => { stopTxPolling(); renderStep1(); };
    saveState();
    host.querySelector('[data-open-verify2]').onclick = () => {
      saveState();
      if (isTrcUsdt()) { try { trxHost.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (_) {} focusTxInput(); }
      else renderVerify(allProviders.find((x) => x.id === state.provider) || null);
    };
  }

  /* -------------------------------------------------------- VERIFY screen */
  function renderVerify(usedProvider) {
    stopIntentTimers();
    state.verify = true;
    let selectedId = usedProvider && usedProvider.id ? usedProvider.id : '';
    let lastTx = '';
    let pollTimer = null;
    const stopPoll = () => { if (pollTimer) { clearInterval(pollTimer); pollTimer = null; } };
    host.innerHTML = `<div class="ap-fund-page ap-fund-v2">
      <div class="ap-fund-card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px">
          <button type="button" class="ap-ib-btn" data-verify-back>← ${esc(L(lang, 'Back to Fund Account', 'Voltar para Financiar Conta'))}</button>
          <span style="font-size:11px;color:#64748b">#${esc(state.orderId)}</span>
        </div>
        <h1 class="display" style="font-size:20px;font-weight:800;color:#111418">${esc(tr('verifyTitle'))}</h1>
        <div style="margin-top:14px" data-verify-dd></div>
        <div style="margin-top:12px">
          <label class="ap-dep-label">${esc(tr('networkLabel'))}</label>
          <select class="ap-dep-select" data-v-network>
            <option value="trc20">${esc(tr('networkTrc20'))}</option>
            <option value="arb">${esc(tr('networkArb'))}</option>
            <option value="btc">${esc(tr('networkBtc'))}</option>
          </select>
        </div>
        <div style="margin-top:12px">
          <label class="ap-dep-label">${esc(tr('amountSent'))}</label>
          <input class="ap-dep-select" data-v-amount type="number" min="0" step="0.01" value="${esc(state.amountUsd || '')}" placeholder="100.00" />
        </div>
        <div style="margin-top:12px">
          <label class="ap-dep-label">${esc(tr('txHash'))}</label>
          <input class="ap-dep-select" data-v-tx placeholder="${esc(L(lang, '64-character TRON TX hash or 0x…', 'Hash TX TRON de 64 caracteres ou 0x…'))}" autocomplete="off" spellcheck="false" style="font-family:ui-monospace,Menlo,monospace;font-size:11.5px" />
        </div>
        <button type="button" class="ap-dep-purple ap-fund-btn" data-v-submit>${esc(tr('submitVerification'))}</button>
        <div data-v-status style="margin-top:12px"></div>
      </div>
    </div>`;
    const ddHost = host.querySelector('[data-verify-dd]');
    const dd = createProviderDropdown(ddHost, {
      providers: allProviders.slice(), value: selectedId, label: tr('providerUsed'), placeholder: tr('providerUsed'),
      searchPlaceholder: tr('searchProvider'), t: (k) => tr(k), allowOther: true,
      onChange: (id) => { selectedId = id; }
    });
    if (usedProvider && usedProvider.id === 'other') dd.setValue('other');
    const statusBox = host.querySelector('[data-v-status]');
    const paintStatus = (kind, title, message, extra = '') => {
      const c = kind === 'ok' ? ['#ecfdf5', '#a7f3d0', '#065f46'] : kind === 'err' ? ['#fef2f2', '#fecaca', '#991b1b'] : ['#fffbeb', '#fde68a', '#92400e'];
      statusBox.innerHTML = `<div style="border:1px solid ${c[1]};background:${c[0]};color:${c[2]};border-radius:12px;padding:12px;font-size:12px;line-height:1.55"><div style="font-weight:800;margin-bottom:3px">${esc(title)}</div><div>${esc(message)}</div>${extra || ''}</div>`;
    };
    const txLink = (txHash) => {
      if (!txHash) return '';
      const net = (host.querySelector('[data-v-network]') || {}).value || 'trc20';
      const url = net === 'arb' ? `https://arbiscan.io/tx/${encodeURIComponent(txHash)}` : net === 'btc' ? `https://mempool.space/tx/${encodeURIComponent(txHash)}` : `https://tronscan.org/#/transaction/${encodeURIComponent(txHash.replace(/^0x/i, ''))}`;
      return `<div style="margin-top:6px"><a href="${url}" target="_blank" rel="noopener" style="text-decoration:underline;word-break:break-all">${esc(txHash)} ↗</a></div>`;
    };
    const poll = (txHash) => {
      stopPoll();
      pollTimer = setInterval(async () => {
        try {
          const net = (host.querySelector('[data-v-network]') || {}).value || 'trc20';
          const r = await api(`/api/deposit-status?txHash=${encodeURIComponent(txHash)}&network=${encodeURIComponent(net)}`);
          if (r && r.status === 'COMPLETED') { stopPoll(); paintStatus('ok', tr('verifiedTitle'), r.message || tr('verifiedTitle'), txLink(txHash)); }
          else if (r && (r.status === 'FAILED' || r.status === 'REJECTED')) { stopPoll(); paintStatus('err', tr('failedTitle'), r.message || tr('failedTitle'), txLink(txHash)); }
          else if (r && r.message) paintStatus('pending', tr('pendingTitle'), r.message, txLink(txHash));
        } catch (_) {}
      }, 10000);
    };
    const submit = async () => {
      const amount = Number(host.querySelector('[data-v-amount]').value);
      const txHash = String(host.querySelector('[data-v-tx]').value || '').trim();
      const netEl = host.querySelector('[data-v-network]');
      const network = netEl.value === 'arb' ? 'bsc' : (netEl.value === 'btc' ? 'btc' : 'trc20');
      if (!(amount > 0)) return toast(tr('amountSent') + ' > 0', 'err');
      if (netEl.value === 'trc20' && !/^[0-9a-fA-F]{64}$/.test(txHash.replace(/^0x/i, ''))) return toast(L(lang, 'Invalid TRON transaction hash (64 hex characters).', 'Hash de transação TRON inválido (64 caracteres hexadecimais).'), 'err');
      if (netEl.value === 'arb' && !/^0x[0-9a-fA-F]{64}$/.test(txHash)) return toast(L(lang, 'Invalid Arbitrum transaction hash (0x + 64 hex).', 'Hash de transação Arbitrum inválido (0x + 64 hex).'), 'err');
      if (netEl.value === 'btc' && !/^[0-9a-fA-F]{64}$/.test(txHash)) return toast(L(lang, 'Invalid Bitcoin transaction hash (64 hex characters).', 'Hash de transação Bitcoin inválido (64 caracteres hexadecimais).'), 'err');
      const provObj = allProviders.find((p) => p.id === selectedId);
      const providerName = selectedId === 'other' ? L(lang, 'Other', 'Outro') : (provObj ? provObj.name : selectedId);
      lastTx = txHash;
      const btn = host.querySelector('[data-v-submit]');
      btn.disabled = true; btn.textContent = '…';
      paintStatus('pending', tr('pendingTitle'), tr('pendingMsg'), txLink(txHash));
      try {
        const r = await api('/api/verify-manual-deposit', { method: 'POST', body: JSON.stringify({ provider: providerName, amount, txHash, network }) });
        if (r && r.status === 'COMPLETED') { stopPoll(); paintStatus('ok', tr('verifiedTitle'), L(lang, r.message || 'Deposit verified and credited.', 'Depósito verificado e creditado.'), txLink(txHash)); }
        else if (r && r.status === 'FAILED') { stopPoll(); paintStatus('err', tr('failedTitle'), L(lang, r.message || 'Verification failed.', 'Falha na verificação.'), txLink(txHash)); }
        else {
          paintStatus('pending', tr('pendingTitle'), (r && r.message) || tr('pendingMsg'), txLink(txHash) + `<div style="margin-top:8px"><button type="button" class="ap-ib-btn" data-v-retry>${esc(tr('retry'))}</button></div>`);
          const retry = statusBox.querySelector('[data-v-retry]'); if (retry) retry.onclick = () => submit();
          poll(txHash);
        }
      } catch (err) {
        const stCode = Number(err && err.status);
        if (stCode >= 400 && stCode < 500) paintStatus('err', tr('failedTitle'), (err && err.message) || tr('failedTitle'), txLink(txHash));
        else paintStatus('pending', tr('pendingTitle'), (err && err.message) || tr('pendingMsg'), txLink(txHash));
      } finally { btn.disabled = false; btn.textContent = tr('submitVerification'); }
    };
    host.querySelector('[data-v-submit]').onclick = submit;
    host.querySelector('[data-verify-back]').onclick = () => { stopPoll(); renderStep1(); };
  }

  if (state._resumeStep === 2 && Number(state.amountUsd) > 0) {
    try { sessionStorage.removeItem('ap_deposit_returning_v1'); } catch (_) {}
    renderStep2();
  } else {
    renderStep1();
  }
}
