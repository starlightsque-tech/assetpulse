/* =========================================================================
   Assetpulse — "Activate a plan" card  (v9)
   One card replaces the old grid of investment plan cards on the account:
     · a single-select plan dropdown (checkbox-style list, Starter first)
     · an amount field and one Activate button
     · a live earning counter fed by the portal investor pool
     · a portfolio performance chart (cumulative ROI of active plans)
   The counter refreshes itself without ever rebuilding the form.
   ========================================================================= */
import { api, toast, esc, fmtUSD, pct, areaChart, ICONS } from './app.js?v=61';

const money = (n, d = 2) => fmtUSD(Number(n) || 0, d);

/* Pool and revenue rows carry a calendar day. Postgres can hand it back as a
   full timestamp, so compare on YYYY-MM-DD only and always print the real
   date the figure belongs to. */
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const dayKey = (v) => String(v || '').slice(0, 10);
export function fmtDay(v) {
  const k = dayKey(v);
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(k);
  if (!m) return String(v || '—');
  return `${m[3]} ${MONTHS[Number(m[2]) - 1] || m[2]} ${m[1]}`;
}

/** A signed daily result: green for a profitable day, red for a loss. */
const pnlClass = (v) => (Number(v) < 0 ? 'ap-neg' : Number(v) > 0 ? 'ap-pos' : '');
const pnlText = (v) => {
  const n = Number(v) || 0;
  return `${n > 0 ? '+' : n < 0 ? '−' : ''}$${Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

/** The investor pool result of each day, newest first, each with its own date so
 *  a figure can never be mistaken for another day's cycle. */
export function poolHistoryHtml(history, today) {
  const rows = (history || []).slice(0, 6);
  const todayStr = today || new Date().toISOString().slice(0, 10);
  if (!rows.length) {
    return `<div class="ap-pool-empty">The first pool result appears when the trade centre closes today's cycle.</div>`;
  }
  const hasToday = rows.some((r) => dayKey(r.day) === dayKey(todayStr));
  return `
    <div class="ap-pool-head">
      <span>Investor pool results by day</span>
      <span class="ap-pool-today">${hasToday ? `today · ${fmtDay(todayStr)}` : `latest closed cycle · ${fmtDay(rows[0].day)}`}</span>
    </div>
    <div class="ap-pool-list">
      ${rows.map((r) => {
        const isToday = dayKey(r.day) === dayKey(todayStr);
        const live = isToday && Number(r.distributed) === 0;
        const company = r.capital_source === 'company';
        return `<div class="ap-pool-row${isToday ? ' is-today' : ''}">
          <span class="ap-pool-day">${fmtDay(r.day)}${live ? ' · live' : isToday ? ' · today' : ''}${company ? '<span class="ap-pool-src">company desk</span>' : ''}</span>
          <span class="ap-pool-amt numeric">${money(r.investor_pool)}</span>
          <span class="ap-pool-active numeric">${money(r.active_capital)}</span>
          <span class="ap-pool-pnl numeric ${pnlClass(r.net_pnl)}">${pnlText(r.net_pnl)}</span>
          <span class="ap-pool-rate numeric">${pct((r.pool_rate || 0) * 100, 3)}</span>
        </div>`;
      }).join('')}
    </div>
    <div class="ap-pool-legend"><span>date</span><span>pool</span><span>active cap.</span><span>daily P&amp;L</span><span>rate</span></div>
    <div class="ap-pool-formula">Daily profit = pool × (your capital ÷ total active capital) × plan %</div>
    ${hasToday ? '' : `<div class="ap-pool-open">Today ${fmtDay(todayStr)} · cycle open — closes 23:00 UTC. Today's result posts here the moment the desk closes it.</div>`}`;
}

/** The four tiles above the plan picker, rebuilt on refresh so the date, the
 *  day's P&L and the plan count always belong to the cycle on screen. */
export function tilesHtml(state) {
  const pool = (state && state.pool) || {};
  const live = (state && state.live) || {};
  const day = pool.day || (state && state.today) || null;
  const todayStr = (state && state.today) || new Date().toISOString().slice(0, 10);
  const isToday = !!day && dayKey(day) === dayKey(todayStr);
  /* distributed = 1 means the desk has closed and posted that day's pool, so
     today's figure is final, not "live" any more */
  const closed = Number(pool.distributed) === 1;
  return `
      <div class="ap-live-tile">
        <div class="lbl">Live earnings</div>
        <div class="val numeric" data-live-earnings>${money(live.accrued_total || 0, 4)}</div>
        <div class="hint">counting now across your ${live.active_plans || 0} active plan${(live.active_plans || 0) === 1 ? '' : 's'}</div>
      </div>
      <div class="ap-live-tile">
        <div class="lbl">${isToday ? "Today's daily P&amp;L" : 'Latest daily P&amp;L'}</div>
        <div class="val numeric ${pnlClass(pool.net_pnl)}" data-live-pnl>${pnlText(pool.net_pnl)}</div>
        <div class="hint">${isToday ? (closed ? 'final result · ' : 'live result · ') : 'verified net result · '}${day ? fmtDay(day) : 'awaiting close'}</div>
      </div>
      <div class="ap-live-tile">
        <div class="lbl">Investor pool</div>
        <div class="val numeric" data-live-pool>${money(pool.investor_pool || 0)}</div>
        <div class="hint">pool for ${day ? fmtDay(day) : 'today'} · rate ${pct((pool.pool_rate || 0) * 100, 3)}${isToday ? (closed ? ' · closed' : ' · live') : ''}</div>
      </div>
      <div class="ap-live-tile">
        <div class="lbl">My active plans</div>
        <div class="val numeric" data-live-plans>${live.active_plans || 0}</div>
        <div class="hint">${money(live.active_capital || 0)} of your capital deployed</div>
      </div>`;
}

/** Calendar day as DD-MM-YYYY, the way the cycle card talks about a day. */
export function fmtNumDate(v) {
  const k = dayKey(v);
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(k);
  return m ? `${m[3]}-${m[2]}-${m[1]}` : String(v || '—');
}

/** Today's cycle: the PnL run and the investor pool, live or recorded. */
export function cycleHtml(cycle) {
  const c = cycle || {};
  const day = c.day || '';
  const settled = !!c.settled;
  const posted = !!c.pool_posted;
  const pnl = Number(c.pnl) || 0;
  const pool = Number(c.investor_pool) || 0;
  const rate = Number(c.pool_rate) || 0;
  const close = c.closes_utc || '23:00';
  const rows = [];
  if (settled) {
    rows.push(`<div class="ap-cycle-row done"><span class="ap-cycle-dot"></span><span class="ap-cycle-text">
      <b>${fmtNumDate(day)} PnL cycle: closed &amp; recorded \u2713</b>
      <span class="ap-cycle-sub">net result ${pnl >= 0 ? '+' : '\u2212'}${money(Math.abs(pnl))}${c.closed_at ? ` \u00b7 closed ${esc(String(c.closed_at).slice(11, 16))} UTC` : ''}</span>
    </span></div>`);
  } else {
    rows.push(`<div class="ap-cycle-row live"><span class="ap-cycle-dot"></span><span class="ap-cycle-text">
      <b>${fmtNumDate(day)} PnL cycle: open &amp; still running\u2026</b>
      <span class="ap-cycle-sub">${money(pnl)} realised so far \u00b7 closes ${esc(close)} UTC</span>
    </span></div>`);
  }
  if (settled && posted) {
    rows.push(`<div class="ap-cycle-row done"><span class="ap-cycle-dot"></span><span class="ap-cycle-text">
      <b>${fmtNumDate(day)} investors pool: shared &amp; credited \u2713</b>
      <span class="ap-cycle-sub">${money(pool)} shared across the active plans \u00b7 pool rate ${pct(rate * 100, 3)}</span>
    </span></div>`);
  } else if (posted) {
    rows.push(`<div class="ap-cycle-row live"><span class="ap-cycle-dot"></span><span class="ap-cycle-text">
      <b>${fmtNumDate(day)} investors pool: running\u2026</b>
      <span class="ap-cycle-sub">${money(pool)} pooled \u00b7 shared when today's cycle closes at ${esc(close)} UTC</span>
    </span></div>`);
  } else {
    rows.push(`<div class="ap-cycle-row live"><span class="ap-cycle-dot"></span><span class="ap-cycle-text">
      <b>${fmtNumDate(day)} investors pool: running\u2026</b>
      <span class="ap-cycle-sub">posts the moment the desk closes today's cycle at ${esc(close)} UTC</span>
    </span></div>`);
  }
  rows.push(`<div class="ap-cycle-next">Next: <b>${fmtNumDate(c.next_day || '')}</b> cycle starts automatically once this one closes and the funds are shared.</div>`);
  return `<div class="ap-cycle-head">Cycle status \u00b7 today</div>${rows.join('')}`;
}

export function planSelectHtml(plans) {
  if (!plans.length) return '<div class="text-[12px] text-muted">No plans are open right now.</div>';
  const first = plans[0];
  return `
  <div class="ap-select" data-select>
    <button type="button" class="ap-select-btn" data-select-toggle aria-haspopup="listbox" aria-expanded="false">
      <span class="ap-select-main">
        <span class="ap-select-name" data-select-name>${esc(first.name)}</span>
        <span class="ap-select-meta" data-select-meta>${planMeta(first)}</span>
      </span>
      <span class="ap-select-caret">${ICONS.chevron || '⌄'}</span>
    </button>
    <div class="ap-select-list" data-select-list role="listbox" hidden>
      ${plans.map((p, i) => `
        <button type="button" class="ap-opt${i === 0 ? ' on' : ''}" role="option" aria-selected="${i === 0 ? 'true' : 'false'}"
                data-opt="${esc(p.slug)}" data-name="${esc(p.name)}" data-meta="${esc(planMeta(p))}"
                data-min="${Number(p.min_deposit) || 0}" data-max="${Number(p.max_deposit) || 0}">
          <span class="ap-check" aria-hidden="true"></span>
          <span class="ap-opt-main"><span class="ap-opt-name">${esc(p.name)}</span>
            <span class="ap-opt-meta">${planMeta(p)}</span></span>
          <span class="ap-opt-range">${money(p.min_deposit, 0)}${p.max_deposit ? '–' + money(p.max_deposit, 0) : '+'}</span>
        </button>`).join('')}
    </div>
  </div>`;
}

export function planMeta(p) {
  const days = Number(p.duration_days) || 0;
  const fee = Number.isFinite(Number(p.index_funding_fee)) ? Number(p.index_funding_fee) : 15;
  return `${days} day${days === 1 ? '' : 's'} · min ${money(p.min_deposit, 0)}${p.max_deposit ? ' · max ' + money(p.max_deposit, 0) : ''} · ${fee}% index funding fee on profit at maturity — capital returned in full`;
}

/**
 * The pool-results card on its own: mounted on the dashboard and on the active
 * plans page, with one 15-second refresh timer. Re-mounting clears the previous
 * timer, so leaving and returning to a view can never stack intervals.
 */
export async function renderPoolResultsCard(host) {
  if (!host) return;
  if (host._apPoolTimer) clearInterval(host._apPoolTimer);
  host.innerHTML = '<div class="card p-4"><div class="h-[120px] skeleton"></div></div>';
  const paint = async () => {
    if (!document.body.contains(host)) { clearInterval(host._apPoolTimer); return; }
    try {
      const s = await api('/api/invest/engine');
      host.innerHTML = `<div class="card p-4"><div class="ap-pool-hist" data-pool-card-inner>${poolHistoryHtml(s.poolHistory, s.today)}</div></div>`;
    } catch (e) {
      host.innerHTML = `<div class="card p-4"><div class="ap-pool-hist"><div class="ap-pool-empty">Pool results are unavailable right now.</div></div></div>`;
    }
  };
  await paint();
  host._apPoolTimer = setInterval(paint, 15000);
}

/** The whole account investment screen. */
export async function renderInvestCard(host, { onActivated } = {}) {
  let state;
  try {
    state = await api('/api/invest/engine');
  } catch (e) {
    host.innerHTML = `<div class="card p-4 text-[12px] text-muted">Could not load the plan engine — ${esc(e.message)}</div>`;
    return;
  }
  const plans = state.plans || [];
  const slots = state.slots || { left: 0, total: 0, used: 0, exhausted: false };
  const pool = state.pool || {};
  const live = state.live || {};
  const blocked = state.can_activate === false;

  host.innerHTML = `
  <div class="card p-4" data-activate-card>
    <div class="flex flex-wrap items-start justify-between gap-2">
      <div>
        <h2 class="display text-[15px] font-bold">Activate a plan</h2>
        <p class="mt-0.5 text-[11px] text-muted">Pick a plan, enter the amount and activate. Your capital starts working in the Assetpulse trade centre straight away.</p>
      </div>
      <span class="badge-on">${slots.left} reinvestment slot${slots.left === 1 ? '' : 's'} left</span>
    </div>

    <div class="ap-live mt-3" data-live-tiles>${tilesHtml(state)}</div>

    <div class="ap-cycle mt-3" data-cycle-status>${cycleHtml(state.cycle)}</div>

    <div class="ap-pool-hist mt-3" data-pool-history>${poolHistoryHtml(state.poolHistory, state.today)}</div>

    ${blocked ? `<div class="ap-note mt-3">${esc(state.reason === 'reinvest_slots_exhausted'
      ? `Your ${slots.total} reinvestment slot${slots.total === 1 ? '' : 's'} are used up. Fund your account (deposit, transfer or an admin top-up) to renew them, then activate another plan.`
      : 'Activation is paused on your account. Contact support.')}</div>` : ''}

    <label class="field-label mt-4">Choose your plan</label>
    <div data-plan-slot>${planSelectHtml(plans)}</div>

    <label class="field-label mt-3" for="ap-amount">Amount to activate (USD)</label>
    <div class="ap-amount-row">
      <span class="ap-cur">$</span>
      <input class="ap-amount numeric" id="ap-amount" type="number" inputmode="decimal" step="1"
             min="${Number(plans[0]?.min_deposit) || 0}" value="${Number(plans[0]?.min_deposit) || ''}" />
      <span class="ap-avail">available <b data-available>—</b></span>
    </div>
    <div class="mt-2 flex flex-wrap gap-1.5" data-quick-row></div>

    <button class="btn btn-dark mt-4 w-full" data-activate ${blocked ? 'disabled' : ''}>Activate plan</button>
    <p class="mt-2 text-[10.5px] leading-relaxed text-muted">Returns are not fixed: every day the platform's verified profit is split 70% to investors (20% Safety Reserve, 10% Company Operations). The investor pool divided by total active capital gives the pool rate, and your daily profit is the plan's trade multiplier applied to your pro-rata share of that pool. Daily profits accumulate for the plan duration and are paid with your capital when it matures. A <b>15% index funding fee</b> (set per plan by the desk) is deducted from profit only at maturity \u2014 capital is returned in full${slots.total ? `, and auto-reinvest can use up to ${slots.total} slot${slots.total === 1 ? '' : 's'}` : ''}.</p>
  </div>

  <div class="card p-4 mt-3">
    <div class="flex items-center justify-between gap-2">
      <div>
        <h2 class="display text-[14px] font-bold">Portfolio performance</h2>
        <div class="text-[11px] text-muted">Cumulative ROI credited by your active plans</div>
      </div>
      <div class="text-right">
        <div class="display numeric text-[18px] font-bold text-blue" data-lifetime>${money(live.lifetime_profit || 0)}</div>
        <div class="text-[10px] text-muted">lifetime (${live.settlements || 0} settled)</div>
      </div>
    </div>
    <div class="mt-3" data-roi-chart>${roiChart(state.series)}</div>
    <div class="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4" data-last7>
      ${(live.last7 || []).slice(-4).map((d) => `<div class="rounded-lg bg-page p-2">
        <div class="text-[9.5px] uppercase tracking-wide text-muted">${esc(String(d.day).slice(5))}</div>
        <div class="numeric text-[12.5px] font-semibold">${money(d.amount)}</div></div>`).join('') ||
        '<div class="text-[11px] text-muted">No returns recorded yet — the first pool cycle after activation starts the counter.</div>'}
    </div>
  </div>`;

  /* ---------------------------------------------------------------- state */
  let selected = plans[0] || null;
  const $ = (sel) => host.querySelector(sel);
  const list = $('[data-select-list]');
  const toggle = $('[data-select-toggle]');
  const amount = $('#ap-amount');
  const availEl = $('[data-available]');

  const setAvailable = (v) => { if (availEl) availEl.textContent = money(v || 0); };
  try {
    const me = await api('/api/me');
    const b = me.balances || {};
    setAvailable((b.capital || 0) + (b.depositUsd || 0));
  } catch (_) {}

  const quickRow = $('[data-quick-row]');
  const paintQuick = () => {
    if (!quickRow || !selected) return;
    const min = Number(selected.min_deposit) || 0;
    const max = Number(selected.max_deposit) || 0;
    const values = [min, min * 2, min * 5, min * 10].filter((v, i, a) => v > 0 && a.indexOf(v) === i && (!max || v <= max));
    quickRow.innerHTML = values.map((v) => `<button type="button" class="btn btn-ghost btn-sm" data-quick="${v}">${money(v, 0)}</button>`).join('');
    quickRow.querySelectorAll('[data-quick]').forEach((b) => (b.onclick = () => { amount.value = b.dataset.quick; }));
  };

  const choose = (opt) => {
    selected = {
      slug: opt.dataset.opt, name: opt.dataset.name,
      min_deposit: Number(opt.dataset.min), max_deposit: Number(opt.dataset.max),
    };
    $('[data-select-name]').textContent = opt.dataset.name;
    $('[data-select-meta]').textContent = opt.dataset.meta;
    list.querySelectorAll('.ap-opt').forEach((o) => {
      const on = o === opt;
      o.classList.toggle('on', on);
      o.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    if (amount) {
      amount.min = selected.min_deposit;
      if (selected.max_deposit) amount.max = selected.max_deposit; else amount.removeAttribute('max');
      amount.value = selected.min_deposit || '';
    }
    paintQuick();
    close();
  };
  const open = () => { list.hidden = false; toggle.setAttribute('aria-expanded', 'true'); host.querySelector('[data-select]').classList.add('open'); };
  const close = () => { list.hidden = true; toggle.setAttribute('aria-expanded', 'false'); host.querySelector('[data-select]').classList.remove('open'); };

  toggle.onclick = () => (list.hidden ? open() : close());
  list.querySelectorAll('.ap-opt').forEach((o) => (o.onclick = () => choose(o)));
  document.addEventListener('click', (e) => { if (!e.target.closest('[data-select]')) close(); }, { once: false });
  paintQuick();

  /* ------------------------------------------------------------- activate */
  $('[data-activate]').onclick = async (e) => {
    const btn = e.currentTarget;
    if (!selected) return toast('Choose a plan first.', 'err');
    const value = Number(amount.value);
    if (!(value > 0)) return toast('Enter the amount you want to activate.', 'err');
    btn.disabled = true;
    const label = btn.textContent;
    btn.textContent = 'Activating…';
    try {
      const r = await api('/api/invest', { method: 'POST', body: JSON.stringify({ planSlug: selected.slug, amount: value }) });
      toast(r.message || 'Plan activated.');
      /* the manual activation banks exactly one lucky-wheel spin: pop it now,
         and once spun the wheel stays locked until the next manual activation */
      try {
        const w = await api('/api/wheel');
        if (w.paidTier && w.enabled && Number(w.spinsAvailable) > 0) {
          const { openWheelModal } = await import('./extras.js');
          openWheelModal(() => { if (typeof onActivated === 'function') onActivated(); });
          return;
        }
      } catch (_) {}
      setTimeout(() => { if (typeof onActivated === 'function') onActivated(); }, 600);
    } catch (err) {
      toast(err.message, 'err');
      btn.disabled = false;
      btn.textContent = label;
    }
  };

  /* --------------------------------------- live earnings, second by second
     The counter is anchored on the server figure and the engine's per-second
     rate, so it ticks in real time without guessing, and re-anchors on a fresh
     read every 15 s (a new cycle, a new plan, a settlement). */
  let timer = null;
  let anchorValue = Number(live.accrued_total) || 0;
  let perSecond = Number(live.per_second) || (Number(live.today_estimate) || 0) / 86400;
  let anchorAt = Date.now();

  const paintEarnings = () => {
    const el = host.querySelector('[data-live-earnings]');
    if (!el) return;
    el.textContent = money(anchorValue + perSecond * ((Date.now() - anchorAt) / 1000), 4);
  };
  const tickTimer = setInterval(() => {
    if (!document.body.contains(host)) { clearInterval(tickTimer); return; }
    paintEarnings();
  }, 1000);
  paintEarnings();

  const refresh = async () => {
    if (!document.body.contains(host)) { clearInterval(timer); clearInterval(tickTimer); return; }
    const active = document.activeElement;
    if (active && active.tagName === 'INPUT') return;      // never disturb typing
    try {
      const s = await api('/api/invest/engine');
      anchorValue = Number(s.live.accrued_total) || 0;
      perSecond = Number(s.live.per_second) || (Number(s.live.today_estimate) || 0) / 86400;
      anchorAt = Date.now();
      const tiles = host.querySelector('[data-live-tiles]');
      if (tiles) tiles.innerHTML = tilesHtml(s);
      const hist = host.querySelector('[data-pool-history]');
      if (hist) hist.innerHTML = poolHistoryHtml(s.poolHistory, s.today);
      const chart = host.querySelector('[data-roi-chart]');
      if (chart) chart.innerHTML = roiChart(s.series);
      const life = host.querySelector('[data-lifetime]');
      if (life) life.textContent = money(s.live.lifetime_profit || 0);
      paintEarnings();
    } catch (_) { /* offline: keep the last numbers and the ticking counter */ }
  };
  timer = setInterval(refresh, 15000);
  host._apInvestTimer = timer;
  host._apInvestTick = tickTimer;
}

export function roiChart(series) {
  if (!series || !series.length) {
    return `<div class="ap-chart-empty"><div class="text-[12px] font-semibold">Your ROI curve starts with the first pool cycle</div>
      <div class="mt-1 text-[11px] text-muted">Activate a plan — the counter and this chart fill in as the trade centre closes each day.</div></div>`;
  }
  const points = series.map((d, i) => ({ day: d.day, tvl: d.cumulative, i }));
  return areaChart(points, { field: 'tvl', color: '#1a6def', label: 'Cumulative ROI from active plans' });
}

export function injectStyles() {
  if (document.getElementById('ap-invest-style')) return;
  const st = document.createElement('style');
  st.id = 'ap-invest-style';
  st.textContent = `
  .ap-cycle{border:1px solid #e6e8ee;border-radius:12px;background:#fbfcfe;padding:11px 12px}
  .ap-cycle-head{font-size:9.5px;letter-spacing:.08em;text-transform:uppercase;color:#8b93a1;font-weight:700;margin-bottom:7px}
  .ap-cycle-row{display:flex;gap:8px;align-items:flex-start;padding:5px 0;border-bottom:1px dashed #edf0f5}
  .ap-cycle-row:last-of-type{border-bottom:0}
  .ap-cycle-dot{width:7px;height:7px;border-radius:99px;margin-top:5px;flex:none;background:#f0b429;box-shadow:0 0 0 3px rgba(240,180,41,.16)}
  .ap-cycle-row.done .ap-cycle-dot{background:#10b981;box-shadow:0 0 0 3px rgba(16,185,129,.16)}
  .ap-cycle-row.live .ap-cycle-dot{animation:apCyclePulse 1.8s infinite}
  @keyframes apCyclePulse{0%{box-shadow:0 0 0 0 rgba(240,180,41,.35)}70%{box-shadow:0 0 0 6px rgba(240,180,41,0)}100%{box-shadow:0 0 0 0 rgba(240,180,41,0)}}
  .ap-cycle-text{display:flex;flex-direction:column;min-width:0}
  .ap-cycle-text b{font-size:12px;color:#0f172a;font-weight:700}
  .ap-cycle-sub{font-size:10.5px;color:#6b7280;margin-top:1px;line-height:1.45}
  .ap-cycle-next{font-size:10px;color:#8b93a1;margin-top:7px}
  .ap-select{position:relative}
  .ap-select-btn{width:100%;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:11px 12px;border:1px solid #e6e8ee;border-radius:12px;background:#fff;text-align:left}
  .ap-select.open .ap-select-btn{border-color:#1a6def;box-shadow:0 0 0 3px rgba(26,109,239,.10)}
  .ap-select-main{display:flex;flex-direction:column;min-width:0}
  .ap-select-name{font-size:13.5px;font-weight:700;color:#0f172a}
  .ap-select-meta{font-size:10.5px;color:#6b7280;margin-top:2px}
  .ap-select-caret{color:#9aa1ad;font-size:14px}
  .ap-select-list{position:absolute;z-index:40;left:0;right:0;top:calc(100% + 6px);background:#fff;border:1px solid #e6e8ee;border-radius:12px;box-shadow:0 16px 40px rgba(15,23,42,.14);overflow:auto;max-height:290px}
  .ap-opt{width:100%;display:flex;align-items:center;gap:10px;padding:10px 12px;border:0;background:#fff;text-align:left;border-bottom:1px solid #f1f2f6}
  .ap-opt:last-child{border-bottom:0}
  .ap-opt:hover{background:#f7f9fc}
  .ap-opt.on{background:#eef4ff}
  .ap-check{width:17px;height:17px;border-radius:5px;border:2px solid #cbd3e1;flex:none;position:relative;background:#fff}
  .ap-opt.on .ap-check{border-color:#1a6def;background:#1a6def}
  .ap-opt.on .ap-check:after{content:"";position:absolute;left:4px;top:1px;width:5px;height:9px;border:2px solid #fff;border-top:0;border-left:0;transform:rotate(45deg)}
  .ap-opt-main{display:flex;flex-direction:column;min-width:0;flex:1}
  .ap-opt-name{font-size:12.5px;font-weight:700;color:#0f172a}
  .ap-opt-meta{font-size:10px;color:#6b7280;margin-top:1px}
  .ap-opt-range{font-size:10.5px;color:#1a6def;font-weight:700;white-space:nowrap}
  .ap-live{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
  @media(min-width:640px){.ap-live{grid-template-columns:repeat(4,minmax(0,1fr))}}
  .ap-live-tile{background:#0f172a;color:#fff;border-radius:12px;padding:9px 10px}
  .ap-live-tile .lbl{font-size:9px;letter-spacing:.08em;text-transform:uppercase;color:#93a1b5;font-weight:700}
  .ap-live-tile .val{font-size:15px;font-weight:800;margin-top:2px}
  .ap-live-tile .hint{font-size:9px;color:#7f8da3;margin-top:1px}
  .ap-note{background:#fff4e5;border:1px solid #ffd8a8;color:#8a4b00;border-radius:10px;padding:9px 11px;font-size:11.5px;line-height:1.5}
  .ap-amount-row{display:flex;align-items:center;gap:8px;border:1px solid #e6e8ee;border-radius:12px;padding:9px 11px;background:#fff}
  .ap-amount-row:focus-within{border-color:#1a6def;box-shadow:0 0 0 3px rgba(26,109,239,.10)}
  .ap-cur{color:#6b7280;font-size:13px}
  .ap-amount{border:0;outline:0;font-size:16px;font-weight:700;flex:1;min-width:0;background:transparent}
  .ap-avail{font-size:10px;color:#6b7280;white-space:nowrap}
  .ap-chart-empty{border:1px dashed #dbe1ea;border-radius:12px;padding:22px 14px;text-align:center;background:#fbfcfe}
  .ap-pos{color:#16a34a}
  .ap-neg{color:#dc2626}
  .ap-live-tile .val.ap-pos{color:#34d399}
  .ap-live-tile .val.ap-neg{color:#f87171}
  .ap-pool-hist{border:1px solid #e9edf4;border-radius:12px;background:#fff;padding:9px 10px}
  .ap-pool-head{display:flex;align-items:center;justify-content:space-between;font-size:9.5px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#6b7280}
  .ap-pool-today{color:#1a6def;letter-spacing:0;text-transform:none;font-size:9.5px}
  .ap-pool-list{margin-top:5px}
  .ap-pool-row{display:grid;grid-template-columns:1.05fr 1fr 1fr 1fr .64fr;gap:3px;align-items:center;padding:4px 0;border-bottom:1px solid #f2f4f8;font-size:9px}
  .ap-pool-row:last-child{border-bottom:0}
  .ap-pool-row.is-today{background:#f5f9ff;border-radius:6px;padding-left:3px;padding-right:3px}
  .ap-pool-day{color:#475569;font-weight:600}
  .ap-pool-amt{text-align:right;font-weight:700;color:#0f172a}
  .ap-pool-active{text-align:right;font-weight:600;color:#334155}
  .ap-pool-pnl{text-align:right;font-weight:700}
  .ap-pool-rate{text-align:right;color:#6b7280}
  .ap-pool-open{margin-top:6px;font-size:9.5px;line-height:1.45;color:#6b7280;background:#f7faff;border:1px dashed #cfe0ff;border-radius:7px;padding:5px 7px}
  .ap-pool-legend{display:grid;grid-template-columns:1.05fr 1fr 1fr 1fr .64fr;gap:3px;padding-top:4px;font-size:7px;letter-spacing:.01em;text-transform:uppercase;color:#9aa1ad}
  .ap-pool-legend span:nth-child(n+2){text-align:right}
  .ap-pool-src{display:block;font-size:7.5px;letter-spacing:.02em;color:#8a6d1f;background:#fdf3d7;border-radius:4px;padding:0 3px;margin-top:1px;font-weight:700;white-space:nowrap}
  .ap-pool-formula{margin-top:5px;font-size:8.5px;line-height:1.4;color:#8b93a1;border-top:1px dashed #edf0f5;padding-top:5px}
  .ap-pool-empty{border:1px dashed #dbe1ea;border-radius:10px;padding:10px 12px;font-size:11px;color:#6b7280;background:#fbfcfe}
  `;
  document.head.appendChild(st);
}
