/* AssetPulse internal browser tab.
   Opens provider / exchange checkout inside the app (fixed overlay on web via
   sandboxed iframe; native Android in-app WebView via the AssetPulseAndroid
   bridge). Never uses window.open / target=_blank. Closing the overlay returns
   to the same AssetPulse page with all state preserved. */
import { copyToClipboard, tDep, injectDepositStyles } from './deposit-ui.js?v=30';

const DEFAULT_TRC20 = '';
const DEFAULT_ARB = '0xC52848f92e2a778E3099908F3e9c01c2106375E0';
const DEFAULT_BTC = 'bc1q9kagvcva7wu35rwpcvh28f6vjp3xrxc6n7wxyt';
const SANDBOX = 'allow-scripts allow-same-origin allow-forms allow-popups allow-modals allow-downloads allow-top-navigation-by-user-activation';
const ALLOW = 'payment; clipboard-write; camera; microphone; geolocation';

export function providerBlocksIframe(p) {
  if (!p) return false;
  const t = String(p.type || p.provider_type || p.providerType || '').trim().toLowerCase();
  if (t === 'onramp' || t === 'internal' || t === 'embedded' || t === 'in-app') return false;
  const b = p.blocks_iframe !== undefined ? p.blocks_iframe : p.blocksIframe;
  if (b === true || b === 1 || b === '1' || b === 'true' || b === 'on') return true;
  const id = String(p.id || '').toLowerCase();
  const site = String(p.website || p.url || p.launch_url || '').toLowerCase();
  return id === 'bybit' || id === 'bitget' || id === 'binance' || /(^|\.)(bybit|bitget|binance)\.com/.test(site);
}

export function buildProviderUrl(p, walletAddress) {
  const raw = String((p && (p.launch_url || p.website || p.url)) || '').trim();
  if (String((p && p.id) || '').toLowerCase() === 'paybis') return 'https://paybis.com';
  if (!raw) return '';
  let u;
  try { u = new URL(raw); } catch (_) { return raw; }
  if (p && p.supports_wallet_query !== false && p.supportsWalletQuery !== false && walletAddress && !providerBlocksIframe(p)) {
    try { u.searchParams.set('walletAddress', walletAddress); } catch (_) {}
  }
  return u.toString();
}

function nativeBridge() {
  try {
    const b = window.AssetPulseAndroid || window.AndroidBridge || window.apAndroid;
    if (b && typeof b.openInternalBrowser === 'function') return b;
  } catch (_) {}
  return null;
}

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export function openInternalBrowserTab(opts = {}) {
  injectDepositStyles();
  const provider = opts.provider || {};
  const lang = opts.lang || 'en';
  const t = (k, vars) => tDep(lang, k, vars || {});
  const trc20 = String(opts.walletTrc20 || (opts.network !== 'arb' && opts.network !== 'btc' && opts.network !== 'solana' ? opts.walletAddress : '') || DEFAULT_TRC20).trim();
  const arb = String(opts.walletArb || opts.walletEvm || (opts.network === 'evm' ? opts.walletAddress : '') || DEFAULT_ARB).trim();
  const btc = String(opts.walletBtc || opts.walletBitcoin || (opts.network === 'btc' ? opts.walletAddress : '') || DEFAULT_BTC).trim();
  const solana = String(opts.walletSolana || '').trim();
  let network = opts.network === 'btc' ? 'btc' : (opts.network === 'arb' || opts.network === 'evm') ? 'arb' : (opts.network === 'solana' && solana) ? 'solana' : 'trc20';
  const walletFor = (n) => n === 'solana' && solana ? solana : n === 'btc' && btc ? btc : n === 'arb' && arb ? arb : trc20;
  let address = walletFor(network);
  const providerName = provider.name || provider.id || 'Provider';
  const addressLabel = opts.addressLabel || t('showAdminAddress') || 'Show Admin Address';
  const addressTitle = opts.addressTitle || t('secureWallet') || 'AssetPulse Secure Wallet';
  let url = buildProviderUrl(provider, address) || String(provider.launch_url || provider.website || provider.url || '').trim();

  const prev = document.getElementById('ap-ib-overlay');
  if (prev) prev.remove();
  window.__apInternalBrowserOpen = true;
  try { document.documentElement.classList.add('ap-ib-open'); } catch (_) {}
  try { document.dispatchEvent(new CustomEvent('ap:internal-browser', { detail: { open: true } })); } catch (_) {}

  const root = document.createElement('div');
  root.id = 'ap-ib-overlay';
  root.className = 'ap-ib-overlay';
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');
  root.innerHTML = `
    <div class="ap-ib-top">
      <button type="button" class="ap-ib-btn" data-ib-back>← ${esc(t('backToProvidersBar') || 'Back to AssetPulse')}</button>
      <button type="button" class="ap-ib-btn" data-ib-forward title="Forward">→</button>
      <button type="button" class="ap-ib-btn" data-ib-refresh title="Refresh">↻</button>
      <div class="ap-ib-title">🔒 ${esc(t('secureCheckout', { provider: providerName }) || ('Secure Checkout - ' + providerName))}</div>
      <button type="button" class="ap-ib-btn" data-ib-x>${esc(t('backToAssetPulse') || 'Close')}</button>
    </div>
    <div class="ap-ib-progress indeterminate" data-ib-progress></div>
    <div class="ap-ib-body" data-ib-body></div>
    <div class="ap-ib-bottom">
      <button type="button" class="ap-ib-btn" data-ib-addr>${esc(addressLabel)}</button>
      <button type="button" class="ap-ib-btn" data-ib-help>${esc(t('needHelp') || 'Need Help?')}</button>
      <button type="button" class="ap-ib-btn ap-ib-primary" data-ib-sent>${esc(t('iHaveSent') || "I've already sent it")}</button>
    </div>`;
  document.body.appendChild(root);
  const body = root.querySelector('[data-ib-body]');
  const progress = root.querySelector('[data-ib-progress]');
  let frame = null;
  let loadTimer = null;
  let closed = false;
  let blockedShown = false;

  const finishProgress = () => { progress.classList.remove('indeterminate'); progress.style.width = '100%'; };

  const showBlocked = (reason) => {
    if (blockedShown || closed) return;
    blockedShown = true;
    if (frame) { try { frame.remove(); } catch (_) {} frame = null; }
    body.innerHTML = `<div class="ap-ib-blocked">
      <div style="font-size:30px">🔒</div>
      <p>${esc(t('embeddedBlocked') || 'This provider prefers to open directly. You can continue inside AssetPulse on your phone, or open it in this tab and come back to this same payment screen.')}</p>
      <div style="width:100%;max-width:460px;border:1px solid #c9b8f7;background:#faf8ff;border-radius:14px;padding:12px;text-align:left">
        <div style="font-size:11px;font-weight:800;color:#5b21b6;text-transform:uppercase;letter-spacing:.06em">${esc(t('walletAddressLabel') || 'Admin address')} · ${esc(network.toUpperCase())}</div>
        <div style="font-family:ui-monospace,Menlo,monospace;font-size:12px;font-weight:700;word-break:break-all;background:#fff;border:1px solid #e6e8ec;border-radius:10px;padding:10px;margin:8px 0" data-ib-blocked-addr>${esc(address)}</div>
        <button type="button" class="ap-ib-btn" data-ib-blocked-copy style="border-color:#c9b8f7;color:#5b21b6;background:#fff;font-weight:700">${esc(t('copyAddress') || 'Copy address')}</button>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center">
        <button type="button" class="ap-ib-btn" data-ib-retry>${esc(t('retry') || 'Retry')}</button>
        ${url ? `<button type="button" class="ap-ib-btn ap-ib-primary" data-ib-open-same style="background:#7c3aed;border-color:#7c3aed;color:#fff;padding:9px 14px">${esc((provider.launch_label || ('Open ' + providerName)) + ' (this tab)')} →</button>` : ''}
      </div>
      <div class="ap-dep-note">${esc(providerName)} · ${esc(provider.fee || '')}</div>
    </div>`;
    const retry = body.querySelector('[data-ib-retry]');
    if (retry) retry.onclick = () => mountFrame(url);
    const cp = body.querySelector('[data-ib-blocked-copy]');
    if (cp) cp.onclick = async () => { const ok = await copyToClipboard(address); if (window.APToast) try { window.APToast(ok ? 'Address copied.' : 'Copy failed.', ok ? 'ok' : 'err'); } catch (_) {} if (ok) cp.textContent = '✓ Copied'; };
    const same = body.querySelector('[data-ib-open-same]');
    if (same) same.onclick = () => {
      try {
        sessionStorage.setItem('ap_deposit_resume_v1', JSON.stringify({ ts: Date.now(), url: location.pathname + location.search }));
        sessionStorage.setItem('ap_deposit_returning_v1', '1');
      } catch (_) {}
      cleanup();
      location.href = url;
    };
    finishProgress();
  };

  const interceptLinksIn = (doc, baseUrl) => {
    if (!doc || doc.__apIbLinks) return;
    doc.__apIbLinks = true;
    doc.addEventListener('click', (e) => {
      const a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
      if (!a) return;
      const href = a.getAttribute('href') || '';
      if (!href || href.startsWith('#') || /^javascript:/i.test(href)) return;
      let abs = '';
      try { abs = new URL(href, baseUrl || url).toString(); } catch (_) { return; }
      if (!/^https?:/i.test(abs)) return;
      e.preventDefault();
      e.stopPropagation();
      if (frame) mountFrame(abs);
    }, true);
    try {
      if (doc.defaultView) {
        doc.defaultView.open = (href) => {
          try {
            const abs = new URL(String(href || ''), baseUrl || url).toString();
            if (/^https?:/i.test(abs) && frame) mountFrame(abs);
          } catch (_) {}
          return null;
        };
      }
    } catch (_) {}
  };

  const mountFrame = (src) => {
    url = src || url;
    blockedShown = false;
    body.innerHTML = '';
    progress.classList.remove('indeterminate');
    progress.style.width = '15%';
    frame = document.createElement('iframe');
    frame.setAttribute('sandbox', SANDBOX);
    frame.setAttribute('allow', ALLOW);
    frame.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
    frame.setAttribute('title', `${providerName} secure checkout`);
    frame.style.cssText = 'flex:1;width:100%;border:0;min-height:0;background:#fff';
    frame.src = src;
    let loaded = false;
    frame.addEventListener('load', () => {
      loaded = true;
      if (loadTimer) { clearTimeout(loadTimer); loadTimer = null; }
      try { interceptLinksIn(frame.contentDocument, src); } catch (_) {}
      setTimeout(() => {
        if (closed || blockedShown) return;
        try {
          const doc = frame && frame.contentDocument;
          if (doc && doc.location && doc.location.href === 'about:blank' && !doc.body) return showBlocked('blank');
        } catch (_) {}
        finishProgress();
      }, 350);
    });
    frame.addEventListener('error', () => showBlocked('error'));
    body.appendChild(frame);
    loadTimer = setTimeout(() => { if (!loaded) showBlocked('timeout'); }, 6500);
  };

  const cleanup = () => {
    closed = true;
    if (loadTimer) clearTimeout(loadTimer);
    if (sheet) { try { sheet.remove(); } catch (_) {} sheet = null; }
    try { root.remove(); } catch (_) {}
    window.__apInternalBrowserOpen = false;
    try { document.documentElement.classList.remove('ap-ib-open'); } catch (_) {}
    try { document.dispatchEvent(new CustomEvent('ap:internal-browser', { detail: { open: false } })); } catch (_) {}
  };
  const close = () => { cleanup(); if (typeof opts.onClose === 'function') opts.onClose('back'); };
  const finishSent = () => { cleanup(); if (typeof opts.onSent === 'function') opts.onSent(provider); };
  const openLeaveConfirm = () => {
    if (document.getElementById('ap-ib-confirm')) return;
    const modal = document.createElement('div');
    modal.id = 'ap-ib-confirm';
    modal.className = 'ap-ib-modal';
    modal.innerHTML = `<div class="box">
      <h2 style="margin:0 0 6px;font-size:15px;font-weight:800;color:#111418">${esc(t('leaveTitle') || 'Leave checkout?')}</h2>
      <p style="margin:0 0 14px;font-size:12px;line-height:1.55;color:#5f6b7a">${esc(t('leaveBody', { provider: providerName }) || 'Your progress stays with the provider. Return to AssetPulse to paste your TXID or upload your slip.')}</p>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button type="button" class="ap-ib-btn" data-ib-cancel style="flex:1">${esc(t('cancel') || 'Cancel')}</button>
        <button type="button" class="ap-ib-btn ap-ib-primary" data-ib-confirm-ok style="flex:1;background:#7c3aed;color:#fff;border-color:#7c3aed">${esc(t('confirm') || 'Confirm')}</button>
      </div>
    </div>`;
    document.body.appendChild(modal);
    const dismiss = () => { try { modal.remove(); } catch (_) {} };
    modal.querySelector('[data-ib-cancel]').onclick = () => { dismiss(); close(); };
    modal.querySelector('[data-ib-confirm-ok]').onclick = () => { dismiss(); finishSent(); };
    modal.onclick = (e) => { if (e.target === modal) dismiss(); };
  };

  /* Admin address bottom sheet */
  let sheet = null;
  const closeSheet = () => { if (sheet) { sheet.remove(); sheet = null; } };
  const openSheet = () => {
    closeSheet();
    sheet = document.createElement('div');
    sheet.className = 'ap-sheet-backdrop';
    sheet.innerHTML = `<div class="ap-sheet" role="dialog" aria-modal="true">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
        <div><div style="font-size:13px;font-weight:800;color:#111418">${esc(addressTitle)}</div><div class="ap-dep-note">${esc(t('sendUsdtTo') || 'Send your USDT to this address:')}</div></div>
        <button type="button" class="ap-ib-btn" data-sheet-x>✕</button>
      </div>
      <div class="ap-ib-addr" data-sheet-addr style="font-size:15px">${esc(address)}</div>
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px">
        <span class="ap-chip" data-sheet-chip style="background:#ede9fe;color:#5b21b6;font-weight:700">${esc(network === 'trc20' ? 'TRC20' : network === 'arb' ? 'Arbitrum' : network === 'btc' ? 'Bitcoin' : 'Solana')}</span>
        <button type="button" class="ap-ib-btn" data-sheet-copy>${esc(t('copyAddress') || 'Copy address')}</button>
      </div>
      <div class="ap-dep-warn" data-sheet-warn>${esc(t(network === 'trc20' ? 'sendOnlyWarningTrc20' : network === 'btc' ? 'sendOnlyWarningBtc' : network === 'arb' ? 'sendOnlyWarningArb' : 'sendOnlyWarningSolana') || 'Send only on the matching network, or funds will be lost.')}</div>
      <button type="button" class="ap-dep-purple" style="margin-top:12px" data-sheet-copy2>${esc(t('copyAddress') || 'Copy address')}</button>
    </div>`;
    document.body.appendChild(sheet);
    const doCopy = async () => {
      const ok = await copyToClipboard(address);
      if (window.APToast) try { window.APToast(ok ? 'Address copied.' : 'Copy failed.', ok ? 'ok' : 'err'); } catch (_) {}
      const b = sheet && sheet.querySelector('[data-sheet-copy]');
      if (b) b.textContent = ok ? '✓ Copied' : 'Copy address';
    };
    sheet.querySelector('[data-sheet-x]').onclick = closeSheet;
    sheet.querySelector('[data-sheet-copy]').onclick = doCopy;
    sheet.querySelector('[data-sheet-copy2]').onclick = doCopy;
    sheet.onclick = (e) => { if (e.target === sheet) closeSheet(); };
  };

  /* Native in-app WebView (Android app): open every provider in the native
     internal browser overlay — including exchange sites — never Chrome. */
  const bridge = nativeBridge();
  if (bridge) {
    try {
      window.__apInternalBrowserClosed = (result) => {
        window.__apInternalBrowserClosed = null;
        cleanup();
        if (result === 'help') { if (typeof opts.onClose === 'function') opts.onClose('help'); }
        else if (result === 'back') { if (typeof opts.onClose === 'function') opts.onClose('back'); }
        else if (typeof opts.onSent === 'function') opts.onSent(provider);
      };
      body.innerHTML = `<div class="ap-ib-blocked"><div style="font-size:30px">🔒</div><p>${esc(t('secureCheckout', { provider: providerName }) || ('Secure Checkout - ' + providerName))}</p><div class="ap-dep-note">${esc(providerName)}</div></div>`;
      finishProgress();
      Promise.resolve(bridge.openInternalBrowser(url, providerName, String(provider.id || ''), trc20, arb, solana, network)).catch(() => {});
    } catch (_) { mountFrame(url); }
  } else if (url) {
    mountFrame(url);
  } else {
    showBlocked('no_url');
  }

  root.addEventListener('click', (e) => {
    const a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (!a) return;
    const href = a.getAttribute('href') || '';
    if (!href || href.startsWith('#') || /^javascript:/i.test(href)) return;
    let abs = '';
    try { abs = new URL(href, url).toString(); } catch (_) { return; }
    if (!/^https?:/i.test(abs)) return;
    e.preventDefault();
    if (frame) mountFrame(abs);
  }, true);

  root.querySelector('[data-ib-back]').onclick = close;
  root.querySelector('[data-ib-forward]').onclick = () => { try { frame && frame.contentWindow.history.forward(); } catch (_) {} };
  root.querySelector('[data-ib-refresh]').onclick = () => { if (frame) { try { frame.contentWindow.location.reload(); } catch (_) { mountFrame(url); } } else mountFrame(url); };
  root.querySelector('[data-ib-x]').onclick = openLeaveConfirm;
  root.querySelector('[data-ib-addr]').onclick = openSheet;
  root.querySelector('[data-ib-help]').onclick = () => { try { if (window.openSupportChat) return window.openSupportChat(); } catch (_) {} location.hash = '#support'; };
  root.querySelector('[data-ib-sent]').onclick = finishSent;

  return { close, root, url, showBlocked, openSheet };
}

export const openProviderBrowser = openInternalBrowserTab;
