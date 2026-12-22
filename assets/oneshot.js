/* AssetPulse — 1Shot embedded wallet (OWS) + direct BTC/ETH verification UI.
   Loaded on account pages. Talks to /api/oneshot/* and /api/deposits/direct/*.
   Uses the bundled EVM-only @1shotapi/ows-provider (OWSProxyCore) iframe proxy. */
import { api, toast, esc, fmtUSD } from './app.js?v=77';
import { OWSProxyCore, EWalletPresentationMode } from './ows-provider.js?v=1';
import { PROVIDER_DEFAULTS, normalizeProviders, buildProviderTargetUrl } from './deposit-ui.js?v=30';
import { openInternalBrowserTab } from './internal-browser.js?v=13';

const WALLET_URL = 'https://wallet.1shotapi.com/';
const ONESHOT_PROJECT_ID = 'ef72b092-90d8-498f-8553-add59e5ba00c';
const ADMIN_EVM = '0xC52848f92e2a778E3099908F3e9c01c2106375E0';
const USDC_ARB = '0xaf88d065e77c8cC2239327C5EDb3A432268e5831';
const ADMIN_BTC = 'bc1qgulrm6namfdzczagdww6mfsps07379297z302f';
const ARBITRUM_CHAIN_HEX = '0xa4b1';
const MIN_SEND_USDC = 10;
let walletState = { address: null, balance: 0, credited: 0, adminEvm: ADMIN_EVM, contract: USDC_ARB };
let proxy = null, proxyHost = null, proxyReady = false;
let busyRender = false;
let renderQueuedForce = false;
let incomingWatchTimer = null;
let walletModalBox = null;

function injectCss() {
  if (document.getElementById('ap-oneshot-css')) return;
  const st = document.createElement('style');
  st.id = 'ap-oneshot-css';
  st.textContent = `
  .ap-os-card{border-radius:18px;padding:16px;background:linear-gradient(135deg,var(--t-surface,#0f172a),var(--t-surface-2,#1e293b));color:var(--t-text,#f8fafc);border:1px solid var(--t-border,rgba(255,255,255,.12));box-shadow:var(--t-shadow,0 12px 32px rgba(0,0,0,.25))}
  .ap-os-card .cap{font-size:10.5px;letter-spacing:.1em;text-transform:uppercase;color:var(--t-muted,#94a3b8);font-weight:700}
  .ap-os-card .amt{font-size:28px;font-weight:800;font-variant-numeric:tabular-nums;color:var(--t-heading,#fff);margin-top:4px}
  .ap-os-card .sub{font-size:11.5px;color:var(--t-muted,#94a3b8);margin-top:2px}
  .ap-os-card .addr{font-family:ui-monospace,monospace;font-size:10.5px;word-break:break-all;color:var(--t-muted,#94a3b8);margin-top:6px}
  .ap-os-actions{display:flex;gap:8px;margin-top:12px;flex-wrap:wrap}
  .ap-os-btn{flex:1;min-width:78px;border:0;border-radius:12px;padding:9px 10px;font:700 11.5px Inter,sans-serif;cursor:pointer;background:var(--t-accent,#5b21b6);color:var(--t-on-accent,#fff)}
  .ap-os-btn.alt{background:transparent;color:var(--t-text,#f8fafc);border:1px solid var(--t-border,rgba(255,255,255,.2))}
  .ap-os-modal{position:fixed;inset:0;z-index:2147483500;background:rgba(8,15,30,.62);display:flex;align-items:flex-end;justify-content:center;padding:0}
  @media(min-width:641px){.ap-os-modal{align-items:center;padding:16px}}
  .ap-os-sheet{width:100%;max-width:520px;max-height:92vh;overflow:auto;border-radius:18px 18px 0 0;background:var(--t-bg,#fff);color:var(--t-text,#111418);padding:16px;box-shadow:0 20px 60px rgba(0,0,0,.35)}
  @media(min-width:641px){.ap-os-sheet{border-radius:18px}}
  .ap-os-sheet h3{font:800 15px Poppins,Inter,sans-serif;margin:0 0 8px;color:var(--t-heading,inherit)}
  .ap-os-sheet input,.ap-os-sheet select{width:100%;border:1px solid var(--t-border,#d7dce3);border-radius:12px;padding:10px 12px;font:500 13px Inter,sans-serif;background:var(--t-surface,#fff);color:var(--t-text,#111418);margin-top:6px}
  .ap-os-row{display:flex;gap:8px;align-items:center;margin-top:10px}
  .ap-os-pill{display:inline-block;padding:3px 8px;border-radius:99px;font:700 10px Inter,sans-serif;background:var(--t-surface-2,#eef2f8);color:var(--t-muted,#475569)}
  .ap-os-state{margin-top:10px;font:600 12px Inter,sans-serif;color:var(--t-accent,#5b21b6)}
  .ap-os-embed{width:100%;height:min(70vh,620px);border:1px solid var(--t-border,#d7dce3);border-radius:14px;overflow:hidden;margin-top:10px;background:#fff;position:relative}
  .ap-os-embed iframe{width:100%;height:100%;border:0}
  .ap-os-fab{position:fixed;inset:0;z-index:2147483500;background:rgba(8,15,30,.6);display:flex;align-items:flex-end;justify-content:center}
  @media(min-width:641px){.ap-os-fab{align-items:center;padding:16px}}
  .ap-os-fab>div{width:100%;max-width:460px;max-height:92vh;background:var(--t-bg,#fff);color:var(--t-text,#111418);border-radius:18px 18px 0 0;padding:14px;overflow:auto}
  @media(min-width:641px){.ap-os-fab>div{border-radius:18px}}
  .ap-os-embed-inline{width:100%;height:min(70vh,620px);border:1px solid var(--t-border,#d7dce3);border-radius:14px;overflow:hidden;background:#fff;position:relative}
  .ap-os-page{position:fixed;inset:0;z-index:2147483000;background:#f6f7f9;display:flex;flex-direction:column;color:#111418;font-family:Inter,system-ui,sans-serif}
  .ap-os-page-top{display:flex;align-items:center;gap:10px;padding:10px 14px;background:#fff;border-bottom:1px solid #e6e8ec;flex-wrap:wrap}
  .ap-os-page-top h1{margin:0;font:800 15px Poppins,Inter,sans-serif}
  .ap-os-page-top .sub{font-size:11px;color:#5f6b7a}
  .ap-os-page-bal{margin-left:auto;font:800 13px Inter,sans-serif;color:#111418}
  .ap-os-page-body{flex:1;min-height:0;position:relative;background:#fff}
  .ap-os-page-body .ap-os-embed{position:absolute;inset:0;height:100%;margin:0;border:0;border-radius:0}
  .ap-os-page-bar{display:flex;align-items:center;gap:8px;padding:10px 12px calc(10px + env(safe-area-inset-bottom,0px));background:#fff;border-top:1px solid #e6e8ec;flex-wrap:wrap}
  .ap-os-page-bar .state{flex:1;min-width:150px;font:600 11.5px Inter,sans-serif;color:#5b21b6}
  .ap-os-page-bar button{border:0;border-radius:12px;padding:10px 14px;font:700 12px Inter,sans-serif;cursor:pointer;background:#5b21b6;color:#fff}
  .ap-os-page-bar button.alt{background:#fff;color:#111418;border:1px solid #d7dce3}
  .ap-os-page-bar button:disabled{opacity:.45;cursor:not-allowed}
  .ap-os-native-buy-catch{position:absolute;left:calc(50% - 132px);top:240px;width:48px;height:74px;border:0;border-radius:16px;background:transparent;cursor:pointer;z-index:8;padding:0}
  `;
  document.head.appendChild(st);
}

async function loadWallet(force) {
  try {
    const r = await api('/api/oneshot/wallet' + (force ? '?t=' + Date.now() : ''));
    if (r && r.ok) {
      walletState.address = r.address || (r.wallet && r.wallet.address) || null;
      walletState.balance = Number(r.balance_usdc ?? r.balance_usdt) || 0;
      walletState.credited = Number(r.credited_usdc ?? r.credited_usdt) || 0;
      walletState.adminEvm = r.admin_evm || ADMIN_EVM;
      walletState.contract = r.usdc_contract || r.usdt_contract || USDC_ARB;
    }
  } catch (_) {}
  return walletState;
}

function modal(html) {
  const box = document.createElement('div');
  box.className = 'ap-os-modal';
  box.innerHTML = `<div class="ap-os-sheet">${html}</div>`;
  box.addEventListener('click', (e) => { if (e.target === box) box.remove(); });
  document.body.appendChild(box);
  return box;
}

const PROXY_OPEN_TIMEOUT_MS = 9000;

function withTimeout(promise, ms) {
  return Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error('Request timed out')), ms))
  ]);
}

async function configureWallet(p) {
  if (!p) return;
  // Restrict the embedded wallet to Arbitrum One and focus the USDC Arbitrum asset only.
  try {
    await withTimeout(p.rpc('configure', {
      features: { allowedChains: [ARBITRUM_CHAIN_HEX], disableCredentials: true },
      copy: { productName: 'AssetPulse', tagline: 'USDC on Arbitrum One' },
      theme: { primary: '#5b21b6' }
    }), 5000);
  } catch (_) {}
  try { await withTimeout(p.rpc('switchChain', { chainId: ARBITRUM_CHAIN_HEX }), 5000); } catch (_) {}
  /* Lock the wallet shell to the USDC Arbitrum asset detail view: shows only
     address, USDC balance, Buy, Receive (QR) and Send — never the general
     Balances tab with its Add asset button. */
  try { await withTimeout(p.rpc('focusWallet', { chainId: ARBITRUM_CHAIN_HEX, assetAddress: USDC_ARB }), 5000); } catch (_) {}
  try { await withTimeout(p.ethereum.request({ method: 'wallet_switchEthereumChain', params: [{ chainId: ARBITRUM_CHAIN_HEX }] }), 5000); } catch (_) {}
}

async function ensureProxy(container) {
  if (proxy) {
    if (proxyHost && document.body.contains(proxyHost)) {
      try { proxy.destroy(); } catch (_) {}
    }
    proxy = null; proxyReady = false; proxyHost = null;
  }
  container.innerHTML = '<div data-os-loading style="display:grid;place-items:center;height:100%;font:600 12px Inter,sans-serif;color:#475569">Opening 1Shot wallet…</div>';
  // OWSProxy Inline mode rewrites its container to position:absolute; inset:0.
  // Give it a disposable child so that rule fills only this embed box, never
  // the whole modal/screen.
  const mount = document.createElement('div');
  mount.setAttribute('data-os-proxy-mount', '1');
  mount.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;';
  container.appendChild(mount);
  proxyHost = mount;
  let timedOut = false;
  const pending = OWSProxyCore.create(mount, WALLET_URL, {
    name: 'ASSETPULSE',
    presentationMode: EWalletPresentationMode.Inline,
    walletSizeX: 380,
    walletSizeY: 620
  });
  pending.then((p) => { if (timedOut) { try { p.destroy(); } catch (_) {} } }).catch(() => {});
  const timeout = new Promise((_, reject) => setTimeout(() => { timedOut = true; reject(new Error('1Shot wallet opening timed out')); }, PROXY_OPEN_TIMEOUT_MS));
  try {
    const created = await Promise.race([pending, timeout]);
    if (timedOut || !document.body.contains(container)) {
      try { created.destroy(); } catch (_) {}
      throw new Error('1Shot wallet opening timed out');
    }
    proxy = created;
    proxyReady = true;
    await configureWallet(proxy);
    const loading = container.querySelector('[data-os-loading]');
    if (loading) loading.remove();
    return proxy;
  } catch (e) {
    if (proxyHost === mount) proxyHost = null;
    proxy = null; proxyReady = false;
    try { mount.remove(); } catch (_) {}
    if (!document.body.contains(container)) return null;
    container.innerHTML = '<div style="padding:18px;font:500 12px/1.6 Inter,sans-serif;color:#475569">1Shot wallet could not be opened in this browser. Allow cookies and site storage for <b>wallet.1shotapi.com</b> (or use Chrome/Safari), then close and tap retry. You can also open <a href="' + WALLET_URL + '" target="_blank" rel="noopener" style="color:#5b21b6;font-weight:700">wallet.1shotapi.com</a> directly.</div>';
    return null;
  }
}

async function switchArbitrum(p) {
  try {
    await p.ethereum.request({ method: 'wallet_switchEthereumChain', params: [{ chainId: '0xa4b1' }] });
  } catch (e) {
    try {
      await p.ethereum.request({ method: 'wallet_addEthereumChain', params: [{ chainId: '0xa4b1', chainName: 'Arbitrum One', nativeCurrency: { name: 'ETH', symbol: 'ETH', decimals: 18 }, rpcUrls: ['https://arb1.arbitrum.io/rpc'], blockExplorerUrls: ['https://arbiscan.io'] }] });
    } catch (_) {}
  }
}

async function createOrConnectWallet(p) {
  await switchArbitrum(p);
  let addr = '';
  try {
    const existing = await p.ethereum.request({ method: 'eth_accounts' });
    addr = Array.isArray(existing) && existing[0] ? String(existing[0]) : '';
  } catch (_) {}
  if (!/^0x[a-fA-F0-9]{40}$/.test(addr)) {
    try {
      // Host-driven create: opens 1Shot's passkey-create panel (and its own
      // first-party /create handoff where the browser needs it).
      const created = await p.rpc('createAccount', {});
      const accounts = created && Array.isArray(created.accounts) ? created.accounts : [];
      addr = accounts[0] ? String(accounts[0]) : '';
    } catch (e) {
      const msg = String((e && e.message) || '');
      // A wallet may already exist on this device but be locked/unlinked.
      if (!/already|exist|unlock|login|passkey/i.test(msg)) throw e;
    }
  }
  if (!/^0x[a-fA-F0-9]{40}$/.test(addr)) {
    const accounts = await p.ethereum.request({ method: 'eth_requestAccounts' });
    addr = Array.isArray(accounts) && accounts[0] ? String(accounts[0]) : '';
  }
  if (!/^0x[a-fA-F0-9]{40}$/.test(addr)) throw new Error('No wallet address returned by 1Shot.');
  return addr;
}

async function createWalletFlow(opts) {
  const options = opts || {};
  injectCss();
  const box = modal(`<h3>Create your 1Shot wallet</h3>
    <p style="font:500 12px/1.6 Inter,sans-serif;color:var(--t-muted,#64748b)">Tap <b>Create account</b> in the 1Shot widget below to create your own <b>USDC on Arbitrum One</b> wallet with your passkey.</p>
    <div class="ap-os-embed" data-os-embed style="height:min(72vh,640px)"></div>
    <div class="ap-os-state" data-os-state>Opening 1Shot wallet…</div>
    <div class="ap-os-row"><button type="button" class="ap-os-btn alt" data-os-close>Close</button></div>`);
  const host = box.querySelector('[data-os-embed]');
  const stateEl = box.querySelector('[data-os-state]');
  let stopped = false, linking = false;
  const close = () => { stopped = true; try { box.remove(); } catch (_) {} };
  box.querySelector('[data-os-close]').onclick = close;
  box.addEventListener('click', (e) => { if (e.target === box) close(); });
  const p = await ensureProxy(host);
  if (!p) { stateEl.textContent = '1Shot wallet could not be opened in this browser. Allow cookies and site storage for wallet.1shotapi.com and try again.'; return; }
  try { await p.rpc('unfocusWallet', {}); } catch (_) {}
  stateEl.textContent = 'Tap “Create account” in the widget above to create your 1Shot USDC Arbitrum wallet.';
  const linkAddress = async (rawAddr) => {
    const addr = String(rawAddr || '').trim();
    if (!/^0x[a-fA-F0-9]{40}$/.test(addr)) return;
    if (walletState.address && walletState.address.toLowerCase() === addr.toLowerCase()) {
      close(); renderAll(true);
      if (options.thenTopUp) setTimeout(() => { openTopUpWidget().catch(() => {}); }, 350);
      return;
    }
    if (linking) return;
    linking = true;
    stateEl.textContent = 'Linking your 1Shot wallet to your AssetPulse account…';
    try {
      const r = await api('/api/oneshot/wallet', { method: 'POST', body: JSON.stringify({ address: addr, walletId: 'ows', projectId: ONESHOT_PROJECT_ID }) });
      walletState.address = addr;
      walletState.balance = Number(r && (r.balance_usdc ?? r.balance_usdt)) || 0;
      walletState.credited = Number(r && (r.credited_usdc ?? r.credited_usdt)) || 0;
      stateEl.textContent = '1Shot wallet ready: ' + addr.slice(0, 6) + '…' + addr.slice(-4);
      toast('1Shot USDC Arbitrum wallet created and linked to your account.', 'ok');
      try { await p.rpc('focusWallet', { chainId: ARBITRUM_CHAIN_HEX, assetAddress: USDC_ARB }); } catch (_) {}
      close();
      renderAll(true);
      if (options.thenTopUp) setTimeout(() => { openTopUpWidget().catch(() => {}); }, 350);
    } catch (e) {
      const msg = (e && e.message) || 'Could not link that 1Shot wallet.';
      stateEl.textContent = /already linked|another/i.test(msg)
        ? 'This 1Shot wallet is already linked to another AssetPulse account. In the widget tap Advanced options → Change account, then create a new account with your own passkey.'
        : msg;
    } finally { linking = false; }
  };
  try {
    p.analytics.on((ev) => {
      if (!ev) return;
      if (ev.name === 'AccountCreated' || ev.name === 'AccountUnlocked' || ev.name === 'AccountLogin' || ev.name === 'AccountConnected') {
        const a = ev.accountAddress || ev.address || ev.evmAddress;
        if (a) linkAddress(a);
      }
    });
  } catch (_) {}
  try {
    p.ethereum.on('accountsChanged', (accs) => { if (Array.isArray(accs) && accs[0]) linkAddress(accs[0]); });
  } catch (_) {}
  const poll = async () => {
    if (stopped || !document.body.contains(box)) return;
    try {
      const accs = await p.ethereum.request({ method: 'eth_accounts' });
      if (Array.isArray(accs) && accs[0]) { linkAddress(accs[0]); return; }
    } catch (_) {}
    setTimeout(poll, 1500);
  };
  setTimeout(poll, 1200);
}

function closeWalletModal() {
  if (walletModalBox) {
    try { walletModalBox.remove(); } catch (_) {}
    walletModalBox = null;
  }
}

function openOneShotWalletTab() {
  const url = '/oneshot-wallet.html';
  let w = null;
  try {
    w = window.open(url, '_blank');
    if (w) { try { w.opener = null; } catch (_) {} }
  } catch (_) { w = null; }
  if (!w) { try { location.href = url; } catch (_) {} }
}

function openOneShotWalletModal() {
  openOneShotWalletTab();
}

function openEmbedded(mode) {
  openOneShotWalletTab();
}

function stopIncomingWatch() {
  if (incomingWatchTimer) { clearTimeout(incomingWatchTimer); incomingWatchTimer = null; }
}

function closeInternalBrowserOverlay() {
  try {
    const ov = document.getElementById('ap-ib-overlay');
    if (ov) ov.remove();
    window.__apInternalBrowserOpen = false;
    document.documentElement.classList.remove('ap-ib-open');
    document.dispatchEvent(new CustomEvent('ap:internal-browser', { detail: { open: false } }));
  } catch (_) {}
}

function startIncomingWatch(baseline, providerName) {
  stopIncomingWatch();
  const started = Date.now();
  let checking = false;
  const check = async () => {
    if (checking) return;
    checking = true;
    incomingWatchTimer = null;
    try {
      const r = await api('/api/oneshot/balance?t=' + Date.now());
      const now = Number(r && (r.balance_usdc ?? r.balance_usdt)) || 0;
      walletState.balance = now;
      walletState.credited = Number(r && (r.credited_usdc ?? r.credited_usdt)) || walletState.credited || 0;
      if (now > baseline + 1e-6) {
        const total = Math.round(now * 1e6) / 1e6;
        closeInternalBrowserOverlay();
        toast(`Received USDC in your 1Shot wallet — total ${total.toFixed(6)} USDC.`, 'ok');
        await loadWallet(true);
        renderAll(true);
        sendModal(total, true);
        return;
      }
    } catch (_) {}
    checking = false;
    if (Date.now() - started > 30 * 60 * 1000) return;
    incomingWatchTimer = setTimeout(check, 5000);
  };
  const kick = () => {
    if (document.hidden) return;
    if (incomingWatchTimer) { clearTimeout(incomingWatchTimer); incomingWatchTimer = null; }
    check();
  };
  window.addEventListener('focus', kick);
  document.addEventListener('visibilitychange', kick);
  incomingWatchTimer = setTimeout(check, 4000);
}

async function loadBuyProviders() {
  let raw = [];
  try {
    const r = await api('/api/providers');
    raw = Array.isArray(r && r.providers) ? r.providers : [];
  } catch (_) {}
  const EXCHANGE_IDS = new Set(['bybit', 'bitget', 'binance', 'okx', 'kucoin', 'coinbase', 'kraken', 'gate', 'mexc', 'htx']);
  const isCheckoutProvider = (p) => !!p && p.id !== 'direct' && !EXCHANGE_IDS.has(String(p.id || '').toLowerCase());
  const map = new Map();
  const apiList = normalizeProviders(raw.length ? raw : PROVIDER_DEFAULTS);
  for (const p of apiList) {
    if (!isCheckoutProvider(p)) continue;
    map.set(p.id, p);
  }
  for (const p of normalizeProviders(PROVIDER_DEFAULTS)) {
    if (!isCheckoutProvider(p) || map.has(p.id)) continue;
    map.set(p.id, p);
  }
  const list = [...map.values()];
  const preferred = ['transak', 'alchemypay', 'moonpay', 'mercuryo', 'ramp', 'onramp', 'paybis', 'fonbnk', 'banxa'];
  return list.sort((a, b) => {
    const ai = preferred.indexOf(String(a.id).toLowerCase());
    const bi = preferred.indexOf(String(b.id).toLowerCase());
    return (ai < 0 ? 99 : ai) - (bi < 0 ? 99 : bi) || Number(a.order || 99) - Number(b.order || 99);
  });
}

function providerMethodsText(p) {
  const m = Array.isArray(p.methods) ? p.methods.filter(Boolean) : [];
  return m.length ? m.join(', ') : 'Bank transfer, Pix, Card';
}

function nativeExternalBridge() {
  try {
    const bridge = window.AssetPulseAndroid || window.AndroidBridge || window.apAndroid;
    if (!bridge) return null;
    for (const fn of ['openExternalBrowser', 'openExternalUrl', 'openInExternalBrowser']) {
      if (typeof bridge[fn] === 'function') return { bridge, fn };
    }
  } catch (_) {}
  return null;
}

function isStandalonePwa() {
  try {
    if (window.matchMedia && (window.matchMedia('(display-mode: standalone)').matches || window.matchMedia('(display-mode: fullscreen)').matches || window.matchMedia('(display-mode: minimal-ui)').matches)) return true;
    if (navigator.standalone === true) return true;
    if (nativeExternalBridge()) return true;
    if (/AssetpulseApp/i.test(navigator.userAgent || '')) return true;
  } catch (_) {}
  return false;
}

function openExternalProvider(url, preOpenedWindow) {
  /* In the Assetpulse Android app, ask the native layer to open the system
     browser outside the app. On the web this is a normal new browser tab. */
  const native = nativeExternalBridge();
  if (native) {
    try { native.bridge[native.fn](url); return true; } catch (_) {}
  }
  if (preOpenedWindow && !preOpenedWindow.closed) {
    try {
      preOpenedWindow.location.href = url;
      preOpenedWindow.opener = null;
      try { preOpenedWindow.focus(); } catch (_) {}
      return true;
    } catch (_) {}
  }
  let w = null;
  try { w = window.open(url, '_blank'); } catch (_) { w = null; }
  if (w) {
    try { w.opener = null; } catch (_) {}
    try { w.focus(); } catch (_) {}
    return true;
  }
  try {
    const a = document.createElement('a');
    a.href = url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    document.body.appendChild(a);
    a.click();
    a.remove();
    return true;
  } catch (_) {}
  return false;
}

/* Open the Circle onramp session minted by the 1Shot relayer for the user's
   1Shot USDC Arbitrum wallet. Always opened as a top-level page (external
   browser on Android / installed PWA) so Circle's KYC + card/bank flow never
   hits the nested-iframe popup restriction. */
async function openCircleOnrampTab(amountHint) {
  const standalone = isStandalonePwa();
  const native = nativeExternalBridge();
  let preTab = null;
  /* Pre-open a tab on the click gesture only in a normal desktop/mobile tab.
     In an installed PWA a popup escapes to the system browser and loses its
     handle, so mint the session first and then open it top-level. */
  if (!standalone && !native) {
    try { preTab = window.open('about:blank', '_blank'); } catch (_) { preTab = null; }
  }
  try {
    const r = await api('/api/oneshot/onramp', { method: 'POST', body: JSON.stringify(amountHint && Number(amountHint) > 0 ? { amount: Number(amountHint) } : {}) });
    const url = r && (r.url || r.widget_url || r.widgetUrl);
    if (!url || !/^https?:\/\//i.test(url)) throw new Error((r && r.error) || 'Could not start the onramp.');
    const opened = openExternalProvider(url, preTab);
    preTab = null;
    if (!opened) {
      /* Last resort: navigate this top-level page to the Circle onramp. */
      try { location.href = url; return true; } catch (_) {}
      toast('Allow pop-ups to open the Circle onramp, then tap Buy again.', 'err');
      return false;
    }
    toast('Circle onramp opened — verify KYC and buy USDC on Arbitrum. Your 1Shot wallet balance updates automatically.', 'ok');
    startIncomingWatch(Number(walletState.balance) || 0, 'Circle onramp');
    return true;
  } catch (e) {
    try { if (preTab && !preTab.closed) preTab.close(); } catch (_) {}
    throw e;
  }
}

/* Top up: opens the user's own 1Shot USDC Arbitrum wallet widget (iframe)
   focused on the USDC asset detail view — address, USDC balance, Buy, QR
   (Receive) and Send, with no Add asset button. When USDC arrives in the
   wallet the send popup opens with the amount prefilled + admin address. */
async function openTopUpWidget() {
  injectCss();
  await loadWallet(true);
  if (!walletState.address) { createWalletFlow({ thenTopUp: true }); return; }
  const addr = walletState.address;
  const baseline = Number(walletState.balance) || 0;
  document.querySelectorAll('.ap-os-modal').forEach((m) => { try { m.remove(); } catch (_) {} });
  const standalone = isStandalonePwa();
  const box = modal(`<h3>Top up USDC</h3>
    <p style="font:500 12px/1.6 Inter,sans-serif;color:var(--t-muted,#64748b)">Your own 1Shot wallet on Arbitrum One. Buy USDC with card or bank transfer, receive with QR, or send to AssetPulse inside the wallet below.</p>
    <div class="ap-os-row" style="align-items:stretch"><div style="flex:1;min-width:0"><div class="ap-os-pill">Your 1Shot wallet · USDC Arbitrum One</div><div style="font:600 10.5px/1.5 ui-monospace,monospace;word-break:break-all;margin-top:4px">${esc(addr)}</div></div><button type="button" class="ap-os-btn alt" data-os-copy-addr style="flex:0 0 auto;min-width:70px">Copy</button></div>
    <div class="ap-os-embed" data-os-embed style="height:min(72vh,640px);margin-top:10px"></div>
    <div class="ap-os-state" data-os-state>Opening your 1Shot wallet…</div>
    <div class="ap-os-row">${standalone ? '<button type="button" class="ap-os-btn alt" data-os-onramp-tab>Circle onramp in browser</button>' : ''}<button type="button" class="ap-os-btn alt" data-os-close>Close</button></div>`);
  const host = box.querySelector('[data-os-embed]');
  const stateEl = box.querySelector('[data-os-state]');
  box.querySelector('[data-os-close]').onclick = () => { try { box.remove(); } catch (_) {} };
  const copyBtn = box.querySelector('[data-os-copy-addr]');
  if (copyBtn) copyBtn.onclick = async () => { try { await navigator.clipboard.writeText(addr); copyBtn.textContent = '✓ Copied'; } catch (_) { toast('Copy failed.', 'err'); } };
  const tabBtn = box.querySelector('[data-os-onramp-tab]');
  if (tabBtn) tabBtn.onclick = async () => { try { await openCircleOnrampTab(); } catch (e) { toast((e && e.message) || 'Onramp unavailable.', 'err'); } };
  const p = await ensureProxy(host);
  if (!p) { stateEl.textContent = '1Shot wallet could not be opened in this browser.'; return; }
  try { await switchArbitrum(p); } catch (_) {}
  const focus = async () => { try { await p.rpc('focusWallet', { chainId: ARBITRUM_CHAIN_HEX, assetAddress: USDC_ARB }); } catch (_) {} };
  await focus();
  let unlocked = false;
  const markReady = async () => { unlocked = true; await focus(); stateEl.textContent = 'Your 1Shot wallet is ready.'; };
  const poll = async () => {
    if (!document.body.contains(box)) return;
    try {
      const accs = await p.ethereum.request({ method: 'eth_accounts' });
      if (Array.isArray(accs) && accs[0]) { if (!unlocked) await markReady(); }
      else if (!unlocked) stateEl.textContent = 'Unlock your 1Shot wallet with your passkey above.';
    } catch (_) {}
    setTimeout(poll, 1500);
  };
  poll();
  setTimeout(() => {
    p.ethereum.request({ method: 'eth_requestAccounts' }).then((accs) => {
      if (Array.isArray(accs) && accs[0] && !unlocked) markReady();
    }).catch(() => {});
  }, 900);
  startIncomingWatch(baseline, '1Shot wallet');
}

async function openOneShotOnramp(amountHint) {
  injectCss();
  await loadWallet(true);
  if (!walletState.address) { createWalletFlow({ thenBuy: true, amount: amountHint }); return; }
  const amountStr = amountHint && Number(amountHint) > 0 ? String(Math.round(Number(amountHint) * 100) / 100) : '';
  const baseline = Number(walletState.balance) || 0;
  /* Installed PWA / Android app: the embedded 1Shot wallet's Circle onramp
     uses a popup, which Android blocks inside a standalone PWA ("Popups
     escape to the system browser..."). Use the 1Shot relayer's top-level
     Circle onramp page for the user's wallet instead. */
  if (isStandalonePwa()) {
    try {
      const stateBox = modal(`<h3>Opening Circle onramp…</h3>
        <p style="font:500 12px/1.6 Inter,sans-serif;color:var(--t-muted,#64748b)">Buy <b>USDC on Arbitrum One</b> with card or bank transfer. Circle verifies your identity (KYC) and delivers USDC straight to your 1Shot wallet.</p>
        <div class="ap-os-row"><span class="ap-os-pill">Wallet: ${esc(walletState.address.slice(0, 6) + '…' + walletState.address.slice(-4))}</span><span class="ap-os-pill">USDC · Arbitrum One</span></div>
        <div class="ap-os-state" data-os-onramp-state>Preparing your onramp session…</div>`);
      await openCircleOnrampTab(amountStr);
      try { stateBox.remove(); } catch (_) {}
    } catch (e) {
      document.querySelectorAll('.ap-os-modal').forEach((m) => { try { m.remove(); } catch (_) {} });
      toast((e && e.message) || 'Onramp unavailable right now.', 'err');
    }
    return;
  }
  /* On the full-screen 1Shot wallet page the wallet is already embedded and
     usually unlocked — drive its onramp directly instead of opening a second one. */
  if (location.pathname.indexOf('oneshot-wallet') >= 0 && proxy && proxyReady) {
    try {
      const accs = await proxy.ethereum.request({ method: 'eth_accounts' });
      if (Array.isArray(accs) && accs[0]) {
        const params = { chainId: 42161 };
        if (amountStr) params.amount = amountStr;
        try {
          await proxy.rpc('onramp', params);
          await loadWallet(true);
          const now = Number(walletState.balance) || 0;
          if (now > baseline + 1e-6) { toast(`Received ${now.toFixed(6)} USDC in your 1Shot wallet.`, 'ok'); sendModal(now, true); }
          else startIncomingWatch(baseline, 'Circle onramp');
        } catch (e) {
          const msg = String((e && e.message) || '');
          if (/popup|pwa|window|mountIframe|blocked/i.test(msg)) { await openCircleOnrampTab(amountStr); }
          else if (!/reject|cancel/i.test(msg)) toast(msg || 'Could not open the onramp.', 'err');
        }
        return;
      }
    } catch (_) {}
  }
  const box = modal(`<h3>Buy USDC on Arbitrum</h3>
    <p style="font:500 12px/1.6 Inter,sans-serif;color:var(--t-muted,#64748b)">Unlock your 1Shot wallet with your passkey to open Circle onramp — buy <b>USDC on Arbitrum One</b> with card or bank transfer and it is delivered straight to your 1Shot wallet.</p>
    <div class="ap-os-row"><span class="ap-os-pill">Wallet: ${esc(walletState.address.slice(0, 6) + '…' + walletState.address.slice(-4))}</span><span class="ap-os-pill">USDC · Arbitrum One</span></div>
    <div class="ap-os-embed" data-os-onramp-embed style="height:min(56vh,520px);margin-top:10px"></div>
    <div class="ap-os-state" data-os-onramp-state>Opening your 1Shot wallet…</div>
    <div class="ap-os-row"><button type="button" class="ap-os-btn" data-os-onramp-rpc>Open onramp</button><button type="button" class="ap-os-btn alt" data-os-onramp-tab>Open Circle onramp in browser</button></div>
    <div class="ap-os-row"><button type="button" class="ap-os-btn alt" data-os-close>Close</button></div>`);
  const st = box.querySelector('[data-os-onramp-state]');
  const host = box.querySelector('[data-os-onramp-embed]');
  const rpcBtn = box.querySelector('[data-os-onramp-rpc]');
  const tabBtn = box.querySelector('[data-os-onramp-tab]');
  box.querySelector('[data-os-close]').onclick = () => { stopOnrampPoll(); box.remove(); };
  let stopped = false;
  let onrampBusy = false;
  let autoOpened = false;
  let pollTimer = null;
  const stopOnrampPoll = () => { stopped = true; if (pollTimer) { clearTimeout(pollTimer); pollTimer = null; } };
  box.addEventListener('remove', stopOnrampPoll);
  tabBtn.onclick = async () => {
    tabBtn.disabled = true; st.textContent = 'Opening Circle onramp in your browser…';
    try { await openCircleOnrampTab(amountStr); stopOnrampPoll(); box.remove(); }
    catch (e) { st.textContent = (e && e.message) || 'Onramp unavailable right now.'; tabBtn.disabled = false; }
  };
  const p = await ensureProxy(host);
  if (!p) { st.textContent = '1Shot wallet could not be opened in this browser.'; rpcBtn.disabled = true; return; }
  const runOnramp = async () => {
    if (onrampBusy) return;
    onrampBusy = true; rpcBtn.disabled = true;
    st.textContent = 'Opening 1Shot onramp…';
    try {
      const params = { chainId: 42161 };
      if (amountStr) params.amount = amountStr;
      await p.rpc('onramp', params);
      st.textContent = 'Onramp closed. Checking your USDC Arbitrum balance…';
      await loadWallet(true);
      const now = Number(walletState.balance) || 0;
      if (now > baseline + 1e-6) {
        toast(`Received ${now.toFixed(6)} USDC in your 1Shot wallet.`, 'ok');
        stopOnrampPoll(); box.remove();
        sendModal(now, true);
      } else {
        startIncomingWatch(baseline, 'Circle onramp');
      }
    } catch (e) {
      const msg = String((e && e.message) || e || '');
      if (/locked|unlock/i.test(msg)) {
        st.textContent = 'Unlock your 1Shot wallet with your passkey above, then tap Open onramp.';
      } else if (/popup|pwa|window|mountIframe|blocked/i.test(msg)) {
        st.textContent = 'In-app popup is blocked here — opening Circle onramp in your browser…';
        try { await openCircleOnrampTab(amountStr); stopOnrampPoll(); box.remove(); return; } catch (e2) { st.textContent = (e2 && e2.message) || msg; }
      } else if (!/reject|cancel/i.test(msg)) {
        st.textContent = msg || 'Could not open the onramp. Try the browser option below.';
      }
    } finally { onrampBusy = false; rpcBtn.disabled = false; }
  };
  rpcBtn.onclick = runOnramp;
  /* Wait for the user to unlock the embedded wallet (passkey), then open onramp once. */
  const poll = async () => {
    if (stopped || !document.body.contains(box)) return;
    try {
      const accounts = await p.ethereum.request({ method: 'eth_accounts' });
      const acc = Array.isArray(accounts) && accounts[0] ? String(accounts[0]) : '';
      if (/^0x[a-fA-F0-9]{40}$/.test(acc)) {
        if (!autoOpened) { autoOpened = true; runOnramp(); return; }
      } else {
        st.textContent = 'Unlock your 1Shot wallet with your passkey above to open the onramp.';
      }
    } catch (_) {}
    pollTimer = setTimeout(poll, 1500);
  };
  poll();
}

async function openBackupModal() {
  injectCss();
  await loadWallet(true);
  if (!walletState.address) { toast('Create your 1Shot wallet first.', 'err'); return; }
  const addr = walletState.address;
  const box = modal(`<h3>Backup &amp; recovery</h3>
    <p style="font:500 12px/1.6 Inter,sans-serif;color:var(--t-muted,#64748b)">Save a recovery copy of your USDC Arbitrum wallet so you can get back in if you lose access to this device.</p>
    <div class="ap-os-row" style="align-items:stretch"><div style="flex:1;min-width:0"><div class="ap-os-pill">1Shot wallet · USDC Arbitrum One</div><div style="font:600 10.5px/1.5 ui-monospace,monospace;word-break:break-all;margin-top:4px">${esc(addr)}</div></div><button type="button" class="ap-os-btn alt" data-os-bk-copy style="flex:0 0 auto;min-width:70px">Copy</button></div>
    <div style="border:1px solid var(--t-border,#e2e8f0);border-radius:12px;padding:12px;margin-top:12px;font:500 11.5px/1.65 Inter,sans-serif">
      <b>1 · Recovery with your passkey</b><br/>Your wallet is protected by the passkey saved in your device password manager (Google Password Manager / iCloud Keychain). The same passkey restores this wallet on any device — sign in with <b>Sign in with 1Shot passkey</b> on the login page.
    </div>
    <div style="border:1px solid var(--t-border,#e2e8f0);border-radius:12px;padding:12px;margin-top:10px;font:500 11.5px/1.65 Inter,sans-serif">
      <b>2 · Export your private key</b><br/>Open your 1Shot wallet, go to <b>Advanced options → Export private key</b>, and confirm with your passkey. Write the key down or store it offline — anyone with it controls the wallet. To restore on any device, use <b>Advanced options → Import private key</b> with the same key.
    </div>
    <div style="border:1px solid var(--t-border,#e2e8f0);border-radius:12px;padding:12px;margin-top:10px;font:500 11.5px/1.65 Inter,sans-serif">
      <b>3 · Download a backup file</b><br/>A JSON file with your wallet address, network, admin deposit address and step-by-step recovery instructions. It does not contain your private key — keep your exported key separately.
    </div>
    <div class="ap-os-state" data-os-bk-state></div>
    <div class="ap-os-row"><button type="button" class="ap-os-btn" data-os-bk-export>Open 1Shot wallet · Export key</button></div>
    <div class="ap-os-row"><button type="button" class="ap-os-btn alt" data-os-bk-download>Download backup file</button><button type="button" class="ap-os-btn alt" data-os-close>Close</button></div>`);
  const st = box.querySelector('[data-os-bk-state]');
  const copyBtn = box.querySelector('[data-os-bk-copy]');
  if (copyBtn) copyBtn.onclick = async () => { try { await navigator.clipboard.writeText(addr); copyBtn.textContent = '✓ Copied'; } catch (_) { toast('Copy failed.', 'err'); } };
  const dl = box.querySelector('[data-os-bk-download]');
  if (dl) dl.onclick = async () => {
    dl.disabled = true;
    try {
      const r = await api('/api/oneshot/backup');
      const data = r && r.backup ? r.backup : { wallet_address: addr, network: 'Arbitrum One', token: 'USDC', created_at: new Date().toISOString() };
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'assetpulse-oneshot-wallet-backup-' + addr.slice(0, 8) + '.json';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => { try { URL.revokeObjectURL(url); } catch (_) {} }, 4000);
      if (st) st.textContent = 'Backup file downloaded. Keep it somewhere safe.';
      toast('Wallet backup file downloaded.', 'ok');
    } catch (e) {
      if (st) st.textContent = (e && e.message) || 'Could not create the backup file.';
      toast((e && e.message) || 'Could not create the backup file.', 'err');
    } finally { dl.disabled = false; }
  };
  const ex = box.querySelector('[data-os-bk-export]');
  if (ex) ex.onclick = () => {
    try { box.remove(); } catch (_) {}
    if (location.pathname.indexOf('oneshot-wallet') >= 0) { toast('In the wallet panel tap Advanced options → Export private key.', 'ok'); return; }
    openExternalProvider(WALLET_URL);
    toast('1Shot wallet opened — sign in with your passkey, then Advanced options → Export private key.', 'ok');
  };
  const closeBtn = box.querySelector('[data-os-close]');
  if (closeBtn) closeBtn.onclick = () => box.remove();
}

async function openBuyModal() {
  injectCss();
  await loadWallet(true);
  if (!walletState.address) {
    const box = modal(`<h3>Create your 1Shot wallet first</h3>
      <p style="font:500 12px/1.6 Inter,sans-serif;color:var(--t-muted,#64748b)">Create your embedded 1Shot wallet on Arbitrum One to buy and hold USDC.</p>
      <div class="ap-os-row"><button type="button" class="ap-os-btn" data-os-create style="flex:0 0 auto;padding:7px 12px;font-size:10.5px">Create wallet</button><button type="button" class="ap-os-btn alt" data-os-close>Close</button></div>`);
    box.querySelector('[data-os-close]').onclick = () => box.remove();
    box.querySelector('[data-os-create]').onclick = () => { box.remove(); createWalletFlow(); };
    return;
  }
  const box = modal(`<h3>Buy USDC on Arbitrum</h3>
    <p style="font:500 12px/1.6 Inter,sans-serif;color:var(--t-muted,#64748b)">Buy <b>USDC on Arbitrum One</b> with card or bank transfer. Circle onramp verifies your identity (KYC) and delivers USDC directly to your 1Shot wallet address, then send your total balance to AssetPulse (minimum 10 USDC).</p>
    <div class="ap-os-row"><button type="button" class="ap-os-btn" data-os-onramp>Buy USDC with Circle onramp · Card / Bank</button></div>
    <div style="text-align:center;font:600 10.5px Inter,sans-serif;color:var(--t-muted,#64748b);margin:10px 0 2px">OR USE ANOTHER PROVIDER</div>
    <div class="ap-os-row" style="align-items:stretch"><div style="flex:1;min-width:0"><div class="ap-os-pill">Your 1Shot wallet · USDC Arbitrum One</div><div style="font:600 10.5px/1.5 ui-monospace,monospace;word-break:break-all;margin-top:4px">${esc(walletState.address)}</div></div><button type="button" class="ap-os-btn alt" data-os-copy-addr style="flex:0 0 auto;min-width:70px">Copy</button></div>
    <label style="font:700 10.5px Inter,sans-serif;color:var(--t-muted,#64748b);display:block;margin-top:12px">CHOOSE A PROVIDER</label>
    <select data-os-buy-provider></select>
    <div class="ap-os-state" data-os-provider-meta style="color:var(--t-muted,#64748b)">Loading providers…</div>
    <div class="ap-os-state" data-os-state>Buy USDC on Arbitrum One, then return here — we detect the deposit automatically.</div>
    <div class="ap-os-row"><button type="button" class="ap-os-btn" data-os-buy-continue>Continue to provider</button><button type="button" class="ap-os-btn alt" data-os-close>Close</button></div>
    ${walletState.balance >= MIN_SEND_USDC ? `<div class="ap-os-row"><button type="button" class="ap-os-btn alt" data-os-send-existing>Send existing ${Number(walletState.balance).toFixed(2)} USDC to AssetPulse</button></div>` : ''}`);
  const sel = box.querySelector('[data-os-buy-provider]');
  const meta = box.querySelector('[data-os-provider-meta]');
  const stateEl = box.querySelector('[data-os-state]');
  const onWalletPage = () => location.pathname.indexOf('oneshot-wallet') >= 0;
  box.querySelector('[data-os-close]').onclick = () => box.remove();
  const onrampBtn = box.querySelector('[data-os-onramp]');
  if (onrampBtn) onrampBtn.onclick = () => { try { box.remove(); } catch (_) {} openOneShotOnramp(); };
  const copyBtn = box.querySelector('[data-os-copy-addr]');
  if (copyBtn) copyBtn.onclick = async () => {
    try { await navigator.clipboard.writeText(walletState.address); copyBtn.textContent = '✓ Copied'; } catch (_) { toast('Copy failed — select the address manually.', 'err'); }
  };
  const existing = box.querySelector('[data-os-send-existing]');
  if (existing) existing.onclick = () => { box.remove(); sendModal(walletState.balance, true); };
  let providers = [];
  try { providers = await loadBuyProviders(); } catch (_) { providers = []; }
  if (!document.body.contains(box)) return;
  if (!providers.length) {
    sel.innerHTML = '<option value="">No provider available</option>';
    meta.textContent = 'No buy provider is available right now. Try again later or use Fund account.';
    box.querySelector('[data-os-buy-continue]').disabled = true;
    return;
  }
  sel.innerHTML = providers.map((p, idx) => `<option value="${esc(p.id)}">${idx === 0 ? '★ Recommended · ' : ''}${esc(p.name)} · ${esc(providerMethodsText(p))}${p.fee ? ' · ' + esc(p.fee) : ''}${p.time ? ' · ' + esc(p.time) : ''}</option>`).join('');
  const paintMeta = () => {
    const p = providers.find((x) => x.id === sel.value) || providers[0];
    meta.textContent = p ? `${p.name} · ${providerMethodsText(p)}${p.time ? ' · ' + p.time : ''} · USDC Arbitrum One` : '';
  };
  sel.onchange = paintMeta;
  paintMeta();
  box.querySelector('[data-os-buy-continue]').onclick = async () => {
    const p = providers.find((x) => x.id === sel.value) || providers[0];
    if (!p) return;
    let target = '';
    try {
      target = buildProviderTargetUrl(p, {
        address: walletState.address,
        network: 'arb',
        walletArb: walletState.address,
        asset: 'USDC',
        fiatCurrency: 'USD',
        currency: 'USD',
        lang: /^pt/i.test(document.documentElement.lang || navigator.language || '') ? 'pt' : 'en'
      });
    } catch (_) {}
    let checkoutUrl = target && /^https?:\/\//i.test(target) ? target : String(p.launch_url || p.website || '').trim();
    if (!checkoutUrl || !/^https?:\/\//i.test(checkoutUrl)) { stateEl.textContent = 'This provider has no checkout URL configured.'; return; }
    /* Guarantee the provider checkout receives the user's 1Shot USDC Arbitrum wallet. */
    try {
      if (walletState.address && !checkoutUrl.toLowerCase().includes(String(walletState.address).toLowerCase())) {
        checkoutUrl += (checkoutUrl.includes('?') ? '&' : '?') + 'walletAddress=' + encodeURIComponent(walletState.address) + '&address=' + encodeURIComponent(walletState.address);
      }
      if (!/[?&](network|networkCode)=/i.test(checkoutUrl)) checkoutUrl += (checkoutUrl.includes('?') ? '&' : '?') + 'network=arbitrum';
      if (!/[?&](cryptoCurrency|cryptoCurrencyCode|currencyCode|coinCode|asset)=/i.test(checkoutUrl)) checkoutUrl += '&cryptoCurrency=USDC&asset=USDC';
    } catch (_) {}
    const baseline = Number(walletState.balance) || 0;
    try { sessionStorage.setItem('ap_oneshot_buy_baseline', String(baseline)); } catch (_) {}
    try { sessionStorage.setItem('ap_oneshot_buy_provider', p.name || p.id || ''); } catch (_) {}
    const opened = openExternalProvider(checkoutUrl);
    box.remove();
    startIncomingWatch(baseline, p.name);
    if (opened) {
      toast(`${p.name} opened in a new tab. Buy USDC to your 1Shot wallet, then return here — we detect it automatically.`, 'ok');
    } else {
      stateEl.textContent = 'Pop-up was blocked. Allow pop-ups for AssetPulse and tap Continue to provider again.';
      toast('Allow pop-ups to open the provider checkout in a new tab.', 'err');
    }
  };
}

function sendModal(presetAmount, fromBuy) {
  const initial = Number(presetAmount || 0);
  document.querySelectorAll('.ap-os-modal').forEach((m) => { try { m.remove(); } catch (_) {} });
  const box = modal(`<h3>Send USDC to AssetPulse</h3>
    <p style="font:500 12px/1.6 Inter,sans-serif;color:var(--t-muted,#64748b)">${fromBuy ? `Your 1Shot wallet has <b>${initial.toFixed(6)} USDC</b>. Confirm to send this exact amount to the AssetPulse admin USDC Arbitrum address.` : 'Send USDC on Arbitrum One from your 1Shot wallet to the AssetPulse admin address. Approve once with your passkey.'}</p>
    <label style="font:700 10.5px Inter,sans-serif;color:var(--t-muted,#64748b);display:block;margin-top:10px">AMOUNT (USDC)</label>
    <input type="number" min="${MIN_SEND_USDC}" step="0.000001" value="${initial > 0 ? initial.toFixed(6) : ''}" data-os-amt />
    <div class="ap-os-row"><span class="ap-os-pill">Network: Arbitrum One · chain 42161</span><span class="ap-os-pill">Only USDC · Arbitrum</span><span class="ap-os-pill">Min ${MIN_SEND_USDC} USDC · Max unlimited</span></div>
    <div class="ap-os-row"><div class="ap-os-pill" style="word-break:break-all;font-family:ui-monospace,monospace">To · AssetPulse admin USDC Arbitrum: ${esc(walletState.adminEvm)}</div></div>
    <div class="ap-os-row" data-os-fee style="font:600 11.5px Inter,sans-serif;color:var(--t-text,#111418)">Fetching 1Shot relayer fee quote…</div>
    <div class="ap-os-row" data-os-net style="font:700 12px Inter,sans-serif;color:var(--t-accent,#5b21b6)"></div>
    <div class="ap-os-embed" data-os-embed style="display:none;height:min(46vh,360px);margin-top:10px"></div>
    <div class="ap-os-state" data-os-state>${fromBuy ? 'Tap Confirm and approve with your passkey.' : 'Enter an amount and approve with your passkey.'}</div>
    <div class="ap-os-row"><button type="button" class="ap-os-btn" data-os-send>Confirm</button><button type="button" class="ap-os-btn alt" data-os-close>Cancel</button></div>`);
  const stateEl = box.querySelector('[data-os-state]');
  const btn = box.querySelector('[data-os-send]');
  const amtEl = box.querySelector('[data-os-amt]');
  const feeEl = box.querySelector('[data-os-fee]');
  const netEl = box.querySelector('[data-os-net]');
  const embedEl = box.querySelector('[data-os-embed]');
  let quote = null;
  const quoteSeq = { n: 0 };
  const refreshQuote = async () => {
    const amount = Number(amtEl.value);
    if (!(amount > 0)) { feeEl.textContent = 'Enter an amount to quote the relayer fee.'; netEl.textContent = ''; quote = null; return; }
    if (amount < MIN_SEND_USDC) { feeEl.textContent = `Minimum send deposit is ${MIN_SEND_USDC} USDC.`; netEl.textContent = ''; quote = null; stateEl.textContent = `Minimum send deposit is ${MIN_SEND_USDC} USDC.`; return; }
    const seq = ++quoteSeq.n;
    feeEl.textContent = 'Fetching 1Shot relayer fee quote…';
    try {
      const q = await api('/api/oneshot/fee-quote?amount=' + encodeURIComponent(String(amount)));
      if (seq !== quoteSeq.n) return;
      const fee = Math.max(0, Number(q && (q.fee_usdc ?? q.fee_usdt)) || 0);
      quote = { amount, fee, net: amount, source: (q && q.source) || 'fallback', note: (q && q.note) || '' };
      feeEl.textContent = `Estimated 1Shot network fee: ${fee.toFixed(6)} USDC (${(quote.source === 'oneshot-api' || quote.source === 'oneshot-relayer') ? 'live 1Shot quote' : 'gas estimate'})`;
      netEl.textContent = `Send amount: ${amount.toFixed(6)} USDC · AssetPulse receives the full ${amount.toFixed(6)} USDC`;
      stateEl.textContent = quote.note || (fromBuy ? 'Tap Confirm and approve with your passkey.' : 'Approve once with your passkey to send USDC.');
    } catch (e) {
      if (seq !== quoteSeq.n) return;
      const fee = 0;
      quote = { amount, fee, net: amount, source: 'fallback', note: 'Fee quote unavailable — sending full amount.' };
      feeEl.textContent = 'Relayer fee quote unavailable — fallback: 0 USDC fee.';
      netEl.textContent = `Net send amount: ${amount.toFixed(6)} USDC`;
    }
  };
  amtEl.addEventListener('change', refreshQuote);
  amtEl.addEventListener('input', () => { clearTimeout(amtEl._qt); amtEl._qt = setTimeout(refreshQuote, 500); });
  refreshQuote();
  const onWalletPage = () => location.pathname.indexOf('oneshot-wallet') >= 0;
  box.querySelector('[data-os-close]').onclick = () => { box.remove(); if (onWalletPage()) location.reload(); };
  const setButtonIdle = () => { btn.disabled = false; btn.textContent = 'Confirm'; };
  const markCredited = async (creditedAmount) => {
    const shown = Number(creditedAmount || 0).toFixed(6);
    stateEl.textContent = `Credited ${shown} USDC to Portfolio.`;
    toast(`Credited ${shown} USDC to your portfolio.`, 'ok');
    try { localStorage.setItem('ap_deposit_asset', 'USDC'); } catch (_) {}
    stopIncomingWatch();
    await loadWallet(true);
    setTimeout(() => { box.remove(); if (onWalletPage()) location.reload(); else renderAll(true); }, 1400);
  };
  btn.onclick = async () => {
    if (btn.disabled) return;
    const typed = Number(amtEl.value);
    if (!(typed >= MIN_SEND_USDC)) { stateEl.textContent = `Minimum send deposit is ${MIN_SEND_USDC} USDC.`; return; }
    if (!quote || quote.amount !== typed) await refreshQuote();
    /* Send the user's full USDC amount; the 1Shot wallet handles its network fee separately. */
    const amount = typed;
    if (!(amount >= MIN_SEND_USDC)) { stateEl.textContent = `Minimum deposit to AssetPulse is ${MIN_SEND_USDC} USDC.`; return; }
    btn.disabled = true; btn.textContent = 'Sending, do not close…';
    stateEl.textContent = 'Opening your 1Shot wallet…';
    try {
      if (embedEl) { embedEl.style.display = 'block'; try { embedEl.scrollIntoView({ block: 'nearest' }); } catch (_) {} }
      const p = await ensureProxy(embedEl);
      if (!p) throw new Error('1Shot wallet could not be opened. Allow cookies and site storage for wallet.1shotapi.com and try again.');
      await switchArbitrum(p);
      const accounts = await p.ethereum.request({ method: 'eth_requestAccounts' });
      const from = Array.isArray(accounts) && accounts[0] ? String(accounts[0]) : walletState.address;
      if (!/^0x[a-fA-F0-9]{40}$/.test(String(from || ''))) throw new Error('No 1Shot wallet address.');
      if (walletState.address && String(from).toLowerCase() !== String(walletState.address).toLowerCase()) {
        throw new Error('This passkey belongs to a different 1Shot wallet. Unlock the wallet linked to your AssetPulse account.');
      }
      const contract = walletState.contract || USDC_ARB;
      const admin = walletState.adminEvm || ADMIN_EVM;
      // Delegation / send scope is fixed: USDC on Arbitrum One only, to the AssetPulse admin only.
      if (String(contract).toLowerCase() !== USDC_ARB.toLowerCase()) throw new Error('Unsupported token contract.');
      if (!/^0x[a-fA-F0-9]{40}$/.test(String(admin || ''))) throw new Error('Admin receiving address is unavailable.');
      const units = BigInt(Math.round(amount * 1e6));
      const data = '0xa9059cbb' + String(admin).toLowerCase().replace(/^0x/, '').padStart(64, '0') + units.toString(16).padStart(64, '0');
      stateEl.textContent = 'Sending, do not close… approve with your passkey.';
      const txHash = await p.ethereum.request({ method: 'eth_sendTransaction', params: [{ from, to: USDC_ARB, data, chainId: ARBITRUM_CHAIN_HEX }] });
      if (!txHash) throw new Error('1Shot did not return a transaction hash.');
      stateEl.textContent = 'Confirming on Arbitrum… ' + String(txHash).slice(0, 12) + '…';
      const r = await api('/api/oneshot/verify-tx', { method: 'POST', body: JSON.stringify({ txHash, amount }) });
      if (r && r.ok) { await markCredited(r.amount || amount); return; }
      if (r && r.status === 'REJECTED') { stateEl.textContent = r.reason || r.message || 'Deposit was rejected.'; setButtonIdle(); return; }
      stateEl.textContent = 'Submitted · ' + (r && r.message || 'waiting for confirmation') + ' — refreshing…';
      for (let attempt = 0; attempt < 24; attempt++) {
        await new Promise((resolve) => setTimeout(resolve, attempt === 0 ? 2500 : 5000));
        let st = null;
        try { st = await api('/api/oneshot/status?txHash=' + encodeURIComponent(txHash)); } catch (_) {}
        if (st && st.credited) { await markCredited(st.amount || amount); return; }
        if (st && st.status === 'REJECTED') { stateEl.textContent = 'Rejected: ' + (st.reason || 'transaction could not be verified'); setButtonIdle(); return; }
        stateEl.textContent = 'Confirming on Arbitrum… ' + (st && st.reason ? st.reason : 'waiting for confirmation') + ' · TXID: ' + String(txHash).slice(0, 12) + '…';
      }
      stateEl.textContent = 'Submitted · waiting for confirmation on Arbitrum. TXID: ' + txHash;
      setButtonIdle();
    } catch (e) {
      stateEl.textContent = (e && e.message) || 'Send failed — try again.';
      setButtonIdle();
    }
  };
}

function oneShotCardHtml(compact, opts) {
  const o = opts || {};
  const cardStyle = o.bare ? ' style="border:0;background:transparent;box-shadow:none;padding:0"' : '';
  const cap = o.hideCap ? '' : '<div class="cap">1SHOT wallet · USDC Arbitrum</div>';
  const addr = walletState.address;
  const surface = o.surface === 'fund' ? 'fund' : 'overview';
  if (!addr) {
    return `<div class="ap-os-card"${cardStyle} data-oneshot-card data-os-surface="${surface}" data-oneshot-create-state>
      ${cap}
      <div class="amt" data-os-balance>0.00 <span style="font-size:13px;font-weight:700">USDC</span></div>
      <div class="sub" style="font-weight:700;color:var(--t-heading,#fff);margin-top:6px">Create your 1SHOT wallet</div>
      <div class="sub">Create your own 1Shot USDC on Arbitrum One wallet with your passkey.</div>
      <div class="ap-os-actions">
        <button type="button" class="ap-os-btn" data-os-create style="flex:0 0 auto;padding:7px 12px;font-size:10.5px;min-width:0">Create wallet</button>
      </div>
    </div>`;
  }
  if (surface === 'fund') {
    const bal = Number(walletState.balance || 0);
    return `<div class="ap-os-card"${cardStyle} data-oneshot-card data-os-surface="fund">
      ${cap}
      <div class="amt" data-os-balance>${bal.toFixed(2)} <span style="font-size:13px;font-weight:700">USDC</span></div>
      <div class="sub">1Shot wallet balance · Wallet ${esc(addr.slice(0, 6) + '…' + addr.slice(-4))} · Arbitrum One (42161)</div>
      <div class="sub" style="margin-top:2px;font-weight:700;color:var(--t-heading,#fff)" data-os-secondary>Credited to AssetPulse: ${Number(walletState.credited || 0).toFixed(6)} USDC</div>
      <div class="addr">${esc(addr)}</div>
      <div class="sub" style="margin-top:6px">Top up USDC on Arbitrum One with card or bank transfer, then send it to AssetPulse (min ${MIN_SEND_USDC} USDC).</div>
      <div class="ap-os-actions">
        <button type="button" class="ap-os-btn" data-os-topup>Top up</button>
        <button type="button" class="ap-os-btn alt" data-os-send-open>Send</button>
        <button type="button" class="ap-os-btn alt" data-os-backup>Backup</button>
      </div>
    </div>`;
  }
  /* Dashboard overview: credited USDC balance only — no action buttons. */
  return `<div class="ap-os-card"${cardStyle} data-oneshot-card data-os-surface="overview">
    ${cap}
    <div class="amt" data-os-balance>${Number(walletState.credited || 0).toFixed(2)} <span style="font-size:13px;font-weight:700">USDC</span></div>
    <div class="sub">Credited USDC balance · Wallet ${esc(addr.slice(0, 6) + '…' + addr.slice(-4))} · Arbitrum One (42161)</div>
    <div class="addr">${esc(addr)}</div>
  </div>`;
}

function wireCard(root) {
  root.querySelectorAll('[data-os-create]').forEach((b) => {
    b.onclick = () => {
      const card = b.closest('[data-os-surface]');
      createWalletFlow({ thenTopUp: !!(card && card.dataset.osSurface === 'fund') });
    };
  });
  root.querySelectorAll('[data-os-topup]').forEach((b) => { b.onclick = () => openTopUpWidget(); });
  root.querySelectorAll('[data-os-buy]').forEach((b) => { b.onclick = () => { openOneShotOnramp(); }; });
  root.querySelectorAll('[data-os-backup]').forEach((b) => { b.onclick = () => openBackupModal(); });
  root.querySelectorAll('[data-os-send-open]').forEach((b) => {
    b.onclick = () => {
      if (!walletState.address) { createWalletFlow(); return; }
      if (!(Number(walletState.balance) > 0)) { toast('No USDC in your 1Shot wallet yet — tap Top up first.', 'err'); return; }
      sendModal(walletState.balance, true);
    };
  });
}

function renderDepositPage() {
  const hero = document.querySelector('[data-oneshot-hero]');
  if (!hero) { renderDirectPanel(); return; }
  const sig = walletState.address ? `w:${walletState.address}:${Number(walletState.balance).toFixed(6)}:${Number(walletState.credited || 0).toFixed(6)}` : 'create';
  if (hero.dataset.osSig !== sig) {
    hero.dataset.osSig = sig;
    hero.innerHTML = oneShotCardHtml(false, { surface: 'fund' });
    wireCard(hero);
  }
  renderDirectPanel();
}

function renderDirectPanel() {
  /* Deposit page now shows one unified payment verification card (TXID on top,
     slip below when enabled) — no separate auto-verification card. */
  return;
  const host = document.querySelector('#view');
  if (!host) return;
  if (host.querySelector('[data-oneshot-only]')) return;
  const existing = host.querySelector('[data-direct-verify]');
  if (existing) return;
  const card = host.querySelector('.ap-fund-card') || host.querySelector('.ap-fund-page');
  if (!card) return;
  const box = document.createElement('div');
  box.setAttribute('data-direct-verify', '1');
  box.className = 'card p-4 mt-3';
  box.innerHTML = `<h2 class="display text-[13.5px] font-bold">Direct crypto deposit — auto verification</h2>
    <p class="mt-1 text-[11px] text-muted">BTC and ETH only. Paste the transaction ID after sending; we verify on-chain and credit the exact amount automatically. Countdown 30:00.</p>
    <div class="mt-3 flex gap-2">
      <button type="button" class="btn btn-ghost btn-sm" data-dv-asset="BTC">Bitcoin (BTC)</button>
      <button type="button" class="btn btn-ghost btn-sm" data-dv-asset="ETH">Ethereum (ETH)</button>
    </div>
    <div class="mt-2 rounded-xl bg-page p-3 text-[11px] leading-relaxed" data-dv-info></div>
    <input class="field mt-2 text-[11.5px] font-mono" data-dv-tx placeholder="Paste BTC TXID or 0x… ETH transaction hash" />
    <button type="button" class="btn btn-dark mt-2 w-full" data-dv-submit>Verify and credit deposit</button>
    <div class="mt-2 text-[11px] font-semibold" data-dv-status></div>`;
  card.appendChild(box);
  let asset = 'BTC';
  let timer = null, deadline = 0;
  const info = box.querySelector('[data-dv-info]');
  const status = box.querySelector('[data-dv-status]');
  const paint = () => {
    if (asset === 'BTC') {
      info.innerHTML = `<b>Bitcoin</b> · Network: Bitcoin<br><span style="font-family:monospace;word-break:break-all">${ADMIN_BTC}</span><br><span class="text-muted">Send BTC using Bitcoin network only.</span>`;
    } else {
      info.innerHTML = `<b>Ethereum (ETH)</b> · Network: Ethereum (ETH)<br><span style="font-family:monospace;word-break:break-all">${walletState.adminEvm}</span><br><span style="color:#b45309;font-weight:700">⚠ Send ETH using Ethereum network only. Do not use Arbitrum for ETH deposit.</span>`;
    }
  };
  box.querySelectorAll('[data-dv-asset]').forEach((b) => { b.onclick = () => { asset = b.dataset.dvAsset; paint(); status.textContent = ''; }; });
  paint();
  const tick = () => {
    if (!deadline) return;
    const left = Math.max(0, Math.floor((deadline - Date.now()) / 1000));
    const mm = String(Math.floor(left / 60)).padStart(2, '0') + ':' + String(left % 60).padStart(2, '0');
    const st = box.querySelector('[data-dv-timer]');
    if (st) st.textContent = 'Countdown ' + mm;
  };
  box.querySelector('[data-dv-submit]').onclick = async () => {
    const tx = box.querySelector('[data-dv-tx]').value.trim();
    if (!tx) { status.textContent = 'Paste the transaction ID first.'; return; }
    status.textContent = 'Submitted — checking on-chain…';
    deadline = Date.now() + 30 * 60 * 1000;
    clearInterval(timer);
    timer = setInterval(tick, 1000);
    let timerEl = box.querySelector('[data-dv-timer]');
    if (!timerEl) { timerEl = document.createElement('div'); timerEl.setAttribute('data-dv-timer', '1'); timerEl.className = 'text-[10.5px] text-muted mt-1'; box.appendChild(timerEl); }
    tick();
    try {
      const r = await api('/api/deposits/direct/submit', { method: 'POST', body: JSON.stringify({ asset, network: asset, txHash: tx }) });
      status.textContent = (r && r.message) || 'Checking transaction…';
      if (r && r.ok) {
        try { localStorage.setItem('ap_deposit_asset', asset); } catch (_) {}
        toast(`${asset} deposit credited to your ${asset} balance.`, 'ok');
        clearInterval(timer);
        return;
      }
      const poll = async () => {
        try {
          const s = await api(`/api/deposits/direct/status?txHash=${encodeURIComponent(tx)}`);
          if (s && s.credited) {
            status.textContent = `Credited ${Number(s.amount || 0).toFixed(asset === 'BTC' ? 8 : 6)} ${asset} to Portfolio.`;
            clearInterval(timer);
            try { localStorage.setItem('ap_deposit_asset', asset); } catch (_) {}
            return;
          }
          if (s && s.status === 'REJECTED') { status.textContent = 'Rejected: ' + (s.reason || 'transaction could not be verified'); clearInterval(timer); return; }
          if (s && s.status === 'CONFIRMING') status.textContent = `Confirming ${s.confirmations || 0}/${s.required || (asset === 'BTC' ? 2 : 12)} · ${s.reason || ''}`;
          else status.textContent = (s && s.reason) || 'Checking transaction…';
        } catch (_) {}
        setTimeout(poll, asset === 'BTC' ? 60000 : 15000);
      };
      setTimeout(poll, 3000);
    } catch (e) {
      status.textContent = (e && e.message) || 'Could not submit that transaction ID.';
    }
  };
}

function renderDashboard() {
  const p = (location.pathname || '/').replace(/\/+$/, '') || '/';
  if (!(p === '/' || p === '/dashboard' || p === '/deposit')) return;
  if (p === '/deposit') { renderDepositPage(); return; }
  if (p !== '/' && p !== '/dashboard') return;
  const view = document.querySelector('#view');
  if (!view) return;
  const sel = view.querySelector('select[data-asset]');
  if (sel) {
    if (![...sel.options].some((o) => o.value === '1SHOT')) {
      const opt = document.createElement('option'); opt.value = '1SHOT'; opt.textContent = '1SHOT (optional)';
      sel.appendChild(opt);
    }
    if (!localStorage.getItem('ap_deposit_asset')) {
      try { localStorage.setItem('ap_deposit_asset', 'USDT'); } catch (_) {}
      sel.value = 'USDT';
    }
    const cur = sel.value;
    const card = sel.closest('.grad-card') || sel.closest('.card');
    if (cur === '1SHOT' && card) {
      const sig = walletState.address ? `w:${walletState.address}:${Number(walletState.balance).toFixed(6)}:${Number(walletState.credited || 0).toFixed(6)}` : 'create';
      if (card.dataset.osSig !== sig) {
        card.dataset.osCard = '1';
        card.dataset.osSig = sig;
        const header = card.querySelector(':scope > .flex.items-start.justify-between');
        const selectEl = header ? header.querySelector('select[data-asset]') : null;
        if (header && selectEl) {
          const cap = header.querySelector('.cap');
          if (cap) cap.textContent = '1SHOT wallet · USDC Arbitrum';
          [...card.children].forEach((ch) => { if (ch !== header) ch.remove(); });
          const wrap = document.createElement('div');
          wrap.innerHTML = oneShotCardHtml(true, { hideCap: true, bare: true, surface: 'overview' });
          while (wrap.firstChild) card.appendChild(wrap.firstChild);
        } else {
          card.innerHTML = oneShotCardHtml(true, { surface: 'overview' });
        }
        wireCard(card);
      }
    }
  }
  // USDT is the default balance card; 1SHOT stays optional in the selector.
  try {
    if (!localStorage.getItem('ap_deposit_asset')) localStorage.setItem('ap_deposit_asset', 'USDT');
  } catch (_) {}
  try { sessionStorage.removeItem('ap_just_signed_up'); } catch (_) {}
}

let renderQueued = false;
function renderAll(force) {
  if (busyRender) { renderQueued = true; if (force) renderQueuedForce = true; return; }
  busyRender = true;
  setTimeout(async () => {
    try {
      injectCss();
      const p = (location.pathname || '/').replace(/\/+$/, '') || '/';
      if (p === '/' || p === '/dashboard' || p === '/deposit') {
        await loadWallet(!!force);
        renderDashboard();
      }
    } finally {
      busyRender = false;
      if (renderQueued) {
        const f = renderQueuedForce;
        renderQueued = false; renderQueuedForce = false;
        renderAll(f);
      }
    }
  }, 120);
}


/* ---- Signup: create the 1Shot wallet right after account creation (one passkey approval).
   If the user cancels, resolves false and signup continues; dashboard retries. ---- */
export async function oneshotSignupCreate() {
  /* Wallet creation is manual only: the user taps "Create 1Shot wallet" on
     the 1Shot card (dashboard or Fund account page) with their own passkey. */
  return false;
}

/* ---- Passkey login: sign a server nonce with the user's 1Shot wallet/passkey,
   backend verifies the signature against oneshot_wallets and sets the normal session. ---- */
export async function oneshotLogin() {
  injectCss();
  const box = modal(`<h3>Sign in with 1Shot passkey</h3>
    <p style="font:500 12px/1.6 Inter,sans-serif;color:var(--t-muted,#64748b)">Approve the sign-in message with the passkey linked to your AssetPulse 1Shot wallet. No password is needed.</p>
    <div class="ap-os-embed" data-os-embed></div>
    <div class="ap-os-state" data-os-state>Opening 1Shot wallet…</div>
    <div class="ap-os-row"><button type="button" class="ap-os-btn" data-os-login>Sign in with passkey</button><button type="button" class="ap-os-btn alt" data-os-close>Cancel</button></div>`);
  const host = box.querySelector('[data-os-embed]');
  const stateEl = box.querySelector('[data-os-state]');
  box.querySelector('[data-os-close]').onclick = () => box.remove();
  box.addEventListener('click', (e) => { if (e.target === box) box.remove(); });
  const p = await ensureProxy(host);
  if (!p) { stateEl.textContent = 'Embedded wallet unavailable in this browser — use your password or fingerprint instead.'; return; }
  stateEl.textContent = 'Tap “Sign in with passkey”.';
  box.querySelector('[data-os-login]').onclick = async () => {
    stateEl.textContent = 'Waiting for your passkey approval…';
    try {
      await switchArbitrum(p);
      const accounts = await p.ethereum.request({ method: 'eth_requestAccounts' });
      const addr = Array.isArray(accounts) && accounts[0] ? String(accounts[0]) : '';
      if (!/^0x[a-fA-F0-9]{40}$/.test(addr)) throw new Error('No 1Shot wallet address returned.');
      const n = await api('/api/auth/oneshot/nonce', { method: 'POST', body: '{}' });
      stateEl.textContent = 'Approve the sign-in message with your passkey…';
      let sig = await p.ethereum.request({ method: 'personal_sign', params: [n.message, addr] });
      if (sig && typeof sig === 'object' && sig.signature) sig = sig.signature;
      if (!/^0x[0-9a-fA-F]{130}$/.test(String(sig || ''))) throw new Error('Passkey signature was not returned.');
      const r = await api('/api/auth/oneshot/login', { method: 'POST', body: JSON.stringify({ address: addr, signature: sig, message: n.message, nonce: n.nonce }) });
      try { localStorage.setItem('ap_last_uid', String(r.uid || '')); } catch (_) {}
      toast('Signed in with your 1Shot passkey.', 'ok');
      location.href = String(r.role || '').toLowerCase() === 'admin' ? '/admin' : (r.redirect || '/dashboard');
    } catch (e) {
      stateEl.textContent = (e && e.message) || 'Passkey sign-in failed — try again or use your password.';
    }
  };
}
/* ---- Full-page 1Shot wallet tab: native 1Shot Buy / Send / Receive (QR) on USDC Arbitrum ---- */
export async function oneshotWalletPage() {
  injectCss();
  const root = document.getElementById('oneshot-wallet-root');
  if (!root) return;
  let me = null;
  try { me = await api('/api/me'); } catch (_) {}
  if (!me || !me.user) {
    root.innerHTML = '<div style="padding:28px;text-align:center;font-family:Inter,sans-serif"><h2 style="margin:0 0 8px">Sign in required</h2><p style="color:#5f6b7a;font-size:13px">Sign in to open your 1Shot wallet.</p><a href="/login" style="color:#5b21b6;font-weight:700">Sign in</a></div>';
    return;
  }
  await loadWallet(true);
  root.innerHTML = `<div class="ap-os-page">
    <div class="ap-os-page-top">
      <div><h1>1Shot Wallet</h1><div class="sub">USDC on Arbitrum One (chain 42161) · Buy, Send &amp; Receive</div></div>
      <div class="ap-os-page-bal" data-os-page-bal>${Number(walletState.credited || 0).toFixed(2)} USDC credited</div>
      <a href="/dashboard" style="font:700 11.5px Inter,sans-serif;color:#5b21b6;text-decoration:none">Dashboard</a>
    </div>
    <div class="ap-os-page-body">
      <div class="ap-os-embed" data-os-page-embed></div>
      <button type="button" class="ap-os-native-buy-catch" data-os-page-native-buy aria-label="Buy USDC"></button>
    </div>
    <div class="ap-os-page-bar">
      <div class="state" data-os-page-state>Opening 1Shot wallet…</div>
      <button type="button" class="alt" data-os-page-create style="display:none">Create wallet</button>
      <button type="button" data-os-page-buy>Top up</button>
      <button type="button" class="alt" data-os-page-backup>Backup</button>
      <button type="button" data-os-page-send disabled>Send total balance to AssetPulse</button>
    </div>
  </div>`;
  const host = root.querySelector('[data-os-page-embed]');
  const balEl = root.querySelector('[data-os-page-bal]');
  const stateEl = root.querySelector('[data-os-page-state]');
  const sendBtn = root.querySelector('[data-os-page-send]');
  const buyBtn = root.querySelector('[data-os-page-buy]');
  const nativeBuy = root.querySelector('[data-os-page-native-buy]');
  const createBtn = root.querySelector('[data-os-page-create]');
  const paint = () => {
    balEl.textContent = `${Number(walletState.credited || 0).toFixed(2)} USDC credited · ${Number(walletState.balance).toFixed(2)} in wallet`;
    if (!walletState.address) {
      stateEl.textContent = 'Create your 1Shot wallet with your passkey to start.';
      sendBtn.disabled = true;
      createBtn.style.display = 'inline-block';
      buyBtn.disabled = true;
      nativeBuy.style.display = 'none';
    } else {
      buyBtn.disabled = false;
      nativeBuy.style.display = 'block';
      createBtn.style.display = 'none';
      const bal = Number(walletState.balance) || 0;
      if (bal >= MIN_SEND_USDC) {
        stateEl.textContent = `${bal.toFixed(6)} USDC detected in your 1Shot wallet — ready to send to AssetPulse.`;
        sendBtn.disabled = false;
      } else if (bal > 0) {
        stateEl.textContent = `${bal.toFixed(6)} USDC in wallet — minimum send is ${MIN_SEND_USDC} USDC.`;
        sendBtn.disabled = true;
      } else {
        stateEl.textContent = 'Tap Buy USDC to open the Circle onramp (card / bank transfer). Your balance is detected automatically.';
        sendBtn.disabled = true;
      }
    }
  };
  createBtn.onclick = () => createWalletFlow();
  buyBtn.onclick = () => openOneShotOnramp();
  nativeBuy.onclick = () => openOneShotOnramp();
  const backupBtn = root.querySelector('[data-os-page-backup]');
  if (backupBtn) backupBtn.onclick = () => openBackupModal();
  sendBtn.onclick = async () => {
    await loadWallet(true);
    if (!walletState.address) return;
    if (!(Number(walletState.balance) >= MIN_SEND_USDC)) { toast(`Minimum send is ${MIN_SEND_USDC} USDC.`, 'err'); return; }
    sendModal(walletState.balance, true);
  };
  const p = await ensureProxy(host);
  if (!p) { stateEl.textContent = '1Shot wallet could not be opened in this browser.'; return; }
  let lastPromptedBalance = 0;
  let checking = false;
  const maybePopupSend = () => {
    const bal = Number(walletState.balance) || 0;
    if (!walletState.address || bal < MIN_SEND_USDC) { lastPromptedBalance = 0; return; }
    if (document.querySelector('.ap-os-modal')) return;
    if (Math.abs(bal - lastPromptedBalance) < 1e-6) return;
    lastPromptedBalance = bal;
    sendModal(bal, true);
  };
  const tick = async () => {
    if (!document.body.contains(root)) return;
    if (checking) { setTimeout(tick, 3000); return; }
    checking = true;
    try {
      await loadWallet(true);
      paint();
      maybePopupSend();
    } finally { checking = false; }
    setTimeout(tick, 4000);
  };
  paint();
  tick();
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && document.body.contains(root)) {
      loadWallet(true).then(() => { paint(); maybePopupSend(); }).catch(() => {});
    }
  });
  window.addEventListener('focus', () => {
    if (document.body.contains(root)) loadWallet(true).then(() => { paint(); maybePopupSend(); }).catch(() => {});
  });
}

export { configureWallet as configureOneShotWallet, sendModal as openOneShotSendModal };

window.__apOneShotLogin = oneshotLogin;

window.addEventListener('ap:oneshot-open', () => openOneShotWalletTab());
window.addEventListener('ap:oneshot-buy', () => openOneShotOnramp());
window.addEventListener('ap:oneshot-topup', () => openTopUpWidget());
const mo = new MutationObserver(() => renderAll(false));
try { mo.observe(document.body, { childList: true, subtree: true }); } catch (_) {}
let lastPath = location.pathname;
setInterval(() => { if (location.pathname !== lastPath) { lastPath = location.pathname; renderAll(true); } }, 800);
setInterval(() => {
  if (document.hidden) return;
  const p = (location.pathname || '/').replace(/\/+$/, '') || '/';
  if (p === '/' || p === '/dashboard' || p === '/deposit') renderAll(false);
}, 8000);
window.addEventListener('focus', () => { if (!document.hidden) renderAll(true); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) renderAll(true); });
window.addEventListener('load', () => renderAll(true));
setTimeout(() => renderAll(true), 600);
setTimeout(() => renderAll(true), 1800);
