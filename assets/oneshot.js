/* AssetPulse — 1Shot embedded wallet (OWS) + direct BTC/ETH verification UI.
   Loaded on account pages. Talks to /api/oneshot/* and /api/deposits/direct/*.
   Uses the bundled EVM-only @1shotapi/ows-provider (OWSProxyCore) iframe proxy. */
import { api, toast, esc, fmtUSD } from './app.js?v=77';
import { OWSProxyCore, EWalletPresentationMode } from './ows-provider.js?v=1';

const WALLET_URL = 'https://wallet.1shotapi.com/';
const ADMIN_EVM = '0x72DC44Ca787d83F28349F658F63F2F0daA76c316';
const USDT_ARB = '0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9';
const ADMIN_BTC = 'bc1qgulrm6namfdzczagdww6mfsps07379297z302f';
let walletState = { address: null, balance: 0, adminEvm: ADMIN_EVM, contract: USDT_ARB };
let proxy = null, proxyHost = null, proxyReady = false;
let busyRender = false;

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
  `;
  document.head.appendChild(st);
}

async function loadWallet(force) {
  try {
    const r = await api('/api/oneshot/wallet' + (force ? '?t=' + Date.now() : ''));
    if (r && r.ok) {
      walletState.address = r.address || (r.wallet && r.wallet.address) || null;
      walletState.balance = Number(r.balance_usdt) || 0;
      walletState.adminEvm = r.admin_evm || ADMIN_EVM;
      walletState.contract = r.usdt_contract || USDT_ARB;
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

async function ensureProxy(container) {
  if (proxy && proxyHost && document.body.contains(proxyHost)) {
    try { proxy.destroy(); } catch (_) {}
    proxy = null; proxyReady = false;
  }
  container.innerHTML = '<div style="display:grid;place-items:center;height:100%;font:600 12px Inter,sans-serif;color:#475569">Opening 1Shot wallet…</div>';
  try {
    proxyHost = container;
    proxy = await OWSProxyCore.create(container, WALLET_URL, {
      name: 'ASSETPULSE',
      presentationMode: EWalletPresentationMode.Inline,
      walletSizeX: 380,
      walletSizeY: 620
    });
    proxyReady = true;
    return proxy;
  } catch (e) {
    container.innerHTML = '<div style="padding:18px;font:500 12px/1.6 Inter,sans-serif;color:#475569">1Shot wallet could not be embedded in this browser. Open <a href="' + WALLET_URL + '" target="_blank" rel="noopener" style="color:#5b21b6;font-weight:700">wallet.1shotapi.com</a> and connect with your passkey.</div>';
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

async function createWalletFlow() {
  const box = modal(`<h3>Create your 1Shot wallet</h3>
    <p style="font:500 12px/1.6 Inter,sans-serif;color:var(--t-muted,#64748b)">AssetPulse uses 1Shot for your embedded wallet. Approve wallet creation once with your passkey. The wallet runs on Arbitrum One (chain 42161).</p>
    <div class="ap-os-embed" data-os-embed></div>
    <div class="ap-os-state" data-os-state>Opening 1Shot wallet…</div>
    <div class="ap-os-row"><button type="button" class="ap-os-btn" data-os-create>Approve with passkey</button><button type="button" class="ap-os-btn alt" data-os-close>Close</button></div>`);
  const host = box.querySelector('[data-os-embed]');
  const stateEl = box.querySelector('[data-os-state]');
  box.querySelector('[data-os-close]').onclick = () => box.remove();
  const p = await ensureProxy(host);
  stateEl.textContent = p ? 'Tap “Approve with passkey” to create your 1Shot wallet.' : 'Embedded wallet unavailable — open wallet.1shotapi.com.';
  box.querySelector('[data-os-create]').onclick = async () => {
    if (!p) return;
    stateEl.textContent = 'Waiting for your passkey approval…';
    try {
      await switchArbitrum(p);
      const accounts = await p.ethereum.request({ method: 'eth_requestAccounts' });
      const addr = Array.isArray(accounts) && accounts[0] ? String(accounts[0]) : '';
      if (!/^0x[a-fA-F0-9]{40}$/.test(addr)) throw new Error('No wallet address returned by 1Shot.');
      const r = await api('/api/oneshot/wallet', { method: 'POST', body: JSON.stringify({ address: addr, walletId: 'ows' }) });
      walletState.address = addr;
      walletState.balance = Number(r && r.balance_usdt) || 0;
      stateEl.textContent = '1Shot wallet ready: ' + addr.slice(0, 6) + '…' + addr.slice(-4);
      toast('1Shot wallet created and linked to your account.', 'ok');
      setTimeout(() => { box.remove(); renderAll(true); }, 700);
    } catch (e) {
      stateEl.textContent = (e && e.message) || 'Wallet creation was cancelled.';
    }
  };
}

function openEmbedded(mode) {
  const title = mode === 'buy' ? 'Buy USDT with 1Shot' : mode === 'topup' ? 'Top up from your 1Shot wallet' : '1Shot embedded wallet';
  const box = modal(`<h3>${title}</h3>
    <p style="font:500 12px/1.6 Inter,sans-serif;color:var(--t-muted,#64748b)">${mode === 'buy' ? 'Buy USDT directly into your own 1Shot wallet on Arbitrum. We record your balance before the purchase and detect the new USDT automatically.' : 'Your 1Shot embedded wallet (ASSETPULSE) — Arbitrum One · chain 42161.'}</p>
    <div class="ap-os-embed" data-os-embed></div>
    <div class="ap-os-state" data-os-state>Opening 1Shot wallet…</div>
    <div class="ap-os-row"><button type="button" class="ap-os-btn alt" data-os-close>Close</button></div>`);
  const host = box.querySelector('[data-os-embed]');
  const stateEl = box.querySelector('[data-os-state]');
  box.querySelector('[data-os-close]').onclick = () => { box.remove(); renderAll(true); };
  ensureProxy(host).then(async (p) => {
    if (!p) { stateEl.textContent = 'Embedded wallet unavailable in this browser.'; return; }
    await switchArbitrum(p);
    stateEl.textContent = '1Shot wallet ready · Arbitrum One.';
    if (mode === 'buy') startBuyWatch(box, stateEl);
  });
}

async function startBuyWatch(box, stateEl) {
  let before = walletState.balance;
  try { const w = await loadWallet(true); before = Number(w.balance) || 0; } catch (_) {}
  stateEl.textContent = 'Waiting for balance · balance before: ' + before.toFixed(6) + ' USDT';
  let stopped = false;
  const stop = () => { stopped = true; };
  box.addEventListener('click', (e) => { if (e.target === box || e.target.hasAttribute('data-os-close')) stop(); });
  const poll = async () => {
    if (stopped || !document.body.contains(box)) return;
    try {
      const r = await api('/api/oneshot/balance?t=' + Date.now());
      const now = Number(r && r.balance_usdt) || 0;
      walletState.balance = now;
      stateEl.textContent = 'Waiting for balance · now: ' + now.toFixed(6) + ' USDT';
      if (now > before + 1e-6) {
        const bought = Math.round((now - before) * 1e6) / 1e6;
        stop();
        box.remove();
        sendModal(bought, true);
        return;
      }
    } catch (_) {}
    setTimeout(poll, 5000);
  };
  setTimeout(poll, 5000);
}

function sendModal(presetAmount, fromBuy) {
  const initial = Number(presetAmount || 0);
  const box = modal(`<h3>Send deposit to AssetPulse</h3>
    <p style="font:500 12px/1.6 Inter,sans-serif;color:var(--t-muted,#64748b)">${fromBuy ? `You successfully purchased <b>${initial.toFixed(6)} USDT</b>. Click the button to send to your AssetPulse 1Shot wallet balance!` : 'Send USDT on Arbitrum One from your 1Shot wallet to the AssetPulse admin address. Approve once with your passkey.'}</p>
    <label style="font:700 10.5px Inter,sans-serif;color:var(--t-muted,#64748b);display:block;margin-top:10px">AMOUNT (USDT)</label>
    <input type="number" min="0.000001" step="0.000001" value="${initial > 0 ? initial.toFixed(6) : ''}" data-os-amt />
    <div class="ap-os-row"><span class="ap-os-pill">Network: Arbitrum One · chain 42161</span></div>
    <div class="ap-os-row"><span class="ap-os-pill">To: ${esc(walletState.adminEvm)}</span></div>
    <div class="ap-os-row" data-os-fee style="font:600 11.5px Inter,sans-serif;color:var(--t-text,#111418)">Fetching 1Shot relayer fee quote…</div>
    <div class="ap-os-row" data-os-net style="font:700 12px Inter,sans-serif;color:var(--t-accent,#5b21b6)"></div>
    <div class="ap-os-state" data-os-state>${fromBuy ? 'SEND DEPOSIT — approve once with your passkey.' : 'Enter an amount and approve with your passkey.'}</div>
    <div class="ap-os-row"><button type="button" class="ap-os-btn" data-os-send>${fromBuy ? 'SEND DEPOSIT' : 'Send deposit'}</button><button type="button" class="ap-os-btn alt" data-os-close>Cancel</button></div>`);
  const stateEl = box.querySelector('[data-os-state]');
  const btn = box.querySelector('[data-os-send]');
  const amtEl = box.querySelector('[data-os-amt]');
  const feeEl = box.querySelector('[data-os-fee]');
  const netEl = box.querySelector('[data-os-net]');
  let quote = null;
  const quoteSeq = { n: 0 };
  const refreshQuote = async () => {
    const amount = Number(amtEl.value);
    if (!(amount > 0)) { feeEl.textContent = 'Enter an amount to quote the relayer fee.'; netEl.textContent = ''; quote = null; return; }
    const seq = ++quoteSeq.n;
    feeEl.textContent = 'Fetching 1Shot relayer fee quote…';
    try {
      const q = await api('/api/oneshot/fee-quote?amount=' + encodeURIComponent(String(amount)));
      if (seq !== quoteSeq.n) return;
      const fee = Math.max(0, Number(q && q.fee_usdt) || 0);
      const net = Math.max(0, Math.round((amount - fee) * 1e6) / 1e6);
      quote = { amount, fee, net, source: (q && q.source) || 'fallback', note: (q && q.note) || '' };
      feeEl.textContent = `Relayer fee: ${fee.toFixed(6)} USDT (${(quote.source === 'oneshot-api' || quote.source === 'oneshot-relayer') ? 'live 1Shot quote' : 'gas estimate'})`;
      netEl.textContent = `Net send amount: ${net.toFixed(6)} USDT · you receive ${net.toFixed(6)} USDT`;
      stateEl.textContent = quote.note || (fromBuy ? 'SEND DEPOSIT — approve once with your passkey.' : 'Approve once with your passkey to send the net amount.');
    } catch (e) {
      if (seq !== quoteSeq.n) return;
      const fee = 0;
      quote = { amount, fee, net: amount, source: 'fallback', note: 'Fee quote unavailable — sending full amount.' };
      feeEl.textContent = 'Relayer fee quote unavailable — fallback: 0 USDT fee.';
      netEl.textContent = `Net send amount: ${amount.toFixed(6)} USDT`;
    }
  };
  amtEl.addEventListener('change', refreshQuote);
  amtEl.addEventListener('input', () => { clearTimeout(amtEl._qt); amtEl._qt = setTimeout(refreshQuote, 500); });
  refreshQuote();
  box.querySelector('[data-os-close]').onclick = () => box.remove();
  btn.onclick = async () => {
    if (btn.disabled) return;
    const typed = Number(amtEl.value);
    if (!(typed > 0)) { stateEl.textContent = 'Enter an amount to send.'; return; }
    if (!quote || quote.amount !== typed) await refreshQuote();
    const amount = quote ? quote.net : typed;
    if (!(amount > 0)) { stateEl.textContent = 'Amount is too small after the relayer fee.'; return; }
    btn.disabled = true; btn.textContent = 'Sending, do not close…';
    stateEl.textContent = 'Sending, do not close…';
    try {
      if (!proxyReady || !proxy) {
        const host = document.createElement('div');
        host.style.cssText = 'position:fixed;left:-9999px;top:0;width:380px;height:620px';
        document.body.appendChild(host);
        await ensureProxy(host);
      }
      if (!proxy) throw new Error('1Shot wallet is not connected.');
      await switchArbitrum(proxy);
      const accounts = await proxy.ethereum.request({ method: 'eth_requestAccounts' });
      const from = Array.isArray(accounts) && accounts[0] ? String(accounts[0]) : walletState.address;
      if (!from) throw new Error('No 1Shot wallet address.');
      const units = BigInt(Math.round(amount * 1e6));
      const data = '0xa9059cbb' + walletState.adminEvm.toLowerCase().replace(/^0x/, '').padStart(64, '0') + units.toString(16).padStart(64, '0');
      stateEl.textContent = 'Sending, do not close… approve with your passkey.';
      const txHash = await proxy.ethereum.request({ method: 'eth_sendTransaction', params: [{ from, to: walletState.contract, data, chainId: '0xa4b1' }] });
      if (!txHash) throw new Error('1Shot did not return a transaction hash.');
      stateEl.textContent = 'Confirming on Arbitrum… ' + String(txHash).slice(0, 12) + '…';
      const r = await api('/api/oneshot/verify-tx', { method: 'POST', body: JSON.stringify({ txHash, amount }) });
      if (r && r.ok) {
        stateEl.textContent = `Credited ${Number(r.amount || amount).toFixed(6)} USDT to Portfolio.`;
        toast(`Credited ${Number(r.amount || amount).toFixed(6)} USDT to your portfolio.`, 'ok');
        try { localStorage.setItem('ap_deposit_asset', 'USDT'); } catch (_) {}
        await loadWallet(true);
        setTimeout(() => { box.remove(); renderAll(true); }, 1400);
      } else {
        stateEl.textContent = 'Submitted · ' + (r && r.message || 'waiting for confirmation') + ' — refreshing…';
        setTimeout(async () => {
          try {
            const st = await api('/api/oneshot/status?txHash=' + encodeURIComponent(txHash));
            if (st && st.credited) { stateEl.textContent = `Credited ${Number(st.amount || amount).toFixed(6)} USDT to Portfolio.`; await loadWallet(true); setTimeout(() => { box.remove(); renderAll(true); }, 1200); return; }
          } catch (_) {}
          stateEl.textContent = 'Submitted · waiting for confirmation on Arbitrum. TXID: ' + txHash;
        }, 3000);
      }
    } catch (e) {
      stateEl.textContent = (e && e.message) || 'Send failed — try again.';
      btn.disabled = false; btn.textContent = fromBuy ? 'SEND DEPOSIT' : 'Send deposit';
    }
  };
}

function oneShotCardHtml(compact) {
  const addr = walletState.address;
  if (!addr) {
    return `<div class="ap-os-card" data-oneshot-card data-oneshot-create-state>
      <div class="cap">1SHOT wallet · USDT Arbitrum</div>
      <div class="amt" data-os-balance>0.00 <span style="font-size:13px;font-weight:700">USDT</span></div>
      <div class="sub" style="font-weight:700;color:var(--t-heading,#fff);margin-top:6px">Create your 1SHOT wallet</div>
      <div class="sub">Approve once with your passkey to create your embedded 1Shot wallet on Arbitrum One (chain 42161). You can retry anytime.</div>
      <div class="ap-os-actions">
        <button type="button" class="ap-os-btn" data-os-create>Approve with passkey · Create 1SHOT wallet</button>
      </div>
    </div>`;
  }
  return `<div class="ap-os-card" data-oneshot-card>
    <div class="cap">1SHOT wallet · USDT Arbitrum</div>
    <div class="amt" data-os-balance>${Number(walletState.balance).toFixed(2)} <span style="font-size:13px;font-weight:700">USDT</span></div>
    <div class="sub">Wallet ${esc(addr.slice(0, 6) + '…' + addr.slice(-4))} · Arbitrum One (42161)</div>
    <div class="addr">${esc(addr)}</div>
    <div class="sub" style="margin-top:6px">Top up account from your 1Shot wallet · Buy, Sell/Send or TOP UP below.</div>
    <div class="ap-os-actions">
      <button type="button" class="ap-os-btn" data-os-buy>Buy</button>
      <button type="button" class="ap-os-btn alt" data-os-send-open>Sell/Send</button>
      <button type="button" class="ap-os-btn alt" data-os-topup>TOP UP</button>
    </div>
  </div>`;
}

function wireCard(root) {
  root.querySelectorAll('[data-os-create]').forEach((b) => { b.onclick = createWalletFlow; });
  root.querySelectorAll('[data-os-buy]').forEach((b) => { b.onclick = () => openEmbedded('buy'); });
  root.querySelectorAll('[data-os-topup]').forEach((b) => { b.onclick = () => openEmbedded('topup'); });
  root.querySelectorAll('[data-os-send-open]').forEach((b) => { b.onclick = () => sendModal('', false); });
}

function renderDepositPage() {
  const hero = document.querySelector('[data-oneshot-hero]');
  if (hero && !hero.dataset.osDone) {
    hero.dataset.osDone = '1';
    hero.innerHTML = oneShotCardHtml(false);
    wireCard(hero);
  } else if (hero) {
    const bal = hero.querySelector('[data-os-balance]');
    if (bal) bal.innerHTML = `${Number(walletState.balance).toFixed(2)} <span style="font-size:13px;font-weight:700">USDT</span>`;
    if (!hero.querySelector('[data-oneshot-card]')) { hero.innerHTML = oneShotCardHtml(false); wireCard(hero); }
  }
  renderDirectPanel();
}

function renderDirectPanel() {
  const host = document.querySelector('#view');
  if (!host) return;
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
      const opt = document.createElement('option'); opt.value = '1SHOT'; opt.textContent = '1SHOT';
      sel.insertBefore(opt, sel.firstChild);
    }
    if (!walletState.address && !localStorage.getItem('ap_deposit_asset')) {
      try { localStorage.setItem('ap_deposit_asset', '1SHOT'); } catch (_) {}
      sel.value = '1SHOT';
      const card = sel.closest('.grad-card') || sel.closest('.card');
      if (card && !card.dataset.osCard) { card.dataset.osCard = '1'; card.innerHTML = oneShotCardHtml(true); wireCard(card); }
    }
    const cur = sel.value;
    if (cur === '1SHOT') {
      const card = sel.closest('.grad-card') || sel.closest('.card');
      if (card && !card.dataset.osCard) {
        card.dataset.osCard = '1';
        card.innerHTML = oneShotCardHtml(true);
        wireCard(card);
      }
    }
  }
  // Insert a 1SHOT card into dashboard if not present and no dropdown card replaced
  if (!view.querySelector('[data-oneshot-dash]')) {
    const grid = view.querySelector('.grid.gap-3.sm\\:grid-cols-2');
    if (grid) {
      const wrap = document.createElement('div');
      wrap.setAttribute('data-oneshot-dash', '1');
      wrap.innerHTML = oneShotCardHtml(true);
      wireCard(wrap);
      grid.insertBefore(wrap, grid.firstChild);
    }
  }
  // default asset for new accounts
  try {
    if (!localStorage.getItem('ap_deposit_asset')) localStorage.setItem('ap_deposit_asset', '1SHOT');
  } catch (_) {}
  // Wallet creation is offered on the dashboard card (not forced): users can create or retry anytime.
  try { sessionStorage.removeItem('ap_just_signed_up'); } catch (_) {}
}

function renderAll(force) {
  if (busyRender) return;
  busyRender = true;
  setTimeout(async () => {
    try {
      injectCss();
      const p = (location.pathname || '/').replace(/\/+$/, '') || '/';
      if (p === '/' || p === '/dashboard' || p === '/deposit') {
        await loadWallet(!!force);
        renderDashboard();
      }
    } finally { busyRender = false; }
  }, 120);
}


/* ---- Signup: create the 1Shot wallet right after account creation (one passkey approval).
   If the user cancels, resolves false and signup continues; dashboard retries. ---- */
export async function oneshotSignupCreate() {
  injectCss();
  const box = modal(`<h3>Create your 1Shot wallet</h3>
    <p style="font:500 12px/1.6 Inter,sans-serif;color:var(--t-muted,#64748b)">Your AssetPulse account is ready. Approve wallet creation once with your passkey — your 1Shot wallet runs on Arbitrum One (chain 42161) and is linked to this account.</p>
    <div class="ap-os-embed" data-os-embed></div>
    <div class="ap-os-state" data-os-state>Opening 1Shot wallet…</div>
    <div class="ap-os-row"><button type="button" class="ap-os-btn" data-os-create>Approve with passkey</button><button type="button" class="ap-os-btn alt" data-os-skip>Skip for now</button></div>`);
  const host = box.querySelector('[data-os-embed]');
  const stateEl = box.querySelector('[data-os-state]');
  return await new Promise((resolve) => {
    let done = false;
    const finish = (val) => { if (done) return; done = true; try { box.remove(); } catch (_) {} resolve(val); };
    box.querySelector('[data-os-skip]').onclick = () => finish(false);
    box.addEventListener('click', (e) => { if (e.target === box) finish(false); });
    ensureProxy(host).then((p) => {
      if (!p) { stateEl.textContent = 'Embedded wallet unavailable — you can create it later from the dashboard.'; return; }
      stateEl.textContent = 'Tap “Approve with passkey” to create your 1Shot wallet.';
      box.querySelector('[data-os-create]').onclick = async () => {
        stateEl.textContent = 'Waiting for your passkey approval…';
        try {
          await switchArbitrum(p);
          const accounts = await p.ethereum.request({ method: 'eth_requestAccounts' });
          const addr = Array.isArray(accounts) && accounts[0] ? String(accounts[0]) : '';
          if (!/^0x[a-fA-F0-9]{40}$/.test(addr)) throw new Error('No wallet address returned by 1Shot.');
          const r = await api('/api/oneshot/wallet', { method: 'POST', body: JSON.stringify({ address: addr, walletId: 'ows' }) });
          walletState.address = addr;
          walletState.balance = Number(r && r.balance_usdt) || 0;
          try { sessionStorage.setItem('ap_os_prompted', '1'); } catch (_) {}
          stateEl.textContent = '1Shot wallet linked: ' + addr.slice(0, 6) + '…' + addr.slice(-4);
          toast('1Shot wallet created and linked to your account.', 'ok');
          setTimeout(() => finish(true), 500);
        } catch (e) {
          stateEl.textContent = (e && e.message) || 'Wallet creation was cancelled — you can retry from the dashboard.';
        }
      };
    });
  });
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
window.__apOneShotSignup = oneshotSignupCreate;
window.__apOneShotLogin = oneshotLogin;

window.addEventListener('ap:oneshot-open', () => openEmbedded('topup'));
window.addEventListener('ap:oneshot-buy', () => openEmbedded('buy'));
const mo = new MutationObserver(() => renderAll(false));
try { mo.observe(document.body, { childList: true, subtree: true }); } catch (_) {}
let lastPath = location.pathname;
setInterval(() => { if (location.pathname !== lastPath) { lastPath = location.pathname; renderAll(true); } }, 800);
window.addEventListener('load', () => renderAll(true));
setTimeout(() => renderAll(true), 600);
setTimeout(() => renderAll(true), 1800);
