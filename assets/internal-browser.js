/* AssetPulse — in-app internal browser overlay for provider checkouts.
   Plain ES module. Keeps the deposit page mounted underneath (fixed overlay).
   Never opens an external browser: the provider runs inside the iframe on web
   and inside the native in-app WebView when the Android bridge is present. */

import { copyToClipboard, tDep, injectDepositStyles } from './deposit-ui.js?v=15';

const DEFAULT_TRC20_WALLET = 'TXzS6dbVyiw6Mb6gZCRHaxgmpsZjbP8FkP';
const DEFAULT_ARB_WALLET = '0xC52848f92e2a778E3099908F3e9c01c2106375E0';
const DEFAULT_BTC_WALLET = 'bc1q9kagvcva7wu35rwpcvh28f6vjp3xrxc6n7wxyt';
const SANDBOX = 'allow-scripts allow-same-origin allow-forms allow-popups allow-modals allow-top-navigation-by-user-activation';
const ALLOW = 'payment; clipboard-write; camera; microphone';

export function providerBlocksIframe(provider) {
  if (!provider) return false;
  const raw = provider.blocks_iframe !== undefined ? provider.blocks_iframe : provider.blocksIframe;
  if (raw === true || raw === 1 || raw === '1' || raw === 'true' || raw === 'on') return true;
  const id = String(provider.id || '').toLowerCase();
  const site = String(provider.website || provider.url || provider.launch_url || '').toLowerCase();
  return id === 'bybit' || id === 'bitget' || id === 'binance' || /(^|\.)(bybit|bitget|binance)\.com/.test(site);
}

export function buildProviderUrl(provider, walletAddress) {
  const raw = String((provider && (provider.launch_url || provider.website || provider.url)) || '').trim();
  const id = String((provider && provider.id) || '').toLowerCase();
  /* Paybis: direct link mode — no API key, no widget, no wallet query. */
  if (id === 'paybis') return 'https://paybis.com';
  if (!raw) return '';
  let url;
  try { url = new URL(raw); } catch (_) { return raw; }
  const supports = provider && provider.supports_wallet_query !== false && provider.supportsWalletQuery !== false;
  if (supports && walletAddress && !providerBlocksIframe(provider)) {
    try { url.searchParams.set('walletAddress', walletAddress); } catch (_) {}
  }
  return url.toString();
}

function nativeInternalBridge() {
  try {
    const b = window.AssetPulseAndroid || window.AndroidBridge || window.apAndroid;
    if (b && typeof b.openInternalBrowser === 'function') return b;
  } catch (_) {}
  return null;
}

export function openInternalBrowserTab(opts = {}) {
  injectDepositStyles();
  const provider = opts.provider || {};
  const lang = opts.lang || 'en';
  const t = (k, vars) => tDep(lang, k, vars || {});
  const trc20Wallet = String(opts.walletTrc20 || (opts.network !== 'arb' && opts.network !== 'btc' && opts.network !== 'solana' ? opts.walletAddress : '') || DEFAULT_TRC20_WALLET).trim();
  const arbWallet = String(opts.walletArb || opts.walletEvm || (opts.network === 'evm' ? opts.walletAddress : '') || DEFAULT_ARB_WALLET).trim();
  const btcWallet = String(opts.walletBtc || opts.walletBitcoin || (opts.network === 'btc' ? opts.walletAddress : '') || DEFAULT_BTC_WALLET).trim();
  const solanaWallet = String(opts.walletSolana || '').trim();
  let network = opts.network === 'btc' ? 'btc' : (opts.network === 'arb' || opts.network === 'evm' ? 'arb' : (opts.network === 'solana' ? 'solana' : 'trc20'));
  if (network === 'solana' && !solanaWallet) network = 'trc20';
  if (network === 'arb' && !arbWallet) network = 'trc20';
  if (network === 'btc' && !btcWallet) network = 'trc20';
  const walletFor = (n) => (n === 'solana' && solanaWallet) ? solanaWallet : ((n === 'btc' && btcWallet) ? btcWallet : (n === 'arb' && arbWallet ? arbWallet : trc20Wallet));
  let walletAddress = walletFor(network);
  const providerName = provider.name || provider.id || 'Provider';
  let url = buildProviderUrl(provider, walletAddress);

  const prev = document.getElementById('ap-ib-overlay');
  if (prev) prev.remove();

  /* Hide every floating support control while the in-app checkout is open so
     the Support pill / Zoho launcher can never overlap the checkout buttons. */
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
      <button type="button" class="ap-ib-btn" data-ib-back>${escapeHtml(t('backToProvidersBar'))}</button>
      <button type="button" class="ap-ib-btn" data-ib-forward title="Forward">→</button>
      <button type="button" class="ap-ib-btn" data-ib-refresh title="Refresh">↻</button>
      <div class="ap-ib-title">${escapeHtml(t('secureCheckout', { provider: providerName }))}</div>
      <button type="button" class="ap-ib-btn" data-ib-x>${escapeHtml(t('backToAssetPulse'))}</button>
    </div>
    <div class="ap-ib-progress indeterminate" data-ib-progress></div>
    <div class="ap-ib-body" data-ib-body></div>
    <div class="ap-ib-bottom">
      <button type="button" class="ap-ib-btn" data-ib-addr>${escapeHtml(t('showAdminAddress'))}</button>
      <button type="button" class="ap-ib-btn" data-ib-help>${escapeHtml(t('needHelp'))}</button>
      <button type="button" class="ap-ib-btn ap-ib-primary" data-ib-sent>${escapeHtml(t('iHaveSent'))}</button>
    </div>`;
  document.body.appendChild(root);

  const body = root.querySelector('[data-ib-body]');
  const progress = root.querySelector('[data-ib-progress]');
  let frame = null;
  let blockedShown = false;
  let loadTimer = null;
  let closed = false;

  const finishProgress = () => {
    progress.classList.remove('indeterminate');
    progress.style.width = '100%';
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

  const showBlocked = (reason) => {
    if (blockedShown || closed) return;
    blockedShown = true;
    if (frame) { try { frame.remove(); } catch (_) {} frame = null; }
    body.innerHTML = `<div class="ap-ib-blocked">
      <div style="font-size:30px">🔒</div>
      <p>${escapeHtml(t('embeddedBlocked'))}</p>
      <button type="button" class="ap-ib-btn" data-ib-retry>${escapeHtml(t('retry'))}</button>
      <div class="ap-dep-note">${escapeHtml(providerName)} · ${escapeHtml(provider.fee || '')}</div>
    </div>`;
    const retry = body.querySelector('[data-ib-retry]');
    if (retry) retry.onclick = () => mountFrame(url);
    finishProgress();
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

  /* Providers that send X-Frame-Options / CSP frame-ancestors (Bybit, Bitget
     and any admin-added provider with blocks_iframe) can never render in an
     iframe — they get the in-app launch & transfer card inside this same tab. */
  const blockedProvider = providerBlocksIframe(provider);
  const launchUrl = url || String(provider.launch_url || provider.website || '').trim();
  const launchLabel = String(provider.launch_label || provider.launchLabel || '').trim() || `Continue to ${providerName} Web`;
  const renderLaunchCard = () => {
    if (frame) { try { frame.remove(); } catch (_) {} frame = null; }
    finishProgress();
    const networkLabel = network === 'btc' ? t('networkBtc') : (network === 'arb' ? t('networkArb') : (network === 'solana' ? t('networkSolana') : t('networkTrc20')));
    body.innerHTML = `<div class="ap-ib-launch" style="max-width:560px;margin:0 auto;padding:22px 18px;display:flex;flex-direction:column;gap:14px;font-family:Inter,system-ui,sans-serif">
      <div style="text-align:center">
        <div style="display:inline-flex;align-items:center;justify-content:center;width:54px;height:54px;border-radius:16px;background:#f3e8ff;color:#5b21b6;font-size:22px;font-weight:800">${escapeHtml(providerName.slice(0, 2).toUpperCase())}</div>
        <h2 style="margin:10px 0 4px;font-size:19px;font-weight:800;color:#111418">${escapeHtml(t('launchCardTitle', { provider: providerName }))}</h2>
        <p style="margin:0;font-size:12px;line-height:1.55;color:#5f6b7a">${escapeHtml(t('launchCardBody'))}</p>
      </div>
      <div style="border:1px solid #e6e8ec;border-radius:14px;padding:14px;background:#faf8ff">
        <div style="font-size:11px;font-weight:700;color:#5b21b6;margin-bottom:8px">${escapeHtml(t('launchStepOne'))}</div>
        <button type="button" class="ap-dep-purple" data-ib-launch style="font-size:14px">${escapeHtml(launchLabel)} ↗</button>
        <div data-ib-launch-note style="display:none;margin-top:8px;font-size:11px;color:#b45309"></div>
      </div>
      <div style="border:1px solid #e6e8ec;border-radius:14px;padding:14px;background:#fff">
        <div style="font-size:11px;font-weight:700;color:#111418;margin-bottom:4px">${escapeHtml(t('launchStepTwo'))}</div>
        <div style="font-size:11px;line-height:1.5;color:#5f6b7a;margin-bottom:8px">${escapeHtml(t('copyAdminAddressFirst', { provider: providerName }))}</div>
        <div style="font-size:10px;text-transform:uppercase;letter-spacing:.06em;font-weight:700;color:#5f6b7a;margin-bottom:4px">${escapeHtml(t('walletAddressLabel'))} · ${escapeHtml(networkLabel)}</div>
        <div data-ib-card-addr style="font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px;word-break:break-all;background:#f8fafc;border:1px solid #e6e8ec;border-radius:10px;padding:10px;color:#111418">${escapeHtml(walletAddress)}</div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">
          <button type="button" class="ap-ib-btn" data-ib-card-copy style="flex:1;border-color:#c9b8f7;color:#5b21b6;background:#faf8ff;font-weight:700">${escapeHtml(t('copyAddress'))}</button>
          <button type="button" class="ap-ib-btn" data-ib-card-addr-sheet>${escapeHtml(t('showAdminAddress'))}</button>
        </div>
      </div>
      <div style="border:1px solid #c9ecd9;border-radius:14px;padding:14px;background:#f0fdf4">
        <div style="font-size:11px;font-weight:700;color:#166534;margin-bottom:8px">${escapeHtml(t('launchStepThree'))}</div>
        <button type="button" class="ap-dep-purple" data-ib-card-done style="background:#16a34a">${escapeHtml(t('doneUploadSlip'))}</button>
      </div>
      <div class="ap-dep-warn">${escapeHtml(t('adminWarning'))}</div>
    </div>`;
    const launchBtn = body.querySelector('[data-ib-launch]');
    const launchNote = body.querySelector('[data-ib-launch-note]');
    if (launchBtn) launchBtn.onclick = () => {
      let win = null;
      try {
        win = window.open(launchUrl, 'ap_companion_' + String(provider.id || 'provider'), 'width=520,height=780,menubar=no,toolbar=no,location=yes,resizable=yes,scrollbars=yes');
      } catch (_) { win = null; }
      if (win) {
        try { win.opener = window; win.focus(); } catch (_) {}
        if (launchNote) launchNote.style.display = 'none';
      } else if (launchNote) {
        launchNote.textContent = t('companionBlocked');
        launchNote.style.display = 'block';
      }
    };
    const copyBtn = body.querySelector('[data-ib-card-copy]');
    if (copyBtn) copyBtn.onclick = async () => {
      const ok = await copyToClipboard(walletAddress);
      if (window.APToast) { try { window.APToast(ok ? t('copied') : t('copyFailed'), ok ? 'ok' : 'err'); } catch (_) {} }
      copyBtn.textContent = ok ? '✓ ' + t('copied') : t('copyAddress');
    };
    const sheetBtn = body.querySelector('[data-ib-card-addr-sheet]');
    if (sheetBtn) sheetBtn.onclick = () => openSheet();
    const doneBtn = body.querySelector('[data-ib-card-done]');
    if (doneBtn) doneBtn.onclick = () => finishSent();
  };
  const refreshLaunchCardAddress = () => {
    const addrEl = body.querySelector('[data-ib-card-addr]');
    if (addrEl) addrEl.textContent = walletAddress;
  };

  if (blockedProvider) {
    renderLaunchCard();
  } else {
  /* Native in-app WebView overlay (Android app). Never an external browser. */
  const bridge = nativeInternalBridge();
  if (bridge) {
    try {
      window.__apInternalBrowserClosed = (result) => {
        window.__apInternalBrowserClosed = null;
        cleanup();
        if (result === 'help') { if (typeof opts.onClose === 'function') opts.onClose('help'); }
        else if (result === 'back') { if (typeof opts.onClose === 'function') opts.onClose('back'); }
        else if (typeof opts.onSent === 'function') opts.onSent(provider);
      };
      body.innerHTML = `<div class="ap-ib-blocked"><div style="font-size:30px">🔒</div><p>${escapeHtml(t('secureCheckout', { provider: providerName }))}</p><div class="ap-dep-note">${escapeHtml(providerName)}</div></div>`;
      finishProgress();
      Promise.resolve(bridge.openInternalBrowser(url, providerName, String(provider.id || ''), trc20Wallet, arbWallet, solanaWallet, network)).catch(() => {});
    } catch (_) { mountFrame(url); }
  } else {
    mountFrame(url);
  }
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

  /* ---- bottom sheet: admin address ---- */
  let sheet = null;
  const closeSheet = () => { if (sheet) { sheet.remove(); sheet = null; } };
  const openSheet = () => {
    closeSheet();
    sheet = document.createElement('div');
    sheet.className = 'ap-sheet-backdrop';
    sheet.innerHTML = `<div class="ap-sheet" role="dialog" aria-modal="true">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
        <div>
          <div style="font-size:13px;font-weight:800;color:#111418">${escapeHtml(t('secureWallet'))}</div>
          <div class="ap-dep-note">${escapeHtml(t('sendUsdtTo'))}</div>
        </div>
        <button type="button" class="ap-ib-btn" data-sheet-x>✕</button>
      </div>
      <div style="display:flex;gap:6px;margin:10px 0;flex-wrap:wrap">
        <button type="button" class="ap-ib-btn" data-sheet-net="trc20" style="${network === 'trc20' ? 'background:#5b21b6;color:#fff;border-color:#5b21b6' : ''}">${escapeHtml(t('networkTrc20'))}</button>
        <button type="button" class="ap-ib-btn" data-sheet-net="arb" style="${network === 'arb' ? 'background:#5b21b6;color:#fff;border-color:#5b21b6' : ''}">${escapeHtml(t('networkArb'))}</button>
        <button type="button" class="ap-ib-btn" data-sheet-net="btc" style="${network === 'btc' ? 'background:#5b21b6;color:#fff;border-color:#5b21b6' : ''}">${escapeHtml(t('networkBtc'))}</button>
        ${solanaWallet ? `<button type="button" class="ap-ib-btn" data-sheet-net="solana" style="${network === 'solana' ? 'background:#5b21b6;color:#fff;border-color:#5b21b6' : ''}">${escapeHtml(t('networkSolana'))}</button>` : ''}
      </div>
      <div class="ap-dep-note" data-sheet-note style="margin-bottom:8px">${escapeHtml(network === 'trc20' ? t('networkTrc20Note') : (network === 'btc' ? t('networkBtcNote') : (network === 'solana' ? t('networkSolanaNote') : t('networkArbNote'))))}</div>
      <div class="ap-dep-label" style="margin-bottom:4px">${escapeHtml(t('addressLabel'))}</div>
      <div class="ap-ib-addr" data-sheet-addr style="font-size:15px">${escapeHtml(walletAddress)}</div>
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px">
        <span class="ap-chip" data-sheet-chip style="background:#ede9fe;color:#5b21b6;font-weight:700">${escapeHtml(t(network === 'solana' ? 'networkSolanaShort' : (network === 'btc' ? 'networkBtcShort' : (network === 'arb' ? 'networkArbShort' : 'networkTrc20Short'))))}</span>
        <button type="button" class="ap-ib-btn" data-sheet-copy>${escapeHtml(t('copyAddress'))}</button>
      </div>
      <div class="ap-dep-warn" data-sheet-warn>${escapeHtml(t(network === 'solana' ? 'sendOnlyWarningSolana' : (network === 'btc' ? 'sendOnlyWarningBtc' : (network === 'arb' ? 'sendOnlyWarningArb' : 'sendOnlyWarningTrc20'))))}</div>
      <div class="ap-dep-note" data-sheet-provider-note style="margin-top:10px">${escapeHtml(t(network === 'solana' ? 'copyForProviderSolana' : (network === 'btc' ? 'copyForProviderBtc' : (network === 'arb' ? 'copyForProviderArb' : 'copyForProviderTrc20')), { provider: providerName }))}</div>
      <button type="button" class="ap-dep-purple" style="margin-top:12px" data-sheet-copy2>${escapeHtml(t('copyAddress'))}</button>
    </div>`;
    document.body.appendChild(sheet);
    const doCopy = async () => {
      const ok = await copyToClipboard(walletAddress);
      if (window.APToast) { try { window.APToast(ok ? t('copied') : t('copyFailed'), ok ? 'ok' : 'err'); } catch (_) {} }
      const btn = sheet && sheet.querySelector('[data-sheet-copy]');
      if (btn) btn.textContent = ok ? '✓ ' + t('copied') : t('copyAddress');
    };
    const paintSheetNetwork = () => {
      if (!sheet) return;
      const addr = sheet.querySelector('[data-sheet-addr]');
      if (addr) addr.textContent = walletAddress;
      const chip = sheet.querySelector('[data-sheet-chip]');
      if (chip) chip.textContent = t(network === 'solana' ? 'networkSolanaShort' : (network === 'btc' ? 'networkBtcShort' : (network === 'arb' ? 'networkArbShort' : 'networkTrc20Short')));
      const note = sheet.querySelector('[data-sheet-note]');
      if (note) note.textContent = network === 'trc20' ? t('networkTrc20Note') : (network === 'btc' ? t('networkBtcNote') : (network === 'solana' ? t('networkSolanaNote') : t('networkArbNote')));
      const warn = sheet.querySelector('[data-sheet-warn]');
      if (warn) warn.textContent = t(network === 'solana' ? 'sendOnlyWarningSolana' : (network === 'btc' ? 'sendOnlyWarningBtc' : (network === 'arb' ? 'sendOnlyWarningArb' : 'sendOnlyWarningTrc20')));
      const pnote = sheet.querySelector('[data-sheet-provider-note]');
      if (pnote) pnote.textContent = t(network === 'solana' ? 'copyForProviderSolana' : (network === 'btc' ? 'copyForProviderBtc' : (network === 'arb' ? 'copyForProviderArb' : 'copyForProviderTrc20')), { provider: providerName });
      sheet.querySelectorAll('[data-sheet-net]').forEach((b) => {
        const on = b.dataset.sheetNet === network;
        b.style.background = on ? '#5b21b6' : '';
        b.style.color = on ? '#fff' : '';
        b.style.borderColor = on ? '#5b21b6' : '';
      });
    };
    sheet.querySelectorAll('[data-sheet-net]').forEach((b) => {
      b.onclick = () => {
        network = b.dataset.sheetNet === 'solana' && solanaWallet ? 'solana' : (b.dataset.sheetNet === 'btc' ? 'btc' : (b.dataset.sheetNet === 'arb' ? 'arb' : 'trc20'));
        walletAddress = walletFor(network);
        url = buildProviderUrl(provider, walletAddress);
        paintSheetNetwork();
        if (blockedProvider) refreshLaunchCardAddress();
        else if (frame) mountFrame(url);
      };
    });
    sheet.querySelector('[data-sheet-x]').onclick = closeSheet;
    sheet.querySelector('[data-sheet-copy]').onclick = doCopy;
    sheet.querySelector('[data-sheet-copy2]').onclick = doCopy;
    sheet.onclick = (e) => { if (e.target === sheet) closeSheet(); };
  };

  const cleanup = () => {
    closed = true;
    if (loadTimer) clearTimeout(loadTimer);
    closeSheet();
    try { root.remove(); } catch (_) {}
    window.__apInternalBrowserOpen = false;
    try { document.documentElement.classList.remove('ap-ib-open'); } catch (_) {}
    try { document.dispatchEvent(new CustomEvent('ap:internal-browser', { detail: { open: false } })); } catch (_) {}
  };
  const close = () => {
    cleanup();
    if (typeof opts.onClose === 'function') opts.onClose('back');
  };
  const finishSent = () => {
    cleanup();
    if (typeof opts.onSent === 'function') opts.onSent(provider);
  };
  const openLeaveConfirm = () => {
    if (document.getElementById('ap-ib-confirm')) return;
    const modal = document.createElement('div');
    modal.id = 'ap-ib-confirm';
    modal.className = 'ap-ib-modal';
    modal.innerHTML = `<div class="box">
      <h2 style="margin:0 0 6px;font-size:15px;font-weight:800;color:#111418">${escapeHtml(t('leaveTitle'))}</h2>
      <p style="margin:0 0 14px;font-size:12px;line-height:1.55;color:#5f6b7a">${escapeHtml(t('leaveBody', { provider: providerName }))}</p>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button type="button" class="ap-ib-btn" data-ib-cancel style="flex:1">${escapeHtml(t('cancel'))}</button>
        <button type="button" class="ap-ib-btn ap-ib-primary" data-ib-confirm-ok style="flex:1;background:#7c3aed;color:#fff;border-color:#7c3aed">${escapeHtml(t('confirm'))}</button>
      </div>
    </div>`;
    document.body.appendChild(modal);
    const dismiss = () => { try { modal.remove(); } catch (_) {} };
    modal.querySelector('[data-ib-cancel]').onclick = () => { dismiss(); close(); };
    modal.querySelector('[data-ib-confirm-ok]').onclick = () => { dismiss(); finishSent(); };
    modal.onclick = (e) => { if (e.target === modal) dismiss(); };
  };

  root.querySelector('[data-ib-back]').onclick = close;
  root.querySelector('[data-ib-forward]').onclick = () => { try { frame && frame.contentWindow.history.forward(); } catch (_) {} };
  root.querySelector('[data-ib-refresh]').onclick = () => {
    if (blockedProvider) { renderLaunchCard(); return; }
    if (frame) { try { frame.contentWindow.location.reload(); } catch (_) { mountFrame(url); } }
    else mountFrame(url);
  };
  root.querySelector('[data-ib-x]').onclick = openLeaveConfirm;
  root.querySelector('[data-ib-addr]').onclick = openSheet;
  root.querySelector('[data-ib-help]').onclick = () => {
    try { if (window.APSupport && typeof window.APSupport.open === 'function') return window.APSupport.open(); } catch (_) {}
    try { if (window.openSupportChat) return window.openSupportChat(); } catch (_) {}
    location.hash = '#support';
  };
  root.querySelector('[data-ib-sent]').onclick = finishSent;

  return { close, root, url, showBlocked, openSheet };
}

export const openProviderBrowser = openInternalBrowserTab;

function escapeHtml(s) { return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
