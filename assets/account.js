import './video-controls.js?v=41';

/* Assetpulse — investor portal + admin views */
import { api, toast, esc, fmtUSD, fmtNum, pct, dateShort, t, ICONS, planCard, applyLang, applyContent, b64uEnc, b64uDec, registerPasskey } from './app.js?v=62';
import { renderInvestCard, renderPoolResultsCard, injectStyles as injectInvestStyles } from './invest-card.js?v=39';
import { renderPortal, renderCapitalSourcesCard, renderIndexFeeCard, renderTradeResultsCard } from './portal-admin.js?v=33';
import { EXTRA_VIEWS, EXTRA_ADMIN_TABS, openWheelModal, readImage } from './extras.js?v=79';
import { verifiedMark } from './verified.js?v=1';
import { applyTierTheme, tierPill, tierNameOf, TIER_LABELS } from './tier.js?v=1';
import { renderBook } from './book.js?v=30';
import { renderLedgerCard, injectLedgerStyles, renderMilestonePanel } from './ledger-card.js?v=37';
import { renderTrainEmran } from './train-emran.js?v=7';
import { PROVIDER_DEFAULTS, tDep, detectDepositLang, paymentMethodsForCountry, normalizeProviders, filterProviders, createProviderDropdown, providerLogoHtml, injectDepositStyles, copyToClipboard, openProviderInTab, closeProviderInTab } from './deposit-ui.js?v=20';
import { CURRENCIES, findCurrencyForCountry, currencyRegion, createCurrencyDropdown } from './currencies.js?v=1';

/* a person's picture wherever a list names them: their own upload, or initials */
const avatarHtml = (u, px = 28) => {
  const size = Number(px) || 28;
  const initials = String((u && (u.full_name || u.username || u.email)) || 'A').trim().slice(0, 2).toUpperCase();
  const style = `width:${size}px;height:${size}px;min-width:${size}px`;
  if (u && u.avatar) {
    return `<img src="${esc(u.avatar)}" alt="" loading="lazy" class="rounded-full object-cover bg-page" style="${style}" />`;
  }
  return `<span class="grid place-items-center rounded-full bg-[#eef2f8] text-[${Math.max(9, Math.round(size / 2.6))}px] font-bold text-[#41556f]" style="${style}">${esc(initials)}</span>`;
};

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

/* Admin-only: edit one ledger entry from the account History page. Balances are
   derived from the ledger, so the correction lands on the next render. */
document.addEventListener('click', async (ev) => {
  const btn = ev.target.closest && ev.target.closest('[data-ledger-edit]');
  if (!btn) return;
  const id = btn.dataset.ledgerEdit;
  const amount = prompt('New amount for this ledger entry (negative to debit). Leave empty to keep it.', '');
  const bucket = prompt('Bucket (capital, wab, bonus, deposit). Leave empty to keep it.', '');
  const kind = prompt('Type / kind shown to the investor (e.g. deposit, payout, adjustment). Leave empty to keep it.', '');
  const note = prompt('Note shown to the investor. Leave empty to keep it.', '');
  /* the entry's original date is never sent: editing an amount, type or note
     must not move the activity to today */
  try {
    await api('/api/admin/ledger', { method: 'POST', body: JSON.stringify({
      id: +id,
      amount: amount === '' ? undefined : amount,
      bucket: bucket || undefined,
      kind: kind || undefined,
      note: note || undefined,
    }) });
    toast('Ledger entry updated.');
    location.reload();
  } catch (err) { toast(err.message, 'err'); }
});


/* When an admin uses "Login as user", keep their own session token and show a
   fixed way back to the admin console on every investor page. */
async function paintReturnToAdmin() {
  if (typeof document === 'undefined') return;
  const drop = () => {
    const ex = document.querySelector('[data-return-admin]');
    if (ex) ex.remove();
  };
  let token = '';
  try { token = sessionStorage.getItem('ap_admin_token') || ''; } catch (_) {}
  if (!token || location.pathname.startsWith('/admin')) { drop(); return; }
  /* the token alone is not enough — it must still be an admin session, so an
     investor never sees this button on a device where an operator once used
     "Login as user" */
  let admin = false;
  let checked = false;
  try {
    const r = await fetch('/api/session/admin-check', {
      method: 'POST',
      credentials: 'same-origin',
      cache: 'no-store',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ token })
    }).then((x) => x.json());
    checked = true;
    admin = !!(r && r.admin);
  } catch (_) {
    /* offline: keep the way back rather than strand the operator */
    admin = true;
  }
  if (checked && !admin) {
    try { sessionStorage.removeItem('ap_admin_token'); } catch (_) {}
    drop();
    return;
  }
  if (document.querySelector('[data-return-admin]')) return;
  const b = document.createElement('button');
  b.type = 'button';
  b.setAttribute('data-return-admin', '1');
  b.textContent = '← Return to admin panel';
  b.style.cssText = 'position:fixed;left:12px;bottom:12px;z-index:2147483000;padding:10px 14px;border-radius:999px;background:#1b2330;color:#fff;font:700 12px Inter,sans-serif;box-shadow:0 10px 24px rgba(0,0,0,.28);border:1px solid rgba(255,255,255,.18);cursor:pointer';
  b.onclick = async () => {
    b.disabled = true; b.textContent = 'Returning…';
    try {
      const r = await api('/api/admin/return', { method: 'POST', body: JSON.stringify({ token }) });
      /* confirm the restored session really is the admin before leaving — a
         stale token must never drop the operator on "restricted" */
      let me = null;
      for (let i = 0; i < 3 && !(me && me.user); i++) {
        me = await fetch('/api/me', { credentials: 'same-origin', cache: 'no-store' }).then((x) => x.json()).catch(() => null);
      }
      if (!me || !me.user || me.user.role !== 'admin') throw new Error('That admin session has expired — sign in as admin again.');
      try { sessionStorage.removeItem('ap_admin_token'); } catch (_) {}
      location.href = r.redirect || '/admin';
    } catch (e) {
      try { sessionStorage.removeItem('ap_admin_token'); } catch (_) {}
      b.remove();
      toast(e.message || 'Could not return to the admin panel.', 'err');
    }
  };
  document.body.appendChild(b);
}
if (typeof document !== 'undefined') {
  const run = () => { paintReturnToAdmin().catch(() => {}); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run);
  else run();
}

/* Labels are the canonical ones from ./tier.js — the same the server writes in
   users.tier and returns as tierName; no page keeps its own copy. */
const TIER = Object.fromEntries(Object.entries(TIER_LABELS).map(([k, label]) => [k, {
  label, cls: `tier-${k}`, star: k !== 'free',
}]));

const view = (html) => {
  const host = $('#view');
  host.innerHTML = html;
  applyLang();
  applyContent();
  return host;
};

function gate(message = 'Please sign in to open your account.') {
  return view(`
    <div class="mx-auto max-w-md">
      <div class="card card-pad text-center">
        <h1 class="display text-[18px] font-bold">Sign in required</h1>
        <p class="mt-2 text-[12.5px] text-muted">${esc(message)}</p>
        <div class="mt-5 flex justify-center gap-2">
          <a class="btn btn-dark btn-sm" href="/login">Sign in</a>
          <a class="btn btn-ghost btn-sm" href="/signup">Create account</a>
        </div>
      </div>
    </div>`);
}

function loading() {
  return view(`<div class="mx-auto max-w-md space-y-3"><div class="h-20 skeleton"></div><div class="h-40 skeleton"></div></div>`);
}

function balCard({ cls, label, primary, secondary, note }) {
  return `<div class="grad-card ${cls}">
    <div class="cap">${label}</div>
    <div class="amt numeric">${primary}</div>
    <div class="usd numeric">${secondary}</div>
    <div class="note">${note}</div>
  </div>`;
}

/* Verification mark lives in ./verified.js so the dashboard, settings card,
   app sidebar and admin Users list all render the exact same badge. */

const qa = (href, label, icon, tone = 'blue', extra = '') => `
  <a class="quick-tile" href="${href}" ${extra}>
    <span class="quick-ico bg-${tone}/10 text-${tone}">${ICONS[icon] || ICONS.wallet}</span>
    <span class="text-[11px] leading-tight">${label}</span>
  </a>`;

/* The Deposit tile carries a count only for deposits the investor really
   submitted and that are still waiting for an admin decision. Declined or
   already-settled deposits never add to it. */
const qaDeposit = (d) => {
  const n = Number(d && d.pendingDeposits) || 0;
  const badge = n > 0
    ? `<span style="display:inline-grid;place-items:center;min-width:16px;height:16px;margin-left:4px;padding:0 4px;border-radius:99px;background:#1a6def;color:#fff;font:700 9.5px/16px Inter,sans-serif">${n > 9 ? '9+' : n}</span>`
    : '';
  return `<a class="quick-tile" href="/deposit">
    <span class="quick-ico bg-green/10 text-green">${ICONS.wallet}</span>
    <span class="text-[11px] leading-tight">${t('deposit')}${badge}</span>
  </a>`;
};

/* ------------------------------------------------------------ dashboard */

async function loadMe() {
  /* fresh: true bypasses the per-tab snapshot and the HTTP cache, so the tier
     this page paints is always the record the admin approval wrote */
  const data = await api('/api/me', { fresh: true });
  applyTierTheme(data && data.user ? data.user : null);
  return data;
}

const VIEWS = {};

/* The “Connect with a coin reverse agent” link the operator set in the admin
   panel (Admin → Settings → Button links, or the reversal agent link). Fetched
   once and reused, so the reversal page always has the current link. */
let agentLinkCache = null;
async function agentLink() {
  if (agentLinkCache !== null) return agentLinkCache;
  try {
    const c = await api('/api/public-config');
    const b = (c && c.buttons) || {};
    agentLinkCache = b['connect with a coin reverse agent'] || b['connect with a coin reversal agent']
      || b['open agent chat'] || b['connect with agent'] || '';
  } catch (_) { agentLinkCache = ''; }
  return agentLinkCache;
}

VIEWS.dashboard = async () => {
  loading();
  const d = await loadMe();
  if (!d.user) return gate();
  const u = d.user, b = d.balances;
  const px = b.prices;
  const asset = localStorage.getItem('ap_deposit_asset') || 'BTC';
  const units = b.units[asset] || 0;

  const tierLabel = tierNameOf(u);
  const unread = d.notifications.filter((n) => !n.read_at);

  const banners = [];
  if (d.draft) {
    banners.push(`<div class="banner-warn items-start">
      <span class="flex-1 text-[11.5px] leading-relaxed text-[#5b4a17]">
        <b>You have an unfinished deposit.</b> ${fmtNum(d.draft.amount, d.draft.asset === 'USDT' ? 2 : 6)} ${esc(d.draft.asset)} was saved at step ${d.draft.step} of 2.
      </span>
      <a class="banner-btn" href="/deposit?resume=1">Proceed</a>
      <button class="shrink-0 text-[#c4ad63]" data-dismiss-draft aria-label="Dismiss">✕</button>
    </div>`);
  }
  if (!u.emailVerified) {
    banners.push(`<div class="banner-warn items-start">
      <span class="flex-1 text-[11.5px] leading-relaxed text-[#5b4a17]"><b>Verify your email</b> to secure your account and unlock every feature. ${u.canTransact ? 'Deposits and withdrawals are already open to you.' : 'We sent a link to ' + esc(u.email) + '.'}</span>
      <button class="banner-btn" data-resend>Resend link</button>
    </div>`);
  }
  if (unread.length) {
    const n = unread[0];
    banners.push(`<div class="card mt-3 flex items-start gap-3 border-l-4 border-l-blue p-3.5">
      <div class="flex-1">
        <div class="text-[11px] font-semibold text-blue">${esc(n.title)}</div>
        <div class="mt-0.5 text-[11.5px] text-muted">${esc(n.body || '')}</div>
      </div>
      ${n.action_url ? `<a class="btn btn-blue btn-sm shrink-0" href="${n.action_url}">${esc(n.action_lbl || 'Open')}</a>` : ''}
    </div>`);
  }

  view(`
  <div class="mx-auto max-w-[900px] space-y-3">
    ${banners.join('')}

    <!-- fund account: one button, straight to the on-ramp -->
    <div class="card p-4" id="ap-fund-card">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="min-w-0 flex-1">
          <h2 class="display text-[13.5px] font-bold">Fund account</h2>
          <p class="mt-0.5 text-[11.5px] leading-relaxed text-muted">Buy and send crypto to the AssetPulse admin address to fund your account.</p>
        </div>
        <a class="btn btn-dark btn-sm shrink-0" href="/deposit">Fund account</a>
      </div>
    </div>

    <div id="ap-terms-host"></div>

    <!-- profile -->
    <div class="card p-4 tier-profile-card">
      <div class="flex items-center gap-3">
        <div class="relative">
          ${u.avatar
            ? `<img src="${u.avatar}" alt="" class="h-12 w-12 rounded-full object-cover ring-2 ring-white" />`
            : `<span class="grid h-12 w-12 place-items-center rounded-full bg-[#eef2f8] text-[15px] font-bold text-[#41556f]">${esc((u.fullName || u.username || 'A').slice(0, 2).toUpperCase())}</span>`}
          <span class="absolute -bottom-0.5 -right-0.5 grid h-4 w-4 place-items-center rounded-full bg-white text-[9px] text-green">●</span>
        </div>
        <div class="min-w-0 flex-1">
          <div class="flex flex-wrap items-center gap-1.5">
            <h1 class="display truncate text-[15px] font-bold">${esc(u.fullName)}</h1>
            ${verifiedMark(u.emailVerified, u.tier)}
            ${tierPill(u)}
          </div>
          <p class="mt-0.5 truncate text-[11.5px] text-muted">@${esc(u.username || '')} · ${esc(u.country || '—')} · ${u.since ? 'member since ' + dateShort(u.since) : 'new member'}</p>
        </div>
        <a class="btn btn-ghost btn-sm" href="/settings">${t('settings')}</a>
      </div>
    </div>

    <!-- balances -->
    <div class="grid gap-3 sm:grid-cols-2">
      <div class="grad-card grad-blue">
        <div class="flex items-start justify-between">
          <div class="cap">${t('deposit')} · ${asset}</div>
          <select class="asset-select" data-asset>
            ${['BTC', 'ETH', 'USDT', 'BNB'].map((a) => `<option ${a === asset ? 'selected' : ''}>${a}</option>`).join('')}
          </select>
        </div>
        <div class="amt numeric">${fmtNum(units, asset === 'USDT' ? 2 : 6)}</div>
        <div class="usd numeric">${fmtUSD(units * (px[asset] || 0))} USD</div>
        <div class="note">1 ${asset} ≈ ${fmtUSD(px[asset] || 0)} · ${t('available')}</div>
      </div>
      ${balCard({ cls: 'grad-teal', label: t('capital'), primary: fmtUSD(b.capital), secondary: 'investable balance', note: t('available') })}
      ${balCard({ cls: 'grad-purple', label: t('wab'), primary: fmtUSD(b.wab), secondary: 'withdrawal account balance', note: t('withdrawable') })}
      ${balCard({ cls: 'grad-gold', label: t('bonus'), primary: fmtUSD(b.bonus), secondary: 'referral & reward credits', note: `Transfer to ${t('capital')} or ${t('wab')}` })}
    </div>

    <p class="px-1 text-[10.5px] text-muted">Total account value ${fmtUSD(b.total)} · deposit ${fmtUSD(b.depositUsd)} + capital ${fmtUSD(b.capital)} + WAB ${fmtUSD(b.wab)} + bonus ${fmtUSD(b.bonus)}</p>

    <!-- slots + earnings -->
    <div class="grid gap-3 sm:grid-cols-2">
      <div class="slots-card p-4">
        <div class="flex items-start gap-3">
          <span class="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-green/10 text-green">${ICONS.bolt}</span>
          <div>
            <div class="display text-[13px] font-semibold">Reinvestment slots: ${d.slotsRemaining}/${(d.slots && d.slots.total) || 0} remaining</div>
            <div class="mt-0.5 text-[11px] text-muted">Your <b class="text-ink">${esc(tierLabel)}</b> tier includes ${(d.slots && d.slots.total) || 0} slot${((d.slots && d.slots.total) || 0) === 1 ? '' : 's'}. ${(d.slots && d.slots.exhausted)
              ? 'All slots are used — fund your account (deposit, transfer or admin top-up) to renew them.'
              : 'One slot is used each time a matured plan auto-reinvests. A new deposit renews them.'}</div>
          </div>
        </div>
      </div>
      <div class="card p-4">
        <div class="flex items-start justify-between">
          <div class="text-[12px] text-muted">Active plans</div>
          <span class="badge-on">${d.activeCount} running</span>
        </div>
        <div class="display numeric mt-1 text-[26px] font-bold text-blue">${fmtUSD(d.todayEstimate || 0)}</div>
        <div class="mt-0.5 text-[11px] text-muted">Live earnings today · pool rate ${pct((d.poolRate || 0) * 100, 3)}${d.poolDay ? ' · ' + dateShort(d.poolDay) : ''}</div>
      </div>
    </div>

    <!-- investor pool results by day (capital source visible) -->
    <div id="ap-pool-results"><div class="card p-4"><div class="h-[120px] skeleton"></div></div></div>

    <!-- company revenue + live earnings ledger -->
    <div id="ap-ledger"><div class="card p-4"><div class="h-[208px] skeleton"></div></div></div>

    <!-- quick actions -->
    <h2 class="display px-1 pt-2 text-[14px] font-bold">${t('quickActions')}</h2>
    <div class="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">
      ${qaDeposit(d)}
      ${qa('/invest', t('invest'), 'invest', 'blue')}
      ${qa('/stocks', 'Stocks', 'chart', 'green')}
      ${qa('/active-plans', t('activePlans'), 'chart', 'blue')}
      ${qa('/withdraw', t('withdraw'), 'withdraw', 'red')}
      ${qa('/convert', t('convert'), 'coins', 'blue')}
      ${qa('/transfer', t('transfer'), 'wallet', 'blue')}
      ${qa('/referrals', t('referrals'), 'link', 'purple')}
      ${qa('/portal', 'Asset portal', 'wallet', 'purple')}
      ${qa('/history', t('history'), 'docs', 'blue')}
      ${qa('/settings', t('settings'), 'shield', 'blue')}
      ${qa('/card', 'Card', 'card', 'blue')}
      ${qa('/upgrade', 'Upgrade account', 'bolt', 'purple')}
      ${qa('/loan', 'Loan', 'wallet', 'green')}
      ${qa('/programs', 'Programs', 'chart', 'purple')}
      ${qa('/community', 'Suggestions & reviews', 'docs', 'blue')}
      ${qa('/calculator', 'Exchange calculator', 'coins', 'blue')}
      ${qa('https://www.bybit.com/fiat/trade/express/home', 'Buy / sell crypto', 'coins', 'green', 'target="_blank" rel="noopener"')}
      ${qa('/faq', t('faq'), 'docs', 'purple')}
      ${qa('/legal', 'Terms / policy', 'shield', 'blue')}
      ${qa('/enquiry', 'Account enquiry', 'chat', 'green')}
      ${qa('/dispute', 'Dispute', 'chat', 'blue')}
      ${qa('/chat', 'Support chat', 'chat', 'green')}
      ${qa('/investors', 'Investors', 'users', 'blue')}
      ${u.role === 'admin' ? qa('/admin', 'Admin panel', 'shield', 'purple') : ''}
      <button class="quick-tile" data-livechat>
        <span class="quick-ico bg-green/10 text-green">${ICONS.chat}</span><span class="text-[11px]">${t('livechat')}</span>
      </button>
      <button class="quick-tile" data-install>
        <span class="quick-ico bg-blue/10 text-blue">${ICONS.download}</span><span class="text-[11px]">Install app</span>
      </button>
    </div>

    <!-- auto reinvest -->
    <div class="card flex items-center justify-between gap-3 p-4">
      <div>
        <div class="display text-[13px] font-semibold">${t('autoReinvest')}</div>
        <div class="mt-0.5 text-[11px] text-muted">When a plan matures, its capital is automatically rolled into a new cycle of the same plan.</div>
      </div>
      <button class="switch ${u.autoReinvest ? 'on' : ''}" data-autoreinvest aria-pressed="${u.autoReinvest}"><span></span></button>
    </div>

    <!-- referral -->
    <div class="card p-4">
      <div class="flex items-center justify-between">
        <div class="display text-[13px] font-semibold">Your referral link</div>
        <span class="badge-on">${fmtNum(d.referral.earned)} earned · ${d.referral.count} referred</span>
      </div>
      <div class="mt-2 flex gap-2">
        <input class="field text-[11.5px]" readonly value="${esc(`${location.origin}/signup?ref=${u.referralCode}`)}" data-ref-input />
        <button class="btn btn-dark btn-sm" data-copy>Copy</button>
      </div>
    </div>

    <!-- positions -->
    <div id="notifications" class="card p-4">
      <div class="flex items-center justify-between">
        <h2 class="display text-[14px] font-bold">Active investments</h2>
        <a class="text-[11.5px] font-medium text-blue" href="/invest">Open a plan</a>
      </div>
      ${(d.investments.filter((i) => i.status === 'active')).length
        ? d.investments.filter((i) => i.status === 'active').map((i) => {
            const prog = Math.min(100, Math.round((i.accrued_days / i.duration_days) * 100));
            return `<div class="border-b border-line/80 py-3 last:border-0">
              <div class="flex items-center justify-between gap-2">
                <div class="flex items-center gap-2"><span class="display text-[13px] font-semibold">${esc(i.plan)}</span><span class="risk-pill">Active</span></div>
                <span class="numeric text-[12.5px] font-semibold">${fmtUSD(i.principal)}</span>
              </div>
              <div class="mt-2 flex items-center gap-3">
                <div class="h-1.5 flex-1 overflow-hidden rounded-full bg-[#eef0f4]"><div class="h-full rounded-full bg-blue" style="width:${prog}%"></div></div>
                <span class="numeric text-[10.5px] text-muted">${i.accrued_pool_days || i.accrued_days}/${i.duration_days}d · ${fmtUSD(i.accrued_amount || 0)} earned</span>
              </div>
            </div>`;
          }).join('')
        : '<p class="py-4 text-[12px] text-muted">No active plans yet. Deposit, then open a strategy to see progress here.</p>'}
    </div>

    <!-- notifications list -->
    <div class="card p-4">
      <div class="flex items-center justify-between">
        <h2 class="display text-[14px] font-bold">Notifications</h2>
        <button class="text-[11.5px] font-medium text-blue" data-readall>Mark all read</button>
      </div>
      ${d.notifications.length
        ? d.notifications.slice(0, 6).map((n) => `<div class="border-b border-line/70 py-2.5 last:border-0 ${n.read_at ? 'opacity-60' : ''}">
            <div class="flex items-start justify-between gap-2">
              <div><div class="text-[12px] font-semibold">${esc(n.title)}</div><div class="text-[11px] text-muted">${esc(n.body || '')}</div></div>
              <span class="shrink-0 text-[10px] text-muted">${dateShort(n.created_at)}</span>
            </div>
          </div>`).join('')
        : '<p class="py-3 text-[12px] text-muted">Nothing yet.</p>'}
    </div>
  </div>`);

  // outstanding charge → pop-up with a Pay now button
  api('/api/charges').then(({ charges }) => {
    const due = (charges || []).filter((c) => c.status === 'pending');
    if (!due.length) return;
    if (sessionStorage.getItem('ap_charge_pop_' + due[0].id)) return;
    sessionStorage.setItem('ap_charge_pop_' + due[0].id, '1');
    const m = document.createElement('div');
    m.className = 'fixed inset-0 z-[70] grid place-items-center bg-black/45 p-4';
    m.innerHTML = `<div class="w-full max-w-[420px] rounded-2xl bg-white p-5 shadow-xl">
      <div class="flex items-center justify-between gap-2">
        <div class="display text-[16px] font-bold">You have a charge to settle</div>
        <span class="badge-warn">Due</span>
      </div>
      <p class="mt-2 text-[12px] leading-relaxed text-muted">${esc(due[0].title)} — <b>${fmtUSD(due[0].amount)}</b>.${due[0].reason ? ' ' + esc(due[0].reason) : ''}</p>
      <div class="mt-4 flex gap-2">
        <a class="btn btn-dark btn-sm flex-1" href="/charge?id=${due[0].id}">Pay now</a>
        <button class="btn btn-ghost btn-sm" data-close-charge>Later</button>
      </div>
    </div>`;
    document.body.appendChild(m);
    m.querySelector('[data-close-charge]').onclick = () => m.remove();
    m.querySelector('a').onclick = () => m.remove();
  }).catch(() => {});

  // company revenue chart + live earnings counter + live ROI per plan
  injectLedgerStyles();
  $$('[data-milestones]').forEach((el) => {
    const plan = active.find((x) => String(x.id) === el.dataset.milestones);
    if (plan) renderMilestonePanel(el, plan);
  });
  renderLedgerCard($('#ap-ledger'), { days: 30 }).catch((err) => {
    const el = $('#ap-ledger');
    if (el) el.innerHTML = `<div class="card p-4 text-[11.5px] text-muted">The revenue ledger is unavailable right now — ${esc(err.message)}</div>`;
  });

  // unfinished-deposit reminder: a real pop-up that returns the user to their last step
  if (d.draft && !sessionStorage.getItem('ap_draft_popup_' + d.draft.id)) {
    sessionStorage.setItem('ap_draft_popup_' + d.draft.id, '1');
    const modal = document.createElement('div');
    modal.className = 'fixed inset-0 z-[70] grid place-items-center bg-black/45 p-4';
    modal.innerHTML = `<div class="w-full max-w-[420px] rounded-2xl bg-white p-5 shadow-xl">
      <div class="display text-[16px] font-bold">You have an unfinished deposit</div>
      <p class="mt-2 text-[12px] leading-relaxed text-muted">You started a ${fmtNum(d.draft.amount, d.draft.asset === 'USDT' ? 2 : 6)} ${esc(d.draft.asset)} deposit and stopped at step ${d.draft.step} of 2. Continue where you left off?</p>
      <div class="mt-4 flex gap-2"><a class="btn btn-dark btn-sm flex-1" href="/deposit?resume=1">Proceed</a><button class="btn btn-ghost btn-sm" data-close-draft>Not now</button></div>
    </div>`;
    document.body.appendChild(modal);
    modal.querySelector('[data-close-draft]').onclick = () => modal.remove();
  }

  // interactions
  $('[data-asset]')?.addEventListener('change', (e) => {
    localStorage.setItem('ap_deposit_asset', e.target.value);
    VIEWS.dashboard();
  });
  $('[data-ref-input]') && ($('[data-copy]').onclick = async () => {
    try { await navigator.clipboard.writeText($('[data-ref-input]').value); toast('Referral link copied.'); }
    catch { toast('Copy failed — select the link manually.', 'err'); }
  });
  $('[data-autoreinvest]') && ($('[data-autoreinvest]').onclick = async (e) => {
    const btn = e.currentTarget;
    if (btn.dataset.busy === '1') return;
    const was = btn.classList.contains('on');
    const on = !was;
    btn.dataset.busy = '1';
    btn.classList.toggle('on', on);
    btn.setAttribute('aria-pressed', String(on));
    try {
      const r = await api('/api/prefs', { method: 'POST', body: JSON.stringify({ autoReinvest: on }) });
      const now = r && r.autoReinvest != null ? !!r.autoReinvest : on;
      btn.classList.toggle('on', now);
      btn.setAttribute('aria-pressed', String(now));
      toast(now
        ? 'Auto-reinvest is on — each matured plan rolls into a new cycle while a slot is free.'
        : 'Auto-reinvest is off — matured capital and profit will rest in your balance.');
    } catch (err) {
      btn.classList.toggle('on', was);
      btn.setAttribute('aria-pressed', String(was));
      toast(err.message || 'Could not change auto-reinvest.', 'err');
    } finally {
      btn.dataset.busy = '0';
    }
  });
  /* an admin can approve a deposit while this tab is in the background — when
     the investor comes back, their balances are re-read instead of showing the
     old deposit card */
  if (!window.__apVisBalances) {
    window.__apVisBalances = true;
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) return;
      const p = (location.pathname || '/').replace(/\/+$/, '') || '/';
      if (p === '/' || p === '/dashboard') {
        try { VIEWS.dashboard(); } catch (_) {}
      }
    });
  }

  $('[data-readall]') && ($('[data-readall]').onclick = async () => {
    try { await api('/api/notifications/read', { method: 'POST', body: '{}' }); VIEWS.dashboard(); } catch (err) { toast(err.message, 'err'); }
  });
  $('[data-dismiss-draft]') && ($('[data-dismiss-draft]').onclick = async () => {
    try { await api('/api/deposit/draft/dismiss', { method: 'POST' }); VIEWS.dashboard(); } catch (err) { toast(err.message, 'err'); }
  });
  $('[data-resend]') && ($('[data-resend]').onclick = async (e) => {
    e.currentTarget.disabled = true;
    try { const r = await api('/api/auth/resend', { method: 'POST' }); toast(r.message || 'Sent.'); }
    catch (err) { toast(err.message, 'err'); }
    finally { e.currentTarget.disabled = false; }
  });
  $('[data-livechat]') && ($('[data-livechat]').onclick = () => openChat());
  /* [data-install] buttons are wired once in app.js (installApp): browser
     install prompt when offered, otherwise the signed APK download. */
  document.querySelectorAll('[data-install]').forEach((b) => { b.hidden = false; });
  paintTermsNotices().catch(() => {});
};

/* ☑️ Admin terms checkbox: shown on the account screen and support chat. */
async function paintTermsNotices() {
  const host = document.getElementById('ap-terms-host');
  if (!host) return;
  let d = null;
  try { d = await api('/api/terms/mine'); } catch (_) { return; }
  const terms = (d && d.terms) || [];
  const pending = terms.filter((t) => t.status === 'pending');
  const accepted = terms.filter((t) => t.status === 'accepted').slice(0, 3);
  const show = pending.concat(accepted);
  if (!show.length) { host.innerHTML = ''; return; }
  host.innerHTML = show.map((t) => {
    const on = t.status === 'accepted';
    return `<div class="card p-4" data-term-card="${t.id}" style="${on ? 'opacity:.78' : 'border-color:#bfdbfe;background:#f8fbff'}">
      <div class="flex items-start gap-3">
        <input type="checkbox" data-term-check="${t.id}" ${on ? 'checked disabled' : ''} style="margin-top:3px;width:20px;height:20px;accent-color:#1a6def" />
        <div class="min-w-0 flex-1">
          <div class="display text-[13px] font-bold">☑️ ${on ? 'Terms accepted' : 'Please accept the terms'}</div>
          <div class="mt-1 text-[11.5px] leading-relaxed text-muted">${esc(t.message || '')}</div>
          ${on ? `<div class="mt-1 text-[10.5px] text-green font-semibold">Accepted${t.accepted_at ? ' · ' + dateShort(t.accepted_at) : ''} — admin notified ✓</div>` : '<div class="mt-1 text-[10.5px] text-muted">Tick the checkbox to accept and notify the admin team.</div>'}
        </div>
      </div>
    </div>`;
  }).join('');
  host.querySelectorAll('[data-term-check]').forEach((cb) => {
    cb.onchange = async () => {
      if (!cb.checked) return;
      cb.disabled = true;
      try {
        const r = await api('/api/terms/accept', { method: 'POST', body: JSON.stringify({ id: +cb.dataset.termCheck, via: 'account_screen' }) });
        toast(r.message || 'Terms accepted.');
        await paintTermsNotices();
      } catch (err) { cb.checked = false; cb.disabled = false; toast(err.message || 'Could not accept the terms.', 'err'); }
    };
  });
  const qid = new URLSearchParams(location.search).get('terms');
  if (qid) {
    const card = host.querySelector(`[data-term-card="${qid}"]`);
    if (card) setTimeout(() => { try { card.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (_) {} }, 350);
  }
}

function openChat() {
  /* One routing path for every support control: hand off to the Zoho
     chatbox driven by chat.js on every page. If chat.js has not installed yet
     (or a CSP/network error blocked it), keep the investor in the in-app case
     chat so support is never a dead end. */
  if (typeof window.openSupportChat === 'function' && window.__apChatBooted) {
    if (window.openSupportChat()) return;
  }
  if (typeof window.openSupportChat === 'function') {
    window.openSupportChat();
    return;
  }
  toast('Opening support chat…');
  location.href = '/chat';
}

/* Browser-side OCR fallback for payment slips. Tesseract.js is loaded from a
   CDN only when the server scanner asks for a clearer picture, so the normal
   path stays fast and the app can still read slips if the server OCR is down. */
async function readSlipTextLocal(dataUrl) {
  const load = () => new Promise((resolve, reject) => {
    if (window.Tesseract && typeof window.Tesseract.recognize === 'function') return resolve(window.Tesseract);
    const existing = document.querySelector('script[data-ap-tesseract]');
    if (existing) {
      existing.addEventListener('load', () => resolve(window.Tesseract));
      existing.addEventListener('error', () => reject(new Error('ocr_load_failed')));
      return;
    }
    const sc = document.createElement('script');
    sc.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';
    sc.async = true;
    sc.setAttribute('data-ap-tesseract', '1');
    sc.onload = () => resolve(window.Tesseract);
    sc.onerror = () => reject(new Error('ocr_load_failed'));
    document.head.appendChild(sc);
  });
  const T = await load();
  if (!T || typeof T.recognize !== 'function') throw new Error('ocr_unavailable');
  const timeout = new Promise((_, reject) => setTimeout(() => reject(new Error('ocr_timeout')), 28000));
  const work = T.recognize(dataUrl, 'eng', { logger: () => {} });
  const out = await Promise.race([work, timeout]);
  return String((out && out.data && out.data.text) || '').slice(0, 6000);
}

/* --------------------------------------------------------------- deposit */

VIEWS.deposit = async () => {
  injectDepositStyles();
  loading();
  const d = await loadMe();
  if (!d.user) return gate();
  if (!d.user.canTransact && !d.user.emailVerified) {
    return view(`<div class="mx-auto max-w-md"><div class="card card-pad text-center">
      <h1 class="display text-[18px] font-bold">Verify your account first</h1>
      <p class="mt-2 text-[12.5px] text-muted">Deposits unlock once your account is verified on the channel you chose at sign-up. Open the verification link sent to ${esc(d.user.email)} or start the Telegram bot.</p>
      <a class="btn btn-dark btn-sm mt-4 inline-block" href="/dashboard">Back to dashboard</a></div></div>`);
  }

  let providerResp = null;
  try { providerResp = await api('/api/providers'); } catch (_) { providerResp = null; }
  const rawList = providerResp && Array.isArray(providerResp.providers) ? providerResp.providers : PROVIDER_DEFAULTS;
  const providers = normalizeProviders(rawList.length ? rawList : PROVIDER_DEFAULTS);
  const TRC20_FALLBACK = 'TXzS6dbVyiw6Mb6gZCRHaxgmpsZjbP8FkP';
  const ARB_FALLBACK = '0xC52848f92e2a778E3099908F3e9c01c2106375E0';
  const BTC_FALLBACK = 'bc1q9kagvcva7wu35rwpcvh28f6vjp3xrxc6n7wxyt';
  const trc20Address = String((providerResp && (providerResp.admin_usdt_trc20 || providerResp.admin_trc20_address || providerResp.admin_wallet_address)) || TRC20_FALLBACK).trim();
  const arbAddress = String((providerResp && (providerResp.admin_usdt_arb || providerResp.admin_usdt_evm || providerResp.admin_usdt_bsc || providerResp.admin_evm_address)) || ARB_FALLBACK).trim();
  const btcAddress = String((providerResp && (providerResp.admin_btc_address || providerResp.admin_btc || providerResp.admin_btc_wallet)) || BTC_FALLBACK).trim();
  const solanaAddress = String((providerResp && providerResp.admin_usdt_solana) || '').trim();
  const walletFor = (network) => (network === 'solana' && solanaAddress) ? solanaAddress : ((network === 'btc' && btcAddress) ? btcAddress : ((network === 'arb' && arbAddress) ? arbAddress : trc20Address));
  let hist = null;
  try { hist = await api('/api/deposits'); } catch (_) {}
  const recent = (hist && hist.deposits || []).slice(0, 5);

  const accountCurrency = findCurrencyForCountry(d.user && d.user.country);
  let savedCurrency = '';
  try { savedCurrency = localStorage.getItem('ap_currency_' + (d.user.id || 'u')) || ''; } catch (_) {}
  const initialCurrency = CURRENCIES.some((c) => c.code === savedCurrency) ? savedCurrency : accountCurrency;
  const state = {
    currency: initialCurrency,
    country: currencyRegion(initialCurrency),
    countryTouched: false,
    method: 'all',
    selectedId: '',
    network: 'trc20',
    lang: 'en',
  };
  try { state.selectedId = localStorage.getItem('ap_selected_provider') || ''; } catch (_) {}
  state.lang = detectDepositLang(state.country, state.countryTouched);
  let pollTimer = null;
  const stopPoll = () => { if (pollTimer) { clearInterval(pollTimer); pollTimer = null; } };
  const host = $('#view');

  const saveSelected = () => { try { if (state.selectedId) localStorage.setItem('ap_selected_provider', state.selectedId); else localStorage.removeItem('ap_selected_provider'); } catch (_) {} };
  const saveCurrency = () => { try { localStorage.setItem('ap_currency_' + (d.user.id || 'u'), state.currency); } catch (_) {} };
  const tr = (k, vars) => tDep(state.lang, k, vars || {});
  const guide = (key, data) => { try { if (window.APSupport && window.APSupport.milestone) window.APSupport.milestone(key, data || {}); } catch (_) {} };
  const methodLabel = (m) => {
    if (m === 'all') return tr('allMethods');
    if (m === 'bank') return tr('bankTransfer');
    if (m === 'card') return tr('card');
    if (m === 'pix') return tr('pix');
    return m;
  };
  const payHint = () => {
    if (state.country === 'BR') return tr('payWithPix');
    if (state.method === 'bank') return tr('payWithBank');
    return state.lang === 'pt' ? 'Pagar com Cartão' : 'Pay with Card';
  };
  const depositBadge = (raw) => {
    const st = String(raw || '').trim().toLowerCase();
    if (['approved', 'completed', 'credited', 'complete'].includes(st)) return ['badge-live', 'Approved'];
    if (['declined', 'rejected', 'failed'].includes(st)) return ['badge-warn', 'Declined'];
    if (['processing', 'pending', 'review', 'under_review'].includes(st)) return ['badge-on', 'Pending'];
    return ['badge-on', st ? st.charAt(0).toUpperCase() + st.slice(1) : 'Pending'];
  };
  const depositAmount = (x) => {
    const asset = String(x.asset || 'USDT').toUpperCase();
    if (asset !== 'USDT' && asset !== 'USD' && Number(x.amount) > 0) return `${fmtNum(x.amount, 6)} ${asset}`;
    return fmtUSD(x.usd_value || x.amount || 0);
  };
  const recentHtml = () => recent.length ? `<div class="ap-dep-card">
      <h2 style="font-size:13.5px;font-weight:700">${esc(tr('recentDeposits'))}</h2>
      <div class="mt-2 divide-y divide-line">
        ${recent.map((x) => { const [cls, label] = depositBadge(x.status); return `<div class="flex flex-wrap items-center justify-between gap-2 py-2 text-[11.5px]">
          <div><b>${depositAmount(x)}</b> <span class="text-muted">· ${esc(x.method || 'crypto')} · ${dateShort(x.created_at)}</span></div>
          <span class="${cls}">${esc(label)}</span>
        </div>`; }).join('')}
      </div>
    </div>` : '';

  const detailHtml = (p) => {
    if (!p) return '';
    const warning = (p.id === 'paybis' && state.country === 'BR')
      ? (p.warning || 'Paybis may not be available in all Brazil regions. If Paybis blocks you, go Back to Providers and choose Fonbnk for Pix.')
      : '';
    const methods = (p.methods || []).map((m) => `<span class="ap-chip">${esc(m)}</span>`).join('');
    const countries = (p.countries || []).map((c) => `<span class="ap-chip">${esc(c)}</span>`).join('');
    return `<div class="ap-dep-card" data-provider-detail>
      <div class="ap-detail-head">
        ${providerLogoHtml(p, 54)}
        <div style="min-width:0;flex:1">
          <h2 style="font-size:17px;font-weight:800">${esc(p.name)}</h2>
          <div class="ap-dep-note" style="font-weight:600;color:#41556f">${esc(tr('bestFor'))}: ${esc(p.best_for || '—')}</div>
          <div class="ap-meta-row"><span class="ap-meta">★ ${Number(p.rating || 0).toFixed(1)}</span><span class="ap-meta">⏱ ${esc(p.time || '—')}</span></div>
        </div>
      </div>
      <p class="ap-dep-note" style="margin-top:10px;font-size:12px">${esc(p.description || '')}</p>
      <div class="ap-detail-grid">
        <div class="ap-detail-cell"><div class="k">${esc(tr('fee'))}</div><div class="v">${esc(p.fee || '—')}${p.fee_detail ? `<div class="ap-dep-note" style="font-weight:400;margin-top:2px">${esc(p.fee_detail)}</div>` : ''}</div></div>
        <div class="ap-detail-cell"><div class="k">${esc(tr('time'))}</div><div class="v">${esc(p.time || '—')}</div></div>
        <div class="ap-detail-cell"><div class="k">${esc(tr('rating'))}</div><div class="v">★ ${Number(p.rating || 0).toFixed(1)}</div></div>
        <div class="ap-detail-cell" style="grid-column:span 2"><div class="k">${esc(tr('methods'))}</div><div class="ap-chips" style="margin-top:4px">${methods || '—'}</div></div>
        <div class="ap-detail-cell"><div class="k">${esc(tr('countries'))}</div><div class="ap-chips" style="margin-top:4px">${countries || '—'}</div></div>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:12px">
        <span class="ap-chip" style="background:#ede9fe;color:#5b21b6;font-weight:700">1. ${esc(payHint())}</span>
        <span class="ap-chip" style="background:#ede9fe;color:#5b21b6;font-weight:700">2. ${esc(tr('withdrawTo'))}</span>
        <span class="ap-chip" style="background:#ede9fe;color:#5b21b6;font-weight:700">3. ${esc(tr('copyAddress'))}</span>
      </div>
      ${warning ? `<div class="ap-dep-warn" style="margin-top:12px">${esc(warning)}</div>` : ''}
      <button type="button" class="ap-dep-purple" style="margin-top:14px" data-continue="${esc(p.id)}">${esc(tr('continueWith', { provider: p.name }))}</button>
    </div>`;
  };

  const renderSlipUpload = () => {
    stopPoll();
    let slipData = '';
    let slipName = '';
    const netDefault = state.network === 'arb' ? 'arb' : (state.network === 'btc' ? 'btc' : (state.network === 'solana' && solanaAddress ? 'solana' : 'trc20'));
    host.innerHTML = `<div class="ap-dep mx-auto max-w-[680px] space-y-3">
      <button type="button" class="ap-ib-btn" data-slip-back>← ${esc(tr('backToProviders'))}</button>
      <div class="ap-dep-card">
        <h1 class="display" style="font-size:20px;font-weight:800">${esc(tr('cryptoSlipTitle'))}</h1>
        <p class="ap-dep-note" style="margin-top:8px;font-size:12.5px">${esc(tr('cryptoSlipIntro'))}</p>
        <div style="margin-top:12px">
          <label class="ap-dep-label" for="ap-slip-network">${esc(tr('cryptoSlipNetwork'))}</label>
          <select class="ap-dep-select" id="ap-slip-network" data-slip-network>
            <option value="trc20" ${netDefault === 'trc20' ? 'selected' : ''}>${esc(tr('networkTrc20'))}</option>
            <option value="arb" ${netDefault === 'arb' ? 'selected' : ''}>${esc(tr('networkArb'))}</option>
            <option value="btc" ${netDefault === 'btc' ? 'selected' : ''}>${esc(tr('networkBtc'))}</option>
            ${solanaAddress ? `<option value="solana" ${netDefault === 'solana' ? 'selected' : ''}>${esc(tr('networkSolana'))}</option>` : ''}
          </select>
        </div>
        <div class="ap-slip-box">
          <label class="ap-dep-label">${esc(tr('cryptoSlipUpload'))}</label>
          <input type="file" accept="image/png,image/jpeg,image/webp" data-slip-file style="display:none" />
          <button type="button" class="ap-ib-btn" data-slip-choose>${esc(tr('cryptoSlipChoose'))}</button>
          <span class="ap-dep-note" data-slip-name style="margin-left:8px"></span>
          <div data-slip-preview-host></div>
          <div class="ap-dep-note" style="margin-top:8px">${esc(tr('cryptoSlipFileHint'))}</div>
        </div>
        <button type="button" class="ap-dep-purple" style="margin-top:14px" data-slip-submit disabled>${esc(tr('cryptoSlipSubmit'))}</button>
        <div data-slip-status></div>
      </div>
      <div class="ap-dep-warn">${esc(tr('adminWarning'))}</div>
    </div>`;

    const fileEl = host.querySelector('[data-slip-file]');
    const nameEl = host.querySelector('[data-slip-name]');
    const previewEl = host.querySelector('[data-slip-preview-host]');
    const submitBtn = host.querySelector('[data-slip-submit]');
    const statusEl = host.querySelector('[data-slip-status]');
    const paintStatus = (kind, message) => {
      statusEl.className = 'ap-slip-status' + (kind === 'ok' ? ' ok' : kind === 'err' ? ' err' : '');
      statusEl.textContent = message;
      statusEl.style.display = message ? 'block' : 'none';
    };
    paintStatus('', '');
    host.querySelector('[data-slip-choose]').onclick = () => fileEl.click();
    fileEl.onchange = async () => {
      const f = fileEl.files && fileEl.files[0];
      if (!f) return;
      if (!/^image\/(png|jpe?g|webp)$/i.test(f.type || '')) { paintStatus('err', 'Upload a PNG, JPG or WebP picture of the payment slip.'); return; }
      try {
        slipData = await readImage(f, 1400, 0.82);
        slipName = f.name || 'payment-slip.jpg';
        nameEl.textContent = slipName;
        previewEl.innerHTML = `<img class="ap-slip-preview" src="${slipData}" alt="Payment slip preview" />`;
        submitBtn.disabled = false;
        paintStatus('', '');
        const netSelNow = host.querySelector('[data-slip-network]');
        guide('deposit:slip', { network: netSelNow ? netSelNow.value : 'trc20', file: slipName });
      } catch (err) {
        console.error('slip image read failed', err);
        paintStatus('err', 'Could not read that image. Please choose another picture.');
      }
    };
    const submitSlip = async (extra) => {
      const netEl = host.querySelector('[data-slip-network]');
      const network = netEl ? netEl.value : 'trc20';
      return api('/api/crypto-slip-deposits', { method: 'POST', body: JSON.stringify({ network, slip: slipData, ...(extra || {}) }) });
    };
    submitBtn.onclick = async () => {
      if (!slipData) return paintStatus('err', tr('cryptoSlipNeedClear'));
      const netEl = host.querySelector('[data-slip-network]');
      const network = netEl ? netEl.value : 'trc20';
      submitBtn.disabled = true;
      submitBtn.textContent = tr('cryptoSlipScanning');
      paintStatus('', tr('cryptoSlipScanning'));
      try {
        let r = null;
        try {
          r = await submitSlip();
        } catch (firstErr) {
          const firstMsg = (firstErr && firstErr.message) || '';
          if (!/amount|clearer|visible|read|scan|slip/i.test(firstMsg)) throw firstErr;
          /* Server scanner could not read it: try OCR on this device, then send
             the extracted text with the same picture for server-side parsing. */
          paintStatus('', 'Reading the slip text on this device…');
          try {
            const localText = await readSlipTextLocal(slipData);
            if (localText && localText.trim()) r = await submitSlip({ ocr_text: localText });
            else throw firstErr;
          } catch (localErr) {
            if (localErr && localErr.status === 422) throw localErr;
            throw firstErr;
          }
        }
        const dep = (r && r.deposit) || {};
        const amt = Number(dep.amount || (r && r.amount) || 0);
        const asset = ['BTC', 'BITCOIN'].includes(String(network || '').toUpperCase()) ? 'BTC' : 'USDT';
        guide('deposit:submit', { network, amount: amt });
        paintStatus('ok', tr('cryptoSlipPending', { amount: amt.toFixed(2) }));
        submitBtn.textContent = tr('cryptoSlipSubmit');
        submitBtn.disabled = true;
        fileEl.disabled = true;
        host.querySelector('[data-slip-choose]').disabled = true;
        /* Deposit submitted successfully: record the support-worker confirmation
           in the chat thread and take the investor straight to support chat. */
        try {
          await api('/api/chat/deposit-submitted', { method: 'POST', body: JSON.stringify({ amount: amt, asset, network }) });
        } catch (_) {}
        stopPoll();
        setTimeout(() => { location.href = '/chat'; }, 650);
      } catch (err) {
        const msg = (err && err.message) || '';
        if (/amount|clearer|visible|read|scan|slip/i.test(msg)) paintStatus('err', tr('cryptoSlipNeedClear'));
        else paintStatus('err', msg || 'Upload failed. Please try again.');
        submitBtn.textContent = tr('cryptoSlipSubmit');
        submitBtn.disabled = !slipData;
      }
    };
    host.querySelector('[data-slip-back]').onclick = () => { stopPoll(); renderHome(); };
  };

  const renderHome = () => {
    stopPoll();
    window.__apFundWebviewOpen = false;
    try { document.documentElement.classList.remove('ap-ib-open'); } catch (_) {}
    const filtered = filterProviders(providers, { country: state.country, method: state.method });
    if (state.selectedId && !filtered.some((p) => p.id === state.selectedId)) {
      state.selectedId = '';
      saveSelected();
    }
    const selected = filtered.find((p) => p.id === state.selectedId) || null;
    const methodsForCountry = paymentMethodsForCountry(state.country);
    if (!methodsForCountry.some(([m]) => m === state.method)) state.method = 'all';
    host.innerHTML = `<div class="ap-fund-page">
      <section class="ap-fund-hero">
        <h1 class="display">Fund Account</h1>
        <p>Buy &amp; send crypto instantly via embedded exchange integration. Deposit directly to your secure balance.</p>
      </section>
      <div class="ap-fund-shell">
      <div class="ap-dep mx-auto max-w-[1040px] space-y-3">
      <div class="flex items-center gap-2"><a class="text-[12px] text-muted" href="/dashboard">← Dashboard</a></div>
      <div class="ap-dep-card grid gap-3 sm:grid-cols-2">
        <div>
          <div data-currency-dd></div>
        </div>
        <div>
          <label class="ap-dep-label" for="ap-method-sel">${esc(tr('paymentMethod'))}</label>
          <select class="ap-dep-select" id="ap-method-sel" data-method-select>
            ${paymentMethodsForCountry(state.country).map(([v]) => `<option value="${v}" ${v === state.method ? 'selected' : ''}>${esc(methodLabel(v))}</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="ap-dep-card" data-network-card>
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
          <div>
            <h2 style="font-size:13.5px;font-weight:700">AssetPulse Secure Wallet — USDT deposit address</h2>
            <div class="ap-dep-note">Default: USDT TRC20 (Tron). Arbitrum One and Bitcoin are backup addresses${solanaAddress ? '; Solana is optional' : ''}.</div>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            <button type="button" class="ap-ib-btn ${state.network === 'trc20' ? 'ap-dep-purple' : ''}" data-net="trc20" style="${state.network === 'trc20' ? 'background:#5b21b6;color:#fff;border-color:#5b21b6' : ''}">TRC20 (default)</button>
            <button type="button" class="ap-ib-btn ${state.network === 'arb' ? 'ap-dep-purple' : ''}" data-net="arb" style="${state.network === 'arb' ? 'background:#5b21b6;color:#fff;border-color:#5b21b6' : ''}">Arbitrum (backup)</button>
            <button type="button" class="ap-ib-btn ${state.network === 'btc' ? 'ap-dep-purple' : ''}" data-net="btc" style="${state.network === 'btc' ? 'background:#5b21b6;color:#fff;border-color:#5b21b6' : ''}">Bitcoin (backup)</button>
            ${solanaAddress ? `<button type="button" class="ap-ib-btn ${state.network === 'solana' ? 'ap-dep-purple' : ''}" data-net="solana" style="${state.network === 'solana' ? 'background:#5b21b6;color:#fff;border-color:#5b21b6' : ''}">Solana (optional)</button>` : ''}
          </div>
        </div>
        <div class="ap-ib-addr" data-net-addr style="margin-top:10px">${esc(walletFor(state.network))}</div>
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:8px;flex-wrap:wrap">
          <span class="ap-chip" style="background:#ede9fe;color:#5b21b6;font-weight:700">${state.network === 'solana' ? 'USDT · Solana (SOL) — optional' : (state.network === 'btc' ? 'Bitcoin (BTC) — backup' : (state.network === 'arb' ? 'USDT · Arbitrum One (ARB) — backup' : 'USDT · TRC20 (Tron) — default'))}</span>
          <button type="button" class="ap-ib-btn" data-net-copy>Copy address</button>
        </div>
        <div class="ap-dep-warn" style="margin-top:8px">${state.network === 'solana' ? 'Send ONLY USDT on Solana (SOL), or funds will be lost.' : (state.network === 'btc' ? 'Bitcoin is a backup network — use TRC20 (Tron) by default. Send ONLY Bitcoin (BTC) on the Bitcoin network, or funds will be lost.' : (state.network === 'arb' ? 'Arbitrum One is a backup network — use TRC20 (Tron) by default. Send ONLY USDT on Arbitrum One (ARB), or funds will be lost.' : 'Send ONLY USDT on TRC20 (Tron), not another network, or funds will be lost.'))}</div>
      </div>
      <div class="ap-dep-card">
        <div data-dd-host></div>
        <button type="button" class="ap-ib-btn" style="width:100%;margin-top:10px;padding:11px 12px;font-size:12.5px;border-color:#c9b8f7;color:#5b21b6;background:#faf8ff" data-crypto-slip>${esc(tr('cryptoDepositBtn'))}</button>
        ${filtered.length === 0 ? `<div class="ap-dep-note" data-empty-filter style="margin-top:10px">${esc(tr('noProvider'))}</div>` : ''}
        <div data-detail-host style="margin-top:12px">${detailHtml(selected)}</div>
      </div>
      <section id="fund-webview-panel" class="ap-webview-panel" hidden>
        <header class="ap-webview-header">
          <h4 id="fund-webview-title">Exchange</h4>
          <div class="ap-address-bar">
            <span class="ap-address-label">Your Deposit Address:</span>
            <code id="fund-webview-address"></code>
            <button type="button" id="copy-webview-address">Copy</button>
          </div>
          <button type="button" id="close-fund-webview" aria-label="Close">✕ Close</button>
        </header>
        <div id="fund-webview-status" class="ap-webview-status" hidden><span id="fund-webview-status-text"></span></div>
        <div id="fund-webview-tools" class="ap-webview-tools" hidden>
          <button type="button" id="fund-webview-logged-in">[I'm Logged In]</button>
        </div>
        <div id="fund-webview-body" class="ap-webview-body"></div>
      </section>
      <div class="ap-dep-warn">${esc(tr('adminWarning'))}</div>
      <div class="ap-dep-disclaimer">${esc(tr('disclaimer'))}</div>
      ${recentHtml()}
      </div>
      </div>
    </div>`;

    const detailHost = host.querySelector('[data-detail-host]');
    const openProvider = (p) => {
      if (!p) return;
      saveSelected();
      const wallet = walletFor(state.network);
      const onSent = (used) => { state.selectedId = used && used.id ? used.id : state.selectedId; saveSelected(); closeProviderInTab(); renderSlipUpload(); };
      /* Fund Account tab drawer: native Android overlay when the bridge is
         present, otherwise an in-tab iframe or the blocks_iframe fallback card. */
      openProviderInTab(p, {
        address: wallet,
        network: state.network,
        walletTrc20: trc20Address,
        walletArb: arbAddress,
        walletBtc: btcAddress,
        walletSolana: solanaAddress,
        fiatCurrency: state.currency,
        currency: state.currency,
        amount: state.amount,
        lang: state.lang,
        onClose: () => {},
        onSent,
      });
    };
    const initialClose = host.querySelector('#close-fund-webview');
    if (initialClose) initialClose.onclick = () => closeProviderInTab();
    const paintDetail = (p) => {
      if (!detailHost) return;
      detailHost.innerHTML = detailHtml(p);
      const btn = detailHost.querySelector('[data-continue]');
      if (btn && p) btn.onclick = () => { guide('deposit:continue', { provider: p.name }); openProvider(p); };
    };
    const ddHost = host.querySelector('[data-dd-host]');
    createProviderDropdown(ddHost, {
      providers: filtered,
      value: state.selectedId,
      label: tr('chooseProvider'),
      placeholder: tr('chooseProvider'),
      searchPlaceholder: tr('searchProvider'),
      emptyText: tr('noProvider'),
      t: (k) => tr(k),
      onChange: (id, p) => {
        state.selectedId = id;
        saveSelected();
        paintDetail(p);
        guide('deposit:provider', { provider: p && p.name ? p.name : id });
      },
    });
    const curHost = host.querySelector('[data-currency-dd]');
    createCurrencyDropdown(curHost, {
      value: state.currency,
      label: tr('country'),
      onChange: (code) => {
        state.currency = code;
        state.country = currencyRegion(code);
        state.countryTouched = true;
        state.method = 'all';
        state.lang = detectDepositLang(state.country, true);
        saveCurrency();
        guide('deposit:currency', { currency: code, country: state.country });
        renderHome();
      },
    });
    const slipBtn = host.querySelector('[data-crypto-slip]');
    if (slipBtn) slipBtn.onclick = () => { guide('deposit:proceed', { action: 'crypto-slip' }); renderSlipUpload(); };
    host.querySelectorAll('[data-net]').forEach((b) => { b.onclick = () => { state.network = b.dataset.net === 'solana' && solanaAddress ? 'solana' : (b.dataset.net === 'btc' ? 'btc' : (b.dataset.net === 'arb' ? 'arb' : 'trc20')); renderHome(); }; });
    const netCopy = host.querySelector('[data-net-copy]');
    if (netCopy) netCopy.onclick = async () => {
      const ok = await copyToClipboard(walletFor(state.network));
      toast(ok ? 'Address copied.' : 'Copy failed.', ok ? 'ok' : 'err');
      if (ok) guide('deposit:copy', { network: state.network, address: walletFor(state.network) });
    };
    const ms = host.querySelector('[data-method-select]');
    if (ms) ms.onchange = () => { state.method = ms.value; guide('deposit:method', { method: ms.value }); renderHome(); };
    if (selected) {
      const btn = detailHost.querySelector('[data-continue]');
      if (btn) btn.onclick = () => openProvider(selected);
    }
  };

  const renderVerify = (usedProvider) => {
    stopPoll();
    let selectedId = usedProvider && usedProvider.id ? usedProvider.id : '';
    if (selectedId === 'other') selectedId = 'other';
    let slipData = '';
    let slipType = '';
    let slipName = '';
    const MAX_SLIP_BYTES = 10 * 1024 * 1024;
    const initialAmount = Number(state.amount) > 0 ? Number(state.amount) : 100;

    host.innerHTML = `<div class="ap-dep mx-auto max-w-[680px] space-y-3">
      <button type="button" class="ap-ib-btn" data-verify-back>${esc(tr('backToDeposit'))}</button>
      <div class="ap-dep-card">
        <h1 class="display" style="font-size:20px;font-weight:800">${esc(tr('verifyTitle'))}</h1>
        <div style="margin-top:14px" data-verify-dd></div>
        <div style="margin-top:12px">
          <label class="ap-dep-label" for="ap-v-network">${esc(tr('networkLabel'))}</label>
          <select class="ap-dep-select" id="ap-v-network" data-v-network>
            <option value="trc20" ${state.network === 'trc20' || state.network === 'solana' ? 'selected' : ''}>${esc(tr('networkTrc20'))}</option>
            <option value="arb" ${state.network === 'arb' ? 'selected' : ''}>${esc(tr('networkArb'))}</option>
            <option value="btc" ${state.network === 'btc' ? 'selected' : ''}>${esc(tr('networkBtc'))}</option>
          </select>
        </div>
        <div style="margin-top:12px">
          <label class="ap-dep-label" for="ap-v-amount">${esc(tr('amountSent'))}</label>
          <input class="ap-dep-select" id="ap-v-amount" data-v-amount type="number" min="0" step="0.01" value="${esc(String(initialAmount))}" placeholder="100.00" />
        </div>
        <div class="ap-slip-box">
          <label class="ap-dep-label">${esc(tr('paymentSlipLabel'))}</label>
          <input type="file" accept="image/*,application/pdf" data-v-slip-file style="display:none" />
          <button type="button" class="ap-ib-btn" data-v-slip-choose>${esc(tr('paymentSlipChoose'))}</button>
          <span class="ap-dep-note" data-v-slip-name style="margin-left:8px"></span>
          <div data-v-slip-preview></div>
          <div class="ap-dep-note" style="margin-top:8px">${esc(tr('paymentSlipHint'))}</div>
        </div>
        <button type="button" class="ap-dep-purple" style="margin-top:14px" data-v-submit disabled>${esc(tr('submitVerification'))}</button>
        <div data-v-status style="margin-top:12px"></div>
      </div>
      <div class="ap-dep-warn">${esc(tr('adminWarning'))}</div>
    </div>`;

    const ddHost = host.querySelector('[data-verify-dd]');
    const dd = createProviderDropdown(ddHost, {
      providers: providers.slice(),
      value: selectedId,
      label: tr('providerUsed'),
      placeholder: tr('providerUsed'),
      searchPlaceholder: tr('searchProvider'),
      t: (k) => tr(k),
      allowOther: true,
      onChange: (id) => { selectedId = id; },
    });
    if (usedProvider && usedProvider.id === 'other') dd.setValue('other');

    const fileEl = host.querySelector('[data-v-slip-file]');
    const nameEl = host.querySelector('[data-v-slip-name]');
    const previewEl = host.querySelector('[data-v-slip-preview]');
    const submitBtn = host.querySelector('[data-v-submit]');
    const statusBox = host.querySelector('[data-v-status]');

    const paintStatus = (kind, title, message, extraHtml = '') => {
      const colors = kind === 'ok' ? ['#ecfdf5', '#a7f3d0', '#065f46'] : kind === 'err' ? ['#fef2f2', '#fecaca', '#991b1b'] : ['#fffbeb', '#fde68a', '#92400e'];
      statusBox.innerHTML = `<div style="border:1px solid ${colors[1]};background:${colors[0]};color:${colors[2]};border-radius:12px;padding:12px;font-size:12px;line-height:1.55">
        <div style="font-weight:800;margin-bottom:3px">${esc(title)}</div>
        <div>${esc(message)}</div>
        ${extraHtml || ''}
      </div>`;
    };
    paintStatus('', '', '');

    host.querySelector('[data-v-slip-choose]').onclick = () => fileEl.click();
    fileEl.onchange = async () => {
      const f = fileEl.files && fileEl.files[0];
      if (!f) return;
      slipData = ''; slipType = ''; slipName = '';
      previewEl.innerHTML = '';
      nameEl.textContent = '';
      submitBtn.disabled = true;
      const isImage = /^image\/(png|jpe?g|webp|gif)$/i.test(f.type || '');
      const isPdf = f.type === 'application/pdf' || /\.pdf$/i.test(f.name || '');
      if (!isImage && !isPdf) { paintStatus('err', tr('failedTitle'), tr('paymentSlipBadType')); return; }
      if (f.size > MAX_SLIP_BYTES) { paintStatus('err', tr('failedTitle'), tr('paymentSlipTooLarge')); return; }
      try {
        if (isPdf) {
          slipData = await new Promise((resolve, reject) => {
            const fr = new FileReader();
            fr.onload = () => resolve(String(fr.result || ''));
            fr.onerror = () => reject(new Error('read failed'));
            fr.readAsDataURL(f);
          });
          if (!/^data:application\/pdf;base64,/i.test(slipData)) throw new Error('bad pdf');
          slipType = 'application/pdf';
          slipName = f.name || 'payment-slip.pdf';
          previewEl.innerHTML = `<div style="display:flex;align-items:center;gap:10px;margin-top:10px;border:1px solid #e6e8ec;border-radius:12px;padding:10px 12px;background:#fff"><span style="font-size:20px">📄</span><div style="min-width:0;flex:1"><b style="font-size:12px;display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(slipName)}</b><span style="font-size:10.5px;color:#6b7280">PDF · ${(f.size / 1024).toFixed(0)} KB</span></div></div>`;
        } else {
          slipData = await readImage(f, 1400, 0.82);
          slipType = (slipData.match(/^data:([^;]+);base64,/i) || [])[1] || 'image/jpeg';
          slipName = f.name || 'payment-slip.jpg';
          previewEl.innerHTML = `<img class="ap-slip-preview" src="${slipData}" alt="Payment slip preview" />`;
        }
        nameEl.textContent = slipName;
        submitBtn.disabled = false;
        paintStatus('', '', '');
        guide('deposit:slip', { provider: selectedId || 'other', file: slipName, kind: isPdf ? 'pdf' : 'image' });
      } catch (err) {
        console.error('payment slip read failed', err);
        slipData = ''; slipType = ''; slipName = '';
        previewEl.innerHTML = ''; nameEl.textContent = '';
        paintStatus('err', tr('failedTitle'), tr('paymentSlipReadError'));
      }
    };

    const submit = async () => {
      const amountEl = host.querySelector('[data-v-amount]');
      const netEl = host.querySelector('[data-v-network]');
      const amount = Number(amountEl.value);
      const network = netEl && netEl.value === 'btc' ? 'btc' : (netEl && netEl.value === 'arb' ? 'arb' : 'trc20');
      if (!(amount > 0)) return toast(tr('amountSent') + ' > 0', 'err');
      if (!slipData) return paintStatus('err', tr('failedTitle'), tr('paymentSlipRequired'));
      const provObj = providers.find((p) => p.id === selectedId);
      const providerName = selectedId === 'other' ? 'Other' : (provObj ? provObj.name : (selectedId || 'Other'));
      const asset = network === 'btc' ? 'BTC' : 'USDT';
      submitBtn.disabled = true;
      const label = submitBtn.textContent;
      submitBtn.textContent = tr('paymentSlipSubmitting');
      paintStatus('pending', tr('pendingTitle'), tr('paymentSlipSubmitting'));
      try {
        const r = await api('/api/provider-deposits', {
          method: 'POST',
          body: JSON.stringify({
            provider: providerName,
            provider_id: selectedId || '',
            network,
            asset,
            amount,
            fiat_amount: state.amount || null,
            fiat_currency: state.currency || null,
            slip: slipData,
            slip_name: slipName,
            slip_type: slipType,
          }),
        });
        const dep = (r && r.deposit) || {};
        guide('deposit:submit', { network, amount, slip: slipName });
        paintStatus('ok', tr('paymentSlipSubmittedTitle'), tr('paymentSlipSubmitted', { amount: Number(dep.amount || amount).toFixed(2), provider: providerName }),
          `<div style="margin-top:8px;font-size:11px">${esc(tr('paymentSlipPending'))}</div>
           <div style="margin-top:10px"><button type="button" class="ap-ib-btn" data-v-done>${esc(tr('backToDeposit'))}</button></div>`);
        const done = statusBox.querySelector('[data-v-done]');
        if (done) done.onclick = () => renderHome();
        fileEl.disabled = true;
        host.querySelector('[data-v-slip-choose]').disabled = true;
        submitBtn.disabled = true;
        submitBtn.textContent = tr('paymentSlipSubmittedBtn');
        try { await api('/api/chat/deposit-submitted', { method: 'POST', body: JSON.stringify({ amount, asset, network, provider: providerName, slip: true }) }); } catch (_) {}
      } catch (err) {
        const msg = (err && err.message) || 'Upload failed. Please try again.';
        paintStatus('err', tr('failedTitle'), msg);
        submitBtn.textContent = label;
        submitBtn.disabled = !slipData;
      }
    };
    submitBtn.onclick = submit;
    host.querySelector('[data-verify-back]').onclick = () => { stopPoll(); renderHome(); };
  };

  renderHome();
};

/* ---------------------------------------------------------------- invest */

VIEWS.invest = async () => {
  injectInvestStyles();
  const d = await loadMe();
  if (!d.user) return gate();
  view(`<div class="mx-auto max-w-[900px] space-y-3">
    <div class="flex flex-wrap items-center gap-2">
      <a class="text-[12px] text-muted" href="/dashboard">← Dashboard</a>
      <h1 class="display text-[18px] font-bold">Invest</h1><a class="btn btn-ghost btn-sm ml-auto" href="/portal?type=invest">Track in Asset Portal ↗</a>
    </div>
    <div id="ap-invest-host"><div class="card p-4"><div class="h-[220px] skeleton"></div></div></div>
    <a class="card flex items-center gap-3 p-3.5" href="/stocks">
      <span class="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-blue/10 text-blue">${ICONS.chart || ICONS.bolt}</span>
      <span class="min-w-0 flex-1">
        <span class="display block text-[13.5px] font-bold">Stock plans</span>
        <span class="block text-[11px] text-muted">Buy Shopify, Tesla, Apple, Bitcoin and more — sell any holding at any time.</span>
      </span>
      <span class="text-[11px] font-semibold text-blue">Open →</span>
    </a>
  </div>`);
  const host = document.getElementById('ap-invest-host');
  if (!host) return;
  /* one card: plan dropdown + amount + activate, live counter and ROI chart */
  await renderInvestCard(host, {
    onActivated: () => {
      try {
        const w = typeof openWheelModal === 'function' ? null : null;
      } catch (_) {}
      setTimeout(() => (location.href = '/active-plans'), 800);
    },
  });
};

/* ---------------------------------------------------------- active plans */

const planDayIndex = (startedAt, duration) => {
  const raw = String(startedAt || '');
  const start = new Date(raw.replace(' ', 'T') + (raw.length <= 10 ? 'T00:00:00Z' : 'Z'));
  if (Number.isNaN(start.getTime())) return 1;
  const now = new Date();
  const startDay = Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), start.getUTCDate());
  const todayDay = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const days = Math.floor((todayDay - startDay) / 86400000) + 1;
  return Math.min(Math.max(1, Number(duration) || 1), Math.max(1, days));
};

VIEWS['active-plans'] = async () => {
  loading();
  const d = await loadMe();
  if (!d.user) return gate();
  /* Ownership guard: a plan row is shown only when it belongs to the signed-in
     investor, so no other account's plan (or an aggregate count) can appear. */
  const mine = (d.investments || []).filter((i) => i.user_id == null || Number(i.user_id) === Number(d.user.id));
  const active = mine.filter((i) => i.status === 'active');
  const done = mine.filter((i) => i.status !== 'active');

  view(`<div class="mx-auto max-w-[820px] space-y-3">
    <div class="flex flex-wrap items-center gap-2">
      <a class="text-[12px] text-muted" href="/dashboard">← Dashboard</a>
      <h1 class="display text-[18px] font-bold">Active plans</h1>
    </div>
    <div id="ap-pool-results"><div class="card p-4"><div class="h-[120px] skeleton"></div></div></div>
    <div id="ap-ledger"><div class="card p-4"><div class="h-[208px] skeleton"></div></div></div>

    <div class="card p-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 class="display text-[13px] font-bold">Reinvestment slot history</h2>
          <p class="mt-0.5 text-[10.5px] text-muted">Every time a deposit renews your slots or a matured plan auto-reinvests and uses one.</p>
        </div>
        <span class="badge-on" data-slot-total>—</span>
      </div>
      <div class="mt-2 divide-y divide-line" data-slot-history><div class="text-[11.5px] text-muted py-2">Loading…</div></div>
    </div>

    <h2 class="display px-1 text-[13px] font-bold">Plan detail</h2>
    ${active.length ? active.map((i) => {
      /* The day of the cycle is the calendar, counted from the day the plan was
         activated to today — so “Day 2 of 7” always agrees with the dates beside
         it, whatever the pool has or has not credited yet. */
      const duration = Math.max(1, Number(i.duration_days) || 1);
      const dayIndex = planDayIndex(i.started_at, duration);
      const prog = Math.min(100, Math.round((dayIndex / duration) * 100));
      const poolDays = i.accrued_pool_days || i.accrualDays || i.accrued_days || 0;
      return `<div class="card p-4">
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-2"><span class="display text-[14px] font-bold">${esc(i.plan)}</span><span class="risk-pill">Active</span></div>
          <span class="numeric text-[14px] font-bold">${fmtUSD(i.principal)}</span>
        </div>
        <div class="mt-3 flex items-center gap-3">
          <div class="h-2 flex-1 overflow-hidden rounded-full bg-[#eef0f4]"><div class="h-full rounded-full bg-blue" style="width:${prog}%"></div></div>
          <span class="numeric text-[11px] text-muted">Day ${dayIndex} of ${duration}</span>
        </div>
        <div class="mt-2 grid grid-cols-2 gap-2 text-[11px] text-muted sm:grid-cols-4">
          <div><span class="label-xs block">Earned so far (gross)</span><b class="text-[12px] text-blue">${fmtUSD(i.accrued_amount || 0)}</b></div>
          <div><span class="label-xs block">Started</span>${dateShort(i.started_at)}</div>
          <div><span class="label-xs block">Today</span>${dateShort(new Date().toISOString().slice(0, 10))}</div>
          <div><span class="label-xs block">Matures</span>${dateShort(i.ends_at)}</div>
        </div>
        <div class="mt-1 flex flex-wrap gap-3 text-[10px] text-muted">
          <span>Plan percentage ${Number((Number(i.daily_rate) || 0).toFixed(2))}% daily</span>
          <span>${poolDays} pool day${poolDays === 1 ? '' : 's'} credited</span>
          <span>Index funding fee ${Number(i.index_funding_fee != null ? i.index_funding_fee : 15)}% on profit at maturity</span>
        </div>
        <p class="mt-2 text-[10px] text-muted">Daily profit = trade multiplier % × (investor pool for the day × your capital ÷ total active capital). Profit + capital are credited when the plan matures.</p>
        <div class="apms" data-milestones="${i.id}"></div>
      </div>`;
    }).join('') : `<div class="card card-pad text-center"><p class="text-[12.5px] text-muted">No active plans right now.</p><a class="btn btn-dark btn-sm mt-3 inline-block" href="/invest">Open a plan</a></div>`}
    ${done.length ? `<div class="card p-4"><h2 class="display text-[13px] font-bold">Completed</h2>${done.map((i) => {
      /* matured numbers are shown NET of the index funding fee, with the fee
         itself visible — never a gross figure labelled as profit */
      const net = i.net_profit != null ? Number(i.net_profit) : (i.settled_profit != null ? Number(i.settled_profit) : Number(i.total_payout) || 0);
      const gross = i.gross_profit != null ? Number(i.gross_profit) : null;
      const fee = i.fee_amount != null ? Number(i.fee_amount) : null;
      const feePct = i.fee_pct != null ? Number(i.fee_pct) : null;
      const detail = gross != null && fee != null
        ? `gross ${fmtUSD(gross)} · index funding fee ${fmtUSD(fee)}${feePct != null ? ` (${feePct}%)` : ''} · net ${fmtUSD(net)}`
        : `profit ${fmtUSD(net)}${i.status === 'completed' ? ' · no index funding fee recorded' : ''}`;
      return `<div class="flex flex-wrap items-start justify-between gap-2 border-b border-line/70 py-2 text-[12px] last:border-0"><span>${esc(i.plan)}</span><span class="text-right text-muted">${fmtUSD(i.principal)} · ${detail} · ${dateShort(i.ends_at)}${i.reinvested ? ' · reinvested' : ''}</span></div>`;
    }).join('')}</div>` : ''}
  </div>`);

  injectLedgerStyles();
  $$('[data-milestones]').forEach((el) => {
    const plan = active.find((x) => String(x.id) === el.dataset.milestones);
    if (plan) renderMilestonePanel(el, plan);
  });
  api('/api/slots/history').then((h) => {
    const box = $('[data-slot-history]');
    const total = $('[data-slot-total]');
    if (total && h.slots) total.textContent = `${h.slots.used}/${h.slots.total} used`;
    if (!box) return;
    const LAB = {
      renew: ['Slots renewed', 'text-green'],
      auto_reinvest: ['Auto-reinvest used a slot', 'text-blue'],
      plan_activated: ['Plan activated', 'text-[#7c3aed]'],
      admin_reset: ['Operator reset slot usage', 'text-[#b26a00]'],
      admin_adjust: ['Operator adjusted the allowance', 'text-muted'],
      admin: ['Operator update', 'text-muted']
    };
    const rows = (h.events || []).map((e) => {
      const pair = LAB[e.kind] || [e.kind, 'text-muted'];
      return `<div class="flex flex-wrap items-start justify-between gap-2 py-2 text-[11.5px]">
        <div class="min-w-0"><b>${esc(pair[0])}</b><div class="text-[10.5px] text-muted">${esc(e.note || '')}</div></div>
        <div class="text-right shrink-0"><div class="${pair[1]} font-semibold numeric">${Number(e.used_after) || 0}/${Number(e.slots_total) || 0}</div><div class="text-[10px] text-muted">${dateShort(e.created_at)}</div></div>
      </div>`;
    }).join('');
    box.innerHTML = rows || '<div class="py-2 text-[11.5px] text-muted">No slot activity yet — a deposit renews your slots, and a matured plan that auto-reinvests uses one.</div>';
  }).catch(() => {
    const box = $('[data-slot-history]');
    if (box) box.innerHTML = '<div class="py-2 text-[11.5px] text-muted">Slot history is unavailable right now.</div>';
  });

  injectInvestStyles();
  renderPoolResultsCard($('#ap-pool-results'));
  injectInvestStyles();
  renderPoolResultsCard($('#ap-pool-results'));
  renderLedgerCard($('#ap-ledger'), { days: 30 }).catch((err) => {
    const el = $('#ap-ledger');
    if (el) el.innerHTML = `<div class="card p-4 text-[11.5px] text-muted">The revenue ledger is unavailable right now — ${esc(err.message)}</div>`;
  });
};

/* --------------------------------------------------------------- charges */

const CHARGE_BADGE = {
  pending: ['Pending', 'badge-warn'],
  review: ['Under review', 'badge-on'],
  approved: ['Paid', 'badge-live'],
  declined: ['Declined', 'risk-pill high'],
};

VIEWS.charge = async () => {
  loading();
  const d = await loadMe();
  if (!d.user) return gate();
  const [{ charges }, pay] = await Promise.all([
    api('/api/charges'),
    api('/api/pay-methods').catch(() => ({ crypto: {}, methods: [] })),
  ]);
  const wanted = +new URLSearchParams(location.search).get('id');
  const open = charges.filter((c) => c.status === 'pending' || c.status === 'review');
  const c = charges.find((x) => x.id === wanted) || open[0] || charges[0];
  if (!c) {
    view(`<div class="mx-auto max-w-[620px]"><div class="card card-pad text-center">
      <h1 class="display text-[17px] font-bold">No charges</h1>
      <p class="mt-2 text-[12.5px] text-muted">Your account has no outstanding fees.</p>
      <a class="btn btn-dark btn-sm mt-4 inline-block" href="/dashboard">Back to dashboard</a></div></div>`);
    return;
  }
  const [label, cls] = CHARGE_BADGE[c.status] || ['Pending', 'badge-warn'];
  const coins = Object.entries(pay.crypto || {}).filter(([, v]) => v && v.enabled && v.address);
  const methods = (pay.methods || []).filter((m) => m.enabled);

  view(`<div class="mx-auto max-w-[620px] space-y-3">
    <div class="flex items-center gap-2"><a class="text-[12px] text-muted" href="/dashboard">← Dashboard</a><h1 class="display text-[18px] font-bold">Service charge</h1></div>

    <div class="grad-card grad-gold">
      <div class="cap">Amount due</div>
      <div class="amt numeric">${fmtUSD(c.amount)}</div>
      <div class="note">${esc(c.title)}${c.reason ? ' · ' + esc(c.reason) : ''}</div>
    </div>

    <div class="card p-4">
      <div class="flex items-center justify-between gap-2">
        <div class="display text-[13.5px] font-semibold">${esc(c.title)}</div>
        <span class="${cls}">${label}</span>
      </div>
      ${c.reason ? `<p class="mt-2 text-[12.5px] leading-relaxed text-muted">${esc(c.reason)}</p>` : ''}
      <div class="mt-3 grid grid-cols-2 gap-2 text-[11px] text-muted">
        <div><span class="label-xs block">Issued</span>${dateShort(c.created_at)}</div>
        <div><span class="label-xs block">Charge ID</span>#${c.id}</div>
      </div>
      <div class="mt-3 rounded-xl border border-line bg-page p-3 text-[11.5px] leading-relaxed">
        <b>Why you are seeing this:</b> a charge is a fee raised on your account by our team — for example a service,
        processing or account fee. Paying it with a slip keeps the receipt on file and lets us match your payment quickly.
      </div>
    </div>

    ${c.status === 'pending' ? `
    <div class="card p-4" data-pay-card>
      <h2 class="display text-[13.5px] font-bold">Pay this charge</h2>
      <label class="field-label mt-3" for="ch-method">Select payment method</label>
      <select class="field" id="ch-method">
        <option value="">Choose a method…</option>
        ${coins.map(([a]) => `<option value="crypto:${a}">Crypto · ${a}</option>`).join('')}
        ${methods.filter((m) => m.key !== 'crypto').map((m) => `<option value="${esc(m.key)}">${esc(m.label || m.key)}</option>`).join('')}
        <option value="bank">Bank transfer</option>
      </select>

      <div class="mt-3 hidden" data-addr-box>
        <div class="label-xs">Payment address</div>
        <div class="mt-1 flex gap-2">
          <input class="field text-[11.5px]" readonly data-addr />
          <button class="btn btn-dark btn-sm shrink-0" data-copy-addr>Copy</button>
        </div>
      </div>

      <label class="field-label mt-3" for="ch-note">Reference / note (optional)</label>
      <input class="field" id="ch-note" maxlength="200" placeholder="Txn hash, sender name…" />

      <label class="field-label mt-3">Upload payment slip</label>
      <label class="btn btn-ghost btn-sm w-full cursor-pointer" style="justify-content:center">
        <input type="file" accept="image/*" class="hidden" data-slip />
        <span data-slip-label>Choose a picture of your payment</span>
      </label>

      <button class="btn btn-dark mt-4 w-full" data-complete>Complete payment</button>
      <p class="mt-2 text-[10.5px] text-muted">Our team reviews every slip before the charge is marked paid.</p>
    </div>` : `
    <div class="card p-4">
      <div class="display text-[13px] font-semibold">${c.status === 'approved' ? 'Payment approved' : c.status === 'review' ? 'Slip received' : 'Payment declined'}</div>
      <p class="mt-1.5 text-[12px] leading-relaxed text-muted">${c.status === 'approved'
        ? 'This charge is settled. Nothing further is needed.'
        : c.status === 'review'
          ? 'Your slip is with our team. We will confirm as soon as it is checked.'
          : 'The slip could not be verified. Upload a clearer picture or contact support.'}</p>
      ${c.method ? `<p class="mt-2 text-[11px] text-muted">Method: ${esc(c.method)}${c.address ? ' · ' + esc(c.address) : ''}</p>` : ''}
      ${c.status === 'declined' ? `<a class="btn btn-dark btn-sm mt-3 inline-block" href="/charge?id=${c.id}">Try again</a>` : ''}
    </div>`}

    ${charges.length > 1 ? `<div class="card p-4">
      <h2 class="display text-[13px] font-bold">All charges</h2>
      ${charges.map((x) => {
        const [l2, c2] = CHARGE_BADGE[x.status] || ['Pending', 'badge-warn'];
        return `<a class="flex items-center justify-between border-b border-line/70 py-2 text-[12px] last:border-0" href="/charge?id=${x.id}">
          <span class="min-w-0 truncate">${esc(x.title)}</span>
          <span class="flex shrink-0 items-center gap-2"><b class="numeric">${fmtUSD(x.amount)}</b><span class="${c2}">${l2}</span></span></a>`;
      }).join('')}
    </div>` : ''}
  </div>`);

  if (c.status !== 'pending') return;
  const sel = $('#ch-method');
  const addrBox = $('[data-addr-box]');
  const addr = $('[data-addr]');
  sel.onchange = () => {
    const v = sel.value;
    const coin = v.startsWith('crypto:') ? v.split(':')[1] : null;
    const a = coin ? pay.crypto[coin].address : '';
    if (a) {
      addr.value = a;
      addrBox.classList.remove('hidden');
    } else {
      addr.value = '';
      addrBox.classList.add('hidden');
    }
  };
  $('[data-copy-addr]') && ($('[data-copy-addr]').onclick = async () => {
    try { await navigator.clipboard.writeText(addr.value); toast('Address copied.'); } catch { toast('Copy failed.', 'err'); }
  });
  let slip = '';
  $('[data-slip]').onchange = async (e) => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    $('[data-slip-label]').textContent = 'Reading picture…';
    try { slip = await readImage(f, 1200, 0.72); $('[data-slip-label]').textContent = f.name; }
    catch (err) { $('[data-slip-label]').textContent = 'Could not read that image'; }
  };
  $('[data-complete]').onclick = async (e) => {
    const btn = e.currentTarget;
    if (!sel.value) return toast('Select a payment method.', 'err');
    if (!slip) return toast('Upload your payment slip.', 'err');
    btn.disabled = true; btn.textContent = 'Sending…';
    try {
      const r = await api('/api/charges/pay', { method: 'POST', body: JSON.stringify({
        id: c.id, method: sel.value, address: addr.value, note: $('#ch-note').value, slip,
      }) });
      toast(r.message || 'Sent.');
      setTimeout(() => VIEWS.charge(), 700);
    } catch (err) { toast(err.message, 'err'); btn.disabled = false; btn.textContent = 'Complete payment'; }
  };
};

/* ------------------------------------------------------------- withdraw */

VIEWS.withdraw = async () => {
  loading();
  const d = await loadMe();
  if (!d.user) return gate();
  view(`<div class="mx-auto max-w-[620px] space-y-3">
    <div class="flex items-center gap-2"><a class="text-[12px] text-muted" href="/dashboard">← Dashboard</a><h1 class="display text-[18px] font-bold">Withdraw</h1></div>
    <div class="grad-card grad-purple">
      <div class="cap">WAB — withdrawal account balance</div>
      <div class="amt numeric">${fmtUSD(d.balances.wab)}</div>
      <div class="note">Only funds transferred into WAB can be withdrawn.</div>
    </div>
    <div class="card p-4">
      <div class="rounded-xl border border-warn-line bg-warn-bg p-3 text-[11.5px] leading-relaxed text-[#6d5a1d]">
        <b>No custody provider is connected.</b> A withdrawal request is recorded against your WAB balance, but no
        on-chain transfer is made from this deployment. Connect a licensed custodian to enable real payouts.
      </div>
      <div class="mt-4 grid gap-3">
        <div><label class="field-label" for="wd-amount">Amount (USD)</label><input class="field numeric" id="wd-amount" type="number" min="1" step="1" placeholder="100" /></div>
        <div><label class="field-label" for="wd-network">Network</label><select class="field" id="wd-network"><option value="">Select withdrawal network</option><option value="TRC20">USDT · TRC20 (Tron)</option><option value="ERC20">USDT · ERC20 (Ethereum)</option><option value="BEP20">USDT · BEP20 (BNB Chain)</option><option value="TON">USDT · TON</option><option value="TRON">TRON (TRX)</option></select></div>
        <div><label class="field-label" for="wd-address">Exchange wallet address</label><input class="field" id="wd-address" placeholder="T… for TRC20 · 0x… for ERC20 / BEP20 · UQ… for TON" /></div>
      </div>
      <button class="btn btn-dark mt-4 w-full" data-submit>Submit withdrawal request</button>
      <p class="mt-2 text-[10.5px] text-muted">Minimum $1.00 · requests are recorded in your history with status.</p>
    </div>
  </div>`);

  $('[data-submit]').onclick = async (e) => {
    e.currentTarget.disabled = true;
    try {
      const r = await api('/api/withdraw', {
        method: 'POST',
        body: JSON.stringify({ amount: +$('#wd-amount').value, network: $('#wd-network').value, address: $('#wd-address').value }),
      });
      toast(r.message || 'Request recorded.');
      setTimeout(() => (location.href = '/history'), 800);
    } catch (err) { toast(err.message, 'err'); e.currentTarget.disabled = false; }
  };
};

/* -------------------------------------------------------------- convert */

VIEWS.convert = async () => {
  loading();
  const d = await loadMe();
  if (!d.user) return gate();
  const b = d.balances;
  view(`<div class="mx-auto max-w-[620px] space-y-3">
    <div class="flex items-center gap-2"><a class="text-[12px] text-muted" href="/dashboard">← Dashboard</a><h1 class="display text-[18px] font-bold">Convert / Swap</h1><a class="btn btn-ghost btn-sm ml-auto" href="/portal?type=swap">Track in Asset Portal ↗</a></div>
    <div class="card p-4">
      <div class="grid grid-cols-2 gap-2 sm:grid-cols-4">
        ${['BTC', 'ETH', 'USDT', 'BNB'].map((a) => `<div class="rounded-xl bg-page p-3"><div class="label-xs">${a}</div><div class="numeric mt-1 text-[12.5px] font-bold">${fmtNum(b.units[a] || 0, a === 'USDT' ? 2 : 6)}</div><div class="text-[10px] text-muted">${fmtUSD((b.units[a] || 0) * (b.prices[a] || 0))}</div></div>`).join('')}
      </div>
      <div class="mt-4 grid gap-3 sm:grid-cols-2">
        <div><label class="field-label" for="cv-asset">From asset</label><select class="field" id="cv-asset">${['BTC', 'ETH', 'USDT', 'BNB'].map((a) => `<option value="${a}">${a}</option>`).join('')}</select></div>
        <div><label class="field-label" for="cv-amount">Amount</label><input class="field numeric" id="cv-amount" type="number" step="0.000001" placeholder="0.01" /></div>
        <div class="sm:col-span-2"><label class="field-label" for="cv-target">Credit to</label><select class="field" id="cv-target"><option value="capital">Capital balance</option><option value="wab">WAB balance</option></select></div>
      </div>
      <p class="mt-3 text-[12px] text-muted">You receive <b class="text-ink" data-preview>$0.00</b></p>
      <button class="btn btn-dark mt-3 w-full" data-submit>Convert</button>
      <p class="mt-2 text-[10.5px] text-muted">Conversion uses the operator-configured reference price; no market order is placed.</p>
    </div>
  </div>`);

  const a = $('#cv-asset'), amt = $('#cv-amount'), prev = $('[data-preview]');
  const upd = () => (prev.textContent = fmtUSD((+amt.value || 0) * (b.prices[a.value] || 0)));
  a.onchange = upd; amt.oninput = upd;
  $('[data-submit]').onclick = async (e) => {
    e.currentTarget.disabled = true;
    try {
      const r = await api('/api/convert', { method: 'POST', body: JSON.stringify({ asset: a.value, amount: +amt.value, target: $('#cv-target').value }) });
      toast(r.message || 'Converted.');
      setTimeout(() => (location.href = '/dashboard'), 800);
    } catch (err) { toast(err.message, 'err'); e.currentTarget.disabled = false; }
  };
};

/* ------------------------------------------------------------- transfer */

VIEWS.transfer = async () => {
  loading();
  const d = await loadMe();
  if (!d.user) return gate();
  const b = d.balances;
  const pairs = [['capital', 'wab'], ['wab', 'capital'], ['bonus', 'capital'], ['bonus', 'wab']];
  view(`<div class="mx-auto max-w-[620px] space-y-3">
    <div class="flex items-center gap-2"><a class="text-[12px] text-muted" href="/dashboard">← Dashboard</a><h1 class="display text-[18px] font-bold">Transfer</h1><a class="btn btn-ghost btn-sm ml-auto" href="/portal?type=transfer">Track in Asset Portal ↗</a></div>
    <div class="grid grid-cols-3 gap-2">
      <div class="card p-3"><div class="label-xs">Capital</div><div class="numeric mt-1 text-[14px] font-bold">${fmtUSD(b.capital)}</div></div>
      <div class="card p-3"><div class="label-xs">WAB</div><div class="numeric mt-1 text-[14px] font-bold">${fmtUSD(b.wab)}</div></div>
      <div class="card p-3"><div class="label-xs">Bonus</div><div class="numeric mt-1 text-[14px] font-bold">${fmtUSD(b.bonus)}</div></div>
    </div>
    <div class="card p-4">
      <div class="grid gap-3 sm:grid-cols-3">
        <div><label class="field-label" for="tr-from">From</label><select class="field" id="tr-from">${['capital', 'wab', 'bonus'].map((x) => `<option value="${x}">${x.toUpperCase()}</option>`).join('')}</select></div>
        <div><label class="field-label" for="tr-to">To</label><select class="field" id="tr-to">${['wab', 'capital', 'bonus'].map((x) => `<option value="${x}">${x.toUpperCase()}</option>`).join('')}</select></div>
        <div><label class="field-label" for="tr-amount">Amount (USD)</label><input class="field numeric" id="tr-amount" type="number" min="1" step="1" placeholder="100" /></div>
      </div>
      <button class="btn btn-dark mt-4 w-full" data-submit>Transfer</button>
      <ul class="mt-3 space-y-1 text-[10.5px] text-muted">
        <li>• Capital → WAB: makes profit available to withdraw.</li>
        <li>• WAB → Capital: move funds back to investable capital.</li>
        <li>• Bonus → Capital or WAB: unlock reward credits (demo credits only).</li>
      </ul>
    </div>
  </div>`);

  const from = $('#tr-from'), to = $('#tr-to'), amountEl = $('#tr-amount');
  const balOf = (k) => Number(b[k] || 0);
  const guide = (key, data) => { try { if (window.APSupport && window.APSupport.milestone) window.APSupport.milestone(key, data || {}); } catch (_) {} };
  const sync = () => {
    const allowed = pairs.filter(([a]) => a === from.value).map(([, b2]) => b2);
    [...to.options].forEach((o) => (o.disabled = !allowed.includes(o.value)));
    if (!allowed.includes(to.value)) to.value = allowed[0];
  };
  from.onchange = () => {
    sync();
    guide('transfer:from', { from: from.value, balance: balOf(from.value) });
  };
  sync();
  to.onchange = () => guide('transfer:to', { from: from.value, to: to.value });

  let amtTimer = null;
  const checkAmount = () => {
    const amount = +amountEl.value || 0;
    const balance = balOf(from.value);
    if (!(amount > 0)) return;
    if (amount > balance + 0.000001) {
      toast(`You only have ${fmtUSD(balance)} in your ${from.value.toUpperCase()} balance. Add the correct amount so the transfer will go through.`, 'err');
      guide('transfer:amount', { from: from.value, amount, balance, over: true });
    } else {
      guide('transfer:amount', { from: from.value, amount, balance, over: false });
    }
  };
  amountEl.oninput = () => { clearTimeout(amtTimer); amtTimer = setTimeout(checkAmount, 800); };
  amountEl.onchange = checkAmount;

  $('[data-submit]').onclick = async (e) => {
    const amount = +amountEl.value || 0;
    const balance = balOf(from.value);
    /* never let a transfer look successful when the balance cannot cover it */
    if (amount > balance + 0.000001) {
      toast(`You only have ${fmtUSD(balance)} in your ${from.value.toUpperCase()} balance. Add the correct amount so the transfer will go through.`, 'err');
      guide('transfer:amount', { from: from.value, amount, balance, over: true });
      return;
    }
    e.currentTarget.disabled = true;
    try {
      const r = await api('/api/transfer', { method: 'POST', body: JSON.stringify({ from: from.value, to: to.value, amount }) });
      guide('transfer:submit', { from: from.value, to: to.value, amount });
      toast(r.message || 'Transferred.');
      setTimeout(() => {
        try { if (window.APSupport) window.APSupport.open(); } catch (_) {}
        location.href = '/dashboard';
      }, 900);
    } catch (err) {
      toast(err.message, 'err');
      e.currentTarget.disabled = false;
      guide('transfer:failed', { from: from.value, to: to.value, amount, error: err.message });
    }
  };
};

/* ------------------------------------------------------ asset reversal */

VIEWS.reversal = async () => {
  loading();
  const d = await loadMe();
  if (!d.user) return gate();
  const r = await api('/api/reversal');
  const feePct = Number(r.feePct) || 5;
  const withdrawals = r.withdrawals || [];
  const requests = r.requests || [];
  const payMethods = r.payMethods || [];
  const globalAgent = await agentLink();
  let state = { step: 'list', wd: null, amount: '', method: payMethods[0] || null, request: null };
  const guide = (key, data) => { try { if (window.APSupport && window.APSupport.milestone) window.APSupport.milestone(key, data || {}); } catch (_) {} };
  const money = (v) => fmtUSD(Number(v) || 0);

  const shell = (inner, step) => `<div class="mx-auto max-w-[680px] space-y-3">
    <div class="flex items-center gap-2"><a class="text-[12px] text-muted" href="/dashboard">← Dashboard</a><h1 class="display text-[18px] font-bold">Asset reversal dispute</h1></div>
    ${inner}</div>`;

  const statusBadge = (st) => {
    const map = { awaiting_payment: ['badge-warn', 'Payment pending'], pending: ['badge-on', 'Under review'], approved: ['badge-live', 'Payment approved'], processing: ['badge-on', 'In progress'], completed: ['badge-live', 'Reversed'], declined: ['badge-warn', 'Declined'], rejected: ['badge-warn', 'Declined'] };
    const [cls, label] = map[st] || ['badge-on', st || 'Pending'];
    return `<span class="${cls}">${esc(label)}</span>`;
  };

  /* -------------------------------------------------- one request on screen */
  const renderRequest = (req) => {
    state.request = req;
    /* once the request is approved or finished there is nothing left to walk the
       investor through, so the guided rail steps aside */
    if (['approved', 'processing', 'completed', 'declined', 'rejected'].includes(String(req.status))) {
      try { if (window.APSupport && window.APSupport.stop) window.APSupport.stop(); } catch (_) {}
    }
    const base = `<div class="card p-4">
      <div class="flex flex-wrap items-center justify-between gap-2"><div><h2 class="display text-[14px] font-bold">Reversal request #${req.id}</h2>
        <div class="text-[10.5px] text-muted">${dateShort(req.created_at)} · amount ${money(req.amount)} · fee ${money(req.fee)}</div></div>${statusBadge(req.status)}</div>`;

    if (req.status === 'awaiting_payment') {
      return view(shell(base + `<div class="mt-3 rounded-xl border border-warn-line bg-warn-bg p-3 text-[11.5px] leading-relaxed text-[#6d5a1d]">
          <b>You have a pending reversal payment.</b> Finish the payment, then upload the payment slip so our team can confirm it and connect you with a coin reversal agent.</div>
        <button class="btn btn-dark mt-3 w-full" data-complete-payment>Complete payment — upload slip</button>
        <button class="btn btn-ghost mt-2 w-full" data-rv-new>Start a different dispute</button></div>`, 'pending'));
    }
    if (req.status === 'pending') {
      return view(shell(base + `<p class="mt-3 text-[12px] leading-relaxed text-muted">Your payment slip has been submitted. Kindly wait while our team reviews and approves your payment. You will see a <b>Connect with a coin reversal agent</b> button here once it is approved.</p>
        <a class="btn btn-ghost mt-3 w-full" style="justify-content:center" href="/dashboard">Back to dashboard</a></div>`, 'pending'));
    }
    if (req.status === 'approved') {
      /* The operator can attach the agent link to this request, or set one global
         “Connect with a coin reverse agent” button link in the admin panel —
         either one opens the agent's chat. */
      const agentHref = req.connect_url || globalAgent;
      return view(shell(base + `<div class="mt-3 rounded-xl border border-[#c9ecd9] bg-[#e9f9ef] p-3 text-[12px] leading-relaxed text-[#0f6b4f]">
          <b>Your payment has been successfully approved.</b> Connect with a coin reversal agent below to finish reversing ${money(req.amount)} back to your account.</div>
        ${agentHref
          ? `<a class="btn btn-dark mt-3 w-full" style="justify-content:center" href="${esc(agentHref)}" target="_blank" rel="noopener" data-connect-agent>Connect with a coin reverse agent</a>`
          : `<button class="btn btn-dark mt-3 w-full" disabled>Waiting for the agent link…</button>`}
        <p class="mt-2 text-[10.5px] text-muted">The fee of ${money(req.fee)} is confirmed. The agent will perform the reversal and return the assets to your WAB balance.</p></div>`, 'approved'));
    }
    if (req.status === 'processing') {
      const agentHref = req.connect_url || globalAgent;
      return view(shell(base + `<div class="mt-3 rounded-xl bg-page p-3 text-[12px] leading-relaxed text-muted">
          <b class="text-ink">You are connected with a coin reversal agent.</b> Your asset reversal is being processed now. Your status will update to “Asset reversed successfully” when the agent finishes.</div>
        ${agentHref ? `<a class="btn btn-ghost mt-3 w-full" style="justify-content:center" href="${esc(agentHref)}" target="_blank" rel="noopener">Open agent chat</a>` : ''}</div>`, 'processing'));
    }
    if (req.status === 'completed') {
      return view(shell(base + `<div class="mt-3 rounded-xl border border-[#c9ecd9] bg-[#e9f9ef] p-3 text-[12px] leading-relaxed text-[#0f6b4f]">
          <b>Asset reversed successfully and sent to your Assetpulse WAB account balance.</b><br>
          ${money(req.amount)} has been returned to your WAB balance. It is available in your account now.</div>
        <div class="mt-3 grid gap-2 sm:grid-cols-2">
          <a class="btn btn-dark w-full" style="justify-content:center" href="/history">View history</a>
          <a class="btn btn-ghost w-full" style="justify-content:center" href="/dashboard">Back to dashboard</a>
        </div></div>`, 'completed'));
    }
    /* declined / rejected */
    return view(shell(base + `<div class="mt-3 rounded-xl border border-warn-line bg-warn-bg p-3 text-[12px] leading-relaxed text-[#6d5a1d]">
        <b>Sorry, your request for asset reversal dispute was declined by admin.</b> Please kindly reach out to our customer support team for further assistance.</div>
      <div class="mt-3 grid gap-2 sm:grid-cols-2">
        <button class="btn btn-dark w-full" data-livechat-decline>Live chat</button>
        <button class="btn btn-ghost w-full" data-rv-new>Try again</button>
      </div></div>`, 'declined'));
  };

  /* ---------------------------------------------- pending payment pop-up */
  const pendingPopup = (req) => {
    const box = document.createElement('div');
    box.style.cssText = 'position:fixed;inset:0;z-index:2147483555;display:grid;place-items:center;background:rgba(15,23,42,.55);padding:16px';
    box.innerHTML = `<div style="width:100%;max-width:400px;background:#fff;border-radius:16px;padding:18px">
      <div style="font:700 15px/1.3 Poppins,Inter,sans-serif">You have a pending reversal payment</div>
      <p style="margin:8px 0 0;font:400 11.5px/1.6 Inter,sans-serif;color:#64748b">Your reversal request #${req.id} is waiting for the payment slip. Complete the payment, then upload the slip so our team can approve it.</p>
      <button class="btn btn-dark mt-4 w-full" data-popup-pay>Complete payment</button>
      <button class="btn btn-ghost mt-2 w-full" data-popup-later>Later</button>
    </div>`;
    document.body.appendChild(box);
    box.querySelector('[data-popup-pay]').onclick = () => { box.remove(); slipStep(req); };
    box.querySelector('[data-popup-later]').onclick = () => box.remove();
    box.onclick = (e) => { if (e.target === box) box.remove(); };
  };

  /* ------------------------------------------------- 1 · choose withdrawal */
  const listStep = () => {
    state.step = 'list';
    view(shell(`
      ${requests.length ? `<div class="card p-4">
        <h2 class="display text-[13.5px] font-bold">Your reversal requests</h2>
        <div class="mt-2 divide-y divide-line">
          ${requests.slice(0, 4).map((q) => `<button type="button" class="flex w-full flex-wrap items-center justify-between gap-2 py-2 text-left" data-request="${q.id}">
            <span class="text-[11.5px]"><b>#${q.id}</b> · ${money(q.amount)} · ${dateShort(q.created_at)}</span>${statusBadge(q.status)}</button>`).join('')}
        </div>
      </div>` : ''}
      <div class="card p-4">
        <h2 class="display text-[13.5px] font-bold">Select the withdrawal to dispute</h2>
        <p class="mt-1 text-[11px] leading-relaxed text-muted">These are all the withdrawals on your account. Select the withdrawal you want to request an asset reversal for — its date, receiving address and network will be filled in automatically.</p>
        <div class="mt-3 divide-y divide-line">
          ${withdrawals.length ? withdrawals.map((w) => `<button type="button" class="flex w-full items-start justify-between gap-3 py-3 text-left" data-withdrawal="${w.id}">
            <span class="min-w-0">
              <span class="display block text-[13px] font-bold">${money(w.amount)} USDT</span>
              <span class="mt-0.5 block text-[10.5px] text-muted">${dateShort(w.created_at)} · ${esc((w.status || '').replace(/_/g, ' '))}</span>
              <span class="mt-1 block break-all text-[10px] text-muted">${esc(w.network || 'Network not released')} · ${esc(w.address || 'Address not released')}</span>
            </span>
            <span class="shrink-0 text-[11px] font-semibold text-blue">Select →</span>
          </button>`).join('') : `<p class="py-3 text-[12px] text-muted">No withdrawals on this account yet.</p>`}
        </div>
      </div>`, 'list'));

    $$('[data-withdrawal]').forEach((b) => (b.onclick = () => {
      state.wd = withdrawals.find((w) => String(w.id) === b.dataset.withdrawal);
      state.amount = Number(state.wd?.amount) || '';
      guide('reversal:withdrawal', { withdrawalId: state.wd?.id });
      detailStep();
    }));
    $$('[data-request]').forEach((b) => (b.onclick = () => {
      const req = requests.find((q) => String(q.id) === b.dataset.request);
      if (req) renderRequest(req);
    }));
  };

  /* ---------------------------------------- 2 · auto-filled withdrawal details */
  const methodLabel = (req) => {
    const net = (req.network || '').toUpperCase();
    const method = req.method || 'USDT';
    return `${method} withdrawal`;
  };

  const detailStep = () => {
    state.step = 'detail';
    const w = state.wd;
    const net = (w.network || '').toUpperCase();
    view(shell(`<div class="card p-4">
      <div class="flex items-center justify-between gap-2"><h2 class="display text-[13.5px] font-bold">Withdrawal details</h2><button class="btn btn-ghost btn-sm" data-back-list>← Transactions</button></div>
      <div class="mt-3 grid gap-2 sm:grid-cols-2">
        <div class="rounded-xl bg-page p-3"><div class="label-xs">Withdrawal amount</div><div class="numeric mt-1 text-[14px] font-bold">${money(w.amount)}</div></div>
        <div class="rounded-xl bg-page p-3"><div class="label-xs">Date submitted</div><div class="mt-1 text-[12.5px] font-semibold">${dateShort(w.created_at)}</div></div>
        <div class="rounded-xl bg-page p-3"><div class="label-xs">Withdrawal method</div><div class="mt-1 text-[12.5px] font-semibold">USDT withdrawal</div></div>
        <div class="rounded-xl bg-page p-3"><div class="label-xs">Withdrawal network</div><div class="mt-1 text-[12.5px] font-semibold">${esc(net || '—')}</div></div>
        <div class="rounded-xl bg-page p-3 sm:col-span-2"><div class="label-xs">Receiving withdrawal address</div><div class="mt-1 break-all text-[11.5px] font-semibold">${esc(w.address || '—')}</div></div>
        <div class="rounded-xl bg-page p-3 sm:col-span-2"><div class="label-xs">Withdrawal status</div><div class="mt-1 text-[12.5px] font-semibold">${esc((w.status || '').replace(/_/g, ' '))}</div></div>
      </div>
      <p class="mt-3 text-[10.5px] text-muted">If the operator updated these details, the latest values are shown here exactly as they stand on your withdrawal.</p>
      <label class="field-label mt-4" for="rv-amount">Amount you want to reverse (USD)</label>
      <div class="flex items-center gap-1"><span class="text-[12px] text-muted">$</span>
        <input class="field numeric" id="rv-amount" type="number" min="1" step="0.01" value="${state.amount || ''}" /></div>
      <button class="btn btn-dark mt-4 w-full" data-rv-proceed>Proceed to connection fee</button>
    </div>`, 'detail'));

    $('[data-back-list]').onclick = listStep;
    let rvTimer = null;
    const rvEl = $('#rv-amount');
    if (rvEl) {
      rvEl.oninput = () => {
        clearTimeout(rvTimer);
        const v = +rvEl.value || 0;
        if (v > 0) rvTimer = setTimeout(() => guide('reversal:amount', { amount: v, withdrawalId: w.id }), 250);
      };
    }
    $('[data-rv-proceed]').onclick = () => {
      const v = +$('#rv-amount').value || 0;
      if (!(v > 0)) return toast('Enter the amount you want to reverse.', 'err');
      state.amount = v;
      guide('reversal:proceed', { amount: v, withdrawalId: w.id });
      feeStep();
    };
  };

  /* -------------------------------------------------- 3 · fee + payment */
  const feeStep = () => {
    state.step = 'fee';
    const fee = Math.round(state.amount * feePct) / 100;
    view(shell(`<div class="card p-4">
      <div class="flex items-center justify-between gap-2"><h2 class="display text-[13.5px] font-bold">Connection fee</h2><button class="btn btn-ghost btn-sm" data-back-detail>← Amount</button></div>
      <div class="mt-2 grid grid-cols-2 gap-2">
        <div class="rounded-xl bg-page p-3"><div class="label-xs">Reversal amount</div><div class="numeric mt-1 text-[14px] font-bold">${money(state.amount)}</div></div>
        <div class="rounded-xl bg-page p-3"><div class="label-xs">Connection fee (${feePct}% × ${money(state.amount)})</div><div class="numeric mt-1 text-[14px] font-bold">${money(fee)}</div></div>
      </div>
      <div class="mt-3 rounded-xl bg-[#eef4ff] p-3 text-[11.5px] leading-relaxed text-[#41556f]">
        <b>Why this fee:</b> the connection fee pays the available coin reversal agent who performs the cross-network recovery and returns your assets to your WAB balance. It is ${feePct}% of the amount you are reversing — ${money(fee)} for ${money(state.amount)}.
      </div>
      <div class="mt-2 rounded-xl border border-line p-3 text-[11.5px] leading-relaxed text-muted">
        <b class="text-ink">Instructions</b>
        <ol class="mt-1 list-decimal pl-4">
          <li>Send exactly <b class="text-ink">${money(fee)}</b> (the ${feePct}% connection fee) to the company payment address below — this is the amount that connects you with an available coin reverse agent.</li>
          <li>Copy the payment address and make the payment from your exchange app.</li>
          <li>Come back and tap <b class="text-ink">I'll pay now</b>, then upload the picture of your payment slip.</li>
          <li>Submit it. Your request goes to our team, and once the payment is approved a <b class="text-ink">Connect with a coin reverse agent</b> button appears.</li>
        </ol>
      </div>
      <label class="field-label mt-4">Company payment method</label>
      <select class="field" data-pay-method>
        ${payMethods.length ? payMethods.map((m, i) => `<option value="${i}" ${i === 0 ? 'selected' : ''}>${esc(m.label)}</option>`).join('') : '<option value="">No payment method available — contact support</option>'}
      </select>
      <div class="mt-3 rounded-xl border border-line bg-page p-3">
        <div class="flex items-center justify-between"><div class="label-xs">Payment address</div><button class="btn btn-ghost btn-sm" data-rv-copy>Copy payment address</button></div>
        <div class="numeric mt-1 break-all text-[12px] font-semibold" data-rv-address>${esc(payMethods[0]?.address || '')}</div>
      </div>
      <button class="btn btn-dark mt-3 w-full" data-ill-pay>I'll pay now</button>
      <p class="mt-2 text-[10px] text-muted">Send exactly ${money(fee)} to the address above from your exchange app. If the page clears, the app will remind you to complete the payment when you return.</p>
    </div>`, 'fee'));

    $('[data-back-detail]').onclick = detailStep;
    const sel = $('[data-pay-method]');
    const addrEl = $('[data-rv-address]');
    const chosen = () => payMethods[+sel.value] || payMethods[0] || null;
    sel.onchange = () => { state.method = chosen(); addrEl.textContent = state.method?.address || ''; guide('reversal:method', { method: state.method?.id }); };
    state.method = chosen();
    $('[data-rv-copy]').onclick = async () => {
      try { await navigator.clipboard.writeText(addrEl.textContent || ''); toast('Payment address copied.'); guide('reversal:copy', { method: state.method?.id }); }
      catch { toast('Copy failed — press and hold the address.', 'err'); }
    };
    $('[data-ill-pay]').onclick = async (e) => {
      const m = chosen();
      if (!m || !m.address) return toast('Choose a payment method first.', 'err');
      e.currentTarget.disabled = true;
      try {
        const out = await api('/api/reversal', { method: 'POST', body: JSON.stringify({
          withdrawalId: state.wd.id, amount: state.amount, method: m.id, payAddress: m.address,
        }) });
        guide('reversal:pay', { amount: state.amount });
        state.request = out;
        payNowStep();
      } catch (err) { toast(err.message, 'err'); e.currentTarget.disabled = false; }
    };
  };

  /* ---------------------------------------------- 4 · paid, upload the slip */
  const payNowStep = () => {
    state.step = 'pay';
    view(shell(`<div class="card p-4">
      <div class="flex items-center justify-between gap-2"><h2 class="display text-[13.5px] font-bold">Payment pending</h2><span class="badge-warn">Awaiting slip</span></div>
      <p class="mt-2 text-[12px] leading-relaxed text-muted">Your payment details are saved. Send the fee from your exchange app, then come back and upload the picture of the payment so our team can confirm it.</p>
      <button class="btn btn-dark mt-3 w-full" data-goto-slip>I have paid — upload payment slip</button>
      <a class="btn btn-ghost mt-2 w-full" style="justify-content:center" href="/dashboard">I will do this later</a>
    </div>`, 'pay'));
    $('[data-goto-slip]').onclick = () => slipStep(state.request);
  };

  /* ------------------------------------------------- 5 · slip + submit */
  const slipStep = (req) => {
    state.step = 'slip';
    state.request = req || state.request;
    view(shell(`<div class="card p-4">
      <div class="flex items-center justify-between gap-2"><h2 class="display text-[13.5px] font-bold">Upload payment slip</h2>${statusBadge('awaiting_payment')}</div>
      <div class="mt-2 rounded-xl bg-page p-3 text-[11.5px] leading-relaxed text-muted">
        Reversal amount <b class="text-ink">${money(state.amount || state.request?.amount)}</b> · connection fee <b class="text-ink">${money(state.request?.fee)}</b><br>
        Upload a picture or screenshot of the fee payment you sent, then submit it for confirmation.
      </div>
      <input type="file" accept="image/*" data-slip hidden />
      <button type="button" class="btn btn-ghost mt-3 w-full" data-rv-upload>📎 Upload payment slip</button>
      <div class="mt-2 hidden rounded-xl border border-line p-2" data-rv-preview-wrap><img alt="Payment slip preview" class="max-h-[240px] w-full rounded-lg object-contain" data-rv-preview /></div>
      <p class="mt-1 text-[10px] text-muted" data-rv-note>PNG, JPG or a screenshot from your gallery.</p>
      <button class="btn btn-dark mt-4 w-full" data-submit disabled>Submit payment for confirmation</button>
    </div>`, 'slip'));

    const file = $('[data-slip]');
    $('[data-rv-upload]').onclick = () => file.click();
    file.onchange = async (e) => {
      const f = e.target.files?.[0]; if (!f) return;
      try {
        state.slip = await readImage(f, 1100, 0.75);
        $('[data-rv-preview]').src = state.slip;
        $('[data-rv-preview-wrap]').classList.remove('hidden');
        $('[data-rv-note]').textContent = 'Payment slip attached ✓';
        $('[data-rv-note]').className = 'mt-1 text-[10px] text-green';
        $('[data-submit]').disabled = false;
        guide('reversal:slip', { amount: state.amount });
      } catch { toast('Could not read that image. Try another photo.', 'err'); }
    };
    $('[data-submit]').onclick = async (e) => {
      if (!state.slip) return toast('Upload your payment slip first.', 'err');
      e.currentTarget.disabled = true;
      try {
        await api('/api/reversal/slip', { method: 'POST', body: JSON.stringify({ id: state.request.id, slip: state.slip }) });
        guide('reversal:submit', { amount: state.amount });
        submittedStep();
      } catch (err) { toast(err.message, 'err'); e.currentTarget.disabled = false; }
    };
  };

  const submittedStep = () => {
    state.step = 'submitted';
    view(shell(`<div class="card card-pad text-center">
      <div class="mx-auto grid h-14 w-14 place-items-center rounded-full bg-[#eef4ff] text-[24px]">⏳</div>
      <h2 class="display mt-3 text-[17px] font-bold">Request submitted</h2>
      <p class="mt-2 text-[12.5px] leading-relaxed text-muted">Your asset reversal payment has been submitted successfully. Kindly wait while our team reviews and approves your payment. Once approved, a <b>Connect with a coin reversal agent</b> button will appear here.</p>
      <a class="btn btn-ghost mt-4 w-full" style="justify-content:center" href="/reversal">View my request</a>
    </div>`, 'submitted'));
    setTimeout(() => { try { if (window.APSupport) window.APSupport.open(); } catch (_) {} }, 1500);
  };

  /* ------------------------------------------------------------- boot */
  const latest = requests.find((q) => ['awaiting_payment', 'pending', 'approved', 'processing', 'completed', 'declined', 'rejected'].includes(q.status));
  $$('[data-livechat-decline]') && null;

  // delegated buttons that exist on the rendered request page
  const bindCommon = () => {
    const lc = document.querySelector('[data-livechat-decline]');
    if (lc) lc.onclick = () => { try { openChat(); } catch (_) {} };
    $$('[data-rv-new]').forEach((b) => (b.onclick = () => { listStep(); window.scrollTo({ top: 0, behavior: 'smooth' }); }));
    $$('[data-complete-payment]').forEach((b) => (b.onclick = () => slipStep(latest || state.request)));
  };

  if (latest && latest.status === 'awaiting_payment') {
    renderRequest(latest);
    bindCommon();
    setTimeout(() => pendingPopup(latest), 500);
    return;
  }
  if (latest && ['pending', 'approved', 'processing', 'completed', 'declined'].includes(latest.status)) {
    renderRequest(latest);
    bindCommon();
    return;
  }

  listStep();
};

/* ------------------------------------------------------------ referrals */

VIEWS.referrals = async () => {
  loading();
  const [d, r] = await Promise.all([loadMe(), api('/api/referrals')]);
  if (!d.user) return gate();

  view(`<div class="mx-auto max-w-[820px] space-y-3">
    <div class="flex items-center gap-2"><a class="text-[12px] text-muted" href="/dashboard">← Dashboard</a><h1 class="display text-[18px] font-bold">Referrals</h1></div>

    <div class="grad-card grad-purple">
      <div class="cap">Referral balance (bonus)</div>
      <div class="amt numeric">${fmtUSD(d.balances.bonus)}</div>
      <div class="note">${r.pct}% of a referral's first deposit is credited once — ${r.referrals.length} referral(s)</div>
    </div>

    <div class="card p-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="display text-[13px] font-semibold">Share your referral link or code</div>
        <span class="badge-on">${r.pct}% of the first approved deposit</span>
      </div>
      <div class="mt-2 flex items-center gap-2 rounded-xl border border-line bg-page px-3 py-2">
        <span class="text-[10px] font-bold uppercase tracking-wide text-muted">Your code</span>
        <span class="display numeric text-[16px] font-bold tracking-[0.14em] text-blue" data-ref-code>${esc(r.code)}</span>
        <button class="btn btn-ghost btn-sm ml-auto" data-copy-code>Copy code</button>
      </div>
      <div class="mt-2 flex gap-2">
        <input class="field text-[11.5px]" readonly value="${esc(r.link)}" data-ref-input />
        <button class="btn btn-dark btn-sm" data-copy>Copy link</button>
      </div>
      <div class="mt-2 flex flex-wrap gap-1.5">
        <a class="btn btn-ghost btn-sm" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent('Join me on Assetpulse — use my referral code ' + r.code + ': ' + r.link)}">Share on WhatsApp</a>
        <a class="btn btn-ghost btn-sm" target="_blank" rel="noopener" href="https://t.me/share/url?url=${encodeURIComponent(r.link)}&text=${encodeURIComponent('Join me on Assetpulse with my referral code ' + r.code)}">Share on Telegram</a>
        <a class="btn btn-ghost btn-sm" target="_blank" rel="noopener" href="https://x.com/intent/post?text=${encodeURIComponent('Investing on Assetpulse with code ' + r.code + ' ' + r.link)}">Share on X</a>
      </div>
      <p class="mt-2 text-[10.5px] text-muted">Your friend can open the link or type the code on the signup form. You earn ${r.pct}% of their <b>first approved deposit</b>, credited once to your Bonus balance.</p>
    </div>

    <div class="card p-4">
      <h2 class="display text-[13.5px] font-bold">Your network</h2>
      ${r.referrals.length ? r.referrals.map((x) => `
        <div class="border-b border-line/70 py-2.5 last:border-0" data-ref-card="${x.id || x.user_id}">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="flex items-center gap-2.5">
              ${avatarHtml(x, 34)}
              <div>
                <div class="text-[12.5px] font-semibold">@${esc(x.username || '—')} <span class="font-normal text-muted">· ${esc(x.country || '—')}</span></div>
                <div class="text-[10.5px] text-muted">joined ${dateShort(x.created_at)} · first deposit ${x.first_deposit_at ? dateShort(x.first_deposit_at) : 'pending'}</div>
              </div>
            </div>
            <\/div>
            <span class="${x.active ? 'badge-live' : 'badge-warn'}">${x.active ? 'Active' : 'Inactive'}</span>
          <\/div>
          ${x.active
            ? `<div class="mt-2 rounded-lg bg-[#e9f9ef] px-2.5 py-2 text-[11.5px] leading-snug text-[#15803d]">🟢 Your referral ${esc(x.username || x.full_name)}'s investment account is lively.</div>
               <button class="btn btn-dark btn-sm mt-2 inline-flex items-center gap-1.5" data-praise="${x.id || x.user_id}">
                 <img src="/assets/thumbsup.webp" alt="" class="h-5 w-5 rounded object-contain" /> Send a thumbs up 👍
               <\/button>`
            : `<div class="mt-2 rounded-lg bg-[#fdecec] px-2.5 py-2 text-[11.5px] leading-snug text-[#b91c1c]">🔴 Your referral ${esc(x.username || x.full_name)}'s investment account is not doing well.</div>
               <button class="btn btn-ghost btn-sm mt-2" data-msg="${x.id || x.user_id}">Send a message<\/button>`}
        <\/div>`).join('') : '<p class="py-3 text-[12px] text-muted">No referrals yet — share your link to start.</p>'}
    </div>

    <div class="card p-4">
      <h2 class="display text-[13.5px] font-bold">Commission history</h2>
      ${r.commissions.length ? r.commissions.map((c) => `<div class="flex items-center justify-between border-b border-line/70 py-2 text-[12px] last:border-0">
        <span class="text-muted">${dateShort(c.created_at)}</span><span>${esc(c.note || 'Referral commission')}</span>
        <span class="numeric font-semibold text-green">+${fmtUSD(c.amount)}</span></div>`).join('')
        : '<p class="py-3 text-[12px] text-muted">No commissions credited yet.</p>'}
      <p class="mt-2 text-[10.5px] text-muted">Demo credits: referral bonuses are funded by the platform operator, not by other users' deposits.</p>
    </div>
  </div>`);

  $('[data-copy]').onclick = async () => {
    try { await navigator.clipboard.writeText($('[data-ref-input]').value); toast('Referral link copied.'); }
    catch { toast('Copy failed.', 'err'); }
  };
  const copyCodeBtn = $('[data-copy-code]');
  if (copyCodeBtn) copyCodeBtn.onclick = async () => {
    try { await navigator.clipboard.writeText($('[data-ref-code]').textContent.trim()); toast('Referral code copied.'); }
    catch { toast('Copy failed.', 'err'); }
  };

  $$('[data-praise]').forEach((b) => {
    b.onclick = async () => {
      b.disabled = true;
      try {
        const out = await api('/api/referrals/message', { method: 'POST', body: JSON.stringify({ userId: +b.dataset.praise, kind: 'compliment' }) });
        toast(out.message || 'Thumbs up sent.');
        b.innerHTML = '👍 Sent';
      } catch (e) { toast(e.message || 'Could not send.', 'err'); b.disabled = false; }
    };
  });

  $$('[data-msg]').forEach((b) => {
    b.onclick = () => {
      const card = b.closest('[data-ref-card]') || b.parentElement;
      const existing = card.querySelector('[data-msg-box]');
      if (existing) { existing.remove(); return; }
      const box = document.createElement('div');
      box.setAttribute('data-msg-box', '1');
      box.className = 'mt-2';
      box.innerHTML = `<textarea class="field text-[12px]" rows="2" placeholder="Check in with your referral — why is the account not growing?"></textarea>
        <div class="mt-1.5 flex gap-2"><button class="btn btn-dark btn-sm" data-send>Send message</button><button class="btn btn-ghost btn-sm" data-cancel>Cancel</button></div>`;
      card.appendChild(box);
      box.querySelector('[data-cancel]').onclick = () => box.remove();
      box.querySelector('[data-send]').onclick = async () => {
        const body = box.querySelector('textarea').value.trim();
        if (!body) return toast('Write a message first.', 'err');
        try {
          const out = await api('/api/referrals/message', { method: 'POST', body: JSON.stringify({ userId: +b.dataset.msg, kind: 'message', body }) });
          toast(out.message || 'Message sent.');
          box.remove();
        } catch (e) { toast(e.message || 'Could not send.', 'err'); }
      };
    };
  });
};

/* -------------------------------------------------------------- history */

VIEWS.history = async () => {
  loading();
  const [d, h] = await Promise.all([loadMe(), api('/api/history')]);
  if (!d.user) return gate();
  const kindLabel = {
    convert: 'Conversion', allocation: 'Plan allocation', earning: 'Daily return', principal: 'Capital returned',
    transfer_in: 'Transfer in', transfer_out: 'Transfer out', withdraw: 'Withdrawal', welcome_bonus: 'Welcome bonus',
    referral: 'Referral commission', bonus: 'Bonus',
  };

  view(`<div class="mx-auto max-w-[900px] space-y-3">
    <div class="flex items-center gap-2"><a class="text-[12px] text-muted" href="/dashboard">← Dashboard</a><h1 class="display text-[18px] font-bold">History</h1></div>

    <div class="card p-4">
      <h2 class="display text-[13.5px] font-bold">Ledger</h2>
      <div class="table-wrap mt-2">
        <table class="data">
          <thead><tr><th>Date</th><th>Type</th><th>Bucket</th><th>Amount</th>${(window.__me && window.__me.role === 'admin') ? '<th>Admin</th>' : ''}</tr></thead>
          <tbody>${h.ledger.length ? h.ledger.map((l) => `<tr>
            <td class="text-muted">${dateShort(l.created_at)}</td>
            <td>${esc(l.note || kindLabel[l.kind] || l.kind)}</td>
            <td class="text-muted">${esc((l.bucket || '').toUpperCase())}</td>
            <td class="numeric font-medium ${l.amount < 0 ? 'text-red-500' : 'text-green'}">${l.amount < 0 ? '−' : '+'}${fmtUSD(Math.abs(l.amount))}${l.asset ? ` <span class="text-[10px] text-muted">${esc(l.asset)}</span>` : ''}</td>
            ${(window.__me && window.__me.role === 'admin') ? `<td><button class="btn btn-ghost btn-sm" data-ledger-edit="${l.id}">Edit</button></td>` : ''}
          </tr>`).join('') : `<tr><td colspan="${(window.__me && window.__me.role === 'admin') ? 5 : 4}" class="py-4 text-center text-[12px] text-muted">No activity yet.</td></tr>`}</tbody>
        </table>
      </div>
    </div>

    <div class="card p-4">
      <h2 class="display text-[13.5px] font-bold">Deposits</h2>
      ${h.deposits.length ? h.deposits.map((x) => `<div class="flex items-center justify-between border-b border-line/70 py-2 text-[12px] last:border-0">
        <span class="text-muted">${dateShort(x.created_at)}</span><span>${fmtNum(x.amount, 6)} ${esc(x.asset)}</span>
        <span class="numeric">${fmtUSD(x.usd_value)}</span><span class="badge-live">${esc(x.status)}</span></div>`).join('')
        : '<p class="py-3 text-[12px] text-muted">No deposits.</p>'}
    </div>

    <div class="card p-4">
      <h2 class="display text-[13.5px] font-bold">Withdrawals</h2>
      ${h.withdrawals.length ? h.withdrawals.map((x) => `<div class="flex flex-wrap items-center justify-between gap-2 border-b border-line/70 py-2 text-[12px] last:border-0">
        <span class="text-muted">${dateShort(x.created_at)}</span><span class="numeric">${fmtUSD(x.amount)}</span>
        <span class="text-muted">${x.network ? esc(x.network) + ' · ' + esc((x.address || '').slice(0, 10)) + '…' : 'details released after approval'}</span>
        <span class="${x.status === 'approved' || x.status === 'sent' ? 'badge-live' : 'badge-warn'}">${esc(x.status)}</span></div>`).join('')
        : '<p class="py-3 text-[12px] text-muted">No withdrawals.</p>'}
      <p class="mt-2 text-[10.5px] text-muted">Pending requests show only the amount and status. Full wallet and network details appear here after an admin approves the withdrawal.</p>
    </div>
  </div>`);
};

/* ------------------------------------------------------------- settings */

VIEWS.settings = async () => {
  loading();
  const d = await loadMe();
  if (!d.user) return gate();
  const u = d.user;

  view(`<div class="mx-auto max-w-[760px] space-y-3">
    <div class="flex items-center gap-2"><a class="text-[12px] text-muted" href="/dashboard">← Dashboard</a><h1 class="display text-[18px] font-bold">Settings</h1></div>

    <div class="card p-4">
      <h2 class="display mb-3 text-[13.5px] font-bold">Profile</h2>
      <div class="flex items-center gap-3">
        <div data-avatar-preview>
          ${u.avatar ? `<img src="${u.avatar}" class="h-14 w-14 rounded-full object-cover" alt="" />` : `<span class="grid h-14 w-14 place-items-center rounded-full bg-[#eef2f8] text-[16px] font-bold text-[#41556f]">${esc((u.fullName || 'A').slice(0, 2).toUpperCase())}</span>`}
        </div>
        <div>
          <label class="btn btn-ghost btn-sm cursor-pointer">
            Upload picture
            <input type="file" accept="image/*" class="hidden" data-avatar-file />
          </label>
          <p class="mt-1 text-[10.5px] text-muted">PNG/JPEG/WebP, resized to 200×200.</p>
        </div>
      </div>

      <div class="mt-4 grid gap-3 sm:grid-cols-2">
        <div><label class="field-label" for="pf-name">Full name</label><input class="field" id="pf-name" value="${esc(u.fullName)}" /></div>
        <div><label class="field-label" for="pf-username">Username</label><input class="field" id="pf-username" value="${esc(u.username || '')}" /></div>
        <div><label class="field-label" for="pf-email">Email</label><input class="field" id="pf-email" value="${esc(u.email)}" disabled /></div>
        <div><label class="field-label" for="pf-phone">Phone number</label><input class="field" id="pf-phone" value="${esc(u.phone || '')}" /></div>
        <div class="sm:col-span-2"><label class="field-label" for="pf-country">Country</label><input class="field" id="pf-country" value="${esc(u.country || '')}" /></div>
      </div>
      <button class="btn btn-dark mt-4" data-save>${t('save')}</button>
    </div>

    <div class="card p-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 class="display text-[13.5px] font-bold">Fingerprint / passkey sign-in</h2>
          <div class="text-[10.5px] text-muted">Sign in with your fingerprint, face or device PIN — no password to type.</div>
        </div>
        <button class="btn btn-dark btn-sm" data-passkey-add>Add this device</button>
      </div>
      <div class="mt-2 space-y-1.5" data-passkey-list>
        <p class="text-[11px] text-muted">Checking this account…</p>
      </div>
    </div>

    <div class="card p-4">
      <h2 class="display text-[13.5px] font-bold">Security</h2>
      <div class="mt-2 flex flex-wrap items-center justify-between gap-2">
        <div>
          <div class="text-[12px] font-medium">Password</div>
          <div class="text-[10.5px] text-muted">We email a single-use reset link — passwords are never stored in readable form.</div>
        </div>
        <button class="btn btn-ghost btn-sm" data-resetpw>Send reset link</button>
      </div>
      <div class="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
        <div>
          <div class="text-[12px] font-medium">Email verification</div>
          <div class="text-[10.5px] text-muted">${u.emailVerified ? 'Your email is verified.' : 'Your email is not verified yet.'}</div>
        </div>
        ${u.emailVerified ? verifiedMark(true, u.tier) : '<button class="btn btn-ghost btn-sm" data-resend>Resend link</button>'}
      </div>
    </div>

    <div class="card p-4">
      <h2 class="display text-[13.5px] font-bold">Account</h2>
      <div class="mt-2 grid gap-2 text-[12px] sm:grid-cols-2">
        <div class="flex justify-between gap-2 rounded-lg bg-page px-3 py-2"><span class="text-muted">Tier</span><b class="inline-flex flex-wrap items-center justify-end gap-1">${tierPill(u)} ${verifiedMark(u.emailVerified, u.tier)}</b></div>
        <div class="flex justify-between rounded-lg bg-page px-3 py-2"><span class="text-muted">Reinvestment slots</span><b>${(d.slots && d.slots.total) || 0} · ${esc(tierNameOf(u))}</b></div>
        <div class="flex justify-between rounded-lg bg-page px-3 py-2"><span class="text-muted">KYC</span><b class="${u.kycStatus === 'verified' ? 'text-green' : 'text-[#b26a00]'}">${esc(u.kycStatus)}</b></div>
        <div class="flex justify-between rounded-lg bg-page px-3 py-2"><span class="text-muted">Member since</span><b>${dateShort(u.since)}</b></div>
        <div class="flex justify-between rounded-lg bg-page px-3 py-2"><span class="text-muted">Referral code</span><b>${esc(u.referralCode)}</b></div>
      </div>
      <p class="mt-3 text-[10.5px] text-muted">Tier upgrades, KYC review and account restrictions are handled by the operator in the admin console.</p>
    </div>

    <div class="card p-4">
      <h2 class="display text-[13.5px] font-bold">Session</h2>
      <button class="btn btn-ghost btn-sm mt-2" data-logout-2>${t('logout')}</button>
    </div>
  </div>`);

  $('[data-save]').onclick = async (e) => {
    e.currentTarget.disabled = true;
    try {
      const r = await api('/api/profile', { method: 'POST', body: JSON.stringify({
        fullName: $('#pf-name').value, username: $('#pf-username').value,
        phone: $('#pf-phone').value, country: $('#pf-country').value,
      }) });
      toast(r.message || 'Saved.');
    } catch (err) { toast(err.message, 'err'); } finally { e.currentTarget.disabled = false; }
  };

  $('[data-resetpw]').onclick = async () => {
    try {
      await api('/api/auth/forgot', { method: 'POST', body: JSON.stringify({ email: u.email }) });
      toast('Reset link sent to your email.');
    } catch (err) { toast(err.message, 'err'); }
  };
  $('[data-dismiss-draft]') && ($('[data-dismiss-draft]').onclick = async () => {
    try { await api('/api/deposit/draft/dismiss', { method: 'POST' }); VIEWS.dashboard(); } catch (err) { toast(err.message, 'err'); }
  });
  $('[data-resend]') && ($('[data-resend]').onclick = async (e) => {
    try { const r = await api('/api/auth/resend', { method: 'POST' }); toast(r.message || 'Sent.'); }
    catch (err) { toast(err.message, 'err'); }
  });
  $('[data-logout-2]').onclick = () => api('/api/auth/logout').finally(() => (location.href = '/'));

  $('[data-avatar-file]').onchange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) return toast('Image must be under 4 MB.', 'err');
    const dataUrl = await new Promise((resolve, reject) => {
      const img = new Image();
      const reader = new FileReader();
      reader.onload = () => (img.src = reader.result);
      img.onload = () => {
        const s = 200;
        const c = document.createElement('canvas');
        c.width = s; c.height = s;
        const ctx = c.getContext('2d');
        const m = Math.min(img.width, img.height);
        ctx.drawImage(img, (img.width - m) / 2, (img.height - m) / 2, m, m, 0, 0, s, s);
        resolve(c.toDataURL('image/jpeg', 0.85));
      };
      img.onerror = reject;
      reader.readAsDataURL(file);
    });
    try {
      await api('/api/profile', { method: 'POST', body: JSON.stringify({ avatar: dataUrl }) });
      toast('Picture updated.');
      VIEWS.settings();
    } catch (err) { toast(err.message, 'err'); }
  };

  /* ---- passkeys: register this device, list the registered ones, remove ---- */
  const pkList = $('[data-passkey-list]');
  const paintPasskeys = async () => {
    if (!pkList) return;
    try {
      const r = await api('/api/passkey/list');
      const rows = r.passkeys || [];
      pkList.innerHTML = rows.length
        ? rows.map((k) => `<div class="flex items-center justify-between gap-2 rounded-lg bg-page px-3 py-2">
            <div><div class="text-[11.5px] font-semibold">${esc(k.label || 'Passkey')}</div>
            <div class="text-[10px] text-muted">added ${dateShort(k.created_at)}${k.last_used_at ? ' · last used ' + dateShort(k.last_used_at) : ''}</div></div>
            <button class="btn btn-ghost btn-sm" data-passkey-remove="${k.id}">Remove</button></div>`).join('')
        : '<p class="text-[11px] text-muted">No passkey on this account yet. Add this device to sign in with your fingerprint.</p>';
    } catch (_) {
      pkList.innerHTML = '<p class="text-[11px] text-muted">Passkeys are not available right now.</p>';
    }
  };
  paintPasskeys();

  const pkBtn = $('[data-passkey-add]');
  if (pkBtn) pkBtn.onclick = async () => {
    if (!(window.PublicKeyCredential && navigator.credentials)) return toast('This browser cannot use fingerprints.', 'err');
    pkBtn.disabled = true;
    const lbl = pkBtn.textContent;
    pkBtn.textContent = 'Waiting for your fingerprint…';
    try {
      await registerPasskey();
      toast('Fingerprint saved — sign in with it from now on.');
      paintPasskeys();
    } catch (err) {
      const msg = err && err.name === 'NotAllowedError' ? 'Fingerprint setup was cancelled.'
        : (err && err.message) || 'Could not add a fingerprint. Does this device have one set up?';
      toast(msg, 'err');
    } finally {
      pkBtn.disabled = false;
      pkBtn.textContent = lbl;
    }
  };

  if (pkList) pkList.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-passkey-remove]');
    if (!b) return;
    b.disabled = true;
    try { await api('/api/passkey/remove', { method: 'POST', body: JSON.stringify({ id: +b.dataset.passkeyRemove }) }); toast('Passkey removed.'); paintPasskeys(); }
    catch (err) { toast(err.message, 'err'); b.disabled = false; }
  });
};

/* ------------------------------------------------------------------ faq */

VIEWS.faq = async () => {
  const [{ faqs }, { reviews }] = await Promise.all([api('/api/faqs'), api('/api/reviews')]);
  const cats = ['All', ...new Set(faqs.map((f) => f.category))];

  view(`<div class="mx-auto max-w-[820px] space-y-3">
    <div class="flex items-center gap-2">
      <a class="text-[12px] text-muted" href="/dashboard">← Dashboard</a>
      <h1 class="display text-[18px] font-bold">FAQ &amp; knowledge base</h1>
    </div>
    <div class="card p-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 class="display text-[13.5px] font-bold">Get the Assetpulse app</h2>
          <p class="mt-0.5 text-[11px] text-muted">Android downloads and installs the signed Assetpulse package; iPhone and desktop add it to the home screen.</p>
        </div>
        <button class="btn btn-dark btn-sm" data-install>Install the app</button>
      </div>
    </div>
    <div class="card overflow-hidden">
      <div class="flex items-start justify-between gap-3 p-4 pb-2">
        <div>
          <div class="text-[10px] uppercase tracking-[0.14em] text-blue font-semibold">Crypto policy briefing</div>
          <h2 class="display mt-1 text-[15px] font-bold">The questions investors are asking</h2>
        </div>
        <span class="badge-on shrink-0">3:56</span>
      </div>
      <video class="aspect-video w-full bg-black" autoplay muted loop playsinline preload="auto" poster="/assets/video/faq-policy-briefing.jpg?v=1" data-loop-video data-sound-corner="tr"
             style="object-fit:cover" disablepictureinpicture disableremoteplayback controlslist="nodownload nofullscreen" tabindex="-1" aria-label="The questions investors are asking">
        <source src="/assets/video/faq-policy-briefing.mp4?v=1" type="video/mp4" />
        Your browser does not support embedded video.
      </video>
      <div class="p-4 pt-3">
        <p class="text-[11.5px] leading-relaxed text-muted">A short briefing on the policy questions investors keep asking — where each candidate stands on crypto, the races worth watching, and what it changes for digital-asset holders.</p>
        <div style="margin-top:12px;padding:11px 14px;border-radius:12px;background:#f2f7ff;border:1px solid #dbe7fb;text-align:center;font-size:12.5px;font-weight:600;color:#1557b8;">
          Thanks for choosing Assetpulse 🤝
        </div>
        <a class="btn btn-dark mt-3 w-full" href="/signup" style="justify-content:center">Create your free account</a>
      </div>
    </div>

    <div class="card overflow-hidden">
      <div class="flex items-start justify-between gap-3 p-4 pb-2">
        <div>
          <div class="text-[10px] uppercase tracking-[0.14em] text-blue font-semibold">Inside Assetpulse</div>
          <h2 class="display mt-1 text-[15px] font-bold">The conversation behind your plan</h2>
        </div>
        <span class="badge-on shrink-0">3:44</span>
      </div>
      <video class="aspect-video w-full bg-black" autoplay muted loop playsinline preload="metadata" poster="/assets/video/assetpulse-overview.jpg?v=19" data-sound-corner="br"
               disablepictureinpicture disableremoteplayback controlslist="nodownload nofullscreen" tabindex="-1" aria-label="The conversation behind your plan">
          <source src="/assets/video/assetpulse-overview.mp4?v=22" type="video/mp4" />
          Your browser does not support embedded video.
      </video>
      <div class="p-4 pt-3">
        <p class="text-[11.5px] leading-relaxed text-muted">How investors are thinking about digital-asset allocation, risk and the mechanics that sit behind an Assetpulse plan — the same context the desk uses when it reviews a cycle.</p>
      </div>
    </div>

    <div class="card p-4">
      <div class="flex flex-wrap gap-2" data-cats>${cats.map((c, i) => `<button class="btn ${i === 0 ? 'btn-dark' : 'btn-ghost'} btn-sm" data-cat="${esc(c)}">${esc(c)}</button>`).join('')}</div>
      <div class="mt-3 divide-y divide-line" data-faq-list></div>
    </div>

    <div class="card p-4">
      <h2 class="display text-[13.5px] font-bold">Suggestions &amp; reviews</h2>
      <p class="mt-1 text-[11px] text-muted">Reviews are published after moderation. Suggestions go privately to the operator.</p>
      <div class="mt-3 grid gap-3" data-review-form>
        <div class="grid gap-3 sm:grid-cols-2">
          <div><label class="field-label" for="rv-name">Your name</label><input class="field" id="rv-name" maxlength="80" /></div>
          <div><label class="field-label" for="rv-country">Country</label><input class="field" id="rv-country" maxlength="60" /></div>
        </div>
        <div><label class="field-label" for="rv-rating">Rating</label><select class="field" id="rv-rating">${[5, 4, 3, 2, 1].map((n) => `<option value="${n}">${n} ★</option>`).join('')}</select></div>
        <div><label class="field-label" for="rv-body">Your review</label><textarea class="field min-h-[100px]" id="rv-body" maxlength="1200"></textarea></div>
        <button class="btn btn-dark" data-send-review>Submit review</button>
      </div>
    </div>

    <div class="card p-4">
      <h2 class="display text-[13.5px] font-bold">What users say</h2>
      <div class="mt-3 grid gap-2 sm:grid-cols-2" data-reviews>
        ${reviews.length ? reviews.map((r) => `<div class="rounded-xl bg-page p-3">
          <div class="text-[11px] text-gold">${'★'.repeat(r.rating)}${'☆'.repeat(5 - r.rating)}</div>
          <p class="mt-1 text-[12px] leading-relaxed">${esc(r.body)}</p>
          <div class="mt-2 text-[10.5px] text-muted">${esc(r.name)}${r.country ? ' · ' + esc(r.country) : ''}</div>
        </div>`).join('') : '<p class="text-[12px] text-muted">No published reviews yet.</p>'}
      </div>
    </div>
  </div>`);

  const list = $('[data-faq-list]');
  const render = (cat = 'All') => {
    list.innerHTML = faqs.filter((f) => cat === 'All' || f.category === cat).map((f) => `
      <details class="py-3">
        <summary class="cursor-pointer text-[12.5px] font-semibold">${esc(f.question)}</summary>
        <p class="mt-2 text-[12px] leading-relaxed text-muted">${esc(f.answer)}</p>
      </details>`).join('') || '<p class="py-3 text-[12px] text-muted">Nothing here yet.</p>';
  };
  render();
  $('[data-cats]').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-cat]');
    if (!b) return;
    $$('[data-cats] button').forEach((x) => (x.className = 'btn btn-ghost btn-sm'));
    b.className = 'btn btn-dark btn-sm';
    render(b.dataset.cat);
  });

  $('[data-send-review]').onclick = async (e) => {
    e.currentTarget.disabled = true;
    try {
      const r = await api('/api/reviews', { method: 'POST', body: JSON.stringify({
        name: $('#rv-name').value, country: $('#rv-country').value,
        rating: +$('#rv-rating').value, body: $('#rv-body').value,
      }) });
      toast(r.message || 'Submitted for review.');
      $('#rv-body').value = '';
    } catch (err) { toast(err.message, 'err'); } finally { e.currentTarget.disabled = false; }
  };

};

/* ---------------------------------------------------------------- admin */

VIEWS.admin = async () => {
  loading();
  const d = await loadMe();
  if (!d.user) return gate('Admin sign-in required.');
  if (d.user.role !== 'admin') return view(`<div class="mx-auto max-w-md"><div class="card card-pad text-center"><h1 class="display text-[18px] font-bold">Not available</h1><p class="mt-2 text-[12.5px] text-muted">This area is restricted to administrators.</p><a class="btn btn-ghost btn-sm mt-4 inline-block" href="/dashboard">Back to dashboard</a></div></div>`);

  const tabs = [
    ['overview', 'Overview'], ['engine', 'Engine health'], ['deposits', 'Deposits'], ['withdrawals', 'Withdrawals'], ['credibility', 'Credibility'], ['cards', 'Cards'], ['reminders', 'Reminders'], ['bonus', 'Bonus tasks'],
    ['upgrades', 'Upgrades'], ['loans', 'Loans'], ['reversals', 'Reversals'], ['users', 'Users'], ['chat', 'Chat'], ['disputes', 'Disputes'], ['guides', 'Guides'], ['knowledge', 'Knowledge'],
    ['cases', 'Case tracker'], ['emran', 'Emran'], ['brain', 'Brain Box'], ['worker', 'Worker training'], ['rules', 'Worker rules'], ['telegram', 'Telegram bot'], ['suggestions', 'Suggestions'], ['plans', 'Plans'], ['programs', 'Programs'],
    ['wheel', 'Lucky wheel'], ['notices', 'Notices'], ['certificate', 'Certificate'], ['site', 'Site version'],
    ['transactions', 'Transactions'], ['stocks', 'Stocks'], ['portal', 'Trade portal'], ['capitalsources', 'Capital sources'], ['indexfee', 'Index funding fee'], ['traderesults', 'Trade results'], ['pools', 'Payout pools'], ['book', 'Trade book'], ['payments', 'Payment methods'], ['providers', 'Payment providers'], ['limits', 'Limits & tiers'], ['homestats', 'Home stats'], ['charges', 'Charges & fees'], ['oldversion', 'Old version'],
    ['content', 'Page content'], ['faqs', 'FAQ'], ['reviews', 'Reviews'], ['email', 'Email studio'], ['settings', 'Settings'], ['buttonlinks', 'Button links'],
  ];
  view(`<div class="mx-auto max-w-[1050px] space-y-3">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div><h1 class="display text-[18px] font-bold">Admin console</h1><p class="text-[11px] text-muted">Signed in as ${esc(d.user.email)} · role verified server-side · support build v4</p></div>
      <div class="flex flex-wrap items-center gap-1.5">
        <a class="btn btn-green btn-sm" href="/admin/tracker">Live visitor tracker</a>
        <a class="btn btn-ghost btn-sm" href="/admin/emran-brain">Brain Box</a>
        <a class="btn btn-ghost btn-sm" href="/admin/train-emran">Worker training</a>
        <a class="btn btn-ghost btn-sm" href="/admin?tab=providers">Payment providers</a>
        <a class="btn btn-ghost btn-sm" href="/admin/pix">PIX deposits</a>
        <a class="btn btn-ghost btn-sm" href="/dashboard">Investor view</a>
      </div>
    </div>
    <div class="flex flex-wrap gap-1.5" data-tabs>${tabs.map(([id, label], i) => `<button class="btn ${i === 0 ? 'btn-dark' : 'btn-ghost'} btn-sm" data-tab="${id}">${label}</button>`).join('')}</div>
    <div data-panel></div>
  </div>`);

  const panel = $('[data-panel]');
  /* A refresh (or the phone reclaiming the tab, or a notification tap) used to
     drop the operator on Overview and close the case they were answering. The
     admin console now remembers the tab and the open case, so a reload lands
     back in the same conversation with the draft still in the box. */
  const TAB_KEY = 'ap_admin_tab';
  const readTab = () => {
    try {
      const q = new URLSearchParams(location.search).get('tab');
      const clean = /\/admin\/emran-brain\/?$/.test(location.pathname) ? 'brain'
        : /\/admin\/train-emran\/?$/.test(location.pathname) ? 'worker' : '';
      if (clean) return clean;
      if (q && tabs.some(([id]) => id === q)) return q;
      return sessionStorage.getItem(TAB_KEY) || 'overview';
    } catch (_) { return 'overview'; }
  };
  let tabToken = 0;
  const setTab = async (id) => {
    const token = ++tabToken;
    try { sessionStorage.setItem(TAB_KEY, id); } catch (_) {}
    clearInterval(window.__apAdminChatTimer);
    $$('[data-tabs] button').forEach((b) => (b.className = 'btn btn-ghost btn-sm'));
    $(`[data-tab="${id}"]`).className = 'btn btn-dark btn-sm';
    /* Render into a fresh per-tab host. A slow earlier tab (Overview takes
       several seconds on a cold database) can then never overwrite the tab
       the operator just opened. */
    const host = document.createElement('div');
    host.innerHTML = '<div class="h-40 skeleton"></div>';
    panel.innerHTML = '';
    panel.appendChild(host);
    try {
      await ADMIN_TABS[id](host);
    } catch (err) {
      if (token !== tabToken) return;
      const msg = err && err.status === 503
        ? 'The admin service was briefly overloaded (503). Tap Retry.'
        : (err && err.message) || 'This panel could not load.';
      host.innerHTML = `<div class="card p-4 text-[12px] text-red-600">${esc(msg)}<div class="mt-2"><button class="btn btn-ghost btn-sm" type="button" data-panel-retry>Retry</button></div></div>`;
      const retry = host.querySelector('[data-panel-retry]');
      if (retry) retry.onclick = () => setTab(id);
    }
  };
  $$('[data-tabs] button').forEach((b) => (b.onclick = () => setTab(b.dataset.tab)));
  const first = readTab();
  await setTab(tabs.some(([id]) => id === first) ? first : 'overview');

  /* Pending deposits: badge on the Deposits tab + a device notification. */
  try {
    const depTab = $('[data-tab="deposits"]');
    if (depTab) {
      try { if (window.Notification && Notification.permission === 'default') Notification.requestPermission(); } catch (_) {}
      const paint = async (first) => {
        const d = await api('/api/admin/deposits?summary=1').catch(() => null);
        if (!d || d.ok === false) return;
        /* pending_count is computed server-side from unreviewed items only
           (generic pending/processing + crypto-slip + manual + provider-slip);
           approved, credited and rejected deposits never count. */
        const n = Math.max(0, Number(d.pending_count) || 0);
        let b = depTab.querySelector('[data-dep-badge]');
        if (n > 0) {
          if (!b) { b = document.createElement('span'); b.setAttribute('data-dep-badge', '1'); b.style.cssText = 'display:inline-grid;place-items:center;min-width:17px;height:17px;margin-left:5px;padding:0 4px;border-radius:99px;background:#ef4444;color:#fff;font:700 10px/17px Inter,sans-serif'; depTab.appendChild(b); }
          b.textContent = n > 9 ? '9+' : String(n);
        } else if (b) b.remove();
        if (!first && window.__apDepCount != null && n > window.__apDepCount) {
          try { if (window.Notification && Notification.permission === 'granted') new Notification('New deposit submitted', { body: n + ' deposit(s) waiting for review', icon: '/assets/icon-192.png' }); } catch (_) {}
          toast('New deposit submitted — review it in Deposits.', 'err');
        }
        window.__apDepCount = n;
      };
      await paint(true);
      window.__apDepRefresh = () => paint(false);
      clearInterval(window.__apDepTimer);
      window.__apDepTimer = setInterval(() => { if (!document.hidden) paint(false); }, 30000);
      /* refresh the badge when the operator comes back to the tab */
      if (window.__apDepWakeCleanup) { try { window.__apDepWakeCleanup(); } catch (_) {} }
      const wake = () => { if (!document.hidden && document.body.contains(depTab)) paint(false).catch(() => {}); };
      const vis = () => { if (!document.hidden && document.body.contains(depTab)) paint(false).catch(() => {}); };
      window.addEventListener('focus', wake);
      document.addEventListener('visibilitychange', vis);
      window.__apDepWakeCleanup = () => {
        window.removeEventListener('focus', wake);
        document.removeEventListener('visibilitychange', vis);
      };
    }
  } catch (_) {}

  /* Pending badges for the other admin action tabs: Withdrawals, Loans,
     Upgrades, Credibility and Disputes. Only requests the admin has not yet
     attended to are counted; the badge disappears as soon as the request is
     approved, declined or otherwise reviewed. */
  try {
    const badgeTabs = { withdrawals: 'withdrawals', loans: 'loans', upgrades: 'upgrades', credibility: 'credibility', disputes: 'disputes' };
    const paintOne = (tab, n) => {
      const el = $(`[data-tab="${tab}"]`);
      if (!el) return;
      let b = el.querySelector('[data-pending-badge]');
      if (n > 0) {
        if (!b) { b = document.createElement('span'); b.setAttribute('data-pending-badge', '1'); b.style.cssText = 'display:inline-grid;place-items:center;min-width:17px;height:17px;margin-left:5px;padding:0 4px;border-radius:99px;background:#ef4444;color:#fff;font:700 10px/17px Inter,sans-serif'; el.appendChild(b); }
        b.textContent = n > 9 ? '9+' : String(n);
      } else if (b) b.remove();
    };
    const paintBadges = async () => {
      const d = await api('/api/admin/pending-badges').catch(() => null);
      if (!d || d.ok === false) return;
      const counts = d.counts || d;
      Object.keys(badgeTabs).forEach((k) => paintOne(badgeTabs[k], Math.max(0, Number(counts[k]) || 0)));
    };
    await paintBadges();
    window.__apBadgeRefresh = paintBadges;
    clearInterval(window.__apBadgeTimer);
    window.__apBadgeTimer = setInterval(() => { if (!document.hidden) paintBadges().catch(() => {}); }, 30000);
    const wakeBadges = () => { if (!document.hidden) paintBadges().catch(() => {}); };
    window.addEventListener('focus', wakeBadges);
    document.addEventListener('visibilitychange', wakeBadges);
    $$('[data-tabs] button').forEach((b) => b.addEventListener('click', () => setTimeout(() => { try { paintBadges().catch(() => {}); } catch (_) {} }, 700)));
  } catch (_) {}


  /* new user messages must reach the operator without a refresh, on any tab */
  clearInterval(window.__apAdminAlertTimer);
  const checkAdminChat = async () => {
    if (!document.body.contains(panel) || document.hidden) return;
    try {
      const r = await api('/api/admin/chat');
      const n = apUnreadTotal(r.threads || []);
      apPaintBadge(n);
      if (window.__apChatUnread != null && n > window.__apChatUnread) {
        apBeep();
        const changed = (r.threads || []).filter((t) => (t.user_msgs || 0) > apSeen(t.id))
          .sort((a, b) => String(b.updated_at).localeCompare(String(a.updated_at)))[0];
        if (changed) {
          toast(`New reply · ${changed.case_id || 'case'} · @${changed.username || 'user'}: ${String(changed.last_user_message || changed.last_message || '').slice(0, 90)}`, 'ok');
        }
      }
      window.__apChatUnread = n;
    } catch (_) {}
  };
  /* one check immediately sets the baseline, then every 4s for near-real-time */
  checkAdminChat();
  window.__apAdminAlertTimer = setInterval(checkAdminChat, 4000);
};

const ADMIN_TABS = {};

/* ------------------------------------------- payment providers & wallets */

ADMIN_TABS.providers = async (panel) => {
  const [provResp, settingsResp] = await Promise.all([
    api('/api/admin/providers'),
    api('/api/admin/payment-settings').catch(() => ({ settings: {} })),
  ]);
  const providers = (provResp && provResp.providers) || [];
  const settings = (settingsResp && (settingsResp.settings || settingsResp)) || {};
  let deposits = [];
  let slipDeposits = [];
  try { const r = await api('/api/admin/manual-deposits'); deposits = (r && r.deposits) || []; } catch (_) { deposits = []; }
  try { const r = await api('/api/admin/crypto-slip-deposits'); slipDeposits = (r && r.deposits) || []; } catch (_) { slipDeposits = []; }

  const escAttr = (v) => esc(v ?? '');
  const depStatus = (raw, credited) => {
    const x = String(raw || '').trim().toLowerCase();
    if (x === 'rejected' || x === 'declined' || x === 'failed') return 'REJECTED';
    if (Number(credited) === 1 || x === 'approved' || x === 'completed' || x === 'credited' || x === 'complete') return 'APPROVED';
    return 'PENDING';
  };
  const pendingManual = deposits.filter((d) => depStatus(d.status, d.credited) === 'PENDING').length;
  const pendingSlips = slipDeposits.filter((d) => depStatus(d.status, d.credited) === 'PENDING').length;
  panel.innerHTML = `<div class="space-y-3">
    <div class="card p-4">
      <h2 class="display text-[13.5px] font-bold">Admin USDT Wallet Addresses</h2>
      <p class="mt-1 text-[11px] text-muted">Admin USDT Wallet Address — TRC20 (T...) is the primary "AssetPulse Secure Wallet" shown in the deposit flow and verified via Tronscan. Arbitrum One (0x...) and Bitcoin (bc1...) are the backup networks. Solana is optional. Never send funds to any other address.</p>
      <div class="mt-3 grid gap-3 sm:grid-cols-2">
        <div>
          <label class="field-label">Admin USDT Wallet Address — TRC20 (T...) — Primary (default)</label>
          <input class="field font-mono text-[11.5px]" data-w-trc value="${escAttr(settings.admin_usdt_trc20 || settings.admin_trc20_address || settings.admin_wallet_address || 'TXzS6dbVyiw6Mb6gZCRHaxgmpsZjbP8FkP')}" placeholder="T..." />
        </div>
        <div>
          <label class="field-label">Admin USDT Wallet Address — Arbitrum One (0x...) — Backup</label>
          <input class="field font-mono text-[11.5px]" data-w-arb value="${escAttr(settings.admin_usdt_arb || settings.admin_usdt_evm || settings.admin_usdt_bsc || '0xC52848f92e2a778E3099908F3e9c01c2106375E0')}" placeholder="0x..." />
        </div>
        <div>
          <label class="field-label">Admin Bitcoin Wallet Address — BTC — Backup</label>
          <input class="field font-mono text-[11.5px]" data-w-btc value="${escAttr(settings.admin_btc_address || settings.admin_btc || 'bc1q9kagvcva7wu35rwpcvh28f6vjp3xrxc6n7wxyt')}" placeholder="bc1..." />
        </div>
        <div>
          <label class="field-label">Admin USDT Wallet Address — Solana (optional)</label>
          <input class="field font-mono text-[11.5px]" data-w-sol value="${escAttr(settings.admin_usdt_solana || '')}" placeholder="Solana address (optional)" />
        </div>
      </div>
      <button type="button" class="btn btn-dark mt-3" data-w-save>Save wallet settings</button>
    </div>

    <div class="card p-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 class="display text-[13.5px] font-bold">Payment Settings &gt; Providers</h2>
          <p class="mt-0.5 text-[11px] text-muted">Edit provider links, fees, methods, countries, order and visibility. Disabled providers are hidden from the deposit directory.</p>
        </div>
        <button type="button" class="btn btn-dark btn-sm" data-p-add>+ Add provider</button>
      </div>
      <div class="table-wrap mt-3"><table class="data">
        <thead><tr><th>Order</th><th>Provider</th><th>Best for</th><th>Fee</th><th>Time</th><th>Methods</th><th>Countries</th><th>Enabled</th><th>Actions</th></tr></thead>
        <tbody>${providers.map((p) => `<tr>
          <td class="numeric">${esc(String(p.order ?? p.order_num ?? ''))}</td>
          <td><b>${esc(p.name)}</b><div class="text-[10px] text-muted">${esc(p.id)} · ${esc(p.website || '')}</div></td>
          <td class="text-[11px]">${esc(p.best_for || '')}</td>
          <td class="text-[11px]">${esc(p.fee || '')}</td>
          <td class="text-[11px]">${esc(p.time || '')}</td>
          <td class="text-[10.5px]">${esc((p.methods || []).join(', '))}</td>
          <td class="text-[10.5px]">${esc((p.countries || []).join(', '))}</td>
          <td><button type="button" class="btn btn-ghost btn-sm" data-p-toggle="${escAttr(p.id)}" data-p-enabled="${p.enabled ? '1' : '0'}">${p.enabled ? 'ON' : 'OFF'}</button></td>
          <td><div class="flex gap-1"><button type="button" class="btn btn-ghost btn-sm" data-p-edit="${escAttr(p.id)}">Edit</button><button type="button" class="btn btn-ghost btn-sm text-red-600" data-p-del="${escAttr(p.id)}">Delete</button></div></td>
        </tr>`).join('') || '<tr><td colspan="9" class="py-4 text-center text-[12px] text-muted">No providers configured.</td></tr>'}</tbody>
      </table></div>
    </div>

    <div class="card p-4" data-p-editor style="display:none"></div>

    <div class="card p-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h2 class="display text-[13.5px] font-bold">Manual USDT Deposits (TRC20 primary / Arbitrum backup)</h2>
        <span class="badge-on">${pendingManual} pending / ${deposits.length} total</span>
      </div>
      <div class="table-wrap mt-3"><table class="data">
        <thead><tr><th>Provider</th><th>User</th><th>Method</th><th>Amount</th><th>TX Hash</th><th>Status</th><th>Actions</th></tr></thead>
        <tbody>${deposits.map((d) => { const ds = depStatus(d.status, d.credited); return `<tr>
          <td><b>${esc(d.provider)}</b><div class="text-[10px] text-muted">${esc(dateShort(d.created_at))}</div></td>
          <td><b>${esc(d.user_name || d.user_email || ('#' + d.user_id))}</b><div class="text-[10px] text-muted">${esc(d.user_email || '')}</div></td>
          <td class="text-[11px]">${esc(d.method || (['BTC','BITCOIN'].includes(String(d.network || 'TRC20').toUpperCase()) ? 'Bitcoin (BTC)' : (['ARB','ARBITRUM','BSC','EVM','BEP20'].includes(String(d.network || 'TRC20').toUpperCase()) ? 'USDT Arbitrum One (ARB)' : 'USDT TRC20 (Tron)'))) }</td>
          <td class="numeric">${Number(d.amount || 0).toFixed(String(d.network || '').toUpperCase() === 'BTC' ? 6 : 2)} ${['BTC','BITCOIN'].includes(String(d.network || '').toUpperCase()) ? 'BTC' : 'USDT'}</td>
          <td><a class="font-mono text-[10.5px]" href="${['BTC','BITCOIN'].includes(String(d.network || 'TRC20').toUpperCase()) ? 'https://mempool.space/tx/' + escAttr(d.tx_hash) : (['ARB','ARBITRUM','BSC','EVM','BEP20'].includes(String(d.network || 'TRC20').toUpperCase()) ? 'https://arbiscan.io/tx/' + escAttr(d.tx_hash) : 'https://tronscan.org/#/transaction/' + escAttr(String(d.tx_hash || '').replace(/^0x/i, '')))}" target="_blank" rel="noopener">${esc(String(d.tx_hash || '').slice(0, 10))}…${esc(String(d.tx_hash || '').slice(-6))} ↗</a>${d.reason ? `<div class="text-[10px] text-muted">${esc(d.reason)}</div>` : ''}</td>
          <td><span class="${ds === 'APPROVED' ? 'badge-live' : ds === 'REJECTED' ? 'badge-warn' : 'badge-on'}">${ds === 'APPROVED' ? 'APPROVED' : ds === 'REJECTED' ? 'REJECTED' : 'PENDING'}</span>${d.credited ? '<div class="text-[10px] text-muted">credited</div>' : ''}</td>
          <td><div class="flex flex-wrap gap-1">
            ${ds === 'APPROVED' ? '<span class="badge-live">Approved ✓</span>' : ds === 'REJECTED' ? '<span class="badge-warn">Rejected</span>' : `<button type="button" class="btn btn-ghost btn-sm" data-md-recheck="${escAttr(d.id)}">Verify on Arbiscan</button>
            <button type="button" class="btn btn-ghost btn-sm" data-md-approve="${escAttr(d.id)}">Approve</button>
            <button type="button" class="btn btn-ghost btn-sm text-red-600" data-md-reject="${escAttr(d.id)}">Reject</button>`}
          </div></td>
        </tr>`; }).join('') || '<tr><td colspan="7" class="py-4 text-center text-[12px] text-muted">No manual deposits yet.</td></tr>'}</tbody>
      </table></div>
    </div>

    <div class="card p-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 class="display text-[13.5px] font-bold">Crypto Deposit Slips — auto-scanned</h2>
          <p class="mt-0.5 text-[11px] text-muted">Uploaded by investors who chose “I will send with crypto deposit”. The scanner reads the exact amount from the slip; approval credits that scanned amount to the investor's balance.</p>
        </div>
        <span class="badge-on">${pendingSlips} pending / ${slipDeposits.length} total</span>
      </div>
      <div class="table-wrap mt-3"><table class="data">
        <thead><tr><th>User</th><th>Network</th><th>Scanned Amount</th><th>Slip</th><th>Status</th><th>Actions</th></tr></thead>
        <tbody>${slipDeposits.map((d) => { const ds = depStatus(d.status, d.credited); return `<tr>
          <td><b>${esc(d.user_name || d.user_email || ('#' + d.user_id))}</b><div class="text-[10px] text-muted">${esc(d.user_email || '')} · ${esc(dateShort(d.created_at))}</div></td>
          <td class="text-[11px]">${esc(['BTC','BITCOIN'].includes(String(d.network || 'TRC20').toUpperCase()) ? 'Bitcoin (BTC)' : (String(d.network || 'TRC20').toUpperCase() === 'ARB' ? 'USDT Arbitrum One (ARB)' : 'USDT TRC20 (Tron)'))}</td>
          <td class="numeric">${Number(d.amount || 0) > 0 ? Number(d.amount).toFixed(String(d.network || '').toUpperCase() === 'BTC' ? 6 : 2) + (['BTC','BITCOIN'].includes(String(d.network || '').toUpperCase()) ? ' BTC' : ' USDT') : '—'}<div class="text-[10px] text-muted">${esc(d.scan_status || '')}</div></td>
          <td><button type="button" class="btn btn-ghost btn-sm" data-slip-view="${escAttr(d.id)}">View slip</button></td>
          <td><span class="${ds === 'APPROVED' ? 'badge-live' : ds === 'REJECTED' ? 'badge-warn' : 'badge-on'}">${ds === 'APPROVED' ? 'APPROVED' : ds === 'REJECTED' ? 'REJECTED' : 'PENDING'}</span>${d.credited ? '<div class="text-[10px] text-muted">credited</div>' : ''}${d.reason ? `<div class="text-[10px] text-muted">${esc(d.reason)}</div>` : ''}</td>
          <td><div class="flex flex-wrap gap-1">
            ${ds === 'APPROVED' ? '<span class="badge-live">Approved ✓</span>' : ds === 'REJECTED' ? '<span class="badge-warn">Rejected</span>' : `<button type="button" class="btn btn-ghost btn-sm" data-slip-rescan="${escAttr(d.id)}">Rescan</button>
            <button type="button" class="btn btn-ghost btn-sm" data-slip-approve="${escAttr(d.id)}">Approve &amp; credit</button>
            <button type="button" class="btn btn-ghost btn-sm text-red-600" data-slip-reject="${escAttr(d.id)}">Reject</button>`}
          </div></td>
        </tr>`; }).join('') || '<tr><td colspan="6" class="py-4 text-center text-[12px] text-muted">No crypto deposit slips yet.</td></tr>'}</tbody>
      </table></div>
    </div>
  </div>`;

  panel.querySelector('[data-w-save]').onclick = async (e) => {
    const btn = e.currentTarget;
    btn.disabled = true;
    try {
      const trcVal = panel.querySelector('[data-w-trc]').value.trim();
      const arbVal = panel.querySelector('[data-w-arb]').value.trim();
      const r = await api('/api/admin/payment-settings', { method: 'POST', body: JSON.stringify({
        admin_usdt_trc20: trcVal,
        admin_usdt_arb: arbVal,
        admin_usdt_evm: arbVal,
        admin_usdt_bsc: arbVal,
        admin_btc_address: panel.querySelector('[data-w-btc]').value.trim(),
        admin_usdt_solana: panel.querySelector('[data-w-sol]').value.trim(),
      }) });
      toast(r.message || 'Wallet settings saved.');
      ADMIN_TABS.providers(panel);
    } catch (err) { toast(err.message, 'err'); } finally { btn.disabled = false; }
  };

  const editor = panel.querySelector('[data-p-editor]');
  const openEditor = (p) => {
    const v = p || { id: '', name: '', logo: '', website: '', launch_url: '', launch_label: '', best_for: '', fee: '', fee_detail: '', time: '', methods: [], countries: [], enabled: true, order: 99, order_br: '', order_ng: '', rating: 4.5, description: '', warning: '', supports_wallet_query: true, supports_pix_br: false, blocks_iframe: false };
    editor.style.display = 'block';
    editor.innerHTML = `<div class="flex items-center justify-between gap-2">
      <h2 class="display text-[13.5px] font-bold">${p ? 'Edit provider' : 'Add provider'}</h2>
      <button type="button" class="btn btn-ghost btn-sm" data-p-cancel>Close</button>
    </div>
    <div class="mt-3 grid gap-3 sm:grid-cols-2">
      <div><label class="field-label">ID (slug)</label><input class="field" data-pf="id" value="${escAttr(v.id)}" ${p ? 'readonly' : ''} placeholder="fonbnk" /></div>
      <div><label class="field-label">Name</label><input class="field" data-pf="name" value="${escAttr(v.name)}" placeholder="Provider name" /></div>
      <div><label class="field-label">Logo URL</label><input class="field" data-pf="logo" value="${escAttr(v.logo)}" placeholder="https://.../logo.png (optional)" /></div>
      <div><label class="field-label">Website URL</label><input class="field" data-pf="website" value="${escAttr(v.website)}" placeholder="https://provider.com" /></div>
      <div><label class="field-label">Companion launch URL (opens in a sized window when iframe is blocked)</label><input class="field" data-pf="launch_url" value="${escAttr(v.launch_url || '')}" placeholder="https://www.bybit.com/en/register" /></div>
      <div><label class="field-label">Launch button label</label><input class="field" data-pf="launch_label" value="${escAttr(v.launch_label || '')}" placeholder="Continue to Bybit Web" /></div>
      <div><label class="field-label">Best for</label><input class="field" data-pf="best_for" value="${escAttr(v.best_for)}" placeholder="Bank, Pix, Card" /></div>
      <div><label class="field-label">Fee</label><input class="field" data-pf="fee" value="${escAttr(v.fee)}" placeholder="~2%" /></div>
      <div><label class="field-label">Fee detail</label><input class="field" data-pf="fee_detail" value="${escAttr(v.fee_detail)}" placeholder="Card 1.49% + processing..." /></div>
      <div><label class="field-label">Time</label><input class="field" data-pf="time" value="${escAttr(v.time)}" placeholder="2-5 mins" /></div>
      <div><label class="field-label">Payment methods (comma separated)</label><input class="field" data-pf="methods" value="${escAttr((v.methods || []).join(', '))}" placeholder="Bank, Pix, Card" /></div>
      <div><label class="field-label">Countries (comma separated: NG, BR, All, Other)</label><input class="field" data-pf="countries" value="${escAttr((v.countries || []).join(', '))}" placeholder="NG, BR, All" /></div>
      <div><label class="field-label">Order (default)</label><input class="field numeric" type="number" data-pf="order" value="${escAttr(v.order ?? v.order_num ?? 99)}" /></div>
      <div><label class="field-label">Order for Brazil</label><input class="field numeric" type="number" data-pf="order_br" value="${escAttr(v.order_br ?? '')}" placeholder="optional" /></div>
      <div><label class="field-label">Order for Nigeria</label><input class="field numeric" type="number" data-pf="order_ng" value="${escAttr(v.order_ng ?? '')}" placeholder="optional" /></div>
      <div><label class="field-label">Rating (0-5)</label><input class="field numeric" type="number" step="0.1" min="0" max="5" data-pf="rating" value="${escAttr(v.rating ?? 4.5)}" /></div>
      <div class="flex flex-wrap items-center gap-4 pt-5">
        <label class="flex items-center gap-2 text-[12px]"><input type="checkbox" data-pf="enabled" ${v.enabled ? 'checked' : ''} /> Enabled</label>
        <label class="flex items-center gap-2 text-[12px]"><input type="checkbox" data-pf="supports_wallet_query" ${v.supports_wallet_query !== false ? 'checked' : ''} /> walletAddress query</label>
        <label class="flex items-center gap-2 text-[12px]"><input type="checkbox" data-pf="supports_pix_br" ${v.supports_pix_br ? 'checked' : ''} /> Pix (BR)</label>
        <label class="flex items-center gap-2 text-[12px]"><input type="checkbox" data-pf="blocks_iframe" ${v.blocks_iframe || v.blocksIframe ? 'checked' : ''} /> Blocks iframe (launch card)</label>
      </div>
      <div class="sm:col-span-2"><label class="field-label">Description</label><textarea class="field min-h-[70px]" data-pf="description">${esc(v.description || '')}</textarea></div>
      <div class="sm:col-span-2"><label class="field-label">Warning (shown for this provider)</label><textarea class="field min-h-[60px]" data-pf="warning">${esc(v.warning || '')}</textarea></div>
    </div>
    <div class="mt-3 flex gap-2">
      <button type="button" class="btn btn-dark" data-p-save>Save provider</button>
      <button type="button" class="btn btn-ghost" data-p-cancel>Cancel</button>
    </div>`;
    const cancel = () => { editor.style.display = 'none'; editor.innerHTML = ''; };
    editor.querySelectorAll('[data-p-cancel]').forEach((b) => (b.onclick = cancel));
    editor.querySelector('[data-p-save]').onclick = async (e) => {
      const btn = e.currentTarget;
      const val = (k) => { const el = editor.querySelector(`[data-pf="${k}"]`); if (!el) return ''; return el.type === 'checkbox' ? el.checked : el.value.trim(); };
      const payload = {
        id: val('id') || undefined,
        name: val('name'), logo: val('logo'), website: val('website'),
        launch_url: val('launch_url'), launch_label: val('launch_label'), best_for: val('best_for'),
        fee: val('fee'), fee_detail: val('fee_detail'), time: val('time'),
        methods: String(val('methods')).split(',').map((x) => x.trim()).filter(Boolean),
        countries: String(val('countries')).split(',').map((x) => x.trim()).filter(Boolean),
        enabled: val('enabled'), order: Number(val('order')) || 0,
        order_br: val('order_br') === '' ? undefined : Number(val('order_br')),
        order_ng: val('order_ng') === '' ? undefined : Number(val('order_ng')),
        rating: Number(val('rating')) || 0, description: val('description'), warning: val('warning'),
        supports_wallet_query: val('supports_wallet_query'), supports_pix_br: val('supports_pix_br'),
        blocks_iframe: val('blocks_iframe'),
      };
      if (!payload.name) return toast('Provider name is required.', 'err');
      btn.disabled = true;
      try {
        const r = await api('/api/admin/providers', { method: p ? 'PUT' : 'POST', body: JSON.stringify(payload) });
        toast(r.message || 'Saved.');
        ADMIN_TABS.providers(panel);
      } catch (err) { toast(err.message, 'err'); } finally { btn.disabled = false; }
    };
  };

  panel.querySelector('[data-p-add]').onclick = () => openEditor(null);
  panel.querySelectorAll('[data-p-edit]').forEach((b) => (b.onclick = () => openEditor(providers.find((p) => p.id === b.dataset.pEdit))));
  panel.querySelectorAll('[data-p-del]').forEach((b) => (b.onclick = async () => {
    if (!confirm(`Delete provider "${b.dataset.pDel}"?`)) return;
    try { const r = await api('/api/admin/providers?id=' + encodeURIComponent(b.dataset.pDel), { method: 'DELETE' }); toast(r.message || 'Deleted.'); ADMIN_TABS.providers(panel); }
    catch (err) { toast(err.message, 'err'); }
  }));
  panel.querySelectorAll('[data-p-toggle]').forEach((b) => (b.onclick = async () => {
    const p = providers.find((x) => x.id === b.dataset.pToggle);
    if (!p) return;
    try {
      await api('/api/admin/providers', { method: 'PUT', body: JSON.stringify({ id: p.id, enabled: !p.enabled }) });
      toast(!p.enabled ? 'Provider enabled.' : 'Provider disabled.');
      ADMIN_TABS.providers(panel);
    } catch (err) { toast(err.message, 'err'); }
  }));
  panel.querySelectorAll('[data-md-recheck]').forEach((b) => (b.onclick = async () => {
    b.disabled = true; b.textContent = 'Checking…';
    try { const r = await api(`/api/admin/manual-deposits/${b.dataset.mdRecheck}/recheck`, { method: 'POST', body: '{}' }); toast(r.message || 'Checked.'); ADMIN_TABS.providers(panel); }
    catch (err) { toast(err.message, 'err'); b.disabled = false; b.textContent = 'Verify on Arbiscan'; }
  }));
  panel.querySelectorAll('[data-md-approve]').forEach((b) => (b.onclick = async () => {
    b.disabled = true;
    try { const r = await api(`/api/admin/manual-deposits/${b.dataset.mdApprove}/approve`, { method: 'POST', body: '{}' }); toast(r.message || 'Approved.'); ADMIN_TABS.providers(panel); }
    catch (err) { toast(err.message, 'err'); b.disabled = false; }
  }));
  panel.querySelectorAll('[data-md-reject]').forEach((b) => (b.onclick = async () => {
    if (!confirm('Reject this manual deposit?')) return;
    b.disabled = true;
    try { const r = await api(`/api/admin/manual-deposits/${b.dataset.mdReject}/reject`, { method: 'POST', body: '{}' }); toast(r.message || 'Rejected.'); try { if (window.__apDepRefresh) window.__apDepRefresh(); } catch (_) {} ADMIN_TABS.providers(panel); }
    catch (err) { toast(err.message, 'err'); b.disabled = false; }
  }));
  panel.querySelectorAll('[data-slip-view]').forEach((b) => (b.onclick = async () => {
    b.disabled = true;
    try {
      const r = await api(`/api/admin/crypto-slip-deposits/${b.dataset.slipView}/slip`);
      if (!r || !r.slip) return toast('No slip image on file.', 'err');
      const box = document.createElement('div');
      box.style.cssText = 'position:fixed;inset:0;z-index:2147483400;background:rgba(15,23,42,.72);display:grid;place-items:center;padding:16px';
      box.innerHTML = `<div style="background:#fff;border-radius:14px;padding:12px;max-width:min(620px,100%);max-height:88vh;overflow:auto"><div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:8px"><b style="font-size:13px">Crypto deposit slip #${esc(String(b.dataset.slipView))}</b><button type="button" style="border:0;background:#eef0f4;border-radius:8px;padding:6px 10px;font-size:12px;cursor:pointer" data-slip-x>Close</button></div><img src="${r.slip}" alt="Payment slip" style="width:100%;border-radius:10px;border:1px solid #e6e8ec" /></div>`;
      document.body.appendChild(box);
      box.addEventListener('click', (e) => { if (e.target === box || e.target.hasAttribute('data-slip-x')) box.remove(); });
    } catch (err) { toast(err.message || 'Could not load slip.', 'err'); } finally { b.disabled = false; }
  }));
  panel.querySelectorAll('[data-slip-rescan]').forEach((b) => (b.onclick = async () => {
    b.disabled = true; b.textContent = 'Scanning…';
    try { const r = await api(`/api/admin/crypto-slip-deposits/${b.dataset.slipRescan}/rescan`, { method: 'POST', body: '{}' }); toast(r.message || 'Slip scanned.'); try { if (window.__apDepRefresh) window.__apDepRefresh(); } catch (_) {} ADMIN_TABS.providers(panel); }
    catch (err) { toast(err.message || 'Scan failed.', 'err'); b.disabled = false; b.textContent = 'Rescan'; }
  }));
  panel.querySelectorAll('[data-slip-approve]').forEach((b) => (b.onclick = async () => {
    b.disabled = true; b.textContent = 'Scanning & crediting…';
    try { const r = await api(`/api/admin/crypto-slip-deposits/${b.dataset.slipApprove}/approve`, { method: 'POST', body: '{}' }); toast(r.message || 'Approved and credited.'); try { if (window.__apDepRefresh) window.__apDepRefresh(); } catch (_) {} ADMIN_TABS.providers(panel); }
    catch (err) { toast(err.message || 'Approval failed.', 'err'); b.disabled = false; b.textContent = 'Approve & credit'; }
  }));
  panel.querySelectorAll('[data-slip-reject]').forEach((b) => (b.onclick = async () => {
    if (!confirm('Reject this crypto deposit slip?')) return;
    b.disabled = true;
    try { const r = await api(`/api/admin/crypto-slip-deposits/${b.dataset.slipReject}/reject`, { method: 'POST', body: JSON.stringify({ reason: 'Rejected by admin' }) }); toast(r.message || 'Rejected.'); try { if (window.__apDepRefresh) window.__apDepRefresh(); } catch (_) {} ADMIN_TABS.providers(panel); }
    catch (err) { toast(err.message || 'Reject failed.', 'err'); b.disabled = false; }
  }));
};

/* ------------------------------------------------- charges (admin) */

ADMIN_TABS.charges = async (panel) => {
  const [{ charges }, { users }] = await Promise.all([api('/api/admin/charges'), api('/api/admin/users')]);
  panel.innerHTML = `<div class="card p-4">
    <h2 class="display text-[13.5px] font-bold">Issue a charge</h2>
    <p class="mt-1 text-[11px] text-muted">Raise a fee on one user, several users, or every active account. "Debit" takes it from the user's capital balance immediately; "Pay by slip" notifies them and waits for a payment slip.</p>
    <div class="mt-3 grid gap-3 sm:grid-cols-2">
      <div><label class="field-label">Charge title</label><input class="field" data-c-title maxlength="120" placeholder="Quarterly account fee" /></div>
      <div><label class="field-label">Amount (USD)</label><input class="field numeric" data-c-amount type="number" min="1" step="1" placeholder="25" /></div>
    </div>
    <div class="mt-3"><label class="field-label">Reason shown to the user</label><textarea class="field min-h-[70px]" data-c-reason maxlength="800" placeholder="Why this charge was raised and what it covers."></textarea></div>
    <div class="mt-3 grid gap-3 sm:grid-cols-3">
      <div><label class="field-label">How it is collected</label><select class="field" data-c-mode><option value="external">Pay by slip (notify user)</option><option value="debit">Debit from capital now</option></select></div>
      <div><label class="field-label">Who</label><select class="field" data-c-target><option value="selected">Selected users</option><option value="all">All users</option></select></div>
      <div>
        <label class="field-label">Users</label>
        <div class="text-[10.5px] text-muted mb-1" data-c-count>0 selected</div>
        <input class="field mb-1" data-c-search placeholder="Search name or email…" />
        <div class="rounded-lg border border-line bg-white overflow-y-auto" style="max-height:190px" data-c-users>
          ${users.map((u) => `<label class="flex items-center gap-2 px-2.5 py-1.5 border-b border-line/60 last:border-0 cursor-pointer" data-u-row data-name="${esc(((u.full_name || u.username || '') + ' ' + (u.email || '')).toLowerCase())}">
            <input type="checkbox" value="${u.id}" data-u-check style="accent-color:#1a6def" />
            <span class="min-w-0"><span class="block text-[12px] font-semibold truncate">${esc(u.full_name || u.username)}</span><span class="block text-[10px] text-muted truncate">${esc(u.email)}</span></span>
          </label>`).join('')}
        </div>
        <button type="button" class="btn btn-ghost btn-sm mt-1" data-c-selectall>Select all</button>
      </div>
    </div>
    <button class="btn btn-dark mt-4" data-c-send>Notify user</button>
  </div>

  <div class="card mt-3 p-4">
    <div class="flex items-center justify-between"><h2 class="display text-[13.5px] font-bold">Charges</h2><span class="badge-on">${charges.length}</span></div>
    <div class="table-wrap mt-2"><table class="data"><thead><tr><th>User</th><th>Charge</th><th>Amount</th><th>Status</th><th>Slip</th><th>Actions</th></tr></thead>
      <tbody>${charges.map((c) => `<tr>
        <td><b>${esc(c.full_name || c.username)}</b><div class="text-[10px] text-muted">${esc(c.email)}</div></td>
        <td>${esc(c.title)}${c.reason ? `<div class="text-[10px] text-muted">${esc(c.reason).slice(0, 60)}</div>` : ''}</td>
        <td class="numeric">${fmtUSD(c.amount)}</td>
        <td><span class="${c.status === 'approved' ? 'badge-live' : c.status === 'review' ? 'badge-on' : c.status === 'declined' ? 'risk-pill high' : 'badge-warn'}">${esc(c.status)}</span></td>
        <td>${c.has_slip ? '<span class="badge-on">attached</span>' : '<span class="text-muted">—</span>'}</td>
        <td class="whitespace-nowrap">${c.status === 'review' || c.status === 'pending'
          ? `<button class="btn btn-green btn-sm" data-approve="${c.id}">Approve</button> <button class="btn btn-ghost btn-sm" data-decline="${c.id}">Decline</button>`
          : '<span class="text-[10px] text-muted">settled</span>'}</td>
      </tr>`).join('') || '<tr><td colspan="6" class="text-[12px] text-muted">No charges yet.</td></tr>'}</tbody></table></div>
  </div>`;

  const $p = (sel) => panel.querySelector(sel);
  const allBoxes = () => [...panel.querySelectorAll('[data-u-check]')];

  const syncCount = () => {
    const n = allBoxes().filter((b) => b.checked).length;
    const c = $p('[data-c-count]');
    if (c) c.textContent = $p('[data-c-target]').value === 'all' ? 'Every active user will be charged' : `${n} selected`;
  };
  $p('[data-c-target]').onchange = (e) => {
    const all = e.target.value === 'all';
    $p('[data-c-users]').style.opacity = all ? 0.45 : 1;
    $p('[data-c-users]').style.pointerEvents = all ? 'none' : '';
    $p('[data-c-search]').disabled = all;
    syncCount();
  };
  $p('[data-c-search]').oninput = (e) => {
    const q = e.target.value.trim().toLowerCase();
    panel.querySelectorAll('[data-u-row]').forEach((row) => {
      row.style.display = !q || row.dataset.name.includes(q) ? '' : 'none';
    });
  };
  $p('[data-c-selectall]').onclick = () => {
    const visible = allBoxes().filter((b) => b.closest('[data-u-row]').style.display !== 'none');
    const allOn = visible.every((b) => b.checked);
    visible.forEach((b) => (b.checked = !allOn));
    $p('[data-c-selectall]').textContent = allOn ? 'Select all' : 'Clear selection';
    syncCount();
  };
  allBoxes().forEach((b) => (b.onchange = syncCount));
  syncCount();

  $p('[data-c-send]').onclick = async (e) => {
    const btn = e.currentTarget;
    const userIds = allBoxes().filter((b) => b.checked).map((b) => +b.value);
    btn.disabled = true; btn.textContent = 'Sending…';
    try {
      const r = await api('/api/admin/charges', { method: 'POST', body: JSON.stringify({
        title: $p('[data-c-title]').value, reason: $p('[data-c-reason]').value,
        amount: +$p('[data-c-amount]').value, mode: $p('[data-c-mode]').value,
        target: $p('[data-c-target]').value, userIds,
      }) });
      toast(r.message || 'Charges issued.');
      ADMIN_TABS.charges(panel);
    } catch (err) { toast(err.message, 'err'); btn.disabled = false; btn.textContent = 'Notify user'; }
  };
  panel.querySelectorAll('[data-approve]').forEach((b) => (b.onclick = async () => {
    try { const r = await api('/api/admin/charges/review', { method: 'POST', body: JSON.stringify({ id: +b.dataset.approve, action: 'approve' }) }); toast(r.message || 'Approved.'); ADMIN_TABS.charges(panel); }
    catch (err) { toast(err.message, 'err'); }
  }));
  panel.querySelectorAll('[data-decline]').forEach((b) => (b.onclick = async () => {
    try { const r = await api('/api/admin/charges/review', { method: 'POST', body: JSON.stringify({ id: +b.dataset.decline, action: 'decline' }) }); toast(r.message || 'Declined.'); ADMIN_TABS.charges(panel); }
    catch (err) { toast(err.message, 'err'); }
  }));
};

ADMIN_TABS.oldversion = async (panel) => {
  const { settings } = await api('/api/admin/settings');
  const get = (k) => (settings.find((s) => s.key === k) || {}).value || '';
  const on = get('old_version_on') === '1';
  panel.innerHTML = `<div class="card p-4">
    <h2 class="display text-[13.5px] font-bold">Old domain version</h2>
    <p class="mt-1 text-[11px] text-muted">When this is on, every visitor except an admin sees only a notice: "this is the Assetpulse old domain version", with a button to your upgraded site. Admins keep full access.</p>
    <div class="mt-3 flex items-center justify-between gap-3 rounded-xl border border-line p-3">
      <div><div class="text-[12.5px] font-semibold">Show the old-version notice</div><div class="text-[10.5px] text-muted">Currently ${on ? 'ON — visitors are redirected by notice' : 'OFF — the app is visible'}</div></div>
      <button class="switch ${on ? 'on' : ''}" data-ov-toggle><span></span></button>
    </div>
    <label class="field-label mt-4">Upgraded website link (the button target)</label>
    <input class="field" data-ov-url placeholder="https://app.assetpulse.workers.dev" value="${esc(get('old_version_url'))}" />
    <button class="btn btn-dark mt-3" data-ov-save>Save link</button>
    <p class="mt-2 text-[10.5px] text-muted">Visitors are never redirected automatically — they click the button.</p>
  </div>`;

  panel.querySelector('[data-ov-toggle]').onclick = async (e) => {
    const next = !e.currentTarget.classList.contains('on');
    e.currentTarget.classList.toggle('on', next);
    try { await api('/api/admin/settings', { method: 'POST', body: JSON.stringify({ key: 'old_version_on', value: next ? '1' : '0' }) }); toast(next ? 'Old-version notice is ON.' : 'Notice off — app visible.'); }
    catch (err) { toast(err.message, 'err'); }
  };
  panel.querySelector('[data-ov-save]').onclick = async (e) => {
    try { await api('/api/admin/settings', { method: 'POST', body: JSON.stringify({ key: 'old_version_url', value: panel.querySelector('[data-ov-url]').value.trim() }) }); toast('Link saved.'); }
    catch (err) { toast(err.message, 'err'); }
  };
};

ADMIN_TABS.overview = async (panel) => {
  const o = await api('/api/admin/overview');
  const s = o.stats;
  const tile = (label, value, sub = '') => `<div class="card p-4"><div class="label-xs">${label}</div><div class="display mt-1.5 text-[20px] font-bold">${value}</div><div class="mt-0.5 text-[10.5px] text-muted">${sub}</div></div>`;
  panel.innerHTML = `
    <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      ${tile('Users', fmtNum(s.users, 0), `${s.verified} verified · ${s.new_7d} new (7d)`)}
      ${tile('Active plans', fmtNum(s.active_investments, 0), `${fmtUSD(s.active_capital)} allocated`)}
      ${tile('Deposits (sandbox)', fmtUSD(s.deposits_usd), `${s.deposits} records`)}
      ${tile('Withdrawal requests', fmtNum(s.withdrawals, 0), 'recorded only — no custody')}
    </div>
    ${(() => {
      const a = o.slotAudit || { totals: {}, tiers: [] };
      const t = a.totals || {};
      const tiers = a.tiers || [];
      const TIERLBL = { free: 'Free', premium: 'Premium', supreme: 'Supreme', unlimited: 'VIP', vip: 'VIP' };
      return `<div class="card mt-3 p-4">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div><h2 class="display text-[13.5px] font-bold">Reinvestment slot audit · last 7 days</h2>
          <p class="mt-0.5 text-[10.5px] text-muted">Renewals, auto-reinvests and manual activations, per tier.</p></div>
          <span class="badge-on">${fmtNum((Number(t.renew)||0)+(Number(t.auto_reinvest)||0)+(Number(t.plan_activated)||0), 0)} events</span>
        </div>
        <div class="mt-3 grid gap-2 sm:grid-cols-3">
          <div class="rounded-lg bg-page p-2.5"><div class="label-xs">Renewals</div><div class="display mt-0.5 text-[16px] font-bold numeric">${fmtNum(Number(t.renew)||0, 0)}</div></div>
          <div class="rounded-lg bg-page p-2.5"><div class="label-xs">Auto-reinvests</div><div class="display mt-0.5 text-[16px] font-bold numeric">${fmtNum(Number(t.auto_reinvest)||0, 0)}</div></div>
          <div class="rounded-lg bg-page p-2.5"><div class="label-xs">Manual activations</div><div class="display mt-0.5 text-[16px] font-bold numeric">${fmtNum(Number(t.plan_activated)||0, 0)}</div></div>
        </div>
        <div class="table-wrap mt-3"><table class="data"><thead><tr><th>Tier</th><th class="text-right">Renewals</th><th class="text-right">Auto-reinvests</th><th class="text-right">Manual activations</th><th class="text-right">Resets</th><th class="text-right">Adjustments</th></tr></thead><tbody>
          ${tiers.length ? tiers.map((r) => `<tr>
            <td><b>${esc(TIERLBL[r.tier] || r.tier)}</b></td>
            <td class="numeric text-right">${fmtNum(Number(r.renew)||0, 0)}</td>
            <td class="numeric text-right">${fmtNum(Number(r.auto_reinvest)||0, 0)}</td>
            <td class="numeric text-right">${fmtNum(Number(r.plan_activated)||0, 0)}</td>
            <td class="numeric text-right">${fmtNum(Number(r.admin_reset)||0, 0)}</td>
            <td class="numeric text-right">${fmtNum(Number(r.admin_adjust)||0, 0)}</td>
          </tr>`).join('') : '<tr><td colspan="6" class="py-3 text-center text-[11.5px] text-muted">No slot activity in the last 7 days.</td></tr>'}
        </tbody></table></div>
      </div>`;
    })()}
    <div class="card mt-3 p-4" data-slot-alert>
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div><h2 class="display text-[13.5px] font-bold">Reinvestment slots exhausted</h2>
        <p class="mt-0.5 text-[10.5px] text-muted">Investors who have used every slot on their tier — send them a reminder to fund the account and renew.</p></div>
        <span class="badge-warn" data-slot-alert-count>…</span>
      </div>
      <div class="mt-2 divide-y divide-line" data-slot-alert-list><div class="text-[11.5px] text-muted py-2">Loading…</div></div>
    </div>
    <div class="card mt-3 p-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h2 class="display text-[13.5px] font-bold">Email delivery</h2>
        <span class="${o.mailConfigured ? 'badge-live' : 'badge-warn'}">${o.mailConfigured ? 'Brevo key detected' : 'BREVO secret missing'}</span>
      </div>
      <div class="mt-2 divide-y divide-line">
        ${o.mail.length ? o.mail.map((m) => `<div class="flex flex-wrap items-center justify-between gap-2 py-2 text-[11.5px]">
          <span class="text-muted">${dateShort(m.created_at)}</span><span>${esc(m.template)}</span>
          <span class="${m.status === 'delivered' || m.status === 'opened' ? 'badge-live' : m.status === 'rejected' ? 'badge-warn' : 'badge-on'}">${esc(m.status)}</span>
          ${m.error ? `<span class="w-full truncate text-[10px] text-red-600">${esc(m.error)}</span>` : ''}
        </div>`).join('') : '<p class="py-2 text-[12px] text-muted">No emails sent yet.</p>'}
      </div>
      <p class="mt-2 text-[10.5px] text-muted">“accepted” means Brevo took the call — press <b>Sync delivery status</b> in the Email tab to reconcile real delivery events. Brevo rejects any sender that is not authenticated in your account.</p>
    </div>`;
};


ADMIN_TABS.kyc = async (panel) => {
  panel.innerHTML = '<div class="h-40 skeleton"></div>';
  const { users, audit } = await api('/api/admin/kyc');
  panel.innerHTML = `<div class="card p-4">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <h2 class="display text-[13.5px] font-bold">KYC review</h2>
      <span class="badge-on">${users.filter((u) => u.kyc_status === 'pending').length} pending</span>
    </div>
    <div class="mt-3 space-y-2" data-cases>
      ${users.length ? users.map((u) => `<div class="rounded-xl border border-line p-3">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div class="text-[12.5px] font-semibold">${esc(u.full_name)} <span class="font-normal text-muted">@${esc(u.username || '—')}</span></div>
            <div class="text-[10.5px] text-muted">${esc(u.email)} · ${esc(u.country || '—')} · ${u.docs} document(s)${u.last_upload ? ` · last ${dateShort(u.last_upload)}` : ''}</div>
          </div>
          <span class="${u.kyc_status === 'verified' ? 'badge-live' : u.kyc_status === 'rejected' ? 'badge-warn' : 'badge-on'}">${esc(u.kyc_status)}</span>
        </div>
        <div class="mt-2 flex flex-wrap gap-1" data-docs="${u.id}">
          <button class="btn btn-ghost btn-sm" data-load-docs="${u.id}">Load documents</button>
        </div>
        <div class="mt-2 flex flex-wrap items-center gap-2">
          <input class="field max-w-[320px] text-[11.5px]" placeholder="Review note (shown to the user and stored in the audit trail)" data-note="${u.id}" />
          <button class="btn btn-dark btn-sm" data-approve="${u.id}">Approve</button>
          <button class="btn btn-ghost btn-sm" data-reject="${u.id}">Reject</button>
        </div>
      </div>`).join('') : '<p class="text-[12px] text-muted">No KYC submissions yet.</p>'}
    </div>
    <h3 class="display mt-5 text-[12.5px] font-bold">Audit trail</h3>
    <div class="mt-1 divide-y divide-line">
      ${audit.length ? audit.map((a) => `<div class="flex flex-wrap items-center justify-between gap-2 py-1.5 text-[11px]">
        <span class="text-muted">${dateShort(a.created_at)}</span>
        <span>@${esc(a.username || '—')}</span>
        <span class="font-medium">${esc(a.action)}</span>
        <span class="text-muted">${esc(a.actor_name || '')}</span>
        ${a.note ? `<span class="w-full text-[10px] text-muted">${esc(a.note)}</span>` : ''}
      </div>`).join('') : '<p class="py-2 text-[12px] text-muted">No reviews recorded.</p>'}
    </div>
  </div>`;

  panel.querySelectorAll('[data-load-docs]').forEach((btn) => (btn.onclick = async () => {
    const id = btn.dataset.loadDocs;
    const host = panel.querySelector(`[data-docs="${id}"]`);
    try {
      const { documents } = await api(`/api/admin/kyc/docs?user=${id}`);
      host.innerHTML = documents.length
        ? documents.map((doc) => `<a class="btn btn-ghost btn-sm" target="_blank" rel="noopener"
            href="/api/admin/kyc/doc?id=${doc.id}">${esc(doc.kind)} · ${Math.round(doc.size / 1024)} KB</a>`).join('')
        : '<span class="text-[11px] text-muted">No files.</span>';
    } catch (err) { toast(err.message, 'err'); }
  }));

  panel.querySelectorAll('[data-approve]').forEach((btn) => (btn.onclick = () => reviewKyc(btn.dataset.approve, 'approved')));
  panel.querySelectorAll('[data-reject]').forEach((btn) => (btn.onclick = () => reviewKyc(btn.dataset.reject, 'rejected')));

  async function reviewKyc(userId, action) {
    const note = panel.querySelector(`[data-note="${userId}"]`)?.value || '';
    try {
      const r = await api('/api/admin/kyc/review', { method: 'POST', body: JSON.stringify({ userId: +userId, action, note }) });
      toast(r.message || 'KYC updated.');
      await ADMIN_TABS.kyc(panel);
    } catch (err) { toast(err.message, 'err'); }
  }
};


/* ---- operator alerts: one beep + one badge, never a page refresh ---- */
let apAudioCtx = null;
function apAudio() {
  try {
    apAudioCtx = apAudioCtx || new (window.AudioContext || window.webkitAudioContext)();
    if (apAudioCtx.state === 'suspended') apAudioCtx.resume();
    return apAudioCtx;
  } catch (_) { return null; }
}
function apBeep() {
  const ctx = apAudio();
  if (!ctx) return;
  const t0 = ctx.currentTime;
  [0, 0.18].forEach((offset, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = i ? 988 : 784;
    gain.gain.setValueAtTime(0.0001, t0 + offset);
    gain.gain.exponentialRampToValueAtTime(0.16, t0 + offset + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + offset + 0.16);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t0 + offset);
    osc.stop(t0 + offset + 0.18);
  });
}
if (typeof document !== 'undefined') document.addEventListener('click', () => apAudio(), { once: true });
const apSeenKey = (id) => `ap_chat_seen_${id}`;
const apSeen = (id) => { try { return +localStorage.getItem(apSeenKey(id)) || 0; } catch (_) { return 0; } };
const apMarkSeen = (id, n) => { try { localStorage.setItem(apSeenKey(id), String(n || 0)); } catch (_) {} };
function apUnreadTotal(threads) {
  return (threads || []).reduce((sum, t) => sum + Math.max(0, (t.user_msgs || 0) - apSeen(t.id)), 0);
}
function apPaintBadge(n) {
  const tab = document.querySelector('[data-tab="chat"]');
  if (!tab) return;
  let b = tab.querySelector('[data-chat-badge]');
  if (!n) { if (b) b.remove(); return; }
  if (!b) {
    b = document.createElement('span');
    b.setAttribute('data-chat-badge', '1');
    b.style.cssText = 'display:inline-grid;place-items:center;min-width:17px;height:17px;margin-left:5px;padding:0 4px;border-radius:99px;background:#ef4444;color:#fff;font:700 10px/17px Inter,sans-serif;vertical-align:middle';
    tab.appendChild(b);
  }
  b.textContent = n > 9 ? '9+' : String(n);
}

let AP_CHAT_VIEW = 'open';
ADMIN_TABS.chat = async (panel, view = AP_CHAT_VIEW) => {
  AP_CHAT_VIEW = view;
  panel.innerHTML = '<div class="h-40 skeleton"></div>';
  const { threads, counts } = await api('/api/admin/chat?status=' + encodeURIComponent(view));
  const openCount = Number(counts && counts.open) || 0;
  const archCount = Number(counts && counts.archived) || 0;
  const unread = apUnreadTotal(threads);
  apPaintBadge(unread);
  if (window.__apChatUnread != null && unread > window.__apChatUnread) apBeep();
  window.__apChatUnread = unread;
  const workerInfo = await api('/api/admin/chat/worker').catch(() => ({ count: 0, threads: [] }));

  panel.innerHTML = `<div class="card p-4">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <h2 class="display text-[13.5px] font-bold">Support chat</h2>
      <div class="flex flex-wrap gap-2">
        <input class="field max-w-[190px] text-[11.5px]" placeholder="AP-2026-XXXXXX" data-case-input />
        <button class="btn btn-ghost btn-sm" data-reopen>Reopen by case ID</button>
        <button class="btn btn-dark btn-sm" data-resolve-selected disabled>Resolve Selected (0)</button>
        <button class="btn btn-ghost btn-sm" data-resolve-all ${threads.some((t) => t.status === 'open') ? '' : 'disabled'}>Resolve All Active</button>
      </div>
    </div>
    <div class="mt-2 flex gap-1.5" data-chat-tabs>
      <button class="btn ${view === 'open' ? 'btn-dark' : 'btn-ghost'} btn-sm" data-chat-view="open">Active (${openCount})</button>
      <button class="btn ${view === 'resolved' ? 'btn-dark' : 'btn-ghost'} btn-sm" data-chat-view="resolved">Archive (${archCount})</button>
    </div>
    <div class="mt-3" data-worker-slot></div>
    <div class="mt-3 space-y-2">
      ${threads.length ? threads.map((t) => `<div class="rounded-xl border border-line p-3" data-case="${t.id}">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex min-w-0 items-start gap-2">
            <input type="checkbox" class="mt-1 h-4 w-4 flex-none accent-[#1b2330]" data-pick="${t.id}"
                   aria-label="Select case ${esc(t.case_id)}" ${t.status === 'open' ? '' : 'disabled'} />
            <div class="min-w-0">
            <div class="text-[12.5px] font-semibold">${esc(t.case_name)}</div>
            <div class="text-[10.5px] text-muted">${esc(t.case_id)} · @${esc(t.username || '—')} · ${esc(t.email)} · ${t.messages} msg · updated ${dateShort(t.updated_at)}</div>
            </div>
          </div>
          <div class="flex items-center gap-2">
            ${(t.user_msgs || 0) - apSeen(t.id) > 0 ? `<span class="badge-live" style="background:#ef4444;color:#fff">${Math.min(99, (t.user_msgs || 0) - apSeen(t.id))} new</span>` : ''}
            <span class="${t.status === 'open' ? 'badge-live' : 'badge-warn'}">${esc(t.status)}</span>
            <button class="btn btn-ghost btn-sm" data-open="${t.id}">Open</button>
            ${t.status !== 'open' ? `<button class="btn btn-ghost btn-sm" data-reopen-one="${t.id}">Reopen</button>` : ''}
          </div>
        </div>
        <div class="mt-1 truncate text-[10.5px] text-muted">${esc((t.last_message || '').slice(0, 90))}</div>
        <div class="mt-2 hidden" data-thread="${t.id}"></div>
      </div>`).join('') : `<p class="text-[12px] text-muted">${view === 'open' ? 'No active chats — everything is archived.' : 'No archived chats yet.'}</p>`}
    </div>
  </div>`;

  panel.querySelectorAll('[data-chat-view]').forEach((b) => (b.onclick = () => ADMIN_TABS.chat(panel, b.dataset.chatView)));
  panel.querySelectorAll('[data-reopen-one]').forEach((b) => (b.onclick = async () => {
    try {
      const row = threads.find((x) => String(x.id) === String(b.dataset.reopenOne));
      const r = await api('/api/admin/chat/resolve', { method: 'POST', body: JSON.stringify({ caseId: row.case_id, resolved: false }) });
      toast(r.message || 'Reopened.');
      await ADMIN_TABS.chat(panel, 'open');
    } catch (e) { toast(e.message, 'err'); }
  }));
  panel.querySelectorAll('[data-open]').forEach((btn) => (btn.onclick = async () => {
    const id = btn.dataset.open;
    try { sessionStorage.setItem('ap_admin_case', id); } catch (_) {}
    const rowThread = (threads || []).find((x) => String(x.id) === String(id));
    if (rowThread) { apMarkSeen(id, rowThread.user_msgs || 0); apPaintBadge(apUnreadTotal(threads)); }
    const host = panel.querySelector(`[data-thread="${id}"]`);
    if (!host.classList.contains('hidden')) { host.classList.add('hidden'); return; }
    try {
      const { thread, messages } = await api(`/api/admin/chat/thread?id=${id}`);
      host.classList.remove('hidden');
      host.innerHTML = `
        <div class="mt-2 max-h-[300px] space-y-2 overflow-y-auto rounded-lg bg-page p-2" data-admin-msgs>
          ${messages.map((m) => `<div class="text-[11.5px] ${m.role === 'admin' ? 'text-right' : ''}">
            <div class="inline-block max-w-[85%] rounded-xl px-2.5 py-1.5 ${m.role === 'admin' ? 'bg-[#1b2330] text-white' : m.role === 'support' ? 'bg-[#eef4ff]' : 'bg-white border border-line'}">
              <div class="text-[9px] opacity-60">${m.role} · ${dateShort(m.created_at)}</div>${esc(m.body)}</div>
          </div>`).join('') || '<p class="text-[11px] text-muted">No messages.</p>'}
        </div>
        <div class="mt-1 flex items-center gap-1 text-[10.5px] text-blue" data-admin-typing hidden>
          <span>Investor is typing</span>
          <span class="ap-adots"><i></i><i></i><i></i></span>
        </div>
        <div class="mt-2 flex flex-wrap items-center gap-2">
          <input class="field max-w-[300px] text-[11.5px]" placeholder="Reply as Assetpulse support" data-reply="${thread.id}" ${thread.status !== 'open' ? 'disabled' : ''} />
          <input type="file" accept="image/*" data-reply-file="${thread.id}" hidden />
          <button class="btn btn-ghost btn-sm" data-reply-attach="${thread.id}" title="Send a screenshot">📎</button>
          <button class="btn btn-dark btn-sm" data-send="${thread.id}" ${thread.status !== 'open' ? 'disabled' : ''}>Send</button>
          <button class="btn btn-ghost btn-sm" data-resolve="${thread.id}" ${thread.status !== 'open' ? 'disabled' : ''}>Resolve case</button>
          <button class="btn btn-ghost btn-sm" data-cert-send="${thread.id}">Send company certificate</button>
          <span class="text-[10px] text-muted">${esc(thread.status === 'open' ? 'Open' : 'Resolved by ' + (thread.resolved_by || 'admin'))}</span>
        </div>`;
      /* The thread stays open after a reply: the reply is appended in place and
         nothing is re-rendered, so the operator is never dropped back to the
         case list (and never has to reopen the conversation) between messages. */
      const replyOnce = async (text, file) => {
        const input = host.querySelector(`[data-reply="${id}"]`);
        const sendBtn = host.querySelector(`[data-send="${id}"]`);
        if (!text && !file) return;
        sendBtn.disabled = true;
        try {
          let attachment = null;
          if (file) {
            const dataUrl = await new Promise((resolve, reject) => {
              const reader = new FileReader();
              reader.onload = () => {
                const img = new Image();
                img.onload = () => {
                  const scale = Math.min(1, 1200 / (img.width || 1200));
                  const c = document.createElement('canvas');
                  c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
                  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
                  resolve(c.toDataURL('image/jpeg', 0.72));
                };
                img.onerror = reject;
                img.src = reader.result;
              };
              reader.onerror = reject;
              reader.readAsDataURL(file);
            });
            attachment = { data: dataUrl, mime: 'image/jpeg', name: file.name || 'screenshot.jpg' };
          }
          const r = await api('/api/admin/chat/reply', { method: 'POST', body: JSON.stringify({ threadId: +id, body: text, attachment }) });
          if (input) { input.value = ''; }
          try { sessionStorage.removeItem(`ap_admin_draft_${id}`); } catch (_) {}
          const box = host.querySelector('[data-admin-msgs]');
          if (box && r && r.sent) {
            const el = document.createElement('div');
            el.innerHTML = window.APSupport && window.APSupport.row
              ? window.APSupport.row(r.sent, true)
              : `<div class="text-[11.5px] text-right"><div class="inline-block max-w-[85%] rounded-xl px-2.5 py-1.5 bg-[#1b2330] text-white">${esc(r.sent.body)}</div></div>`;
            while (el.firstChild) box.appendChild(el.firstChild);
            box.scrollTop = box.scrollHeight;
          }
          toast('Reply sent.');
        } catch (err) { toast(err.message, 'err'); }
        finally { sendBtn.disabled = false; }
      };
      host.querySelector(`[data-send="${id}"]`).onclick = () => {
        const input = host.querySelector(`[data-reply="${id}"]`);
        replyOnce(input ? input.value.trim() : '', null);
      };
      const replyFile = host.querySelector(`[data-reply-file="${id}"]`);
      const replyAttach = host.querySelector(`[data-reply-attach="${id}"]`);
      if (replyAttach && replyFile) {
        replyAttach.onclick = () => replyFile.click();
        replyFile.onchange = () => {
          const f = replyFile.files && replyFile.files[0];
          replyFile.value = '';
          if (f) replyOnce('', f);
        };
      }
      /* ---- live: the investor's typing state and new messages ---- */
      const msgBox = host.querySelector('[data-admin-msgs]');
      const typingBox = host.querySelector('[data-admin-typing]');
      const replyInput = host.querySelector(`[data-reply="${id}"]`);
      const DRAFT_KEY = `ap_admin_draft_${id}`;
      try {
        const saved = sessionStorage.getItem(DRAFT_KEY);
        if (saved && replyInput) replyInput.value = saved;
      } catch (_) {}

      const paintThread = (thread, msgs, userTyping) => {
        const rich = window.APSupport && typeof window.APSupport.row === 'function';
        msgBox.innerHTML = (msgs || []).map((m) => {
          if (rich && (m.kind === 'guide' || m.kind === 'image' || (m.meta && String(m.meta).indexOf('attachmentId') > -1))) {
            return window.APSupport.row(m, m.role === 'admin');
          }
          return `<div class="text-[11.5px] ${m.role === 'admin' ? 'text-right' : ''}">
            <div class="inline-block max-w-[85%] rounded-xl px-2.5 py-1.5 ${m.role === 'admin' ? 'bg-[#1b2330] text-white' : m.role === 'support' ? 'bg-[#eef4ff]' : 'bg-white border border-line'}">
              <div class="text-[9px] opacity-60">${m.role} · ${dateShort(m.created_at)}</div>${esc(m.body)}</div>
          </div>`;
        }).join('') || '<p class="text-[11px] text-muted">No messages.</p>';
        msgBox.scrollTop = msgBox.scrollHeight;
        if (typingBox) typingBox.hidden = !userTyping;
      };
      paintThread(thread, messages, false);

      let adminTypingOff = null;
      let lastAdminPing = 0;
      if (replyInput && thread.status === 'open') {
        replyInput.oninput = () => {
          try { sessionStorage.setItem(DRAFT_KEY, replyInput.value); } catch (_) {}
          const now = Date.now();
          if (now - lastAdminPing > 1500) {
            lastAdminPing = now;
            api('/api/admin/chat/typing', { method: 'POST', body: JSON.stringify({ threadId: +id, typing: true }) }).catch(() => {});
          }
          clearTimeout(adminTypingOff);
          adminTypingOff = setTimeout(() => api('/api/admin/chat/typing', { method: 'POST', body: JSON.stringify({ threadId: +id, typing: false }) }).catch(() => {}), 3500);
        };
      }

      clearInterval(window.__apAdminChatTimer);
      window.__apAdminChatTimer = setInterval(async () => {
        if (!document.body.contains(msgBox)) { clearInterval(window.__apAdminChatTimer); return; }
        if (document.hidden) return;
        try {
          const r = await api(`/api/admin/chat/thread?id=${id}`);
          const sig = (r.messages || []).map((m) => m.id).join(',') + '|' + (r.userTyping ? 1 : 0);
          if (sig === window.__apAdminSig) return;
          window.__apAdminSig = sig;
          paintThread(r.thread, r.messages, r.userTyping);
        } catch (_) {}
      }, 3000);

      host.querySelector(`[data-cert-send="${id}"]`).onclick = async () => {
        try {
          const r = await api('/api/admin/chat/certificate', { method: 'POST', body: JSON.stringify({ threadId: +id }) });
          toast(r.message || 'Certificate sent.');
          await ADMIN_TABS.chat(panel);
        } catch (err) { toast(err.message, 'err'); }
      };
      host.querySelector(`[data-resolve="${id}"]`).onclick = async () => {
        try {
          const row = (threads || []).find((x) => String(x.id) === String(id));
          if (row) apMarkSeen(id, row.user_msgs || 0);
          const r = await api('/api/admin/chat/resolve', { method: 'POST', body: JSON.stringify({ threadId: +id }) });
          toast(r.message || 'Resolved.');
          await ADMIN_TABS.chat(panel);
        } catch (err) { toast(err.message, 'err'); }
      };
    } catch (err) { toast(err.message, 'err'); }
  }));

  /* ---- bulk resolve: single, selected (2+), or every active case ---- */
  const picks = () => Array.from(panel.querySelectorAll('[data-pick]'));
  const selectedIds = () => picks().filter((x) => x.checked).map((x) => +x.dataset.pick);
  const paintPicks = () => {
    const n = selectedIds().length;
    const b = panel.querySelector('[data-resolve-selected]');
    if (!b) return;
    b.textContent = `Resolve Selected (${n})`;
    b.disabled = n === 0;
  };
  picks().forEach((x) => x.addEventListener('change', paintPicks));

  const resolveIds = async (ids, label) => {
    const btn = panel.querySelector('[data-resolve-selected]');
    if (btn) btn.disabled = true;
    let done = 0;
    for (const id of ids) {
      try {
        await api('/api/admin/chat/resolve', { method: 'POST', body: JSON.stringify({ threadId: id }) });
        done += 1;
      } catch (_) {}
    }
    toast(`${done} of ${ids.length} ${label} resolved.`);
    await ADMIN_TABS.chat(panel);
  };

  const selBtn = panel.querySelector('[data-resolve-selected]');
  if (selBtn) selBtn.onclick = async () => {
    const ids = selectedIds();
    if (!ids.length) return;
    if (!window.confirm(`Resolve ${ids.length} chat${ids.length === 1 ? '' : 's'}?`)) return;
    await resolveIds(ids, ids.length === 1 ? 'chat' : 'chats');
  };

  const allBtn = panel.querySelector('[data-resolve-all]');
  if (allBtn) allBtn.onclick = async () => {
    const active = threads.filter((t) => t.status === 'open').map((t) => +t.id);
    if (!active.length) return toast('There are no active chats.', 'err');
    const typed = window.prompt(`Type RESOLVE to confirm — this will resolve ALL ${active.length} active chat${active.length === 1 ? '' : 's'}.`);
    if (String(typed || '').trim().toUpperCase() !== 'RESOLVE') return toast('Nothing was resolved.', 'err');
    await resolveIds(active, 'active chats');
  };

  panel.querySelector('[data-reopen]').onclick = async () => {
    const caseId = panel.querySelector('[data-case-input]').value.trim();
    if (!caseId) return toast('Paste a case ID first.', 'err');
    try {
      const r = await api('/api/admin/chat/reopen', { method: 'POST', body: JSON.stringify({ caseId }) });
      toast(r.message || 'Reopened.');
      if (r.threadId) { try { sessionStorage.setItem('ap_admin_case', String(r.threadId)); } catch (_) {} }
      await ADMIN_TABS.chat(panel);
    } catch (err) { toast(err.message, 'err'); }
  };

  /* ---- the assistant's live conversations, with a one-click takeover ---- */
  const slot = panel.querySelector('[data-worker-slot]');
  if (slot) {
    slot.innerHTML = workerInfo.count
      ? `<div class="rounded-xl border p-3" style="border-color:#c7dbff;background:#f2f7ff">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="text-[11.5px] font-semibold text-[#1a6def]">The support worker is handling ${workerInfo.count} conversation${workerInfo.count === 1 ? '' : 's'}</div>
            <span class="text-[10px] text-muted">Take over any one — the worker keeps the rest</span>
          </div>
          <div class="mt-2 space-y-1.5">
            ${workerInfo.threads.map((w) => `<div class="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white px-2.5 py-1.5">
              <div class="min-w-0">
                <div class="text-[11.5px] font-semibold">${esc(w.full_name || w.email)} <span class="text-[10px] text-muted">· ${esc(w.case_id)}</span></div>
                <div class="truncate text-[10px] text-muted">${esc((w.last_message || '').slice(0, 70))}</div>
              </div>
              <div class="flex items-center gap-1.5">
                <button class="btn btn-ghost btn-sm" data-worker-continue="${w.id}">Let the worker continue</button>
                <button class="btn btn-dark btn-sm" data-takeover="${w.id}">Take over &amp; open</button>
              </div>
            </div>`).join('')}
          </div>
        </div>` : '';
    slot.querySelectorAll('[data-worker-continue]').forEach((b) => (b.onclick = () => {
      const row = b.closest('div.rounded-lg') || b.parentElement;
      if (row) row.remove();
      const left = slot.querySelectorAll('[data-takeover]').length;
      if (!left) slot.innerHTML = '<div class="rounded-xl border border-line p-3 text-[11px] text-muted">The worker is handling every open conversation. You will be notified when a new one starts.</div>';
    }));
    slot.querySelectorAll('[data-takeover]').forEach((b) => (b.onclick = async () => {
      b.disabled = true;
      try {
        const r = await api('/api/admin/chat/takeover', { method: 'POST', body: JSON.stringify({ threadId: +b.dataset.takeover }) });
        toast(r.message || 'You have this chat now.');
        try { sessionStorage.setItem('ap_admin_case', String(r.threadId)); } catch (_) {}
        await ADMIN_TABS.chat(panel);
        const openBtn = panel.querySelector(`[data-open="${r.threadId}"]`);
        if (openBtn) openBtn.click();
      } catch (err) { toast(err.message, 'err'); b.disabled = false; }
    }));
  }

  /* a reload lands back in the case that was open */
  let lastCase = 0;
  try { lastCase = +sessionStorage.getItem('ap_admin_case') || 0; } catch (_) {}
  const remembered = lastCase && panel.querySelector(`[data-thread="${lastCase}"]`);
  if (remembered) {
    const openBtn = remembered.closest('.rounded-xl')?.querySelector('[data-open]');
    if (openBtn) openBtn.click();
  }
};

/* ------------------------------------------- engine health (admin) */

const ago = (secs) => {
  if (secs === null || secs === undefined || secs === '') return 'never';
  const s = Math.max(0, Math.round(Number(secs) || 0));
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.round(s / 60)}m ago`;
  if (s < 86400) return `${(s / 3600).toFixed(1)}h ago`;
  return `${Math.round(s / 86400)}d ago`;
};
const healthTone = (ageSecs, limitSecs) => (ageSecs === null || ageSecs === undefined ? 'badge-warn' : Number(ageSecs) <= limitSecs ? 'badge-live' : 'risk-pill high');

ADMIN_TABS.engine = async (panel) => {
  const paint = async () => {
    const h = await api('/api/admin/engine-health');
    const settle = h.settlement || null;
    const settleClosed = settle && String(settle.status) === 'closed';
    const settleDay = settle ? String(settle.day || '') : '';
    const settleNice = /^\d{4}-\d{2}-\d{2}$/.test(settleDay) ? `${settleDay.slice(8, 10)}-${settleDay.slice(5, 7)}-${settleDay.slice(0, 4)}` : settleDay || '—';
    const price = h.price || {};
    const desk = h.desk || {};
    const pool = h.pool || {};
    const cap = Number(h.cap || 0);
    const uncapped = !(cap > 0);
    const rate = Number(pool.rate || 0);
    const fill = uncapped ? 100 : Math.min(100, (rate / cap) * 100);
    const jobs = Object.values(h.jobs || {});
    const last = desk.last_cycle || null;

    panel.innerHTML = `<div class="grid gap-3 sm:grid-cols-2">
      <div class="card p-4 sm:col-span-2">
        <div class="flex flex-wrap items-start justify-between gap-2">
          <div>
            <div class="label-xs text-blue">Settlement · closes 23:00 UTC</div>
            <h3 class="display mt-1 text-[14px] font-bold">Today's cycle · ${esc(settleNice)}</h3>
          </div>
          <span class="${settleClosed ? 'badge-live' : 'risk-pill high'}">${settle ? (settleClosed ? 'closed' : 'open') : 'unknown'}</span>
        </div>
        <div class="mt-2 text-[12px] text-muted">${settle
          ? (settleClosed
            ? `Settlement run closed${settle.closed_at ? ` at ${esc(String(settle.closed_at).slice(11, 16))} UTC` : ''} · net P&amp;L ${fmtUSD(settle.net_pnl || 0)} · investor pool ${fmtUSD(settle.investor_pool || 0)}`
            : `The desk is still trading today. The run closes at <b class="text-ink">23:00 UTC</b>, then the investor pool is posted and the next day's cycle starts.`)
          : 'Settlement status is unavailable right now.'}</div>
        <div class="mt-1 text-[11px] text-muted">${esc(settle?.label || '')}</div>
      </div>

      <div class="card p-4">
        <div class="flex items-start justify-between gap-2">
          <div><div class="label-xs text-blue">Cron · every 5 minutes</div><h3 class="display mt-1 text-[14px] font-bold">Last price tick</h3></div>
          <span class="${healthTone(price.heartbeat?.age_seconds, 900)}">${price.heartbeat?.age_seconds === undefined ? 'never' : ago(price.heartbeat.age_seconds)}</span>
        </div>
        <div class="mt-2 text-[12px] text-muted">${fmtNum(price.symbols, 0)} symbols priced · last price write ${price.last_at ? esc(price.last_at) + ' UTC' : '—'}</div>
        <div class="mt-2 text-[11px] ${price.stale ? 'text-[#b26a00]' : 'text-muted'}">${price.stale ? 'Prices are older than 15 minutes — the tick is not keeping up.' : 'Price cache is fresh.'}</div>
        <div class="mt-2 text-[10.5px] text-muted">heartbeat: ok=${price.heartbeat?.ok ?? '—'} · runs=${price.heartbeat?.runs ?? 0}</div>
      </div>

      <div class="card p-4">
        <div class="flex items-start justify-between gap-2">
          <div><div class="label-xs text-blue">Cron · hourly</div><h3 class="display mt-1 text-[14px] font-bold">Last desk cycle</h3></div>
          <span class="${healthTone(desk.heartbeat?.age_seconds, 3900)}">${desk.heartbeat?.age_seconds === undefined ? 'never' : ago(desk.heartbeat.age_seconds)}</span>
        </div>
        <div class="mt-2 text-[12px] text-muted">last closed day <b>${esc(last?.cycle_date || '—')}</b> · net ${last ? fmtUSD(last.net_pnl) : '—'} · pool ${last ? fmtUSD(last.investor_pool_amt) : '—'}</div>
        <div class="mt-1 text-[11px] text-muted">${last ? `closed ${ago(last.age_seconds)} · status ${esc(last.status)} · mirrored ${last.mirrored ? 'yes' : 'no'}` : 'The desk has not closed a day yet.'}</div>
        <div class="mt-2 text-[10.5px] text-muted">heartbeat: ok=${desk.heartbeat?.ok ?? '—'} · runs=${desk.heartbeat?.runs ?? 0}</div>
      </div>

      <div class="card p-4">
        <div class="flex items-start justify-between gap-2">
          <div><div class="label-xs text-blue">Payout bridge</div><h3 class="display mt-1 text-[14px] font-bold">Unmirrored settlement runs</h3></div>
          <span class="${Number(desk.unmirrored || 0) === 0 ? 'badge-live' : 'risk-pill high'}">${Number(desk.unmirrored || 0)}</span>
        </div>
        <p class="mt-2 text-[11px] text-muted">Closed desk days that have not reached the investor pool yet. The hourly cron mirrors one per run.</p>
        <div class="mt-2 space-y-1">
          ${(desk.pending || []).length
            ? desk.pending.map((r) => `<div class="flex items-center justify-between rounded-lg bg-page px-2.5 py-1.5 text-[11.5px]"><span>${esc(r.cycle_date)}</span><span class="numeric text-muted">${fmtUSD(r.investor_pool_amt)}</span></div>`).join('')
            : '<div class="text-[11.5px] text-muted">Nothing pending — every closed day is in the pool.</div>'}
        </div>
        <button class="btn btn-ghost btn-sm mt-3" data-mirror ${Number(desk.unmirrored || 0) ? '' : 'disabled'}>Mirror next day now</button>
      </div>

      <div class="card p-4">
        <div class="flex items-start justify-between gap-2">
          <div><div class="label-xs text-blue">Cron · daily</div><h3 class="display mt-1 text-[14px] font-bold">Latest pool day vs cap</h3></div>
          <span class="${uncapped ? 'badge-live' : rate >= cap - 1e-9 ? 'badge-warn' : 'badge-live'}">${uncapped ? 'uncapped · paid in full' : pool.at_cap ? 'at cap' : 'inside cap'}</span>
        </div>
        <div class="mt-2 flex items-end justify-between">
          <div><div class="display text-[24px] font-bold numeric">${pct(rate * 100, 3)}</div><div class="text-[10.5px] text-muted">effective rate paid</div></div>
          <div class="text-right"><div class="display text-[16px] font-bold numeric text-muted">70 / 20 / 10</div><div class="text-[10.5px] text-muted">investors / reserve / ops</div></div>
        </div>
        <div class="mt-2 h-2 w-full overflow-hidden rounded-full bg-line"><div class="h-2 rounded-full" style="width:${fill}%;background:${fill > 99 ? '#f0b429' : '#10b981'}"></div></div>
        <div class="mt-2 text-[11px] text-muted">${uncapped ? 'No daily cap — the full investor pool is distributed.' : `${pool.headroom_pct}% headroom`} · raw ${pct(Number(pool.raw_rate || 0) * 100, 2)} · day ${esc(pool.day || '—')}</div>
        <div class="mt-2 grid grid-cols-2 gap-2 text-[11px]">
          <div class="rounded-lg bg-page px-2.5 py-1.5">paid <b class="numeric">${fmtUSD(pool.paid)}</b></div>
          <div class="rounded-lg bg-page px-2.5 py-1.5">carried <b class="numeric">${fmtUSD(pool.remainder)}</b></div>
          <div class="rounded-lg bg-page px-2.5 py-1.5">pool <b class="numeric">${fmtUSD(pool.pool)}</b></div>
          <div class="rounded-lg bg-page px-2.5 py-1.5">capital <b class="numeric">${fmtUSD(pool.active_capital)}</b></div>
        </div>
        <div class="mt-2 text-[10.5px] text-muted">${pool.distributed ? 'distributed' : 'not distributed yet'} · ${Number(pool.active_plans || 0)} active plans · source ${esc(pool.source || '—')}</div>
      </div>
    </div>

    <div class="card mt-3 p-4">
      <div class="flex items-center justify-between"><h3 class="display text-[13.5px] font-bold">Job heartbeats</h3><span class="badge-on">${jobs.length} jobs</span></div>
      <div class="table-wrap mt-2"><table class="data"><thead><tr><th>Job</th><th>Last run (UTC)</th><th>Age</th><th>Runs</th><th>Status</th><th>Detail</th></tr></thead><tbody>
        ${jobs.map((j) => `<tr>
          <td class="font-medium">${esc(j.job)}</td>
          <td class="text-muted">${esc(j.last_run_at || '—')}</td>
          <td class="text-muted">${ago(j.age_seconds)}</td>
          <td class="numeric">${Number(j.runs || 0)}</td>
          <td><span class="${Number(j.ok) ? 'badge-live' : 'risk-pill high'}">${Number(j.ok) ? 'ok' : 'failed'}</span></td>
          <td class="max-w-[360px] truncate text-[10.5px] text-muted" title="${esc(j.detail || '')}">${esc(j.detail || '—')}</td>
        </tr>`).join('') || '<tr><td colspan="6" class="py-3 text-center text-[12px] text-muted">No heartbeat yet — the Worker writes one per cron run.</td></tr>'}
      </tbody></table></div>
      <p class="mt-2 text-[10.5px] text-muted">Triggers: <b>*/5 * * * *</b> price tick · <b>0 * * * *</b> news + desk cycle + mirror · <b>10 0 * * *</b> pool distribution + maturity. Payouts use the pie split in Settings → <code>pool_investor_pct</code> / <code>pool_reserve_pct</code> / <code>pool_ops_pct</code> (default 70/20/10); <code>pool_max_daily_rate</code> stays 0 (off) unless a day must be smoothed.</p>
    </div>

    <div class="card mt-3 p-4">
      <div class="flex items-start justify-between gap-2">
        <div>
          <div class="label-xs text-blue">Quick action</div>
          <h3 class="display mt-1 text-[13.5px] font-bold">Verify &amp; welcome</h3>
        </div>
        <span class="${Number(h.unverified_total || 0) ? 'badge-warn' : 'badge-live'}">${fmtNum(h.unverified_total || 0, 0)} unverified</span>
      </div>
      <p class="mt-1.5 text-[11px] text-muted">Newly created accounts that have not confirmed their address. Verifying here activates the account immediately — tick the welcome box to send the Brevo welcome email in the same click.</p>
      <label class="mt-2 flex items-center gap-2 text-[11.5px] cursor-pointer"><input type="checkbox" data-vw-welcome checked style="accent-color:#1a6def" /> Send the welcome email with each verification</label>
      <div class="table-wrap mt-2"><table class="data"><thead><tr><th>Account</th><th>Tier</th><th>Created</th><th>Action</th></tr></thead><tbody>
        ${(h.unverified || []).map((u) => `<tr data-vw-row="${u.id}">
          <td><b>${esc(u.full_name || u.username || '—')}</b><div class="text-[10px] text-muted">${esc(u.email || '')}</div></td>
          <td class="capitalize text-muted">${esc(u.tier || 'free')}</td>
          <td class="text-muted">${ago(u.age_seconds)}</td>
          <td><button class="btn btn-dark btn-sm" data-vw="${u.id}">Verify &amp; welcome</button></td>
        </tr>`).join('') || '<tr><td colspan="4" class="py-3 text-center text-[12px] text-muted">Every account is verified — nothing waiting.</td></tr>'}
      </tbody></table></div>
      ${Number(h.unverified_total || 0) > (h.unverified || []).length ? `<p class="mt-2 text-[10.5px] text-muted">Showing the ${(h.unverified || []).length} newest of ${fmtNum(h.unverified_total, 0)}. Open Users to search the rest.</p>` : ''}
    </div>`;

    panel.querySelectorAll('[data-vw]').forEach((b) => (b.onclick = async () => {
      const box = panel.querySelector('[data-vw-welcome]');
      const sendWelcome = !!(box && box.checked);
      b.disabled = true; b.textContent = 'Verifying…';
      try {
        const r = await api('/api/admin/user/verify', { method: 'POST', body: JSON.stringify({ id: +b.dataset.vw, verified: true, sendWelcome }) });
        const sent = r.email ? (r.email.sent ? ' · welcome email sent' : sendWelcome ? ' · welcome email failed' : '') : '';
        toast(`Account verified${sent}`);
        await paint();
      } catch (err) { toast(err.message, 'err'); b.disabled = false; b.textContent = 'Verify & welcome'; }
    }));

    const mirror = panel.querySelector('[data-mirror]');
    if (mirror) mirror.onclick = async () => {
      mirror.disabled = true; mirror.textContent = 'Mirroring…';
      try {
        const r = await api('/api/admin/portal/mirror', { method: 'POST', body: '{}' });
        toast(`Mirrored ${r.ingest?.day || ''} · pool ${fmtUSD(r.ingest?.investor_pool)} paid ${fmtUSD(r.distribution?.paid)}`);
        await paint();
      } catch (err) { toast(err.message, 'err'); mirror.disabled = false; mirror.textContent = 'Mirror next day now'; }
    };
  };

  panel.innerHTML = '<div class="h-40 skeleton"></div>';
  await paint();
};

  api('/api/admin/slot-exhausted').then((d) => {
    const list = $('[data-slot-alert-list]');
    const count = $('[data-slot-alert-count]');
    if (count) count.textContent = `${d.count} investor${d.count === 1 ? '' : 's'}`;
    if (!list) return;
    list.innerHTML = (d.users || []).length
      ? d.users.map((u) => `<div class="flex flex-wrap items-center justify-between gap-2 py-2">
          <div class="flex items-center gap-2 min-w-0">${avatarHtml({ full_name: u.name, avatar: u.avatar }, 28)}
            <div class="min-w-0"><b class="text-[11.5px]">${esc(u.name)}</b>
            <div class="text-[10px] text-muted">${esc(u.tier)} · ${u.slots_used}/${u.slots_total} slots used</div></div></div>
          <button class="btn btn-ghost btn-sm" data-remind="${u.id}">Send reminder</button>
        </div>`).join('')
      : '<div class="py-2 text-[11.5px] text-muted">Nobody has exhausted their slots right now.</div>';
    list.querySelectorAll('[data-remind]').forEach((b) => (b.onclick = async () => {
      b.disabled = true;
      try {
        const r = await api('/api/admin/reminders/send', { method: 'POST', body: JSON.stringify({ segment: 'slots_exhausted', userIds: [+b.dataset.remind] }) });
        toast(r.message || 'Reminder sent.');
      } catch (err) { toast(err.message, 'err'); }
      b.disabled = false;
    }));
  }).catch(() => {
    const list = $('[data-slot-alert-list]');
    if (list) list.innerHTML = '<div class="py-2 text-[11.5px] text-muted">Slot alerts are unavailable right now.</div>';
  });

ADMIN_TABS.users = async (panel) => {
  panel.innerHTML = `<div class="card p-4">
    <h2 class="display text-[13.5px] font-bold">Add a user</h2>
    <p class="mt-1 text-[11px] text-muted">Open an account on the user's behalf. If you mark it verified, the user is signed in and ready — they never receive or need a verification link. Choose whether a welcome email goes out.</p>
    <div class="mt-3 grid gap-3 sm:grid-cols-2">
      <div><label class="field-label">Full name</label><input class="field" data-n-name maxlength="120" placeholder="Ada Obi" /></div>
      <div><label class="field-label">Email</label><input class="field" data-n-email type="email" maxlength="160" placeholder="ada@example.com" /></div>
      <div><label class="field-label">Username (optional)</label><input class="field" data-n-username maxlength="40" placeholder="auto from the email" /></div>
      <div><label class="field-label">Password (optional)</label><input class="field" data-n-password maxlength="120" placeholder="Blank = generate a temporary one" /></div>
      <div><label class="field-label">Country (optional)</label><input class="field" data-n-country maxlength="60" /></div>
      <div><label class="field-label">Phone (optional)</label><input class="field" data-n-phone maxlength="32" /></div>
      <div><label class="field-label">Tier</label><select class="field" data-n-tier>${['free', 'premium', 'supreme', 'unlimited'].map((x) => `<option value="${x}">${TIER[x]?.label || x}</option>`).join('')}</select></div>
      <div class="flex flex-col justify-end gap-2 pb-1">
        <label class="flex items-center gap-2 text-[12px] cursor-pointer"><input type="checkbox" data-n-verified checked style="accent-color:#10b981" /> Mark account as verified (no verification step for the user)</label>
        <label class="flex items-center gap-2 text-[12px] cursor-pointer"><input type="checkbox" data-n-welcome checked style="accent-color:#1a6def" /> Send the welcome email to this address</label>
      </div>
    </div>
    <div class="mt-3 flex flex-wrap items-center gap-2">
      <button class="btn btn-dark" data-n-create>Create account</button>
      <span class="text-[10.5px] text-muted">Emails need the BREVO secret on the Worker — the result tells you if the send failed.</span>
    </div>
    <div class="mt-3 hidden" data-n-result></div>
  </div>

  <div class="card mt-3 p-4">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <h2 class="display text-[13.5px] font-bold">Users</h2>
      <input class="field max-w-[260px]" placeholder="Search email, username or name" data-q />
    </div>
    <div class="table-wrap mt-3"><table class="data"><thead><tr><th>User</th><th>Country</th><th>Tier</th><th>Capital</th><th>WAB</th><th>Deposited</th><th>Status</th><th>Actions</th></tr></thead><tbody data-rows></tbody></table></div>
    <div class="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted" data-users-pager></div>
  </div>`;

  let usersPage = 1;
  const load = async (q = '', page = 1) => {
    usersPage = Math.max(1, Number(page) || 1);
    const qs = new URLSearchParams();
    if (q) qs.set('q', q);
    qs.set('page', String(usersPage));
    qs.set('limit', '50');
    let data;
    try {
      data = await api(`/api/admin/users?${qs.toString()}`);
    } catch (err) {
      $('[data-rows]').innerHTML = `<tr><td colspan="8" class="py-4 text-center text-[12px] text-red-600">${esc(err.message || 'Could not load users.')} <button class="btn btn-ghost btn-sm" data-users-retry>Retry</button></td></tr>`;
      const rt = $('[data-users-retry]');
      if (rt) rt.onclick = () => load(q, usersPage);
      const pg = $('[data-users-pager]');
      if (pg) pg.innerHTML = '';
      return;
    }
    const users = data.users || [];
    const total = Number(data.total) || users.length;
    const pages = Math.max(1, Number(data.pages) || Math.ceil(total / 50) || 1);
    if (usersPage > pages && total > 0) return load(q, pages);
    $('[data-rows]').innerHTML = users.map((u) => `<tr>
      <td><div class="flex items-center gap-2">${avatarHtml(u, 30)}
        <div><div class="font-medium">${esc(u.full_name)} ${verifiedMark(u.email_verified, u.tier)}</div><div class="text-[10.5px] text-muted">@${esc(u.username || '—')} · ${esc(u.email)}</div></div></div></td>
      <td class="text-muted">${esc(u.country || '—')}</td>
      <td>${esc(u.tier)}${u.role === 'admin' ? ' <span class="badge-on">admin</span>' : ''}</td>
      <td class="numeric">${fmtUSD(u.capital)}</td>
      <td class="numeric">${fmtUSD(u.wab)}</td>
      <td class="numeric">${fmtUSD(u.deposited)}</td>
      <td><span class="${u.email_verified ? 'badge-live' : 'badge-warn'}">${u.email_verified ? 'verified' : 'unverified'}</span> <span class="text-[10px] text-muted">${esc(u.status)}</span></td>
      <td>
        <div class="flex flex-wrap gap-1">
          <select class="mini-select" data-set-tier="${u.id}">${['free', 'premium', 'supreme', 'unlimited'].map((x) => `<option value="${x}" ${x === u.tier ? 'selected' : ''}>${TIER[x]?.label || x}</option>`).join('')}</select>
          <select class="mini-select" data-set-status="${u.id}">${['active', 'frozen', 'disabled'].map((x) => `<option ${x === u.status ? 'selected' : ''}>${x}</option>`).join('')}</select>
          <button class="btn btn-ghost btn-sm" data-toggle-admin="${u.id}" data-role="${u.role}">${u.role === 'admin' ? 'Revoke admin' : 'Make admin'}</button>
          <button class="btn btn-blue btn-sm" data-login-as="${u.id}" data-email="${esc(u.email)}">Login as user</button>
          <button class="btn btn-ghost btn-sm" data-balance="${u.id}">Balance</button>
          <button class="btn btn-ghost btn-sm" data-slots="${u.id}" data-slots-now="${u.reinvest_slots ?? 2}" data-slots-used="${u.reinvest_used ?? 0}" title="Reinvestment slots: used/total">Slots ${u.reinvest_used ?? 0}/${u.reinvest_slots ?? 2}</button>
          <button class="btn btn-ghost btn-sm" data-slot-log="${u.id}" data-slot-name="${esc(u.full_name || u.email || '')}" title="Last 10 reinvestment slot events for this investor">Slot log</button>
          <button class="${u.email_verified ? 'btn btn-ghost btn-sm' : 'btn btn-green btn-sm'}" data-verify="${u.id}" data-verified="${u.email_verified ? 1 : 0}" title="Mark this account verified / unverified">${u.email_verified ? 'Unverify' : 'Verify account'}</button>
          <button class="btn btn-ghost btn-sm" data-wfreeze="${u.id}" data-wf="${u.withdraw_frozen ? 1 : 0}" title="Freeze or unfreeze withdrawals on this account">${u.withdraw_frozen ? 'Unfreeze withdrawals' : 'Freeze withdrawals'}</button>
          <button class="btn btn-ghost btn-sm" data-setpw="${u.id}" data-email="${esc(u.email)}" title="Set a new password for this account">Set password</button>
          <button class="btn btn-ghost btn-sm" data-terms="${u.id}" data-name="${esc(u.full_name || u.email || '')}" title="Send a ☑️ terms checkbox to this user (chat, account, email, Telegram)">☑️ Terms</button>
          <button class="btn btn-ghost btn-sm" style="color:#b91c1c" data-deluser="${u.id}" data-email="${esc(u.email)}" title="Delete this account">Delete</button>
        </div>
      </td>
    </tr>`).join('') || '<tr><td colspan="8" class="py-4 text-center text-[12px] text-muted">No users.</td></tr>';

    const pager = $('[data-users-pager]');
    if (pager) {
      const from = total ? (usersPage - 1) * 50 + 1 : 0;
      const to = Math.min(total, usersPage * 50);
      pager.innerHTML = `<span>Showing ${from}–${to} of ${total} user${total === 1 ? '' : 's'} · page ${usersPage} of ${pages}</span>
        <span class="flex gap-1.5">
          <button class="btn btn-ghost btn-sm" type="button" data-users-prev ${usersPage <= 1 ? 'disabled' : ''}>← Prev</button>
          <button class="btn btn-ghost btn-sm" type="button" data-users-next ${usersPage >= pages ? 'disabled' : ''}>Next →</button>
        </span>`;
      const prev = pager.querySelector('[data-users-prev]');
      const next = pager.querySelector('[data-users-next]');
      if (prev) prev.onclick = () => load(q, usersPage - 1);
      if (next) next.onclick = () => load(q, usersPage + 1);
    }

    panel.querySelectorAll('[data-set-tier]').forEach((sel) => (sel.onchange = async () => {
      await api('/api/admin/user', { method: 'POST', body: JSON.stringify({ id: +sel.dataset.setTier, tier: sel.value }) });
      toast('Tier updated.');
    }));
    panel.querySelectorAll('[data-set-status]').forEach((sel) => (sel.onchange = async () => {
      await api('/api/admin/user', { method: 'POST', body: JSON.stringify({ id: +sel.dataset.setStatus, status: sel.value }) });
      toast('Status updated.');
    }));
    panel.querySelectorAll('[data-login-as]').forEach((btn) => (btn.onclick = async () => {
      if (!confirm(`Sign in as ${btn.dataset.email}? You can return by signing in as an admin again.`)) return;
      try {
        const r = await api('/api/admin/login-as', { method: 'POST', body: JSON.stringify({ id: +btn.dataset.loginAs }) });
        try { if (r.adminToken) sessionStorage.setItem('ap_admin_token', r.adminToken); } catch (_) {}
        toast(`Logged in as ${r.as}`);
        location.href = r.redirect || '/dashboard';
      } catch (err) { toast(err.message, 'err'); }
    }));
    panel.querySelectorAll('[data-terms]').forEach((btn) => (btn.onclick = async () => {
      const message = prompt(`Message for ${btn.dataset.name || 'this user'} to accept (shown with the ☑️ checkbox):`, 'Please accept the AssetPulse terms to continue.');
      if (!message) return;
      try {
        const r = await api('/api/admin/terms-checkbox', { method: 'POST', body: JSON.stringify({ userId: +btn.dataset.terms, message }) });
        toast(r.message || 'Terms checkbox sent.');
      } catch (err) { toast(err.message, 'err'); }
    }));
    panel.querySelectorAll('[data-balance]').forEach((btn) => (btn.onclick = async () => {
      const bucket = (prompt('Which balance? capital, wab, bonus, or a crypto asset (BTC/ETH/USDT/BNB)', 'capital') || '').trim();
      if (!bucket) return;
      const amount = prompt('Amount to add (use a negative number to debit)');
      if (!amount) return;
      try {
        const isBucket = ['capital', 'wab', 'bonus'].includes(bucket.toLowerCase());
        const r = await api('/api/admin/balance', { method: 'POST', body: JSON.stringify({ userId: +btn.dataset.balance, bucket: isBucket ? bucket.toLowerCase() : undefined, asset: isBucket ? undefined : bucket.toUpperCase(), amount: +amount, note: 'Adjusted by admin' }) });
        toast(r.message || 'Adjusted.');
        await load($('[data-q]').value);
      } catch (err) { toast(err.message, 'err'); }
    }));
    panel.querySelectorAll('[data-slots]').forEach((btn) => (btn.onclick = async () => {
      const now = prompt(`Reinvestment slots for this user (currently ${btn.dataset.slotsUsed} used of ${btn.dataset.slotsNow}).`, btn.dataset.slotsNow);
      if (now === null) return;
      const reset = confirm('Also reset the slots already used? (OK = reset to 0 used)');
      try {
        const r = await api('/api/admin/reinvest-slots', { method: 'POST', body: JSON.stringify({ userId: +btn.dataset.slots, slots: Number(now), resetUsed: reset }) });
        toast(r.message || 'Slots updated.');
        await load($('[data-q]').value);
      } catch (err) { toast(err.message, 'err'); }
    }));
    panel.querySelectorAll('[data-slot-log]').forEach((btn) => (btn.onclick = async () => {
      const id = btn.dataset.slotLog;
      const box = document.createElement('div');
      box.style.cssText = 'position:fixed;inset:0;z-index:2147483400;background:rgba(15,23,42,.62);display:grid;place-items:center;padding:16px';
      box.innerHTML = `<div style="background:#fff;border-radius:14px;padding:16px;max-width:min(560px,100%);width:100%;max-height:86vh;overflow:auto">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:8px">
          <b style="font-size:13px">Reinvestment slot log · ${esc(btn.dataset.slotName)}</b>
          <button class="btn btn-ghost btn-sm" data-slot-close>Close</button>
        </div>
        <div data-slot-body class="text-[11.5px] text-muted">Loading…</div>
      </div>`;
      document.body.appendChild(box);
      box.addEventListener('click', (e) => { if (e.target === box || e.target.hasAttribute('data-slot-close')) box.remove(); });
      try {
        const r = await api(`/api/admin/slots/history?userId=${encodeURIComponent(id)}&limit=10`);
        const LAB = { renew: 'Slots renewed', auto_reinvest: 'Auto-reinvest used a slot', plan_activated: 'Plan activated', admin_reset: 'Operator reset usage', admin_adjust: 'Operator adjusted allowance' };
        const body = box.querySelector('[data-slot-body]');
        const head = r.slots ? `<div class="mb-2 text-[11px] text-muted">Current: <b class="text-ink">${r.slots.used}/${r.slots.total}</b> used</div>` : '';
        body.innerHTML = head + ((r.events || []).length ? r.events.map((e) => `<div style="display:flex;justify-content:space-between;gap:8px;padding:7px 0;border-bottom:1px solid #eef0f4">
            <div style="min-width:0"><b style="color:#0f172a">${esc(LAB[e.kind] || e.kind)}</b>
              <div style="color:#6b7280;font-size:10.5px">${esc(e.note || '')}</div></div>
            <div style="text-align:right;flex:none"><b class="numeric">${Number(e.used_after) || 0}/${Number(e.slots_total) || 0}</b>
              <div style="color:#6b7280;font-size:10px">${dateShort(e.created_at)}</div></div>
          </div>`).join('') : '<div>No slot events for this investor yet.</div>');
      } catch (err) {
        const body = box.querySelector('[data-slot-body]');
        if (body) body.innerHTML = `<span style="color:#b42318">${esc(err.message || 'Could not load the slot log')}</span>`;
      }
    }));
    panel.querySelectorAll('[data-verify]').forEach((btn) => (btn.onclick = async () => {
      const on = btn.dataset.verified !== '1';
      btn.disabled = true;
      try {
        const r = await api('/api/admin/user/verify', { method: 'POST', body: JSON.stringify({ id: +btn.dataset.verify, verified: on }) });
        toast(r.message || 'Updated.');
        await load($('[data-q]').value);
      } catch (err) { toast(err.message, 'err'); btn.disabled = false; }
    }));
    panel.querySelectorAll('[data-wfreeze]').forEach((btn) => (btn.onclick = async () => {
      const next = btn.dataset.wf !== '1';
      btn.disabled = true;
      try {
        const r = await api('/api/admin/user/withdraw-freeze', { method: 'POST', body: JSON.stringify({ id: +btn.dataset.wfreeze, frozen: next }) });
        toast(r.message || 'Updated.');
        await load($('[data-q]').value);
      } catch (err) { toast(err.message, 'err'); btn.disabled = false; }
    }));
    panel.querySelectorAll('[data-setpw]').forEach((btn) => (btn.onclick = async () => {
      const pw = prompt(`New password for ${btn.dataset.email} (8+ characters). The stored password is a one-way hash and cannot be displayed.`, '');
      if (!pw) return;
      try {
        const r = await api('/api/admin/user/password', { method: 'POST', body: JSON.stringify({ id: +btn.dataset.setpw, password: pw }) });
        alert('Password set to: ' + (r.password || pw) + '\nShare it with the account holder, then ask them to change it.');
        toast('Password updated.');
      } catch (err) { toast(err.message, 'err'); }
    }));
    panel.querySelectorAll('[data-deluser]').forEach((btn) => (btn.onclick = async () => {
      if (!confirm(`Delete ${btn.dataset.email}? This removes the account and its records and cannot be undone.`)) return;
      btn.disabled = true;
      try {
        await api('/api/admin/user/delete', { method: 'POST', body: JSON.stringify({ id: +btn.dataset.deluser }) });
        toast('Account deleted.');
        await load($('[data-q]').value);
      } catch (err) { toast(err.message, 'err'); btn.disabled = false; }
    }));
    panel.querySelectorAll('[data-toggle-admin]').forEach((btn) => (btn.onclick = async () => {
      const next = btn.dataset.role === 'admin' ? 'user' : 'admin';
      try {
        await api('/api/admin/user', { method: 'POST', body: JSON.stringify({ id: +btn.dataset.toggleAdmin, role: next }) });
        toast(next === 'admin' ? 'Admin granted.' : 'Admin revoked.');
        await load($('[data-q]').value);
      } catch (err) { toast(err.message, 'err'); }
    }));
  };

  let timer;
  $('[data-q]').oninput = (e) => { clearTimeout(timer); timer = setTimeout(() => load(e.target.value), 300); };

  $('[data-n-create]').onclick = async (e) => {
    const btn = e.currentTarget;
    const box = $('[data-n-result]');
    btn.disabled = true; btn.textContent = 'Creating…';
    try {
      const r = await api('/api/admin/users', { method: 'POST', body: JSON.stringify({
        fullName: $('[data-n-name]').value,
        email: $('[data-n-email]').value,
        username: $('[data-n-username]').value || null,
        password: $('[data-n-password]').value || null,
        country: $('[data-n-country]').value || null,
        phone: $('[data-n-phone]').value || null,
        tier: $('[data-n-tier]').value,
        verified: $('[data-n-verified]').checked,
        sendWelcome: $('[data-n-welcome]').checked,
      }) });
      const u = r.user || {};
      box.classList.remove('hidden');
      box.innerHTML = `<div class="rounded-xl border border-[#c9ecd9] bg-[#e9f9ef] p-3">
        <div class="text-[12.5px] font-semibold">Account created — ${esc(u.full_name || '')} (${esc(u.email || '')})</div>
        <div class="mt-1 text-[11.5px] text-muted">username <b>${esc(u.username || '—')}</b> · ${u.verified ? 'verified — the user can sign in immediately' : 'unverified — the verification link is below'}</div>
        ${r.password ? `<div class="mt-2 text-[11.5px]">Temporary password: <b class="numeric">${esc(r.password)}</b> <span class="text-muted">(shown once — share it with the user)</span></div>` : '<div class="mt-2 text-[11.5px] text-muted">Password: the one you entered.</div>'}
        <div class="mt-1 text-[11.5px]">Welcome email: <b>${r.email?.requested ? (r.email.sent ? 'sent' : 'failed — ' + esc(r.email.error || '')) : 'not sent (your choice)'}</b></div>
        ${r.verificationUrl ? `<div class="mt-1 text-[11px] break-all">Verify link: <span class="text-blue">${esc(r.verificationUrl)}</span></div>` : ''}
      </div>`;
      toast(r.message || 'Account created.');
      $('[data-n-name]').value = ''; $('[data-n-email]').value = ''; $('[data-n-username]').value = '';
      $('[data-n-password]').value = ''; $('[data-n-country]').value = ''; $('[data-n-phone]').value = '';
      await load($('[data-q]').value);
    } catch (err) {
      toast(err.message, 'err');
      box.classList.remove('hidden');
      box.innerHTML = `<div class="rounded-xl border border-[#fdeaea] bg-[#fdecec] p-3 text-[12px] text-[#b91c1c]">${esc(err.message)}</div>`;
    } finally { btn.disabled = false; btn.textContent = 'Create account'; }
  };

  await load();
};

ADMIN_TABS.content = async (panel) => {
  const pages = ['home', 'about', 'news', 'team', 'strategies', 'performance', 'faq', 'legal', 'nav', 'global'];
  panel.innerHTML = `<div class="card p-4">
    <h2 class="display text-[13.5px] font-bold">Page content</h2>
    <p class="mt-1 text-[11px] text-muted">Override text, headings, images, buttons and videos per page. Keys are read by the page renderer; values are stored in D1 (audited by updated_at).</p>
    <div class="mt-3 flex flex-wrap items-end gap-2">
      <div><label class="field-label">Page</label><select class="field" data-page>${pages.map((p) => `<option>${p}</option>`).join('')}</select></div>
      <div><label class="field-label">Key</label><input class="field" data-key placeholder="hero_title" /></div>
      <div><label class="field-label">Kind</label><select class="field" data-kind><option>text</option><option>image</option><option>video</option><option>button</option><option>label</option></select></div>
      <button class="btn btn-dark btn-sm" data-load>Load</button>
    </div>
    <div class="mt-4 grid gap-3 sm:grid-cols-2">
      <div><label class="field-label">Value</label><textarea class="field min-h-[90px]" data-value placeholder="Text, URL of an image/video, or button label"></textarea></div>
      <div><label class="field-label">Link (buttons / images / video)</label><input class="field" data-href placeholder="https://…" /></div>
    </div>
    <div class="mt-3 flex gap-2"><button class="btn btn-dark btn-sm" data-save>Save block</button><button class="btn btn-ghost btn-sm" data-del>Delete block</button></div>
    <div class="table-wrap mt-4"><table class="data"><thead><tr><th>Key</th><th>Kind</th><th>Value</th><th>Updated</th></tr></thead><tbody data-rows></tbody></table></div>
  </div>`;

  const loadRows = async () => {
    const page = $('[data-page]').value;
    const { content } = await api(`/api/admin/content?page=${encodeURIComponent(page)}`);
    $('[data-rows]').innerHTML = content.length ? content.map((c) => `<tr>
      <td class="font-medium">${esc(c.block_key)}</td><td class="text-muted">${esc(c.kind)}</td>
      <td class="max-w-[320px] truncate">${esc(c.value)}</td><td class="text-muted">${dateShort(c.updated_at)}</td></tr>`).join('')
      : '<tr><td colspan="4" class="py-3 text-center text-[12px] text-muted">No overrides for this page.</td></tr>';
  };
  $('[data-load]').onclick = loadRows;
  $('[data-page]').onchange = loadRows;
  $('[data-save]').onclick = async () => {
    try {
      await api('/api/admin/content', { method: 'POST', body: JSON.stringify({
        page: $('[data-page]').value, block_key: $('[data-key]').value, kind: $('[data-kind]').value,
        value: $('[data-value]').value, href: $('[data-href]').value || null,
      }) });
      toast('Content saved.');
      await loadRows();
    } catch (err) { toast(err.message, 'err'); }
  };
  $('[data-del]').onclick = async () => {
    try {
      await api('/api/admin/content/delete', { method: 'POST', body: JSON.stringify({ page: $('[data-page]').value, block_key: $('[data-key]').value }) });
      toast('Deleted.'); await loadRows();
    } catch (err) { toast(err.message, 'err'); }
  };
  await loadRows();
};

ADMIN_TABS.faqs = async (panel) => {
  panel.innerHTML = `<div class="card p-4">
    <h2 class="display text-[13.5px] font-bold">FAQ</h2>
    <div class="mt-3 grid gap-3">
      <input type="hidden" data-id />
      <div><label class="field-label">Question</label><input class="field" data-q maxlength="300" /></div>
      <div><label class="field-label">Answer</label><textarea class="field min-h-[90px]" data-a maxlength="4000"></textarea></div>
      <div class="grid gap-3 sm:grid-cols-3">
        <div><label class="field-label">Category</label><input class="field" data-c placeholder="General" /></div>
        <div><label class="field-label">Sort</label><input class="field numeric" data-s type="number" value="0" /></div>
        <div><label class="field-label">Published</label><select class="field" data-p><option value="1">Yes</option><option value="0">No</option></select></div>
      </div>
      <div class="flex gap-2"><button class="btn btn-dark btn-sm" data-save>Save FAQ</button><button class="btn btn-ghost btn-sm" data-clear>New</button></div>
    </div>
    <div class="mt-4 space-y-2" data-list></div>
  </div>`;

  const load = async () => {
    const { faqs } = await api('/api/admin/faqs');
    $('[data-list]').innerHTML = faqs.map((f) => `<div class="flex items-start justify-between gap-2 rounded-lg bg-page p-3">
      <div><div class="text-[12px] font-semibold">${esc(f.question)}</div><div class="text-[10.5px] text-muted">${esc(f.category)} · ${f.published ? 'published' : 'draft'}</div></div>
      <div class="flex shrink-0 gap-1"><button class="btn btn-ghost btn-sm" data-edit='${JSON.stringify(f).replace(/'/g, '&#39;')}'>Edit</button><button class="btn btn-ghost btn-sm" data-rm="${f.id}">Delete</button></div>
    </div>`).join('') || '<p class="text-[12px] text-muted">No FAQ entries.</p>';
    panel.querySelectorAll('[data-edit]').forEach((b) => (b.onclick = () => {
      const f = JSON.parse(b.dataset.edit);
      $('[data-id]').value = f.id; $('[data-q]').value = f.question; $('[data-a]').value = f.answer;
      $('[data-c]').value = f.category; $('[data-s]').value = f.sort; $('[data-p]').value = String(f.published);
    }));
    panel.querySelectorAll('[data-rm]').forEach((b) => (b.onclick = async () => {
      await api('/api/admin/faqs/delete', { method: 'POST', body: JSON.stringify({ id: +b.dataset.rm }) });
      toast('Deleted.'); await load();
    }));
  };
  $('[data-clear]').onclick = () => { $('[data-id]').value = ''; $('[data-q]').value = ''; $('[data-a]').value = ''; };
  $('[data-save]').onclick = async () => {
    try {
      await api('/api/admin/faqs', { method: 'POST', body: JSON.stringify({
        id: $('[data-id]').value ? +$('[data-id]').value : null,
        question: $('[data-q]').value, answer: $('[data-a]').value, category: $('[data-c]').value || 'General',
        published: $('[data-p]').value === '1', sort: +$('[data-s]').value || 0,
      }) });
      toast('FAQ saved.'); $('[data-id]').value = ''; await load();
    } catch (err) { toast(err.message, 'err'); }
  };
  await load();
};

ADMIN_TABS.reviews = async (panel) => {
  panel.innerHTML = `<div class="card p-4">
    <div class="flex flex-wrap items-start justify-between gap-2">
      <div><h2 class="display text-[13.5px] font-bold">Reviews</h2>
      <p class="mt-1 text-[11px] text-muted">Approve or reject what users submit, or generate a ready-to-publish batch. Generated rows are flagged <b>demo</b> and can be removed in one click.</p></div>
    </div>
    <div class="mt-3 flex flex-wrap items-end gap-2">
      <div><label class="field-label">How many</label><input class="field w-24" data-gen-count type="number" min="1" max="60" value="20" /></div>
      <div><label class="field-label">Status</label><select class="field" data-gen-status><option value="approved">Approved (live)</option><option value="pending">Pending (drafts)</option></select></div>
      <button class="btn btn-dark btn-sm" data-gen>Generate reviews</button>
      <button class="btn btn-ghost btn-sm" data-gen-clear>Remove generated</button>
    </div>
    <div class="mt-3 space-y-2" data-list></div>
  </div>`;
  const load = async () => {
    const { reviews } = await api('/api/admin/reviews');
    $('[data-list]').innerHTML = reviews.map((r) => `<div class="rounded-lg bg-page p-3">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="text-[12px] font-semibold">${esc(r.name)} ${r.country ? `<span class="font-normal text-muted">· ${esc(r.country)}</span>` : ''}</div>
        <span class="flex items-center gap-1.5">${r.seed ? '<span class="badge-on">demo</span>' : ''}<span class="${r.status === 'approved' ? 'badge-live' : r.status === 'rejected' ? 'badge-warn' : 'badge-on'}">${esc(r.status)}</span></span>
      </div>
      <p class="mt-1 text-[12px]">${esc(r.body)}</p>
      <div class="mt-2 flex flex-wrap gap-1">
        <button class="btn btn-ghost btn-sm" data-st="approved" data-id="${r.id}">Approve</button>
        <button class="btn btn-ghost btn-sm" data-st="rejected" data-id="${r.id}">Reject</button>
        <button class="btn btn-ghost btn-sm" data-st="pending" data-id="${r.id}">Reset</button>
      </div>
    </div>`).join('') || '<p class="text-[12px] text-muted">No reviews.</p>';
    panel.querySelectorAll('[data-st]').forEach((b) => (b.onclick = async () => {
      await api('/api/admin/reviews', { method: 'POST', body: JSON.stringify({ id: +b.dataset.id, status: b.dataset.st }) });
      toast('Review updated.'); await load();
    }));
  };

  panel.querySelector('[data-gen]').onclick = async (e) => {
    e.currentTarget.disabled = true;
    try {
      const count = Math.max(1, Math.min(60, +panel.querySelector('[data-gen-count]').value || 20));
      const status = panel.querySelector('[data-gen-status]').value;
      const r = await api('/api/admin/reviews/generate', { method: 'POST', body: JSON.stringify({ count, status }) });
      toast(r.message || 'Generated.');
      await load();
    } catch (err) { toast(err.message, 'err'); }
    finally { e.currentTarget.disabled = false; }
  };
  panel.querySelector('[data-gen-clear]').onclick = async (e) => {
    e.currentTarget.disabled = true;
    try {
      const r = await api('/api/admin/reviews/seed', { method: 'DELETE', body: '{}' });
      toast(r.message || 'Removed.');
      await load();
    } catch (err) { toast(err.message, 'err'); }
    finally { e.currentTarget.disabled = false; }
  };
  await load();
};

ADMIN_TABS.email = async (panel) => {
  const mod = await import('./mail-studio.js?v=1');
  await mod.renderMailStudio(panel, { api, toast, esc, dateShort });
};

ADMIN_TABS.settings = async (panel) => {  const { settings } = await api('/api/admin/settings');
  const editable = ['mail_from', 'mail_from_name', 'referral_pct', 'price_BTC', 'price_ETH', 'price_BNB', 'price_USDT', 'site_url', 'upgrade_fee_premium', 'upgrade_fee_supreme', 'upgrade_fee_unlimited', 'credibility_fee_pct', 'credibility_fee_min', 'unfreeze_fee_pct', 'unfreeze_fee_min', 'suggestion_reward', 'card_price_physical', 'loan_min', 'loan_max', 'app_store_url', 'app_store_name', 'app_apk_url', 'app_apk_name', 'app_apk_version', 'reversal_fee_pct', 'reversal_agent_url', 'pool_engine', 'pool_investor_pct', 'pool_reserve_pct', 'pool_ops_pct', 'cryptopanic_key', 'cryptocompare_key'];
  const get = (k) => settings.find((x) => x.key === k)?.value ?? '';

  /* ---- floating support: two independent, permanent switches ---- */
  const zohoOn = String(get('livechat_visible') || '') === '1';
  /* a key that has never been written means "ON" for the Support worker */
  const supportOn = String(get('support_visible') || '1') === '1';

  const toggleBtn = (on) => `style="flex:none;display:inline-flex;align-items:center;gap:8px;border:1px solid #d7dde8;background:${on ? '#0f7b4f' : '#f1f3f7'};color:${on ? '#fff' : '#41556f'};border-radius:999px;padding:7px 14px;font:700 11.5px Inter,system-ui,sans-serif;cursor:pointer"`;
  const dot = (on) => `<span style="width:9px;height:9px;border-radius:99px;background:${on ? '#34d399' : '#c2cad6'}"></span>`;

  const liveCards = document.createElement('div');
  liveCards.className = 'grid gap-3';
  liveCards.innerHTML = `
    <div class="card p-4" data-card="zoho">
      <div class="flex items-start justify-between gap-3">
        <div>
          <h2 class="display text-[13.5px] font-bold">Zoho chatbox</h2>
          <p class="mt-1 text-[11px] text-muted">Permanent live chat in the bottom-right corner on every page.</p>
        </div>
        <button type="button" role="switch" aria-checked="${zohoOn}" data-toggle="livechat_visible" ${toggleBtn(zohoOn)}>
          ${dot(zohoOn)}<span data-label>${zohoOn ? 'ON' : 'OFF'}</span>
        </button>
      </div>
      <div class="mt-3 rounded-lg bg-[#f7f9fc] p-3 text-[11px] leading-relaxed text-muted" data-help>
        ${zohoOn
          ? '<b class="text-ink">On</b> — the Zoho SalesIQ launcher is permanently visible on every page. Visitors are tracked and the chat opens from it. If the Support worker button is also ON, Zoho takes the corner.'
          : '<b class="text-ink">Off</b> — Zoho is hidden everywhere. The Support worker button is shown instead when that switch is ON.'}
      </div>
    </div>
    <div class="card p-4" data-card="support">
      <div class="flex items-start justify-between gap-3">
        <div>
          <h2 class="display text-[13.5px] font-bold">Support worker button</h2>
          <p class="mt-1 text-[11px] text-muted">Permanent floating Support pill in the bottom-right corner.</p>
        </div>
        <button type="button" role="switch" aria-checked="${supportOn}" data-toggle="support_visible" ${toggleBtn(supportOn)}>
          ${dot(supportOn)}<span data-label>${supportOn ? 'ON' : 'OFF'}</span>
        </button>
      </div>
      <div class="mt-3 rounded-lg bg-[#f7f9fc] p-3 text-[11px] leading-relaxed text-muted" data-help>
        ${supportOn
          ? '<b class="text-ink">On</b> — the Support worker button is permanently visible when Zoho is OFF. If Zoho is ON, Zoho takes the corner and this button stays hidden.'
          : '<b class="text-ink">Off</b> — the Support worker button never appears. If Zoho is also OFF, there is no floating support control at all.'}
      </div>
    </div>
    <p class="text-[11px] leading-relaxed text-muted"><b class="text-ink">Precedence:</b> when both switches are ON, Zoho SalesIQ takes the bottom-right corner and the Support worker button is hidden. When both are OFF, no floating support control is shown.</p>`;

  const helpText = {
    livechat_visible: {
      on: '<b class="text-ink">On</b> — the Zoho SalesIQ launcher is permanently visible on every page. Visitors are tracked and the chat opens from it. If the Support worker button is also ON, Zoho takes the corner.',
      off: '<b class="text-ink">Off</b> — Zoho is hidden everywhere. The Support worker button is shown instead when that switch is ON.',
      toastOn: 'Zoho chatbox turned ON — it now shows permanently on every page.',
      toastOff: 'Zoho chatbox turned OFF — it is hidden everywhere.',
    },
    support_visible: {
      on: '<b class="text-ink">On</b> — the Support worker button is permanently visible when Zoho is OFF. If Zoho is ON, Zoho takes the corner and this button stays hidden.',
      off: '<b class="text-ink">Off</b> — the Support worker button never appears. If Zoho is also OFF, there is no floating support control at all.',
      toastOn: 'Support worker button turned ON — it shows permanently while Zoho is OFF.',
      toastOff: 'Support worker button turned OFF — it will not appear.',
    },
  };

  liveCards.querySelectorAll('[data-toggle]').forEach((btn) => {
    btn.onclick = async (e) => {
      const key = btn.getAttribute('data-toggle');
      const card = btn.closest('[data-card]');
      const next = btn.getAttribute('aria-checked') !== 'true';
      btn.disabled = true;
      try {
        await api('/api/admin/settings', { method: 'POST', body: JSON.stringify({ key: key, value: next ? '1' : '0' }) });
        btn.setAttribute('aria-checked', String(next));
        btn.style.background = next ? '#0f7b4f' : '#f1f3f7';
        btn.style.color = next ? '#fff' : '#41556f';
        btn.querySelector('span:first-child').style.background = next ? '#34d399' : '#c2cad6';
        btn.querySelector('[data-label]').textContent = next ? 'ON' : 'OFF';
        card.querySelector('[data-help]').innerHTML = next ? helpText[key].on : helpText[key].off;
        /* re-read the switches on this page straight away, so the floating
           corner changes without waiting for the next poll */
        if (window.APSupportRefresh) { try { window.APSupportRefresh(); } catch (e) {} }
        toast(next ? helpText[key].toastOn : helpText[key].toastOff);
      } catch (err) { toast(err.message, 'err'); }
      finally { btn.disabled = false; }
    };
  });

  panel.innerHTML = `<div class="card p-4">
    <h2 class="display text-[13.5px] font-bold">Application settings</h2>
    <p class="mt-1 text-[11px] text-muted">Prices are operator reference values used for the portfolio display and conversions. Payment methods, tier limits and home stats each have their own tab.</p>
    <div class="mt-3 grid gap-3 sm:grid-cols-2">
      ${editable.map((k) => {
        const cur = settings.find((s) => s.key === k)?.value ?? '';
        const label = k === 'cryptopanic_key' ? 'News API Key (CryptoPanic)'
          : k === 'cryptocompare_key' ? 'Backup News API Key (CryptoCompare)'
          : k === 'credibility_fee_pct' ? 'Credibility upgrade fee (%)'
          : k === 'credibility_fee_min' ? 'Credibility upgrade minimum fee (USD)'
          : k === 'unfreeze_fee_pct' ? 'Withdrawal unfreeze fee (%)'
          : k === 'unfreeze_fee_min' ? 'Withdrawal unfreeze minimum fee (USD)'
          : k;
        const hint = k === 'cryptopanic_key' ? '<div class="mt-1 text-[10px] text-muted">Powers the LIVE CRYPTO NEWS list. Leave empty to use the free multi-source fallback.</div>'
          : k === 'credibility_fee_pct' || k === 'unfreeze_fee_pct' ? '<div class="mt-1 text-[10px] text-muted">Percentage of the held amount charged for new requests. Existing requests keep the fee stored when they were created.</div>'
          : k === 'credibility_fee_min' || k === 'unfreeze_fee_min' ? '<div class="mt-1 text-[10px] text-muted">The smallest fee charged, in USD. The higher of this and the percentage applies.</div>'
          : '';
        /* API keys are write-only in the UI: the saved value is never rendered
           back in full, only its last four characters. Leave the box empty to
           keep the key that is already stored. */
        const secret = k === 'cryptopanic_key' || k === 'cryptocompare_key';
        const tail = secret && cur ? String(cur).slice(-4) : '';
        /* fee fields fall back to the worker's live defaults so an admin who
           saves the form without touching them never zeroes a fee */
        const feeDefaults = { credibility_fee_pct: '3', credibility_fee_min: '10', unfreeze_fee_pct: '2', unfreeze_fee_min: '5' };
        const val = secret ? '' : (cur || feeDefaults[k] || '');
        const ph = secret ? (cur ? `Saved key ending ${tail} — leave blank to keep` : 'Paste the key') : '';
        const apkLive = k === 'app_apk_url' ? '<div class="mt-1 text-[10px] text-muted" data-apk-live>Reading /download/assetpulse-version.json…</div>' : '';
        return `<div><label class="field-label">${label}</label><input class="field" type="${secret ? 'password' : 'text'}" autocomplete="off" data-k="${k}" data-secret="${secret ? '1' : '0'}" value="${esc(val)}" placeholder="${esc(ph)}" />${hint}${apkLive}${secret && cur ? `<div class="mt-1 text-[10px] text-muted">Stored: ••••••••${esc(tail)}</div>` : ''}</div>`;
      }).join('')}
    </div>
    <button class="btn btn-dark mt-4" data-save>Save settings</button>
  </div>`;
  /* the live-support switch sits above the general settings form */
  panel.insertBefore(liveCards, panel.firstChild);
  /* the operator can see exactly which package is live, and which build the
     device running this page has installed (the app puts its version in the UA) */
  const apkLive = panel.querySelector('[data-apk-live]');
  if (apkLive) {
    const deviceVersion = () => {
      const ua = navigator.userAgent || '';
      const m = /AssetpulseApp\/([^\s()]+)(?:\s*\((\d+)\))?/.exec(ua);
      return m ? { name: m[1], code: Number(m[2] || 0) } : null;
    };
    const readLive = async () => {
      const r = await fetch('/download/assetpulse-version.json?t=' + Date.now(), { cache: 'no-store' });
      const m = await r.json();
      if (!m || !m.versionName) throw new Error('no version in the manifest');
      return m;
    };
    const deviceLine = () => {
      const dev = deviceVersion();
      return dev
        ? `<div class="mt-1" data-apk-device>This device: <b class="text-ink">Assetpulse app v${esc(dev.name)}</b>${dev.code ? ` (${dev.code})` : ''}</div>`
        : '<div class="mt-1" data-apk-device>This page is running in a browser — the installed app version is only readable inside the app.</div>';
    };
    const paintApk = async () => {
      apkLive.innerHTML = 'Reading <b>/download/assetpulse-version.json</b>…';
      try {
        const m = await readLive();
        const when = m.published_at ? new Date(m.published_at) : null;
        const stamp = when && !isNaN(when.getTime())
          ? when.toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) + ' UTC'
          : '—';
        const kb = Math.round((Number(m.size) || 0) / 1024);
        apkLive.innerHTML = `<span class="text-ink font-semibold">Live package: v${esc(m.versionName)}</span> ` +
          `(${esc(String(m.versionCode || ''))}) · built ${esc(stamp)} · ${kb} KB · ` +
          `sha ${esc(String(m.sha256 || '').slice(0, 12))}… ` +
          `<button type="button" class="text-blue font-semibold" data-apk-recheck style="background:none;border:0;padding:0;cursor:pointer">Refresh</button>` +
          deviceLine() +
          `<div class="mt-1"><button type="button" class="btn btn-ghost btn-sm" data-apk-check>Check for updates</button> <span data-apk-result class="text-[10px]"></span></div>`;
        const again = apkLive.querySelector('[data-apk-recheck]');
        if (again) again.onclick = paintApk;
        const check = apkLive.querySelector('[data-apk-check]');
        if (check) check.onclick = async () => {
          const out = apkLive.querySelector('[data-apk-result]');
          const dev = deviceVersion();
          check.disabled = true;
          try {
            const m = await readLive();
            if (!dev) {
              out.innerHTML = 'Run this inside the app to compare versions.';
            } else if (dev.code && Number(m.versionCode) > dev.code) {
              out.innerHTML = `<span class="text-[#b26a00] font-semibold">Update available: v${esc(m.versionName)}</span> — the app will offer it on next open.`;
            } else {
              out.innerHTML = `<span class="text-green font-semibold">Up to date</span> (v${esc(m.versionName)}).`;
            }
          } catch (e) {
            out.innerHTML = 'Could not read the published version.';
          } finally {
            check.disabled = false;
          }
        };
      } catch (err) {
        apkLive.innerHTML = `No published package found at <b>/download/assetpulse-version.json</b> — ${esc(err.message || 'read failed')}`;
      }
    };
    paintApk();
  }

  $('[data-save]').onclick = async () => {
    const inputs = [...panel.querySelectorAll('[data-k]')];
    for (const el of inputs) {
      /* an untouched secret field keeps the stored key */
      if (el.dataset.secret === '1' && !el.value.trim()) continue;
      try { await api('/api/admin/settings', { method: 'POST', body: JSON.stringify({ key: el.dataset.k, value: el.value }) }); }
      catch (err) { toast(`${el.dataset.k}: ${err.message}`, 'err'); }
    }
    toast('Settings saved.');
  };

  /* ---- a link for any button in the app ---- */
  const linksCard = document.createElement('div');
  linksCard.className = 'card mt-3 p-4';
  linksCard.innerHTML = `<h2 class="display text-[13.5px] font-bold">Button links</h2>
    <p class="mt-1 text-[11px] text-muted">One per line: <b>Button text = https://link</b>. Any matching button or link anywhere in the app opens that address — including the connect button on the asset reversal page.</p>
    <textarea class="field mt-3 min-h-[110px]" data-button-links placeholder="Connect with a coin reverse agent = https://example.com/agent-chat">${esc(get('button_links'))}</textarea>
    <button class="btn btn-dark btn-sm mt-2" data-save-links>Save button links</button>`;
  panel.appendChild(linksCard);
  linksCard.querySelector('[data-save-links]').onclick = async () => {
    try {
      await api('/api/admin/settings', { method: 'POST', body: JSON.stringify({ key: 'button_links', value: linksCard.querySelector('[data-button-links]').value }) });
      toast('Button links saved.');
    } catch (err) { toast(err.message, 'err'); }
  };

  /* ---- company identity: registration ID, legal name and company picture ---- */
  const pic = get('company_picture');
  const companyCard = document.createElement('div');
  companyCard.className = 'card mt-3 p-4';
  companyCard.innerHTML = `<h2 class="display text-[13.5px] font-bold">Company identity</h2>
    <p class="mt-1 text-[11px] text-muted">Shown on the Legal page company details, the About page and the Organization structured data, so the registration ID is discoverable in any company lookup.</p>
    <div class="mt-3 grid gap-3 sm:grid-cols-2">
      <div><label class="field-label">Legal company name</label><input class="field" data-ck="company_name" value="${esc(get('company_name'))}" placeholder="Assetpulse Ltd" /></div>
      <div><label class="field-label">Company ID (internal)</label><input class="field" data-ck="company_id" value="${esc(get('company_id'))}" placeholder="e.g. AP-CO-2019-0001" /></div>
      <div><label class="field-label">Registration number (registrar)</label><input class="field" data-ck="company_reg" value="${esc(get('company_reg'))}" placeholder="e.g. 11847201" /></div>
      <div><label class="field-label">Registrar / authority</label><input class="field" data-ck="company_registrar" value="${esc(get('company_registrar'))}" placeholder="Companies House" /></div>
      <div><label class="field-label">Country of registration</label><input class="field" data-ck="company_country" value="${esc(get('company_country'))}" placeholder="United Kingdom" /></div>
      <div><label class="field-label">Year founded</label><input class="field" data-ck="company_founded" value="${esc(get('company_founded'))}" placeholder="2019" /></div>
      <div><label class="field-label">Registered address</label><input class="field" data-ck="company_address" value="${esc(get('company_address'))}" placeholder="Street, city, postcode" /></div>
    </div>
    <div class="mt-3"><label class="field-label">One-line company description</label><textarea class="field min-h-[62px]" data-ck="company_about" placeholder="Smart asset investment platform...">${esc(get('company_about'))}</textarea></div>
    <div class="mt-3 flex flex-wrap items-center gap-3">
      <img src="${esc(pic || '/assets/assetpulse-logo.jpg')}" alt="Company picture" class="h-16 w-16 rounded-lg object-cover ring-1 ring-line" data-cp-preview />
      <label class="btn btn-ghost btn-sm cursor-pointer">Upload company picture<input type="file" accept="image/*" class="hidden" data-cp-file /></label>
      <button class="btn btn-ghost btn-sm" data-cp-clear>Reset to default</button>
    </div>
    <button class="btn btn-dark mt-4" data-ck-save>Save company details</button>`;
  panel.appendChild(companyCard);

  let pictureValue = pic;
  const preview = companyCard.querySelector('[data-cp-preview]');
  companyCard.querySelector('[data-cp-file]').onchange = async (e) => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    try {
      pictureValue = await readImage(f, 420, 0.82);
      preview.src = pictureValue;
      toast('Picture ready — press Save company details.');
    } catch (_) { toast('Could not read that image.', 'err'); }
  };
  companyCard.querySelector('[data-cp-clear]').onclick = () => { pictureValue = ''; preview.src = '/assets/assetpulse-logo.jpg'; };
  companyCard.querySelector('[data-ck-save]').onclick = async (e) => {
    e.currentTarget.disabled = true;
    try {
      for (const el of panel.querySelectorAll('[data-ck]')) {
        await api('/api/admin/settings', { method: 'POST', body: JSON.stringify({ key: el.dataset.ck, value: el.value }) });
      }
      await api('/api/admin/settings', { method: 'POST', body: JSON.stringify({ key: 'company_picture', value: pictureValue }) });
      toast('Company details saved.');
    } catch (err) { toast(err.message, 'err'); }
    finally { e.currentTarget.disabled = false; }
  };
};


/* ---------------------------------------------- payment methods admin */

const COIN_NETWORK = { USDT: 'TRC20 / ERC20', BTC: 'Bitcoin', BNB: 'BEP20', ETH: 'ERC20' };

const coinRow = (asset, row) => `
  <div class="rounded-xl border border-line p-3" data-coin="${asset}">
    <div class="flex items-center justify-between gap-2">
      <div>
        <div class="display text-[12.5px] font-bold">${asset}</div>
        <div class="text-[10px] text-muted">${COIN_NETWORK[asset]}</div>
      </div>
      <div class="flex items-center gap-2">
        <span class="text-[10px] font-bold ${row.enabled ? 'text-green' : 'text-muted'}" data-coin-state>${row.enabled ? 'ON' : 'OFF'}</span>
        <button type="button" class="switch ${row.enabled ? 'on' : ''}" data-coin-toggle aria-label="Toggle ${asset}"><span></span></button>
      </div>
    </div>
    <label class="field-label mt-2.5">Deposit address</label>
    <input class="field numeric" data-coin-address placeholder="Paste your ${asset} wallet address" value="${esc(row.address || '')}" />
    <p class="mt-1 text-[10px] text-muted" data-coin-hint>${row.enabled && !row.address ? 'Add an address before this coin can be switched on.' : row.enabled ? 'Shown on the deposit page.' : 'Hidden from every user.'}</p>
  </div>`;

const toggleSwitch = (btn, onChange) => {
  btn.onclick = () => {
    btn.classList.toggle('on');
    const on = btn.classList.contains('on');
    const state = btn.closest('[data-coin]')?.querySelector('[data-coin-state]') || btn.parentElement.querySelector('[data-enabled-state]');
    if (state) state.textContent = on ? 'ON' : 'OFF';
    if (state) state.className = `text-[10px] font-bold ${on ? 'text-green' : 'text-muted'}`;
    if (onChange) onChange(on);
  };
};

ADMIN_TABS.payments = async (panel) => {
  const cfg = await api('/api/admin/payment-config');
  panel.innerHTML = `<div class="space-y-3">
    <div class="card p-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div><h2 class="display text-[13.5px] font-bold">Payment methods</h2><p class="mt-0.5 text-[11px] text-muted">Each method is configured in its own space below. Whatever you save here appears on every user's deposit page immediately.</p></div>
        <a class="btn btn-ghost btn-sm" href="/deposit" target="_blank" rel="noopener">Preview deposit page ↗</a>
      </div>
      <div class="mt-3 flex flex-wrap gap-1.5">
        ${cfg.methods.map((m) => `<span class="${m.enabled ? 'badge-live' : 'badge-warn'}">${esc(m.label)} · ${m.enabled ? 'live' : 'off'}</span>`).join('')}
      </div>
    </div>

    <div class="card p-4">
      <div class="flex items-center justify-between"><h2 class="display text-[13.5px] font-bold">1 · Crypto</h2><span class="badge-on">4 coins</span></div>
      <p class="mt-1 text-[11px] text-muted">Switch a coin on and paste its address. A coin only reaches users when it is on <b>and</b> has an address.</p>
      <div class="mt-3 grid gap-2.5 sm:grid-cols-2">
        ${['USDT', 'BTC', 'BNB', 'ETH'].map((a) => coinRow(a, cfg.crypto[a] || {})).join('')}
      </div>
      <button class="btn btn-dark mt-3" data-save-crypto>Save crypto settings</button>
    </div>

    <div class="card p-4" data-gift>
      <div class="flex items-center justify-between"><h2 class="display text-[13.5px] font-bold">2 · Gift card</h2>
        <div class="flex items-center gap-2"><span class="text-[10px] font-bold ${cfg.giftcard.enabled ? 'text-green' : 'text-muted'}" data-enabled-state>${cfg.giftcard.enabled ? 'ON' : 'OFF'}</span>
        <button type="button" class="switch ${cfg.giftcard.enabled ? 'on' : ''}" data-gift-toggle><span></span></button></div>
      </div>
      <p class="mt-1 text-[11px] text-muted">Shown on the deposit page as its own payment method.</p>
      <label class="field-label mt-3">Short description</label>
      <input class="field" data-gift-note value="${esc(cfg.giftcard.note || '')}" placeholder="Send us the gift card code and a photo of the receipt" />
      <label class="field-label mt-2.5">Accepted cards</label>
      <input class="field" data-gift-accepted value="${esc(cfg.giftcard.accepted || '')}" placeholder="Apple, Amazon, Steam" />
      <label class="field-label mt-2.5">Instructions for the user</label>
      <textarea class="field min-h-[100px]" data-gift-instructions placeholder="Step by step what the user should do">${esc(cfg.giftcard.instructions || '')}</textarea>
      <button class="btn btn-dark mt-3" data-save-gift>Save gift card settings</button>
    </div>

    <div class="card p-4" data-loan>
      <div class="flex items-center justify-between"><h2 class="display text-[13.5px] font-bold">3 · Loan funds</h2>
        <div class="flex items-center gap-2"><span class="text-[10px] font-bold ${cfg.loan.enabled ? 'text-green' : 'text-muted'}" data-enabled-state>${cfg.loan.enabled ? 'ON' : 'OFF'}</span>
        <button type="button" class="switch ${cfg.loan.enabled ? 'on' : ''}" data-loan-toggle><span></span></button></div>
      </div>
      <p class="mt-1 text-[11px] text-muted">Shown on the deposit page as its own payment method.</p>
      <label class="field-label mt-3">Short description</label>
      <input class="field" data-loan-note value="${esc(cfg.loan.note || '')}" placeholder="Fund your account with an approved loan" />
      <label class="field-label mt-2.5">Instructions for the user</label>
      <textarea class="field min-h-[100px]" data-loan-instructions placeholder="How loan funds are deposited">${esc(cfg.loan.instructions || '')}</textarea>
      <button class="btn btn-dark mt-3" data-save-loan>Save loan funds settings</button>
    </div>
  </div>`;

  $$('[data-coin]').forEach((row) => {
    const btn = $('[data-coin-toggle]', row);
    toggleSwitch(btn, (on) => {
      const hint = $('[data-coin-hint]', row);
      const hasAddress = !!$('[data-coin-address]', row).value.trim();
      hint.textContent = on && !hasAddress ? 'Add an address before this coin can be switched on.' : on ? 'Shown on the deposit page.' : 'Hidden from every user.';
    });
  });
  toggleSwitch($('[data-gift-toggle]'));
  toggleSwitch($('[data-loan-toggle]'));

  $('[data-save-crypto]').onclick = async (e) => {
    const btn = e.currentTarget;
    btn.disabled = true;
    try {
      const value = {};
      for (const row of $$('[data-coin]')) {
        const asset = row.dataset.coin;
        value[asset] = { enabled: $('[data-coin-toggle]', row).classList.contains('on'), address: $('[data-coin-address]', row).value.trim() };
      }
      const r = await api('/api/admin/payment-config', { method: 'POST', body: JSON.stringify({ section: 'crypto', value }) });
      toast(r.message || 'Saved.');
      ADMIN_TABS.payments(panel);
    } catch (err) { toast(err.message, 'err'); } finally { btn.disabled = false; }
  };

  $('[data-save-gift]').onclick = async (e) => {
    const btn = e.currentTarget;
    btn.disabled = true;
    try {
      const r = await api('/api/admin/payment-config', { method: 'POST', body: JSON.stringify({ section: 'giftcard', value: {
        enabled: $('[data-gift-toggle]').classList.contains('on'),
        note: $('[data-gift-note]').value, accepted: $('[data-gift-accepted]').value, instructions: $('[data-gift-instructions]').value,
      } }) });
      toast(r.message || 'Saved.');
      ADMIN_TABS.payments(panel);
    } catch (err) { toast(err.message, 'err'); } finally { btn.disabled = false; }
  };

  $('[data-save-loan]').onclick = async (e) => {
    const btn = e.currentTarget;
    btn.disabled = true;
    try {
      const r = await api('/api/admin/payment-config', { method: 'POST', body: JSON.stringify({ section: 'loan', value: {
        enabled: $('[data-loan-toggle]').classList.contains('on'),
        note: $('[data-loan-note]').value, instructions: $('[data-loan-instructions]').value,
      } }) });
      toast(r.message || 'Saved.');
      ADMIN_TABS.payments(panel);
    } catch (err) { toast(err.message, 'err'); } finally { btn.disabled = false; }
  };
};

/* --------------------------------------------------- tier limits admin */

ADMIN_TABS.limits = async (panel) => {
  const { limits } = await api('/api/admin/tier-limits');
  const tiers = [
    ['free', 'Free'], ['premium', 'Premium'], ['supreme', 'Supreme'], ['unlimited', 'VIP'],
  ];
  const rows = [
    ['deposit_once', 'Single deposit'], ['withdraw_once', 'Single withdrawal'], ['transfer_once', 'Single transfer'],
    ['deposit_daily', 'Daily deposit'], ['withdraw_daily', 'Daily withdrawal'], ['transfer_daily', 'Daily transfer'],
  ];
  panel.innerHTML = `<div class="space-y-3">
    <div class="card p-4">
      <h2 class="display text-[13.5px] font-bold">Account transaction limits</h2>
      <p class="mt-1 text-[11px] leading-relaxed text-muted">Type an amount in dollars for each limit. <b>Leave a field blank to make it unlimited.</b> These limits are enforced on deposits, withdrawals and transfers for every user on that tier, and the upgrade page shows them automatically.</p>
      <div class="mt-2 rounded-lg bg-[#eef4ff] px-3 py-2 text-[10.5px] text-[#1a6def]">Tip: "single" is per transaction, "daily" is the total allowed per day. Blank = no cap.</div>
    </div>
    <div class="grid gap-3 lg:grid-cols-2">
      ${tiers.map(([id, label]) => `<div class="card p-4" data-tier="${id}">
        <div class="flex items-center justify-between"><h2 class="display text-[13px] font-bold">${label}</h2><span class="${id === 'unlimited' ? 'badge-live' : 'badge-on'}">${id}</span></div>
        <div class="mt-2.5 space-y-1.5">
          ${rows.map(([k, lbl]) => `<div class="flex items-center justify-between gap-2">
            <label class="text-[11.5px] ${k.endsWith('_daily') ? 'text-muted' : ''}">${lbl}</label>
            <div class="flex items-center gap-1"><span class="text-[11px] text-muted">$</span>
            <input class="field w-[120px] text-right numeric" type="text" inputmode="decimal" data-limit="${k}" value="${Number(limits[id]?.[k]) || ''}" placeholder="Unlimited" /></div>
          </div>`).join('')}
          <div class="flex items-center justify-between gap-2 border-t border-line pt-1.5 mt-1.5">
            <label class="text-[11.5px]">Reinvestment slots</label>
            <span class="badge-on">${Number(limits[id]?.slots) || 0} · set by tier</span>
          </div>
        </div>
      </div>`).join('')}
    </div>
    <button class="btn btn-dark" data-save-limits>Save all tier limits</button>
  </div>`;

  $('[data-save-limits]').onclick = async (e) => {
    const btn = e.currentTarget;
    btn.disabled = true;
    try {
      const payload = {};
      for (const card of $$('[data-tier]')) {
        payload[card.dataset.tier] = {};
        for (const input of $$('[data-limit]', card)) payload[card.dataset.tier][input.dataset.limit] = input.value.trim();
      }
      const r = await api('/api/admin/tier-limits', { method: 'POST', body: JSON.stringify({ limits: payload }) });
      toast(r.message || 'Saved.');
      ADMIN_TABS.limits(panel);
    } catch (err) { toast(err.message, 'err'); } finally { btn.disabled = false; }
  };
};

/* --------------------------------------------------- home stats admin */

ADMIN_TABS.homestats = async (panel) => {
  const [{ stats }, live] = await Promise.all([api('/api/admin/home-stats'), api('/api/stats')]);
  const fields = [
    ['capital', 'Active capital', '$', 'active_capital', fmtUSD(live.active_capital || 0, 0)],
    ['investors', 'Registered investors', '', 'investors', fmtNum(live.investors, 0)],
    ['live', 'Live (active plans)', '', 'active_plans', fmtNum(live.active_plans, 0)],
    ['deposits', 'Deposits recorded', '$', 'deposits_usd', fmtUSD(live.deposits_usd || 0, 0)],
  ];
  panel.innerHTML = `<div class="space-y-3">
    <div class="card p-4">
      <h2 class="display text-[13.5px] font-bold">Home page stats</h2>
      <p class="mt-1 text-[11px] leading-relaxed text-muted">These are the four numbers in the strip on the home page. Type the value to display, or leave the field empty to use the live database figure.</p>
      <div class="mt-3 grid gap-3 sm:grid-cols-2">
        ${fields.map(([key, label, prefix, liveKey, liveVal]) => `<div>
          <label class="field-label">${label}</label>
          <div class="flex items-center gap-1">${prefix ? `<span class="text-[12px] text-muted">${prefix}</span>` : ''}
          <input class="field numeric" data-stat-field="${key}" value="${esc(stats[key] || '')}" placeholder="Auto — currently ${liveVal}" /></div>
          <p class="mt-1 text-[10px] text-muted">Live value: ${liveVal}${stats[key] !== '' && stats[key] !== undefined ? ' · overridden' : ''}</p>
        </div>`).join('')}
      </div>
      <div class="mt-3 flex flex-wrap gap-2">
        <button class="btn btn-dark" data-save-stats>Save home stats</button>
        <button class="btn btn-ghost" data-reset-stats>Use live values</button>
      </div>
    </div>
  </div>`;

  $('[data-save-stats]').onclick = async (e) => {
    const btn = e.currentTarget;
    btn.disabled = true;
    try {
      const payload = {};
      for (const input of $$('[data-stat-field]')) payload[input.dataset.statField] = input.value.trim();
      const r = await api('/api/admin/home-stats', { method: 'POST', body: JSON.stringify(payload) });
      toast(r.message || 'Saved.');
      ADMIN_TABS.homestats(panel);
    } catch (err) { toast(err.message, 'err'); } finally { btn.disabled = false; }
  };
  $('[data-reset-stats]').onclick = async (e) => {
    const btn = e.currentTarget;
    btn.disabled = true;
    try {
      await api('/api/admin/home-stats', { method: 'POST', body: JSON.stringify({ capital: '', investors: '', live: '', deposits: '' }) });
      toast('Home page stats now follow the live database.');
      ADMIN_TABS.homestats(panel);
    } catch (err) { toast(err.message, 'err'); } finally { btn.disabled = false; }
  };
};

/* ---------------------------------------------------------- trade book */

ADMIN_TABS.book = async (panel) => renderBook(panel, 'desk');
ADMIN_TABS.portal = async (panel) => renderPortal(panel);
ADMIN_TABS.capitalsources = async (panel) => renderCapitalSourcesCard(panel);
ADMIN_TABS.indexfee = async (panel) => renderIndexFeeCard(panel);
ADMIN_TABS.traderesults = async (panel) => renderTradeResultsCard(panel);

/* ------------------------------------------------------- v5 view wiring */

Object.assign(VIEWS, EXTRA_VIEWS);
Object.assign(ADMIN_TABS, EXTRA_ADMIN_TABS);

/* Worker training — the operator's desk for Emran's do's-and-don'ts and the AI
   engine settings. This MUST be assigned after the EXTRA_ADMIN_TABS merge:
   extras.js also exports a `worker` tab, and the merge used to overwrite this
   registration, so the console kept rendering the older worker-rules panel
   (which has its own instruction editor) instead of this one. The older panel
   keeps its own tab as "Worker rules" so nothing is lost. */
ADMIN_TABS.worker = async (panel) => renderTrainEmran(panel);
ADMIN_TABS.rules = EXTRA_ADMIN_TABS.worker;

/* ------------------------------------------------------------------ boot */

document.addEventListener('DOMContentLoaded', async () => {
  const name = document.body.dataset.view || 'dashboard';
  const fn = VIEWS[name];
  if (!fn) return gate('Unknown page.');
  /* An edge 503 (D1 quota, a cold Worker) used to paint a red “Could not load
     this page” card on the overview — and a stale PWA kept showing it long
     after the API recovered. Retry briefly, and on the dashboard degrade to a
     quiet reconnect strip that keeps the Fund account path visible. */
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      await fn();
      return;
    } catch (err) {
      console.error(err);
      const msg = String((err && err.message) || err || '');
      const retryable = /\b50[234]\b|fetch|network|load failed|request failed|timeout/i.test(msg);
      if (retryable && attempt < 2) {
        $('#view').innerHTML = '<div class="mx-auto max-w-md space-y-3"><div class="h-24 skeleton"></div><div class="h-40 skeleton"></div></div>';
        await new Promise((r) => setTimeout(r, 700 * (attempt + 1)));
        continue;
      }
      if (name === 'dashboard') {
        view(`<div class="mx-auto max-w-[900px] space-y-3">
          <div class="card p-4" id="ap-fund-card">
            <div class="flex flex-wrap items-center justify-between gap-3">
              <div class="min-w-0 flex-1">
                <h2 class="display text-[13.5px] font-bold">Fund account</h2>
                <p class="mt-0.5 text-[11.5px] leading-relaxed text-muted">Buy and send crypto to the AssetPulse admin address to fund your account.</p>
              </div>
              <a class="btn btn-dark btn-sm shrink-0" href="/deposit">Fund account</a>
            </div>
          </div>
          <div class="card p-3 text-[11.5px] text-muted">Reconnecting to your account… <button class="btn btn-ghost btn-sm ml-2" type="button" data-ap-retry>Retry now</button></div>
        </div>`);
        const btn = document.querySelector('[data-ap-retry]');
        if (btn) btn.onclick = () => location.reload();
        return;
      }
      view(`<div class="mx-auto max-w-md"><div class="card p-4"><div class="text-[13px] font-semibold text-red-600">Could not load this page</div><p class="mt-1 text-[12px] text-muted">${esc(msg)}</p><a class="btn btn-ghost btn-sm mt-3 inline-block" href="/dashboard">Back to dashboard</a></div></div>`);
      return;
    }
  }
});

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  window.__deferredPrompt = e;
  document.querySelectorAll('[data-install]').forEach((b) => (b.hidden = false));
});

/* ------------------------------------------- guided walkthroughs (admin) */

/* Admin-only builder for the support worker's screenshot walkthroughs. A saved
   flow lands in D1 (`support_flows`) and the worker picks it up on the next
   message — no deploy, no code change. Built-in flows can be edited too; Reset
   puts the shipped version back. */
const GUIDE_PAGE_OPTIONS = ['/dashboard', '/deposit', '/withdraw', '/transfer', '/invest', '/active-plans', '/settings', '/upgrade', '/reset', '/verified', '/history', '/stocks', '/card', '/referral'];
const GUIDE_BLANK_STEP = () => ({ page: '/dashboard', selector: '', label: '', say: '', fallback: { x: 0.2, y: 0.4, w: 0.6, h: 0.08 } });
const GUIDE_BLANK = () => ({ flow: '', title: '', intro: '', done: '', keywords: '', steps: [GUIDE_BLANK_STEP()] });

ADMIN_TABS.guides = async (panel) => {
  let flows = [];
  let draft = null;
  let editingKey = null;
  let busy = false;

  const load = async () => {
    const r = await api('/api/admin/guides');
    flows = r.flows || [];
  };

  const stepRow = (st, i, total) => `
    <div class="rounded-xl border border-line bg-white p-3" data-step="${i}">
      <div class="flex items-center justify-between gap-2">
        <b class="text-[11.5px]">Step ${i + 1}</b>
        <div class="flex gap-1">
          <button type="button" class="btn btn-ghost btn-sm" data-up="${i}" ${i === 0 ? 'disabled' : ''}>↑</button>
          <button type="button" class="btn btn-ghost btn-sm" data-down="${i}" ${i === total - 1 ? 'disabled' : ''}>↓</button>
          <button type="button" class="btn btn-ghost btn-sm text-red-600" data-del="${i}">Remove</button>
        </div>
      </div>
      <div class="mt-2 grid gap-2 sm:grid-cols-2">
        <div>
          <label class="field-label">Screen (page)</label>
          <input class="field text-[11.5px]" list="guide-pages" data-f="page" value="${esc(st.page || '')}" placeholder="/deposit" />
        </div>
        <div>
          <label class="field-label">Button label shown on the ring</label>
          <input class="field text-[11.5px]" data-f="label" value="${esc(st.label || '')}" placeholder="Deposit" />
        </div>
        <div class="sm:col-span-2">
          <label class="field-label">CSS selector of the control (optional)</label>
          <input class="field text-[11.5px] font-mono" data-f="selector" value="${esc(st.selector || '')}" placeholder='a[href="/deposit"]' />
          <p class="mt-1 text-[10px] text-muted">When this exists on the screen the investor is on, the ring lands exactly on it. Leave blank to use the approximate ring position below.</p>
        </div>
        <div class="sm:col-span-2">
          <label class="field-label">Instruction the worker says</label>
          <textarea class="field text-[11.5px]" rows="2" data-f="say" placeholder="Open your Dashboard and tap the Deposit tile.">${esc(st.say || '')}</textarea>
        </div>
      </div>
      <details class="mt-2">
        <summary class="cursor-pointer text-[10.5px] text-muted">Approximate ring position (used when the control cannot be measured)</summary>
        <div class="mt-2 grid grid-cols-4 gap-1.5">
          ${['x', 'y', 'w', 'h'].map((k) => `<div><label class="field-label">${k.toUpperCase()}</label>
            <input class="field text-[11px] numeric" data-fb="${k}" type="number" step="0.01" min="0" max="1" value="${Number(st.fallback && st.fallback[k]) || 0}" /></div>`).join('')}
        </div>
      </details>
    </div>`;

  const editorHtml = () => `
    <datalist id="guide-pages">${GUIDE_PAGE_OPTIONS.map((p) => `<option value="${p}"></option>`).join('')}</datalist>
    <div class="card p-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 class="display text-[13.5px] font-bold">${editingKey ? 'Edit walkthrough' : 'New walkthrough'}</h2>
          <p class="text-[10.5px] text-muted">${editingKey ? `Key: <code>${esc(editingKey)}</code>` : 'The key is how the worker recognises the request (letters, numbers, - and _).'}</p>
        </div>
        <button class="btn btn-ghost btn-sm" data-cancel>← All walkthroughs</button>
      </div>

      <div class="mt-3 grid gap-2 sm:grid-cols-2">
        <div><label class="field-label">Key</label>
          <input class="field text-[11.5px] font-mono" data-g="flow" value="${esc(draft.flow)}" ${editingKey ? 'disabled' : ''} placeholder="deposit" /></div>
        <div><label class="field-label">Title</label>
          <input class="field text-[11.5px]" data-g="title" value="${esc(draft.title)}" placeholder="Deposit" /></div>
        <div class="sm:col-span-2"><label class="field-label">Opening line</label>
          <input class="field text-[11.5px]" data-g="intro" value="${esc(draft.intro)}" placeholder="I will walk you through a deposit, one screen at a time…" /></div>
        <div class="sm:col-span-2"><label class="field-label">Closing line (after the last step)</label>
          <input class="field text-[11.5px]" data-g="done" value="${esc(draft.done)}" placeholder="That is the whole deposit…" /></div>
        <div class="sm:col-span-2"><label class="field-label">Extra trigger words (comma separated, optional)</label>
          <input class="field text-[11.5px]" data-g="keywords" value="${esc(draft.keywords || '')}" placeholder="fund wallet, top up" /></div>
      </div>

      <div class="mt-3 space-y-2">${draft.steps.map((st, i) => stepRow(st, i, draft.steps.length)).join('')}</div>
      <div class="mt-2 flex flex-wrap gap-2">
        <button class="btn btn-ghost btn-sm" data-add-step>+ Add step</button>
        <button class="btn btn-dark btn-sm" data-save ${busy ? 'disabled' : ''}>Save walkthrough</button>
        <span class="text-[10.5px] text-muted self-center">${draft.steps.length} step${draft.steps.length === 1 ? '' : 's'} · saved walkthroughs go live immediately</span>
      </div>
    </div>`;

  const listHtml = () => `
    <div class="space-y-3">
      <div class="card p-4">
        <div class="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 class="display text-[13.5px] font-bold">Guided walkthroughs</h2>
            <p class="mt-1 text-[11px] leading-relaxed text-muted">The support worker walks an investor through one of these flows and rings each button on the screenshots they send. Edit any flow, or add a new one, and it is live on the next message — no deploy.</p>
          </div>
          <button class="btn btn-dark btn-sm" data-new>+ New walkthrough</button>
        </div>
      </div>
      <div class="space-y-2">
        ${flows.map((f) => `<div class="card p-3">
          <div class="flex flex-wrap items-start justify-between gap-2">
            <div class="min-w-0">
              <div class="flex flex-wrap items-center gap-2">
                <b class="text-[12.5px]">${esc(f.title || f.flow)}</b>
                <span class="badge-on">${esc(f.flow)}</span>
                ${f.custom ? '<span class="badge-live">custom</span>' : '<span class="badge-warn">built-in</span>'}
                <span class="text-[10px] text-muted">${(f.steps || []).length} step${(f.steps || []).length === 1 ? '' : 's'}</span>
              </div>
              <div class="mt-1 text-[10.5px] text-muted">${esc((f.intro || '').slice(0, 150))}</div>
              ${f.updated_at ? `<div class="text-[9.5px] text-muted">edited ${dateShort(f.updated_at)}${f.updated_by ? ' by ' + esc(f.updated_by) : ''}</div>` : ''}
            </div>
            <div class="flex gap-1">
              <button class="btn btn-ghost btn-sm" data-edit="${esc(f.flow)}">Edit</button>
              ${f.custom ? `<button class="btn btn-ghost btn-sm text-red-600" data-reset="${esc(f.flow)}">Reset</button>` : ''}
            </div>
          </div>
          <div class="mt-2 flex flex-wrap gap-1">
            ${(f.steps || []).map((st, i) => `<span class="rounded-full bg-page px-2 py-0.5 text-[9.5px] text-muted">${i + 1}. ${esc(st.label || st.page)}</span>`).join('')}
          </div>
        </div>`).join('') || '<div class="card p-4 text-[12px] text-muted">No walkthroughs yet.</div>'}
      </div>
    </div>`;

  const bindEditor = () => {
    const g = (k) => panel.querySelector(`[data-g="${k}"]`);
    ['flow', 'title', 'intro', 'done', 'keywords'].forEach((k) => {
      const el = g(k);
      if (el) el.oninput = () => { draft[k] = el.value; };
    });
    panel.querySelectorAll('[data-step]').forEach((box) => {
      const i = +box.dataset.step;
      box.querySelectorAll('[data-f]').forEach((el) => {
        el.oninput = () => { draft.steps[i][el.dataset.f] = el.value; };
      });
      box.querySelectorAll('[data-fb]').forEach((el) => {
        el.oninput = () => { draft.steps[i].fallback = draft.steps[i].fallback || {}; draft.steps[i].fallback[el.dataset.fb] = +el.value; };
      });
      const up = box.querySelector('[data-up]');
      const down = box.querySelector('[data-down]');
      const del = box.querySelector('[data-del]');
      if (up) up.onclick = () => { const [x] = draft.steps.splice(i, 1); draft.steps.splice(i - 1, 0, x); paintEditor(); };
      if (down) down.onclick = () => { const [x] = draft.steps.splice(i, 1); draft.steps.splice(i + 1, 0, x); paintEditor(); };
      if (del) del.onclick = () => { if (draft.steps.length > 1) { draft.steps.splice(i, 1); paintEditor(); } };
    });
    panel.querySelector('[data-add-step]').onclick = () => { draft.steps.push(GUIDE_BLANK_STEP()); paintEditor(); };
    panel.querySelector('[data-cancel]').onclick = () => { draft = null; editingKey = null; paintList(); };
    panel.querySelector('[data-save]').onclick = async (e) => {
      if (busy) return;
      busy = true; e.currentTarget.disabled = true;
      try {
        const r = await api('/api/admin/guides/save', { method: 'POST', body: JSON.stringify(draft) });
        toast(r.message || 'Walkthrough saved.');
        await load();
        draft = null; editingKey = null;
        paintList();
      } catch (err) { toast(err.message, 'err'); e.currentTarget.disabled = false; }
      finally { busy = false; }
    };
  };

  const paintEditor = () => {
    panel.innerHTML = editorHtml();
    bindEditor();
  };

  const paintList = () => {
    panel.innerHTML = listHtml();
    panel.querySelector('[data-new]').onclick = () => { draft = GUIDE_BLANK(); editingKey = null; paintEditor(); };
    panel.querySelectorAll('[data-edit]').forEach((b) => (b.onclick = () => {
      const f = flows.find((x) => x.flow === b.dataset.edit);
      if (!f) return;
      editingKey = f.flow;
      draft = {
        flow: f.flow, title: f.title || '', intro: f.intro || '', done: f.done || '', keywords: f.keywords || '',
        steps: (f.steps && f.steps.length ? f.steps : [GUIDE_BLANK_STEP()]).map((st) => ({
          page: st.page || '/dashboard',
          selector: st.selector || '',
          label: st.label || '',
          say: st.say || '',
          fallback: st.fallback || { x: 0.2, y: 0.4, w: 0.6, h: 0.08 },
        })),
      };
      paintEditor();
    }));
    panel.querySelectorAll('[data-reset]').forEach((b) => (b.onclick = async () => {
      if (!confirm(`Reset “${b.dataset.reset}” to the built-in walkthrough?`)) return;
      try {
        const r = await api('/api/admin/guides/reset', { method: 'POST', body: JSON.stringify({ flow: b.dataset.reset }) });
        toast(r.message || 'Reset.');
        await load();
        paintList();
      } catch (err) { toast(err.message, 'err'); }
    }));
  };

  try {
    await load();
    paintList();
  } catch (err) {
    panel.innerHTML = `<div class="card p-4 text-[12px] text-red-600">${esc(err.message)}</div>`;
  }
};

/* ---------------------------------------- support knowledge (admin, trained) */

/* The support worker only states what is in here. It is seeded from the app's
   FAQ plus the operator's own entries, so answers stay true to the product.
   Editing an answer here changes what the worker tells investors immediately. */
/* ============================================================== BRAIN BOX
   Admin → Brain Box: the four layers of Emran's brain in one screen. Live
   conversations, the answers that failed, "Train Emran" (Q + correct A), the
   strict-mode switch, the ticket queue and this week's report. */
ADMIN_TABS.brain = async (panel) => {
  let data = await api('/api/admin/brain');
  let weekly = {};
  try { weekly = data.stats && data.stats.weekly ? JSON.parse(data.stats.weekly) : {}; } catch (_) { weekly = {}; }

  const stat = (label, value, tone) => `<div class="rounded-xl border border-line bg-white p-3">
    <div class="text-[10px] uppercase tracking-wide text-muted">${esc(label)}</div>
    <div class="display text-[19px] font-bold ${tone || 'text-ink'}">${esc(String(value))}</div></div>`;

  const paint = () => {
    if (!panel || !document.body.contains(panel)) return;
    const s = data.stats || {};
    panel.innerHTML = `
    <div class="card p-4">
      <div class="flex flex-wrap items-start justify-between gap-2">
        <div><h2 class="display text-[13.5px] font-bold">Emran Brain Box</h2>
          <p class="mt-1 text-[11px] text-muted">Understanding · Reasoning · Memory · Learning — the same brain answers the web chat and the Telegram bot. The design is untouched.</p></div>
        <button class="btn btn-ghost btn-sm" data-brain-refresh>Refresh</button>
      </div>
      <div class="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        ${stat('Chats', s.chats || 0)}
        ${stat('Solved', (s.solvedPct || 0) + '%', 'text-green')}
        ${stat('Failed', (s.failedPct || 0) + '%', 'text-amber-600')}
        ${stat('Taught answers', s.learned || 0)}
        ${stat('Answers sent', s.answers || 0)}
        ${stat('Open failed', s.openFailed || 0)}
        ${stat('Open tickets', s.tickets || 0)}
        ${stat('Strict mode', s.strict ? 'ON' : 'OFF', s.strict ? 'text-green' : 'text-muted')}
      </div>
      <div class="mt-3 grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
        <div><label class="field-label">Strict Mode — never guess, always escalate</label>
          <select class="field" data-brain-strict>
            <option value="0" ${s.strict ? '' : 'selected'}>Off — ask a clarifying question</option>
            <option value="1" ${s.strict ? 'selected' : ''}>On — open a ticket when unsure</option>
          </select></div>
        <div><label class="field-label">Ticket inbox</label>
          <input class="field" data-brain-inbox value="${esc(s.inbox || 'assetpulse-zite@hotmail.com')}" /></div>
        <div class="flex items-end"><button class="btn btn-dark btn-sm" data-brain-settings>Save</button></div>
      </div>
    </div>

    <div class="card mt-3 p-4">
      <h3 class="display text-[13px] font-bold">Train Emran</h3>
      <p class="mt-1 text-[11px] text-muted">Type the question exactly as an investor would, and the answer Emran must give. It is used on the very next message — and saved as a trained rule so the guided worker uses the same wording.</p>
      <div class="mt-2"><label class="field-label">Question</label><input class="field" data-train-q placeholder="e.g. my money no show after bank transfer" /></div>
      <div class="mt-2"><label class="field-label">Correct answer</label><textarea class="field" rows="4" data-train-a placeholder="Write the answer in your own words…"></textarea></div>
      <div class="mt-2 grid gap-2 sm:grid-cols-[1fr_auto]">
        <div><label class="field-label">Topic (optional)</label><input class="field" data-train-topic placeholder="deposit, withdrawal, plans…" /></div>
        <div class="flex items-end"><button class="btn btn-blue btn-sm" data-train-save>Teach Emran</button></div>
      </div>
    </div>

    <div class="card mt-3 p-4">
      <div class="flex items-center justify-between"><h3 class="display text-[13px] font-bold">Failed answers — fix &amp; teach</h3>
        <span class="badge-warn">${(data.failed || []).filter((f) => f.status === 'open').length} open</span></div>
      <div class="mt-2 space-y-2" data-failed>
        ${(data.failed || []).length ? (data.failed || []).map((f) => `
          <div class="rounded-lg border border-line p-2.5">
            <div class="text-[11.5px] font-semibold">${esc(f.question || 'Message')}</div>
            <div class="mt-0.5 text-[10.5px] text-muted">${esc(String(f.answer || '').slice(0, 220))}</div>
            <div class="mt-1 flex flex-wrap items-center gap-2 text-[10px] text-muted">
              <span>@${esc(f.username || 'user')}</span><span>${esc(f.created_at)}</span>
              <span class="${f.status === 'open' ? 'text-amber-600' : 'text-green'}">${esc(f.status)}</span></div>
            ${f.status === 'open' ? `<div class="mt-2"><textarea class="field text-[11px]" rows="2" data-fix-a="${f.id}" placeholder="The correct answer Emran should have given…"></textarea>
              <div class="mt-1 flex gap-2"><button class="btn btn-blue btn-sm" data-fix="${f.id}">Teach &amp; fix</button>
              <button class="btn btn-ghost btn-sm" data-dismiss-failed="${f.id}">Dismiss</button></div></div>` : ''}
          </div>`).join('') : '<p class="text-[11px] text-muted">No failed answers. 👍</p>'}
      </div>
    </div>

    <div class="card mt-3 p-4">
      <h3 class="display text-[13px] font-bold">What Emran has learned</h3>
      <div class="mt-2 space-y-1.5">
        ${(data.learnings || []).length ? (data.learnings || []).map((l) => `
          <div class="flex items-start justify-between gap-2 rounded-lg border border-line p-2">
            <div class="min-w-0"><div class="text-[11.5px] font-semibold">${esc(l.question)}</div>
              <div class="text-[10.5px] text-muted">${esc(String(l.answer || '').slice(0, 200))}</div>
              <div class="text-[9.5px] text-muted">${esc(l.source || 'admin')} · used ${l.hits || 0}× · ${esc(l.updated_at)}</div></div>
            <button class="btn btn-ghost btn-sm shrink-0" data-del-learn="${l.id}">Delete</button>
          </div>`).join('') : '<p class="text-[11px] text-muted">Nothing taught yet.</p>'}
      </div>
    </div>

    <div class="card mt-3 p-4">
      <h3 class="display text-[13px] font-bold">Tickets</h3>
      <div class="mt-2 space-y-1.5">
        ${(data.tickets || []).length ? (data.tickets || []).map((t) => `
          <div class="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line p-2 text-[11px]">
            <div class="min-w-0"><b>${esc(t.subject || 'Support ticket')}</b>
              <div class="text-[10px] text-muted">${esc(t.email || '')} · ${esc(t.reason || '')} · ${esc(t.created_at)} · ${t.emailed ? 'emailed' : 'not emailed'}</div></div>
            <div class="flex items-center gap-1.5"><span class="${t.status === 'open' ? 'badge-warn' : 'badge-live'}">${esc(t.status)}</span>
              <button class="btn btn-ghost btn-sm" data-ticket-status="${t.id}" data-next="${t.status === 'open' ? 'resolved' : 'open'}">${t.status === 'open' ? 'Resolve' : 'Reopen'}</button></div>
          </div>`).join('') : '<p class="text-[11px] text-muted">No tickets yet.</p>'}
      </div>
    </div>

    <div class="card mt-3 p-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h3 class="display text-[13px] font-bold">Live chats</h3>
        <button class="btn btn-ghost btn-sm" data-brain-report>Generate weekly report</button>
      </div>
      <div class="mt-2 space-y-1.5">
        ${(data.live || []).length ? (data.live || []).map((c) => `
          <div class="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line p-2 text-[11px]">
            <div class="min-w-0"><b>@${esc(c.username || c.email || 'user')}</b> <span class="text-muted">· ${esc(c.case_id || '')} · ${c.messages} msg</span>
              <div class="truncate text-[10px] text-muted">${esc(String(c.last_message || '').slice(0, 100))}</div></div>
            <div class="flex gap-1.5"><button class="btn btn-blue btn-sm" data-takeover="${c.id}">Take over</button>
              <a class="btn btn-ghost btn-sm" href="/admin?case=${encodeURIComponent(c.case_id || '')}" data-open-case="${c.id}">Open</a></div>
          </div>`).join('') : '<p class="text-[11px] text-muted">No open conversations.</p>'}
      </div>
    </div>

    <div class="card mt-3 p-4">
      <h3 class="display text-[13px] font-bold">Weekly brain report</h3>
      ${weekly && weekly.weekEnding ? `
        <p class="mt-1 text-[11px] text-muted">Week ending ${esc(weekly.weekEnding)} · ${esc(String(weekly.chats || 0))} chats · ${(weekly.topFailed || []).length} failed question types · ${(weekly.learned || []).length} learned</p>
        ${(weekly.topFailed || []).length ? `<div class="mt-2"><div class="text-[10px] uppercase tracking-wide text-muted">Top failed questions</div>
          <ol class="mt-1 list-decimal pl-5 text-[11px]">${(weekly.topFailed || []).map((f) => `<li>${esc(f.question)} <span class="text-muted">(${f.times}×)</span></li>`).join('')}</ol></div>` : ''}
        ${(weekly.learned || []).length ? `<div class="mt-2"><div class="text-[10px] uppercase tracking-wide text-muted">What Emran learned</div>
          <ul class="mt-1 list-disc pl-5 text-[11px]">${(weekly.learned || []).map((q) => `<li>${esc(q)}</li>`).join('')}</ul></div>` : ''}
      ` : '<p class="mt-1 text-[11px] text-muted">The report is generated automatically every Sunday. You can also generate it now.</p>'}
    </div>`;

    /* --- wiring --- */
    panel.querySelector('[data-brain-refresh]').onclick = () => ADMIN_TABS.brain(panel);
    panel.querySelector('[data-brain-settings]').onclick = async () => {
      try {
        await api('/api/admin/brain', { method: 'POST', body: JSON.stringify({
          action: 'settings',
          strict: panel.querySelector('[data-brain-strict]').value === '1',
          inbox: panel.querySelector('[data-brain-inbox]').value,
        }) });
        toast('Brain settings saved.');
        ADMIN_TABS.brain(panel);
      } catch (err) { toast(err.message, 'err'); }
    };
    panel.querySelector('[data-train-save]').onclick = async () => {
      const q = panel.querySelector('[data-train-q]').value.trim();
      const a = panel.querySelector('[data-train-a]').value.trim();
      if (!q || !a) return toast('Write both the question and the answer.', 'err');
      try {
        const r = await api('/api/admin/brain', { method: 'POST', body: JSON.stringify({
          action: 'train', question: q, answer: a, topic: panel.querySelector('[data-train-topic]').value.trim(),
        }) });
        toast(r.message || 'Emran learned it.');
        ADMIN_TABS.brain(panel);
      } catch (err) { toast(err.message, 'err'); }
    };
    panel.querySelectorAll('[data-fix]').forEach((b) => (b.onclick = async () => {
      const id = b.dataset.fix;
      const row = (data.failed || []).find((f) => String(f.id) === String(id)) || {};
      const answer = (panel.querySelector(`[data-fix-a="${id}"]`) || {}).value || '';
      if (!answer.trim()) return toast('Write the correct answer first.', 'err');
      try {
        const r = await api('/api/admin/brain', { method: 'POST', body: JSON.stringify({
          action: 'fix', failedId: +id, question: row.question || '', answer, topic: row.topic || 'general',
        }) });
        toast(r.message || 'Emran learned the correction.');
        ADMIN_TABS.brain(panel);
      } catch (err) { toast(err.message, 'err'); }
    }));
    panel.querySelectorAll('[data-dismiss-failed]').forEach((b) => (b.onclick = async () => {
      try { await api('/api/admin/brain', { method: 'POST', body: JSON.stringify({ action: 'dismiss-failed', id: +b.dataset.dismissFailed }) }); ADMIN_TABS.brain(panel); }
      catch (err) { toast(err.message, 'err'); }
    }));
    panel.querySelectorAll('[data-del-learn]').forEach((b) => (b.onclick = async () => {
      if (!confirm('Delete this learned answer?')) return;
      try { await api('/api/admin/brain', { method: 'POST', body: JSON.stringify({ action: 'delete-learning', id: +b.dataset.delLearn }) }); ADMIN_TABS.brain(panel); }
      catch (err) { toast(err.message, 'err'); }
    }));
    panel.querySelectorAll('[data-ticket-status]').forEach((b) => (b.onclick = async () => {
      try {
        await api('/api/admin/brain', { method: 'POST', body: JSON.stringify({
          action: b.dataset.next === 'resolved' ? 'resolve-ticket' : 'reopen-ticket', id: +b.dataset.ticketStatus,
        }) });
        ADMIN_TABS.brain(panel);
      } catch (err) { toast(err.message, 'err'); }
    }));
    panel.querySelectorAll('[data-takeover]').forEach((b) => (b.onclick = async () => {
      try {
        await api('/api/admin/chat/takeover', { method: 'POST', body: JSON.stringify({ threadId: +b.dataset.takeover }) });
        toast('You have this conversation — Emran is silent on it now.');
        if (window.APSupport && window.APSupport.openThread) window.APSupport.openThread(+b.dataset.takeover);
      } catch (err) { toast(err.message, 'err'); }
    }));
    panel.querySelectorAll('[data-open-case]').forEach((a) => (a.onclick = (ev) => {
      if (window.APSupport && window.APSupport.openThread) { ev.preventDefault(); window.APSupport.openThread(+a.dataset.openCase); }
    }));
    panel.querySelector('[data-brain-report]').onclick = async () => {
      try { await api('/api/admin/brain', { method: 'POST', body: JSON.stringify({ action: 'report' }) }); toast('Weekly report generated.'); ADMIN_TABS.brain(panel); }
      catch (err) { toast(err.message, 'err'); }
    };
  };

  paint();
};

ADMIN_TABS.emran = async (panel) => {
  const [{ settings }, kb] = await Promise.all([api('/api/admin/settings'), api('/api/admin/knowledge')]);
  const get = (k) => settings.find((x) => x.key === k)?.value ?? '';
  let entries = kb.entries || [];
  let editing = null;

  const paint = () => {
    panel.innerHTML = `<div class="card p-4">
      <h2 class="display text-[13.5px] font-bold">Emran — support assistant</h2>
      <p class="mt-1 text-[11px] text-muted">Changes apply immediately to every new support conversation, with no deploy.</p>
      <div class="mt-3 grid gap-3 sm:grid-cols-[2fr_1fr]">
        <div><label class="field-label">Welcome message</label>
          <textarea class="field text-[11.5px]" rows="3" data-emran-welcome placeholder="Welcome to Assetpulse, {address}. My name is Emran...">${esc(get('emran_welcome') || 'Welcome to Assetpulse, {address}. My name is Emran, and I am a support assistant AI on Assetpulse. How may I assist you today?')}</textarea>
          <p class="mt-1 text-[10px] text-muted">Use <b>{address}</b> for “Mr/Mrs Firstname” (or “investor” for a visitor).</p></div>
        <div><label class="field-label">Idle follow-up (minutes)</label>
          <input class="field" type="number" min="1" max="60" data-emran-idle value="${esc(get('emran_idle_minutes') || '4')}" />
          <p class="mt-1 text-[10px] text-muted">How long Emran waits before asking “are you still there?”.</p></div>
      </div>
      <button class="btn btn-dark btn-sm mt-3" data-emran-save>Save assistant settings</button>
    </div>

    <div class="card mt-3 p-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div><h2 class="display text-[13.5px] font-bold">Knowledge base</h2>
          <p class="text-[10.5px] text-muted">${entries.length} entries · Emran answers from these before falling back to live support.</p></div>
        <div class="flex gap-1"><button class="btn btn-dark btn-sm" data-k-new>New entry</button>
        <button class="btn btn-ghost btn-sm" data-k-full>Open full knowledge tab</button></div>
      </div>
      ${editing ? `<div class="mt-3 rounded-xl border border-line p-3">
        <div class="grid gap-2 sm:grid-cols-2">
          <div><label class="field-label">Topic</label><input class="field text-[11.5px]" data-f="topic" value="${esc(editing.topic || 'General')}" /></div>
          <div><label class="field-label">Question</label><input class="field text-[11.5px]" data-f="question" value="${esc(editing.question || '')}" /></div>
          <div class="sm:col-span-2"><label class="field-label">Answer</label><textarea class="field text-[11.5px]" rows="4" data-f="answer">${esc(editing.answer || '')}</textarea></div>
          <div class="sm:col-span-2"><label class="field-label">Match words</label><input class="field text-[11.5px]" data-f="keywords" value="${esc(editing.keywords || '')}" /></div>
        </div>
        <div class="mt-2 flex gap-1"><button class="btn btn-dark btn-sm" data-k-save>Save entry</button>
        <button class="btn btn-ghost btn-sm" data-k-cancel>Cancel</button></div>
      </div>` : ''}
      <div class="mt-3 divide-y divide-line">
        ${entries.slice(0, 60).map((e) => `<div class="flex items-start justify-between gap-2 py-2">
          <div class="min-w-0"><div class="text-[11.5px] font-semibold">${esc(e.question)}</div>
            <div class="text-[10px] text-muted">${esc(e.topic || 'General')}${e.source === 'admin' ? ' · edited by admin' : ''}</div></div>
          <div class="flex shrink-0 gap-1"><button class="btn btn-ghost btn-sm" data-k-edit="${e.id}">Edit</button>
          <button class="btn btn-ghost btn-sm text-red-600" data-k-del="${e.id}">Delete</button></div>
        </div>`).join('')}
      </div>
    </div>`;

    panel.querySelector('[data-emran-save]').onclick = async () => {
      try {
        await api('/api/admin/settings', { method: 'POST', body: JSON.stringify({ key: 'emran_welcome', value: panel.querySelector('[data-emran-welcome]').value }) });
        await api('/api/admin/settings', { method: 'POST', body: JSON.stringify({ key: 'emran_idle_minutes', value: panel.querySelector('[data-emran-idle]').value }) });
        toast('Emran settings saved.');
      } catch (err) { toast(err.message, 'err'); }
    };
    panel.querySelector('[data-k-new]').onclick = () => { editing = { topic: 'General', question: '', answer: '', keywords: '' }; paint(); };
    panel.querySelector('[data-k-full]').onclick = () => { const b = document.querySelector('[data-tab="knowledge"]'); if (b) b.click(); };
    panel.querySelectorAll('[data-k-edit]').forEach((b) => (b.onclick = () => {
      editing = entries.find((x) => String(x.id) === b.dataset.kEdit) || null;
      if (editing) editing = { ...editing };
      paint();
    }));
    panel.querySelectorAll('[data-k-del]').forEach((b) => (b.onclick = async () => {
      if (!confirm('Delete this knowledge entry?')) return;
      try { await api('/api/admin/knowledge/delete', { method: 'POST', body: JSON.stringify({ id: +b.dataset.kDel }) }); toast('Deleted.'); ADMIN_TABS.emran(panel); }
      catch (err) { toast(err.message, 'err'); }
    }));
    if (editing) {
      panel.querySelector('[data-k-cancel]').onclick = () => { editing = null; paint(); };
      panel.querySelector('[data-k-save]').onclick = async () => {
        const payload = { id: editing.id, topic: '', question: '', answer: '', keywords: '' };
        panel.querySelectorAll('[data-f]').forEach((el) => { payload[el.dataset.f] = el.value; });
        try { await api('/api/admin/knowledge/save', { method: 'POST', body: JSON.stringify(payload) }); toast('Saved.'); editing = null; ADMIN_TABS.emran(panel); }
        catch (err) { toast(err.message, 'err'); }
      };
    }
  };
  paint();
};

ADMIN_TABS.knowledge = async (panel) => {
  let entries = [];
  let editing = null;
  let query = '';

  const load = async () => {
    const r = await api('/api/admin/knowledge');
    entries = r.entries || [];
  };

  const formHtml = () => editing ? `
    <div class="card p-4 border-l-4 border-l-blue">
      <div class="flex items-center justify-between gap-2">
        <h2 class="display text-[13px] font-bold">${editing.id ? 'Edit answer' : 'New answer'}</h2>
        <button class="btn btn-ghost btn-sm" data-k-cancel>Cancel</button>
      </div>
      <div class="mt-2 grid gap-2 sm:grid-cols-2">
        <div><label class="field-label">Topic</label><input class="field text-[11.5px]" data-k="topic" value="${esc(editing.topic || 'General')}" placeholder="Deposits" /></div>
        <div><label class="field-label">Question</label><input class="field text-[11.5px]" data-k="question" value="${esc(editing.question || '')}" placeholder="How do I make a deposit?" /></div>
        <div class="sm:col-span-2"><label class="field-label">Answer the worker gives</label>
          <textarea class="field text-[11.5px]" rows="4" data-k="answer" placeholder="Answer in plain language, using the app's real screens and rules.">${esc(editing.answer || '')}</textarea></div>
        <div class="sm:col-span-2"><label class="field-label">Extra match words (comma separated)</label>
          <input class="field text-[11.5px]" data-k="keywords" value="${esc(editing.keywords || '')}" placeholder="fund, top up, payment slip" /></div>
      </div>
      <div class="mt-2 flex gap-2">
        <button class="btn btn-dark btn-sm" data-k-save>Save answer</button>
        ${editing.id ? '<button class="btn btn-ghost btn-sm text-red-600" data-k-del>Delete</button>' : ''}
      </div>
    </div>` : '';

  const paint = () => {
    const q = query.toLowerCase();
    const list = entries.filter((e) => !q || (e.question + ' ' + e.answer + ' ' + (e.topic || '')).toLowerCase().includes(q));
    panel.innerHTML = `<div class="space-y-3">
      <div class="card p-4">
        <div class="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 class="display text-[13.5px] font-bold">Support knowledge</h2>
            <p class="mt-1 text-[11px] leading-relaxed text-muted">The support worker answers only from these facts — seeded from the app's own FAQ, then kept current by you. ${entries.length} answers loaded.</p>
          </div>
          <div class="flex flex-wrap gap-2">
            <button class="btn btn-ghost btn-sm" data-k-sync>Refresh from app</button>
            <button class="btn btn-dark btn-sm" data-k-new>+ New answer</button>
          </div>
        </div>
        <input class="field mt-2 text-[11.5px]" data-k-search placeholder="Search questions and answers…" value="${esc(query)}" />
      </div>
      ${formHtml()}
      <div class="space-y-2">
        ${list.map((e) => `<div class="card p-3">
          <div class="flex flex-wrap items-start justify-between gap-2">
            <div class="min-w-0 flex-1">
              <div class="flex flex-wrap items-center gap-2">
                <span class="badge-on">${esc(e.topic || 'General')}</span>
                ${e.source === 'admin' ? '<span class="badge-live">your edit</span>' : '<span class="badge-warn">from app</span>'}
              </div>
              <div class="mt-1 text-[12px] font-semibold">${esc(e.question)}</div>
              <div class="mt-0.5 line-clamp-2 text-[10.5px] text-muted">${esc((e.answer || '').slice(0, 180))}${(e.answer || '').length > 180 ? '…' : ''}</div>
            </div>
            <button class="btn btn-ghost btn-sm" data-k-edit="${e.id}">Edit</button>
          </div>
        </div>`).join('') || '<div class="card p-4 text-[12px] text-muted">No answers match that search.</div>'}
      </div>
    </div>`;

    const search = panel.querySelector('[data-k-search]');
    if (search) {
      search.oninput = () => { query = search.value; const pos = search.selectionStart; paint(); const s2 = panel.querySelector('[data-k-search]'); if (s2) { s2.focus(); try { s2.setSelectionRange(pos, pos); } catch (_) {} } };
    }
    panel.querySelector('[data-k-new]').onclick = () => { editing = { topic: '', question: '', answer: '', keywords: '' }; paint(); };
    panel.querySelector('[data-k-sync]').onclick = async (e) => {
      e.currentTarget.disabled = true;
      try { const r = await api('/api/admin/knowledge/sync', { method: 'POST' }); toast(r.message || 'Knowledge refreshed.'); await load(); paint(); }
      catch (err) { toast(err.message, 'err'); } finally { e.currentTarget.disabled = false; }
    };
    panel.querySelectorAll('[data-k-edit]').forEach((b) => (b.onclick = () => {
      const e = entries.find((x) => String(x.id) === b.dataset.kEdit);
      if (e) { editing = { ...e }; paint(); }
    }));
    if (editing) {
      panel.querySelectorAll('[data-k]').forEach((el) => {
        el.oninput = () => { editing[el.dataset.k] = el.value; };
      });
      panel.querySelector('[data-k-cancel]').onclick = () => { editing = null; paint(); };
      panel.querySelector('[data-k-save]').onclick = async (e) => {
        e.currentTarget.disabled = true;
        try {
          const r = await api('/api/admin/knowledge/save', { method: 'POST', body: JSON.stringify(editing) });
          toast(r.message || 'Saved.');
          editing = null;
          await load(); paint();
        } catch (err) { toast(err.message, 'err'); e.currentTarget.disabled = false; }
      };
      const del = panel.querySelector('[data-k-del]');
      if (del) del.onclick = async () => {
        if (!confirm('Delete this answer? The worker will stop using it.')) return;
        try {
          await api('/api/admin/knowledge/delete', { method: 'POST', body: JSON.stringify({ id: editing.id }) });
          toast('Removed.');
          editing = null;
          await load(); paint();
        } catch (err) { toast(err.message, 'err'); }
      };
    }
  };

  try { await load(); paint(); }
  catch (err) { panel.innerHTML = `<div class="card p-4 text-[12px] text-red-600">${esc(err.message)}</div>`; }
};

/* ------------------------------------------------------- button links (CMS) */

/* One field per button in the app. Whatever an operator types here becomes the
   destination of that button — on public pages, inside the investor account and
   in the support panel — without touching code. The saved format is the
   “Button text = https://link” list the public config already publishes. */
ADMIN_TABS.buttonlinks = async (panel) => {
  panel.innerHTML = '<div class="h-40 skeleton"></div>';
  const d = await api('/api/admin/button-links');
  const registry = d.registry || [];
  const saved = new Map((d.links || []).map((l) => [String(l.label).toLowerCase(), l.url]));
  const known = new Set();
  registry.forEach((g) => (g.buttons || []).forEach((b) => known.add(b.toLowerCase())));
  const extras = (d.links || []).filter((l) => !known.has(String(l.label).toLowerCase()));

  panel.innerHTML = `<div class="card p-4">
    <h2 class="display text-[13.5px] font-bold">Button links</h2>
    <p class="mt-1 text-[11px] leading-relaxed text-muted">Paste a link next to any button and that button opens it — on the public site, in the investor account and in the support panel. Leave a field empty to keep the button doing what it normally does. Links must start with <b>https://</b>.</p>
    <div class="mt-3 rounded-xl bg-page p-3 text-[11px] leading-relaxed text-muted">
      <b class="text-ink">Coin reverse agent.</b> The link that the <b>Connect with a coin reverse agent</b> button uses when an admin approves an asset reversal payment.
      <div class="mt-2 flex flex-wrap items-center gap-2">
        <input class="field flex-1" data-agent-url value="${esc(d.agentUrl || '')}" placeholder="https://example.com/agent-chat (coin reverse agent chat)" />
        <button class="btn btn-dark btn-sm" data-save-agent>Save agent link</button>
      </div>
    </div>
    <div class="mt-4 space-y-3" data-groups>
      ${registry.map((g) => `<div class="rounded-xl border border-line p-3">
        <div class="text-[11.5px] font-bold">${esc(g.page)}</div>
        <div class="mt-2 grid gap-2">
          ${(g.buttons || []).map((b) => `<div class="grid items-center gap-1 sm:grid-cols-[180px_1fr]">
            <label class="text-[11.5px] font-medium">${esc(b)}</label>
            <input class="field" data-label="${esc(b)}" value="${esc(saved.get(b.toLowerCase()) || '')}" placeholder="https://…" />
          </div>`).join('')}
        </div>
      </div>`).join('')}
    </div>
    <div class="mt-4 rounded-xl border border-line p-3">
      <div class="text-[11.5px] font-bold">Any other button</div>
      <p class="mt-1 text-[11px] text-muted">One per line: <b>Button text = https://link</b>. Use this for a button that is not in the list above.</p>
      <textarea class="field mt-2 min-h-[90px]" data-extra>${esc(extras.map((l) => `${l.label} = ${l.url}`).join('\n'))}</textarea>
    </div>
    <div class="mt-3 flex flex-wrap items-center gap-2">
      <button class="btn btn-dark" data-save-all>Save all button links</button>
      <span class="text-[10.5px] text-muted">Saved links apply on the next page load.</span>
    </div>
  </div>`;

  panel.querySelector('[data-save-agent]').onclick = async (e) => {
    const url = panel.querySelector('[data-agent-url]').value.trim();
    if (url && !/^https?:\/\//i.test(url)) return toast('The agent link must start with https://', 'err');
    e.currentTarget.disabled = true;
    try {
      await api('/api/admin/settings', { method: 'POST', body: JSON.stringify({ key: 'reversal_agent_url', value: url }) });
      toast('Agent link saved.');
      await api('/api/admin/button-links', { method: 'POST', body: JSON.stringify({ links: collectLinks(panel) }) });
    } catch (err) { toast(err.message, 'err'); } finally { e.currentTarget.disabled = false; }
  };

  panel.querySelector('[data-save-all]').onclick = async (e) => {
    e.currentTarget.disabled = true;
    try {
      const r = await api('/api/admin/button-links', { method: 'POST', body: JSON.stringify({ links: collectLinks(panel) }) });
      toast(r.message || 'Saved.');
      await ADMIN_TABS.buttonlinks(panel);
    } catch (err) { toast(err.message, 'err'); e.currentTarget.disabled = false; }
  };
};

function collectLinks(panel) {
  const out = [];
  panel.querySelectorAll('[data-label]').forEach((el) => {
    const url = String(el.value || '').trim();
    if (!url) return;
    if (!/^https?:\/\//i.test(url)) { toast(`${el.dataset.label}: the link must start with https://`, 'err'); return; }
    out.push({ label: el.dataset.label, url });
  });
  const extra = String((panel.querySelector('[data-extra]') || {}).value || '').split(/\r?\n/);
  for (const line of extra) {
    const at = line.indexOf('=');
    if (at < 1) continue;
    const label = line.slice(0, at).trim();
    const url = line.slice(at + 1).trim();
    if (label && /^https?:\/\//i.test(url)) out.push({ label, url });
  }
  return out;
}

/* ------------------------------------------------------- telegram bot (admin) */

/* The channel desk: connection state, the daily automation hours, the
   maintenance window and a composer the operator can pick a post from —
   preview it, adjust it, then send it to https://t.me/assetpulseinvestment. */

const TG_KINDS = [
  ['pool', 'Investor pool result (a day)'],
  ['news', 'Live crypto news digest'],
  ['market', 'Market pulse (coin prices)'],
  ['maintenance', 'Maintenance notice'],
  ['auto', 'Automatic Assetpulse post (daily)'],
  ['announce', 'Announcement'],
  ['custom', 'Custom message'],
];

const TG_FIELDS = {
  pool: `<label class="field-label">Day (blank = the latest settled day)</label>
         <input class="field" type="date" data-p="day" />`,
  news: `<label class="field-label">How many stories</label>
         <input class="field" type="number" min="1" max="8" value="5" data-p="limit" />
         <label class="mt-2 flex items-center gap-2 text-[11.5px]"><input type="checkbox" data-p="refresh" /> Refresh the news wire first</label>`,
  market: `<label class="field-label">How many coins</label>
           <input class="field" type="number" min="3" max="10" value="6" data-p="limit" />`,
  maintenance: `<p class="text-[11px] text-muted">The notice uses the maintenance window saved below (start, end, impact, note). Edit them in the Maintenance card, then preview here.</p>`,
  auto: `<label class="field-label">Day (blank = today)</label>
          <input class="field" type="date" data-p="day" />`,
  announce: `<label class="field-label">Title</label>
             <input class="field" data-p="title" placeholder="New plans are live" />
             <label class="field-label mt-2">Message</label>
             <textarea class="field" rows="4" data-p="body" placeholder="Write the announcement investors will read."></textarea>
             <div class="grid gap-2 sm:grid-cols-2">
               <div><label class="field-label mt-2">Button label (optional)</label><input class="field" data-p="buttonLabel" placeholder="Open the app" /></div>
               <div><label class="field-label mt-2">Button link (optional)</label><input class="field" data-p="buttonUrl" placeholder="https://assetpulse-app.pages.dev" /></div>
             </div>`,
  custom: `<label class="field-label">Message (plain text — the app keeps your line breaks)</label>
           <textarea class="field" rows="7" data-p="text" placeholder="Anything you want to tell the channel."></textarea>`,
};

function tgReadParams(panel) {
  const box = panel.querySelector('[data-kparams]');
  const params = {};
  box.querySelectorAll('[data-p]').forEach((el) => {
    const key = el.dataset.p;
    if (el.type === 'checkbox') params[key] = el.checked;
    else if (el.value !== '') params[key] = el.value;
  });
  return params;
}

ADMIN_TABS.telegram = async (panel) => {
  const st = await api('/api/admin/telegram');
  const ac = await api('/api/admin/telegram/alert-chat').catch(() => ({ chat: '', recent_chats: [] }));
  const c = st.config || {};
  const ic = st.investor_count || { day: '', effective: 0, source: 'auto', label: '', standing: null, override: null, upcoming: [] };
  const on = (v) => (v ? 'on' : '');
  const hourSel = (name, value) => `<select class="field" data-cfg="${name}">${
    Array.from({ length: 24 }, (_, h) => `<option value="${h}" ${Number(value) === h ? 'selected' : ''}>${String(h).padStart(2, '0')}:00 UTC</option>`).join('')
  }</select>`;

  const statusCard = st.configured
    ? `<div class="card p-4">
        <div class="flex items-start justify-between gap-3">
          <div>
            <h2 class="display text-[13.5px] font-bold">Telegram bot</h2>
            <p class="mt-1 text-[11px] text-muted">Connected${st.bot ? ` as @${esc(st.bot.username || st.bot.name)}` : ''}${
              st.channel && st.channel.title ? ` → <b>${esc(st.channel.title)}</b>${st.channel.members != null ? ` · ${fmtNum(st.channel.members, 0)} subscribers` : ''}` : ''
            }</p>
            ${st.channel && st.channel.error ? `<p class="mt-1 text-[11px] text-red-600">${esc(st.channel.error)}</p>` : ''}
          </div>
          <span class="badge badge-live">live</span>
        </div>
        ${st.channel_url ? `<a class="btn btn-ghost btn-sm mt-3 inline-block" href="${esc(st.channel_url)}" target="_blank" rel="noopener">Open the channel</a>` : ''}
        <button class="btn btn-dark btn-sm mt-3 ml-1" data-tg-test>Send a test message</button>
        <button class="btn btn-ghost btn-sm mt-3 ml-1" data-tg-selftest>Run bot self-test</button>
        <div class="mt-2 hidden rounded-lg bg-page p-2.5 text-[10.5px] leading-relaxed" data-tg-selftest-out></div>
      </div>`
    : `<div class="card p-4">
        <h2 class="display text-[13.5px] font-bold">Telegram bot — not connected</h2>
        <p class="mt-1 text-[11px] text-muted">The bot token is not set on the Worker yet. Set it once with
        <code>wrangler secret put TELEGRAM_BOT_TOKEN --name app</code>, then reload this tab. The channel is
        <b>${esc(c.chat_id || '@assetpulseinvestment')}</b>.</p>
      </div>`;

  panel.innerHTML = `
    <div class="space-y-3">
      ${statusCard}

      <div class="card p-4">
        <h2 class="display text-[13.5px] font-bold">Admin control from Telegram</h2>
        <p class="mt-1 text-[11px] text-muted">Set the Telegram chat id that receives admin alerts and can control the app. Link your admin account's Telegram chat id (or use the alert chat). From that chat send <code>/help</code> to see every command: start/take over support chats, reply to users, resolve chats, freeze/ban/delete users, freeze withdrawals, send reminders, promo codes, terms checkboxes, approve/decline/edit payments and credit/debit balances.</p>
        <div class="mt-3 grid gap-2 sm:grid-cols-2">
          <div><label class="field-label">Admin Telegram chat id</label><input class="field" data-admin-chat value="${esc(ac.chat || '')}" placeholder="e.g. 6474909261" /></div>
          <div class="flex items-end gap-2"><button class="btn btn-dark btn-sm" data-admin-chat-save>Save admin chat</button><button class="btn btn-ghost btn-sm" data-admin-chat-test>Send test alert</button></div>
        </div>
        ${(ac.recent_chats || []).length ? `<div class="mt-2 text-[10.5px] text-muted">Recent Telegram chats: ${ac.recent_chats.map((x) => `<button type="button" class="btn btn-ghost btn-sm" data-pick-chat="${esc(String(x.chat_id))}">${esc(String(x.display || x.chat_id))}</button>`).join(' ')}</div>` : ''}
      </div>

      <div class="card p-4">
        <h2 class="display text-[13.5px] font-bold">Daily automation</h2>
        <p class="mt-1 text-[11px] text-muted">The cron runs every hour on the hour (UTC). Each post goes out at the hour below, once a day, and never twice — every send is logged.</p>

        <div class="mt-3 space-y-2">
          <div class="flex items-center justify-between gap-3 rounded-xl border border-line p-3">
            <div><div class="text-[12.5px] font-semibold">Investor pool result</div><div class="text-[10.5px] text-muted">The day's rate, pool and payout from the engine</div></div>
            <div class="flex items-center gap-2">
              ${hourSel('pool_hour', c.pool_hour)}
              <button class="switch ${on(c.pool_on)}" data-cfg-toggle="pool_on"><span></span></button>
            </div>
          </div>
          <div class="flex items-center justify-between gap-3 rounded-xl border border-line p-3">
            <div><div class="text-[12.5px] font-semibold">Live crypto news</div><div class="text-[10.5px] text-muted">Top stories from the newsroom wire</div></div>
            <div class="flex items-center gap-2">
              ${hourSel('news_hour', c.news_hour)}
              <button class="switch ${on(c.news_on)}" data-cfg-toggle="news_on"><span></span></button>
            </div>
          </div>
          <div class="flex items-center justify-between gap-3 rounded-xl border border-line p-3">
            <div><div class="text-[12.5px] font-semibold">Market pulse</div><div class="text-[10.5px] text-muted">Coin prices and 24h moves</div></div>
            <div class="flex items-center gap-2">
              ${hourSel('market_hour', c.market_hour)}
              <button class="switch ${on(c.market_on)}" data-cfg-toggle="market_on"><span></span></button>
            </div>
          </div>
          <div class="flex items-center justify-between gap-3 rounded-xl border border-line p-3">
            <div><div class="text-[12.5px] font-semibold">Daily Assetpulse post</div><div class="text-[10.5px] text-muted">Your queued announcement, or a post the app writes from live numbers</div></div>
            <div class="flex items-center gap-2">
              ${hourSel('auto_hour', c.auto_hour)}
              <button class="switch ${on(c.auto_on)}" data-cfg-toggle="auto_on"><span></span></button>
            </div>
          </div>
        </div>

        <div class="mt-4 grid gap-2 sm:grid-cols-2">
          <div><label class="field-label">Channel</label><input class="field" data-cfg="chat_id" value="${esc(c.chat_id)}" placeholder="@assetpulseinvestment" /></div>
          <div><label class="field-label">App link in posts</label><input class="field" data-cfg="site" value="${esc(c.site)}" /></div>
          <div><label class="field-label">Signature</label><input class="field" data-cfg="signature" value="${esc(c.signature)}" /></div>
          <div class="flex items-end gap-2">
            <label class="flex items-center gap-2 text-[11.5px]"><input type="checkbox" data-cfg="footer_on" ${c.footer_on ? 'checked' : ''} /> Add the app link + signature</label>
          </div>
        </div>
        <div class="mt-3 flex flex-wrap gap-2">
          <button class="btn btn-dark btn-sm" data-tg-save>Save automation</button>
          <span class="text-[10.5px] text-muted self-center">Server time: ${esc(st.server_time_utc)} UTC</span>
        </div>
      </div>

      <div class="card p-4">
        <h2 class="display text-[13.5px] font-bold">Maintenance announcements</h2>
        <p class="mt-1 text-[11px] text-muted">Set the window and the bot posts the notice 24 hours before it starts, "maintenance has started" at the start, and "maintenance completed" when the window ends. Sequence state: <b>${esc(c.maint_state || 'none')}</b>.</p>
        <div class="mt-3 grid gap-2 sm:grid-cols-2">
          <div><label class="field-label">Start (UTC)</label><input class="field" data-cfg="maint_start" value="${esc(c.maint_start)}" placeholder="2026-12-01 18:00" /></div>
          <div><label class="field-label">End (UTC)</label><input class="field" data-cfg="maint_end" value="${esc(c.maint_end)}" placeholder="2026-12-01 21:00" /></div>
        </div>
        <label class="field-label mt-2">Impact line</label>
        <input class="field" data-cfg="maint_impact" value="${esc(c.maint_impact)}" placeholder="Website, dashboard and app will be temporarily unavailable." />
        <label class="field-label mt-2">Extra note (optional)</label>
        <input class="field" data-cfg="maint_note" value="${esc(c.maint_note)}" placeholder="Urgent requests: assetpulse-zite@hotmail.com" />
        <div class="mt-3 flex flex-wrap gap-2">
          <button class="btn btn-dark btn-sm" data-tg-save-maint>Save window</button>
          <button class="btn btn-ghost btn-sm" data-tg-maint="notice">Post the notice now</button>
          <button class="btn btn-ghost btn-sm" data-tg-maint="start">Post "started"</button>
          <button class="btn btn-ghost btn-sm" data-tg-maint="done">Post "completed"</button>
        </div>
      </div>

      <div class="card p-4">
        <div class="flex items-start justify-between gap-3">
          <div>
            <h2 class="display text-[13.5px] font-bold">Today's post</h2>
            <p class="mt-1 text-[11px] text-muted">At <b>${String(c.auto_hour ?? 11).padStart(2, '0')}:00 UTC</b> the bot sends this announcement if you write one, and otherwise publishes a post about Assetpulse built from the day's live numbers. One post a day, either way.</p>
          </div>
          <span class="badge ${c.notice_queued_today ? 'badge-ok' : 'badge-warn'}">${c.notice_queued_today ? 'queued' : 'auto'}</span>
        </div>
        <label class="field-label mt-3">Title</label>
        <input class="field" data-notice="title" value="${esc(c.notice_title || '')}" placeholder="e.g. New payout cycle is live" />
        <label class="field-label mt-2">Message</label>
        <textarea class="field" rows="4" data-notice="body" placeholder="Leave this empty and the app writes the post itself.">${esc(c.notice_body || '')}</textarea>
        <div class="mt-2 grid gap-2 sm:grid-cols-2">
          <div><label class="field-label">Button label (optional)</label><input class="field" data-notice="buttonLabel" value="${esc(c.notice_button_label || '')}" placeholder="Open the app" /></div>
          <div><label class="field-label">Button link (optional)</label><input class="field" data-notice="buttonUrl" value="${esc(c.notice_button_url || '')}" placeholder="https://assetpulse-app.pages.dev" /></div>
        </div>
        <div class="mt-3 flex flex-wrap gap-2">
          <button class="btn btn-dark btn-sm" data-notice-save>Queue as today's announcement</button>
          <button class="btn btn-ghost btn-sm" data-notice-clear>Clear (let the app write it)</button>
        </div>
        <p class="mt-2 text-[10.5px] text-muted">Queueing for today only — tomorrow the slot goes back to an automatic Assetpulse post unless you queue another.</p>
      </div>

      <div class="card p-4">
        <div class="flex items-start justify-between gap-3">
          <div>
            <h2 class="display text-[13.5px] font-bold">Investor count in the daily post</h2>
            <p class="mt-1 text-[11px] text-muted">The “N investors building with us” figure in the pool post and the daily Assetpulse post. Set a number for one day, or a standing number. Leave it blank and the bot generates a slightly higher figure every day on its own.</p>
          </div>
          <span class="badge ${ic.source === 'auto' ? 'badge-ok' : 'badge-warn'}">${ic.source === 'auto' ? 'automatic' : ic.source === 'fallback' ? 'fallback' : 'admin-set'}</span>
        </div>
        <div class="mt-3 rounded-xl border border-line bg-page p-3">
          <div class="text-[12.5px] font-semibold">Today (${esc(ic.day)}) shows ${fmtNum(ic.effective, 0)} investors</div>
          <div class="text-[10.5px] text-muted">${esc(ic.label || '')}${ic.standing ? ` · standing value ${fmtNum(ic.standing, 0)}` : ''}${ic.override ? ` · today's override ${fmtNum(ic.override.value, 0)} (${esc(ic.override.updated_by || 'admin')}, ${esc(ic.override.updated_at || '')})` : ''}</div>
          ${ic.upcoming && ic.upcoming.length ? `<div class="text-[10.5px] text-muted">Scheduled: ${ic.upcoming.map((u) => `${esc(u.day)} → ${fmtNum(u.value, 0)}`).join(' · ')}</div>` : ''}
        </div>
        <div class="mt-3 grid gap-2 sm:grid-cols-2">
          <div><label class="field-label">Investor count</label><input class="field" type="number" min="1" step="1" data-inv="value" value="${ic.override ? esc(ic.override.value) : ic.standing ? esc(ic.standing) : ''}" placeholder="Leave blank for automatic" /></div>
          <div><label class="field-label">Apply to date (UTC, optional)</label><input class="field" type="date" data-inv="day" /></div>
        </div>
        <div class="mt-3 flex flex-wrap gap-2">
          <button class="btn btn-dark btn-sm" data-inv-save>Save count</button>
          <button class="btn btn-ghost btn-sm" data-inv-clear>Clear (automatic)</button>
        </div>
        <p class="mt-2 text-[10.5px] text-muted">Blank date = a standing value used every day. A date = that day only, and it wins over the standing value. Clear removes today's override and the standing value, so the automatic series resumes.</p>
      </div>

      <div class="card p-4">
        <h2 class="display text-[13.5px] font-bold">Post to the channel now</h2>
        <p class="mt-1 text-[11px] text-muted">Pick a post, generate it from live data, edit the wording if you want, then send it.</p>
        <label class="field-label mt-3">Which post</label>
        <select class="field" data-kind>
          ${TG_KINDS.map(([id, label]) => `<option value="${id}">${label}</option>`).join('')}
        </select>
        <div class="mt-2" data-kparams>${TG_FIELDS.pool}</div>
        <div class="mt-3 flex flex-wrap gap-2">
          <button class="btn btn-dark btn-sm" data-tg-preview>Generate preview</button>
          <button class="btn btn-ghost btn-sm" data-tg-send disabled>Send to channel</button>
        </div>
        <label class="field-label mt-3">Preview (editable)</label>
        <textarea class="field font-mono text-[11.5px]" rows="12" data-tg-text placeholder="Generate a preview first — you can edit every word before it goes out."></textarea>
        <p class="mt-1 text-[10.5px] text-muted">Telegram formatting: <code>&lt;b&gt;bold&lt;/b&gt;</code>, <code>&lt;i&gt;italic&lt;/i&gt;</code>, <code>&lt;a href="…"&gt;link&lt;/a&gt;</code>.</p>
      </div>

      <div class="card p-4">
        <h2 class="display text-[13.5px] font-bold">Recent posts</h2>
        ${(st.posts || []).length
          ? `<div class="mt-2 divide-y divide-line">${st.posts.map((p) => `<div class="flex items-center justify-between gap-2 py-2">
              <div><div class="text-[12px] font-semibold">${esc(p.kind)} · ${esc(p.day)}</div>
              <div class="text-[10.5px] text-muted">${esc(p.sent_by || 'auto')} · ${esc(p.created_at)}${p.message_id ? ` · msg ${p.message_id}` : ''}${p.error ? '' : ''}</div></div>
              <span class="badge ${p.status === 'sent' ? 'badge-ok' : 'badge-warn'}">${esc(p.status)}</span>
            </div>${p.error ? `<div class="pb-2 text-[10.5px] text-red-600">${esc(p.error)}</div>` : ''}`).join('')}</div>`
          : '<p class="mt-2 text-[11px] text-muted">Nothing has been posted yet.</p>'}
      </div>
    </div>`;

  const kindSel = panel.querySelector('[data-kind]');
  const paramsBox = panel.querySelector('[data-kparams]');
  kindSel.onchange = () => {
    paramsBox.innerHTML = TG_FIELDS[kindSel.value] || '';
    panel.querySelector('[data-tg-send]').disabled = true;
    panel.querySelector('[data-tg-text]').value = '';
  };

  const collectCfg = () => {
    const out = {};
    panel.querySelectorAll('[data-cfg]').forEach((el) => {
      out[el.dataset.cfg] = el.type === 'checkbox' ? (el.checked ? '1' : '0') : el.value.trim();
    });
    panel.querySelectorAll('[data-cfg-toggle]').forEach((btn) => {
      out[btn.dataset.cfgToggle] = btn.classList.contains('on') ? '1' : '0';
    });
    return out;
  };

  panel.querySelectorAll('[data-cfg-toggle]').forEach((btn) => {
    btn.onclick = () => btn.classList.toggle('on');
  });

  const saveBtn = panel.querySelector('[data-tg-save]');
  if (saveBtn) saveBtn.onclick = async (e) => {
    e.currentTarget.disabled = true;
    try {
      const r = await api('/api/admin/telegram/save', { method: 'POST', body: JSON.stringify(collectCfg()) });
      toast(r.message || 'Saved.');
      await ADMIN_TABS.telegram(panel);
    } catch (err) { toast(err.message, 'err'); e.currentTarget.disabled = false; }
  };

  panel.querySelector('[data-tg-save-maint]').onclick = async (e) => {
    e.currentTarget.disabled = true;
    try {
      const out = {};
      panel.querySelectorAll('[data-cfg]').forEach((el) => {
        if (/^maint_/.test(el.dataset.cfg)) out[el.dataset.cfg] = el.value.trim();
      });
      const r = await api('/api/admin/telegram/save', { method: 'POST', body: JSON.stringify(out) });
      toast(r.message || 'Maintenance window saved.');
      await ADMIN_TABS.telegram(panel);
    } catch (err) { toast(err.message, 'err'); e.currentTarget.disabled = false; }
  };

  const noticePayload = () => {
    const out = {};
    panel.querySelectorAll('[data-notice]').forEach((el) => { out[el.dataset.notice] = el.value.trim(); });
    return out;
  };
  const noticeSave = panel.querySelector('[data-notice-save]');
  if (noticeSave) noticeSave.onclick = async (e) => {
    e.currentTarget.disabled = true;
    try {
      const r = await api('/api/admin/telegram/notice', { method: 'POST', body: JSON.stringify(noticePayload()) });
      toast(r.message || 'Queued.');
      await ADMIN_TABS.telegram(panel);
    } catch (err) { toast(err.message, 'err'); e.currentTarget.disabled = false; }
  };
  const noticeClear = panel.querySelector('[data-notice-clear]');
  if (noticeClear) noticeClear.onclick = async (e) => {
    e.currentTarget.disabled = true;
    try {
      const r = await api('/api/admin/telegram/notice', { method: 'POST', body: JSON.stringify({ clear: true }) });
      toast(r.message || 'Cleared.');
      await ADMIN_TABS.telegram(panel);
    } catch (err) { toast(err.message, 'err'); e.currentTarget.disabled = false; }
  };

  panel.querySelectorAll('[data-tg-maint]').forEach((b) => {
    b.onclick = async () => {
      b.disabled = true;
      try {
        const stage = b.dataset.tgMaint;
        const kind = stage === 'notice' ? 'maintenance' : stage === 'start' ? 'maintenance_start' : 'maintenance_done';
        const r = await api('/api/admin/telegram/send', { method: 'POST', body: JSON.stringify({ kind }) });
        toast(r.message || 'Posted.');
        await ADMIN_TABS.telegram(panel);
      } catch (err) { toast(err.message, 'err'); b.disabled = false; }
    };
  });

  const invSave = panel.querySelector('[data-inv-save]');
  if (invSave) invSave.onclick = async (e) => {
    e.currentTarget.disabled = true;
    try {
      const value = String((panel.querySelector('[data-inv="value"]') || {}).value || '').trim();
      const day = String((panel.querySelector('[data-inv="day"]') || {}).value || '').trim();
      if (!value) { toast('Enter a number of investors, or use Clear to go automatic.', 'err'); e.currentTarget.disabled = false; return; }
      const r = await api('/api/admin/telegram/investor-count', { method: 'POST', body: JSON.stringify({ value, day }) });
      toast(r.message || 'Saved.');
      await ADMIN_TABS.telegram(panel);
    } catch (err) { toast(err.message, 'err'); e.currentTarget.disabled = false; }
  };
  const invClear = panel.querySelector('[data-inv-clear]');
  if (invClear) invClear.onclick = async (e) => {
    e.currentTarget.disabled = true;
    try {
      const r = await api('/api/admin/telegram/investor-count', { method: 'POST', body: JSON.stringify({ clear: true }) });
      toast(r.message || 'Cleared.');
      await ADMIN_TABS.telegram(panel);
    } catch (err) { toast(err.message, 'err'); e.currentTarget.disabled = false; }
  };
  const adminChatSave = panel.querySelector('[data-admin-chat-save]');
  if (adminChatSave) adminChatSave.onclick = async (e) => {
    e.currentTarget.disabled = true;
    try {
      const r = await api('/api/admin/telegram/alert-chat', { method: 'POST', body: JSON.stringify({ chat: (panel.querySelector('[data-admin-chat]') || {}).value.trim() }) });
      toast(r.message || 'Admin chat saved.');
      await ADMIN_TABS.telegram(panel);
    } catch (err) { toast(err.message, 'err'); e.currentTarget.disabled = false; }
  };
  const adminChatTest = panel.querySelector('[data-admin-chat-test]');
  if (adminChatTest) adminChatTest.onclick = async (e) => {
    e.currentTarget.disabled = true;
    try {
      const r = await api('/api/admin/telegram/alert-chat', { method: 'POST', body: JSON.stringify({ test: true }) });
      toast(r.message || 'Test alert sent.');
    } catch (err) { toast(err.message, 'err'); } finally { e.currentTarget.disabled = false; }
  };
  panel.querySelectorAll('[data-pick-chat]').forEach((b) => (b.onclick = () => {
    const input = panel.querySelector('[data-admin-chat]');
    if (input) { input.value = b.dataset.pickChat; input.focus(); }
  }));
  const testBtn = panel.querySelector('[data-tg-test]');
  if (testBtn) testBtn.onclick = async (e) => {
    e.currentTarget.disabled = true;
    try {
      const r = await api('/api/admin/telegram/test', { method: 'POST', body: '{}' });
      toast(r.message || 'Test sent.');
      await ADMIN_TABS.telegram(panel);
    } catch (err) { toast(err.message, 'err'); e.currentTarget.disabled = false; }
  };

  const selfTest = panel.querySelector('[data-tg-selftest]');
  if (selfTest) selfTest.onclick = async (e) => {
    const btn = e.currentTarget;
    const box = panel.querySelector('[data-tg-selftest-out]');
    btn.disabled = true;
    btn.textContent = 'Testing…';
    box.classList.remove('hidden');
    box.innerHTML = 'Calling Telegram getWebhookInfo and running the guide engine…';
    try {
      const r = await api('/api/admin/telegram/selftest', { method: 'POST', body: '{}' });
      const w = r.webhook || {};
      const g = r.guide || {};
      const errWhen = w.last_error_date ? new Date(w.last_error_date * 1000).toLocaleString('en-GB') : null;
      box.innerHTML = `<div class="font-semibold ${r.ok ? 'text-green' : 'text-red-600'}">Webhook: ${r.ok ? 'reachable' : 'Telegram refused the call'}</div>
        <div>url: <b>${esc(w.url || 'not set')}</b></div>
        <div>pending updates: ${Number(w.pending_update_count) || 0} · max connections: ${Number(w.max_connections) || '—'}</div>
        ${w.last_error_message ? `<div class="text-[#b26a00]">last error: ${esc(w.last_error_message)}${errWhen ? ' · ' + esc(errWhen) : ''}</div>` : '<div>last error: none</div>'}
        <div class="mt-1">guide engine: ${g.error ? `<span class="text-red-600">${esc(g.error)}</span>` : g.step ? `step ${g.step}/${g.total} · <b>${esc(g.label || '')}</b> · buttons: ${(g.buttons || []).map((x) => esc(x)).join(', ') || '—'}` : 'no step returned'}</div>
        <div>delivered to your Telegram: ${r.chat_linked ? (r.delivered ? 'yes — check the message with the Next step button' : 'no — the send failed') : 'your account has no Telegram chat linked'}</div>`;
    } catch (err) {
      box.innerHTML = `<span class="text-red-600">${esc(err.message || 'self-test failed')}</span>`;
    } finally {
      btn.disabled = false;
      btn.textContent = 'Run bot self-test';
    }
  };

  const preview = panel.querySelector('[data-tg-preview]');
  const sendBtn = panel.querySelector('[data-tg-send]');
  const textArea = panel.querySelector('[data-tg-text]');

  preview.onclick = async (e) => {
    e.currentTarget.disabled = true;
    const label = e.currentTarget.textContent;
    e.currentTarget.textContent = 'Generating…';
    try {
      const r = await api('/api/admin/telegram/preview', { method: 'POST', body: JSON.stringify({ kind: kindSel.value, params: tgReadParams(panel) }) });
      textArea.value = r.text || '';
      sendBtn.disabled = !r.text;
      toast('Preview ready — edit it if you want, then send.');
    } catch (err) {
      textArea.value = '';
      sendBtn.disabled = true;
      toast(err.message, 'err');
    } finally { e.currentTarget.disabled = false; e.currentTarget.textContent = label; }
  };

  sendBtn.onclick = async (e) => {
    const text = textArea.value.trim();
    if (!text) return toast('Nothing to send — generate a preview first.', 'err');
    if (!confirm('Send this post to the Assetpulse channel now?')) return;
    e.currentTarget.disabled = true;
    try {
      const r = await api('/api/admin/telegram/send', { method: 'POST', body: JSON.stringify({ kind: kindSel.value, params: tgReadParams(panel), text }) });
      toast(r.message || 'Posted to the channel.');
      await ADMIN_TABS.telegram(panel);
    } catch (err) { toast(err.message, 'err'); e.currentTarget.disabled = false; }
  };
};

/* ------------------------------------------------------------ reminders */
ADMIN_TABS.reminders = async (panel) => {
  const SEGS = [
    ['unverified', 'Registered but not verified'],
    ['dormant', 'Inactive / dormant investors'],
    ['pending_deposit', 'Unfinished deposits'],
    ['support_return', 'Left the support chat'],
    ['slots_exhausted', 'Reinvestment slots exhausted'],
  ];
  panel.innerHTML = `<div class="card p-4"><h2 class="display text-[13.5px] font-bold">Reminder messages</h2>
    <p class="mt-1 text-[11px] text-muted">Each reminder goes by Telegram when the account is linked, otherwise by email, otherwise it lands in the app as a notification with a button.</p></div>
    <div class="mt-3 space-y-3" data-segs>${SEGS.map(([k, l]) => `<div class="card p-4" data-seg="${k}"><div class="flex flex-wrap items-center justify-between gap-2">
      <div><b class="text-[12.5px]">${l}</b><div class="text-[10.5px] text-muted" data-count="${k}">Loading…</div></div>
      <div class="flex flex-wrap gap-1"><button class="btn btn-dark btn-sm" data-all="${k}">Send to all</button>
      <button class="btn btn-ghost btn-sm" data-pick="${k}">Select users</button></div></div>
      <div class="mt-2 hidden" data-list="${k}"></div></div>`).join('')}</div>`;

  const loadSeg = async (k) => {
    const d = await api(`/api/admin/reminders?segment=${k}`).catch(() => null);
    const c = panel.querySelector(`[data-count="${k}"]`);
    if (c) c.textContent = d ? `${d.count} user${d.count === 1 ? '' : 's'} · ${d.label}` : 'unavailable';
    return d;
  };
  const send = async (k, ids) => {
    try {
      const r = await api('/api/admin/reminders/send', { method: 'POST', body: JSON.stringify(ids && ids.length ? { segment: k, userIds: ids } : { segment: k }) });
      toast(r.message || 'Reminders sent.');
      const box = panel.querySelector(`[data-list="${k}"]`);
      if (box) box.classList.add('hidden');
      await loadSeg(k);
    } catch (err) { toast(err.message, 'err'); }
  };

  SEGS.forEach(([k]) => {
    loadSeg(k);
    panel.querySelector(`[data-all="${k}"]`).onclick = (e) => {
      const btn = e.currentTarget;
      if (!confirm('Send this reminder to every matching user?\n\n' + btn.closest('[data-seg]').querySelector('b').textContent)) return;
      btn.disabled = true; btn.textContent = 'Sending…';
      send(k).finally(() => { btn.disabled = false; btn.textContent = 'Send to all'; });
    };
    panel.querySelector(`[data-pick="${k}"]`).onclick = async (e) => {
      const box = panel.querySelector(`[data-list="${k}"]`);
      if (!box.classList.contains('hidden')) { box.classList.add('hidden'); return; }
      const d = await loadSeg(k);
      box.classList.remove('hidden');
      box.innerHTML = (d && d.users.length)
        ? `<div class="max-h-[260px] overflow-auto rounded-lg bg-page p-2">${d.users.map((u) => `<label class="flex items-center gap-2 py-1 text-[11.5px]">
            <input type="checkbox" data-u="${u.id}" style="accent-color:#1a6def" />
            <span class="flex-1 min-w-0"><b>${esc(u.name)}</b> <span class="text-muted">· ${esc(u.tier)}${u.telegram ? ' · TG' : u.verified ? ' · email' : ' · app only'}</span></span>
          </label>`).join('')}</div>
          <button class="btn btn-dark btn-sm mt-2" data-send-picked="${k}">Send to selected</button>`
        : '<div class="text-[11.5px] text-muted">Nobody matches this reminder right now.</div>';
      const btn = box.querySelector('[data-send-picked]');
      if (btn) btn.onclick = () => {
        const ids = [...box.querySelectorAll('[data-u]:checked')].map((x) => Number(x.dataset.u));
        if (!ids.length) return toast('Select at least one user.', 'err');
        send(k, ids);
      };
    };
  });
};

/* --------------------------------------------------------- bonus tasks */
ADMIN_TABS.bonus = async (panel) => {
  const draw = async () => {
    const d = await api('/api/admin/bonus').catch(() => ({ tasks: [] }));
    panel.innerHTML = `<div class="card p-4"><h2 class="display text-[13.5px] font-bold">Create a bonus task</h2>
      <div class="mt-2 grid gap-2 sm:grid-cols-2">
        <div><label class="field-label">Title</label><input class="field" data-b-title maxlength="120" placeholder="Follow us on X" /></div>
        <div><label class="field-label">Reward (USD)</label><input class="field numeric" data-b-reward type="number" min="1" step="1" placeholder="10" /></div>
        <div class="sm:col-span-2"><label class="field-label">What the user must do</label><textarea class="field min-h-[90px]" data-b-instructions placeholder="Steps the user completes before claiming"></textarea></div>
        <div><label class="field-label">Audience</label><select class="field" data-b-audience><option value="all">All users</option><option value="selected">Selected users</option></select></div>
        <div><label class="field-label">User IDs (comma separated)</label><input class="field" data-b-users placeholder="e.g. 12, 48" /></div>
      </div>
      <button class="btn btn-dark mt-3" data-b-save>Create task + generate code</button></div>
      <div class="card mt-3 p-4"><h2 class="display text-[13.5px] font-bold">Bonus tasks</h2>
      <div class="mt-2 divide-y divide-line">${(d.tasks || []).map((t) => `<div class="py-2 text-[11.5px]">
        <div class="flex flex-wrap items-center justify-between gap-2"><b>#${t.id} ${esc(t.title)}</b>
          <span class="badge-on numeric">${esc(t.token)}</span></div>
        <div class="text-[10.5px] text-muted">${fmtUSD(t.reward)} · ${esc(t.audience)} · ${Number(t.assigned)||0} assigned · ${Number(t.claimed)||0} claimed</div>
        <div class="mt-1 flex flex-wrap gap-1">
          <button class="btn btn-ghost btn-sm" data-b-copy="${esc(t.token)}">Copy code</button>
          <button class="btn btn-ghost btn-sm" data-b-new="${t.id}">Generate new code</button>
        </div></div>`).join('') || '<div class="py-2 text-[11.5px] text-muted">No bonus tasks yet.</div>'}</div></div>`;

    const $ = (x) => panel.querySelector(x);
    $('[data-b-save]').onclick = async (e) => {
      const btn = e.currentTarget;
      btn.disabled = true;
      try {
        const ids = ($('[data-b-users]').value || '').split(',').map((x) => Number(x.trim())).filter(Boolean);
        const r = await api('/api/admin/bonus/save', { method: 'POST', body: JSON.stringify({
          title: $('[data-b-title]').value, instructions: $('[data-b-instructions]').value,
          reward: Number($('[data-b-reward]').value), audience: $('[data-b-audience]').value, userIds: ids
        }) });
        toast(r.message || 'Task created.');
        await draw();
      } catch (err) { toast(err.message, 'err'); btn.disabled = false; }
    };
    panel.querySelectorAll('[data-b-copy]').forEach((b) => (b.onclick = async () => { try { await navigator.clipboard.writeText(b.dataset.bCopy); toast('Code copied.'); } catch { toast('Copy failed.', 'err'); } }));
    panel.querySelectorAll('[data-b-new]').forEach((b) => (b.onclick = async () => {
      if (!confirm('Generate a new claim code? The old code stops working immediately.')) return;
      try { const r = await api('/api/admin/bonus/token', { method: 'POST', body: JSON.stringify({ id: +b.dataset.bNew }) }); toast(r.message); await draw(); }
      catch (err) { toast(err.message, 'err'); }
    }));
  };
  await draw();
};

/* bonus cards on the investor dashboard */
async function paintBonusCards() {
  if (!/^\/(dashboard)?$/.test(location.pathname)) return;
  const host = document.getElementById('view');
  if (!host || host.querySelector('[data-bonus-cards]')) return;
  let d = null;
  try { d = await api('/api/bonus/tasks'); } catch (_) { return; }
  if (!d || !(d.tasks || []).length) return;
  const box = document.createElement('div');
  box.setAttribute('data-bonus-cards', '1');
  box.className = 'space-y-3';
  box.innerHTML = d.tasks.map((t) => `<div class="card p-4" style="border-color:#f0d9a8;background:linear-gradient(180deg,#fffdf6,#fff)">
    <div class="flex flex-wrap items-start justify-between gap-2">
      <div class="min-w-0"><div class="display text-[13px] font-bold">${esc(t.title)}</div>
      <div class="mt-0.5 text-[11px] text-muted">${esc(t.instructions)}</div></div>
      <span class="${t.status === 'claimed' ? 'badge-live' : 'badge-warn'}">${t.status === 'claimed' ? 'claimed' : fmtUSD(t.reward) + ' reward'}</span>
    </div>
    <div class="mt-3 flex flex-wrap gap-2">
      <button class="btn btn-dark btn-sm" data-b-claim="${t.id}" ${t.status === 'claimed' ? 'disabled' : ''}>Claim rewards</button>
      <button class="btn btn-ghost btn-sm" data-b-code="${t.id}">Get token code</button>
    </div></div>`).join('');
  host.insertBefore(box, host.firstChild.nextSibling || null);
  box.querySelectorAll('[data-b-claim]').forEach((b) => (b.onclick = async () => {
    const code = prompt('Paste the claim code you received from support:');
    if (!code) return;
    try { const r = await api('/api/bonus/claim', { method: 'POST', body: JSON.stringify({ taskId: +b.dataset.bClaim, code }) }); toast(r.message); VIEWS.dashboard(); }
    catch (err) { toast(err.message, 'err'); }
  }));
  box.querySelectorAll('[data-b-code]').forEach((b) => (b.onclick = async () => {
    try {
      const r = await api('/api/bonus/request-code', { method: 'POST', body: JSON.stringify({ taskId: +b.dataset.bCode }) });
      toast(r.message || 'Our team is verifying your task.');
      try { if (window.APSupport && window.APSupport.open) window.APSupport.open(); } catch (_) {}
    } catch (err) { toast(err.message, 'err'); }
  }));
}
if (typeof window !== 'undefined') {
  const oldDash = VIEWS.dashboard;
  VIEWS.dashboard = async (...a) => { const r = await oldDash(...a); paintBonusCards().catch(() => {}); return r; };
}
