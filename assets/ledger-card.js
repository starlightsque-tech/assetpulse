/* =========================================================================
   Assetpulse — company revenue ledger card  (v9.2)

   One card, three things:
     · the company revenue chart, coloured by the day's result
         green  → revenue is up / the day is profitable
         red    → the day is closing at a loss
     · a live earnings counter that ticks every second
     · the active investment plans, each with its own live ROI, a day
       milestone (Day 3/7) and a countdown to maturity

   Everything is computed from data the account already loads:
     /api/me                 → balances, plans, todayEstimate, perSecond
     /api/revenue/series     → daily company revenue series (perf_daily)
   The card never rebuilds itself while it ticks, so it can sit on a page
   that the user is reading without flicker.
   ========================================================================= */

import { api, esc, fmtUSD, compact } from './app.js?v=62';

const NUM = (v) => Number(v) || 0;

/** SQLite datetimes are UTC without a zone — parse them as UTC. */
export function sqlTime(value) {
  if (!value) return 0;
  if (typeof value === 'number') return value;
  const s = String(value).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return Date.parse(`${s}T00:00:00Z`);
  const iso = s.includes('T') ? s : s.replace(' ', 'T');
  return Date.parse(iso.endsWith('Z') || /[+-]\d\d:\d\d$/.test(iso) ? iso : `${iso}Z`);
}

/* ------------------------------------------------------------------ chart */

/** Catmull-Rom → cubic bezier so the line moves like the design, not like a zig-zag. */
function smoothPath(pts) {
  if (!pts.length) return '';
  if (pts.length < 3) return 'M' + pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join('L');
  let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] || p2;
    const c1x = p1[0] + (p2[0] - p0[0]) / 6;
    const c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6;
    const c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += `C${c1x.toFixed(1)},${c1y.toFixed(1)} ${c2x.toFixed(1)},${c2y.toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
  }
  return d;
}

/**
 * The revenue chart.
 * @param {{day:string, cumulative:number, revenue:number, net_return:number}[]} series
 * @param {{up:boolean, target:number, label:string}} opts
 */
export function revenueChartSvg(series, { up = true, target = 0, height = 208 } = {}) {
  if (!series || series.length < 2) {
    return `<div class="aprev-empty">The company revenue curve starts with the first closed trade cycle.</div>`;
  }
  const W = 640, H = height;
  const pad = { t: 12, r: 66, b: 24, l: 6 };
  const values = series.map((d) => NUM(d.cumulative));
  const max = Math.max(...values, target || 0);
  const min = Math.min(...values, 0);
  const span = max - min || 1;
  const x = (i) => pad.l + (i * (W - pad.l - pad.r)) / (series.length - 1);
  const y = (v) => pad.t + (1 - (v - min) / span) * (H - pad.t - pad.b);
  const pts = values.map((v, i) => [x(i), y(v)]);
  const line = smoothPath(pts);
  const area = `${line}L${x(series.length - 1).toFixed(1)},${H - pad.b}L${pad.l},${H - pad.b}Z`;
  const color = up ? '#10b981' : '#ef4444';
  const gid = 'rev' + Math.random().toString(36).slice(2, 8);
  const last = pts[pts.length - 1];
  const first = series[0], final = series[series.length - 1];

  const targetLine = target > 0 && target < max + span
    ? `<line x1="${pad.l}" x2="${W - pad.r}" y1="${y(target).toFixed(1)}" y2="${y(target).toFixed(1)}"
             stroke="#9ca3af" stroke-opacity="0.45" stroke-width="1" stroke-dasharray="4 4" />
       <text x="${W - pad.r + 6}" y="${y(target).toFixed(1)}" font-size="11" font-weight="600" fill="#6b7280">${esc(compact(target))}</text>
       <text x="${W - pad.r + 6}" y="${(y(target) + 13).toFixed(1)}" font-size="9.5" fill="#9ca3af">target goal</text>`
    : '';

  return `<svg class="aprev-svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img"
      aria-label="Company revenue from ${esc(fmtDay(first.day))} to ${esc(fmtDay(final.day))}${up ? ', up for the day' : ', down for the day'}">
    <defs>
      <linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${color}" stop-opacity="0.28"/>
        <stop offset="100%" stop-color="${color}" stop-opacity="0"/>
      </linearGradient>
    </defs>
    ${targetLine}
    <path d="${area}" fill="url(#${gid})"/>
    <path d="${line}" fill="none" stroke="${color}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>
    <circle cx="${last[0].toFixed(1)}" cy="${last[1].toFixed(1)}" r="7" fill="${color}" opacity="0.16">
      <animate attributeName="r" values="5;11;5" dur="2.4s" repeatCount="indefinite"/>
      <animate attributeName="opacity" values="0.28;0;0.28" dur="2.4s" repeatCount="indefinite"/>
    </circle>
    <circle cx="${last[0].toFixed(1)}" cy="${last[1].toFixed(1)}" r="3.6" fill="${color}"/>
    <text x="${pad.l}" y="${H - 5}" font-size="10" fill="#9ca3af">${esc(fmtDay(first.day))}</text>
    <text x="${W - pad.r}" y="${H - 5}" text-anchor="end" font-size="10" fill="#9ca3af">${esc(fmtDay(final.day))}</text>
  </svg>`;
}

/* ------------------------------------------------------------- formatting */

export function countdown(ms) {
  if (ms <= 0) return 'Cycle completed';
  const s = Math.floor(ms / 1000);
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return `${String(d).padStart(2, '0')}d ${String(h).padStart(2, '0')}h ${String(m).padStart(2, '0')}m ${String(sec).padStart(2, '0')}s`;
}

const roiText = (v) => `+${fmtUSD(v, 4)}`;

/* a cycle day is a calendar date; print it as one whatever shape it arrives in */
const DAY_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const dayKey = (v) => String(v || '').slice(0, 10);
export function fmtDay(v) {
  const k = dayKey(v);
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(k);
  if (!m) return String(v || '—');
  return `${m[3]} ${DAY_MONTHS[Number(m[2]) - 1] || m[2]} ${m[1]}`;
}

/* ---------------------------------------------------------------- markup */

function planRow(plan) {
  const start = sqlTime(plan.started_at);
  const end = sqlTime(plan.ends_at);
  const days = Number(plan.duration_days) || 7;
  return `<div class="aprev-plan" data-plan="${esc(plan.id)}"
      data-principal="${NUM(plan.principal)}" data-daily="${NUM(plan.daily_rate)}"
      data-start="${start}" data-end="${end}" data-days="${days}"
      data-accrued="${NUM(plan.accrued_amount)}">
    <div class="aprev-plan-main">
      <div class="aprev-plan-h">
        <span class="aprev-dot"></span>
        <span class="aprev-plan-name">${esc(plan.plan || 'Plan')}</span>
        <span class="aprev-milestone" data-milestone>Day 0/${days}</span>
      </div>
      <div class="aprev-bar"><i data-bar style="width:0%"></i></div>
      <div class="aprev-plan-meta">
        Principal ${fmtUSD(NUM(plan.principal), 0)} · ${Number((NUM(plan.daily_rate) || 0).toFixed(2))}% daily ·
        <span data-timer class="aprev-timer">—</span>
      </div>
    </div>
    <div class="aprev-roi">
      <span class="aprev-roi-lbl">Live ROI</span>
      <b data-roi>${roiText(NUM(plan.accrued_amount))}</b>
    </div>
  </div>`;
}

/* ------------------------------------------------------- 7-day milestones */

function ordinal(n) {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}

/** "Mon 23rd Nov · 12:00:00 PM" in the reader's own timezone. */
export function fmtStamp(ms) {
  const d = new Date(ms);
  const wd = d.toLocaleDateString('en-GB', { weekday: 'short' });
  const mon = d.toLocaleDateString('en-GB', { month: 'short' });
  const ap = d.getHours() >= 12 ? 'PM' : 'AM';
  const h = d.getHours() % 12 || 12;
  const p = (x) => String(x).padStart(2, '0');
  return `${wd} ${ordinal(d.getDate())} ${mon} · ${p(h)}:${p(d.getMinutes())}:${p(d.getSeconds())} ${ap}`;
}

/** Short clock for the "next milestone in" line. */
function shortClock(ms) {
  if (ms <= 0) return 'now';
  const s = Math.floor(ms / 1000);
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return d > 0 ? `${d}d ${String(h).padStart(2, '0')}h` : `${String(h).padStart(2, '0')}h ${String(m).padStart(2, '0')}m ${String(sec).padStart(2, '0')}s`;
}

/**
 * The milestone ladder for one plan: 0/N → N/N in exact 86,400-second steps.
 * Step i lands at started_at + i × 86,400 s, which is why step 7 of a 7-day
 * Starter plan is exactly 604,800 s (168 h) after activation.
 */
export function milestoneSteps(plan, now = Date.now()) {
  const start = sqlTime(plan.started_at);
  const end = sqlTime(plan.ends_at);
  const days = Math.max(1, Number(plan.duration_days) || 7);
  const dayMs = 86400000;
  // a whole-day cycle is stepped in exact 86,400 s units; anything else is divided evenly
  const stepMs = Math.abs(end - start - days * dayMs) < 3600000 ? dayMs : Math.max(1, (end - start) / days);
  const steps = [];
  for (let i = 0; i <= days; i++) {
    const at = start + i * stepMs;
    steps.push({
      step: i,
      total: days,
      at,
      pct: (i / days) * 100,
      seconds: Math.round((i * stepMs) / 1000),
      done: now >= at,
    });
  }
  return { steps, start, end, days, stepMs, matured: now >= end };
}

/** The recorded result for the cycle day a milestone closes, if any.
    Day N of a plan is the pool day the cycle started on + (N-1), so a row is
    matched by date — never by array position, which silently mislabels a day
    whenever an earlier cycle day has no row. */
export function creditedForStep(plan, step, stepMs, start) {
  const credited = Array.isArray(plan.daily_returns) ? plan.daily_returns : [];
  if (!(step > 0)) return null;
  const at = new Date(start + (step - 1) * stepMs).toISOString().slice(0, 10);
  return credited.find((r) => dayKey(r.day) === at) || null;
}

/** State of one milestone: completed only when its 24 h window has elapsed AND
    a result is recorded. A future step is pending and never carries a figure. */
export function milestoneState(plan, step, now = Date.now()) {
  const { steps, days, stepMs, start, end, matured } = milestoneSteps(plan, now);
  const st = steps[Math.max(0, Math.min(days, Number(step) || 0))];
  const final = step === days;
  const elapsed = now >= st.at;
  const row = creditedForStep(plan, step, stepMs, start);
  const settled = final && (plan.net_profit !== null && plan.net_profit !== void 0 || plan.status === 'completed');
  let status;
  if (final) status = matured ? (settled ? 'matured' : 'payout_pending') : 'pending';
  else if (step === 0) status = 'completed';
  else if (elapsed && row) status = 'completed';
  else if (elapsed) status = 'in_progress';
  else status = 'pending';
  let desc;
  if (step === 0) desc = 'Plan activated — counter starts at 0.00 profit';
  else if (final) {
    desc = status === 'matured' ? 'Plan matured — capital + net profit paid'
      : status === 'payout_pending' ? 'Plan matured — payout being prepared'
        : 'Plan matures — capital + profit ready for payout';
  } else desc = `Day ${step} ${status === 'completed' ? 'completed' : status === 'in_progress' ? 'in progress' : 'pending'}`;
  return {
    step, days, at: st.at, end, status, desc, final, matured,
    amount: status === 'completed' && row ? Number(row.amount) || 0 : null,
    day: row ? dayKey(row.day) : null,
    net: final && settled ? Number(plan.net_profit) || 0 : null,
    gross: final && settled && plan.gross_profit != null ? Number(plan.gross_profit) || 0 : null,
    fee: final && settled && plan.fee_amount != null ? Number(plan.fee_amount) || 0 : null,
    feePct: plan.fee_pct != null ? Number(plan.fee_pct) : null
  };
}

function roiCellHtml(s) {
  if (s.status === 'completed' && s.amount !== null) {
    return `<span class="apms-step-roi${s.amount < 0 ? ' is-neg' : ''}" title="Credited for ${esc(fmtDay(s.day))}">${s.amount < 0 ? '−' : '+'}${fmtUSD(Math.abs(s.amount))}</span>`;
  }
  if (s.status === 'matured' && s.net !== null) {
    const fee = s.fee ? ` · fee ${fmtUSD(s.fee, 2)}${s.feePct != null ? ` (${s.feePct}%)` : ''}` : '';
    return `<span class="apms-step-roi" title="Gross ${s.gross !== null ? fmtUSD(s.gross, 2) : '—'}${fee}">net +${fmtUSD(s.net)}</span>`;
  }
  return '';
}

export function milestonePanelHtml(plan, now = Date.now()) {
  const { steps, days } = milestoneSteps(plan, now);
  const rows = steps.map((st) => {
    const state = milestoneState(plan, st.step, now);
    const final = st.step === days;
    return `<li class="apms-step${final ? ' apms-final' : ''}${state.status === 'in_progress' ? ' current' : ''}" data-step="${st.step}" data-state="${state.status}">
      <span class="apms-dot"></span>
      <div class="apms-step-main">
        <div class="apms-step-h"><b>${st.step}/${days}</b><span data-desc>${esc(state.desc)}</span></div>
        <div class="apms-step-meta">${st.seconds.toLocaleString('en-US')} s counted${st.step ? ` · ${Math.round(st.seconds / 3600)} h` : ''}</div>
      </div>
      <span data-roi-cell>${roiCellHtml(state)}</span>
      <time class="apms-step-t" datetime="${new Date(st.at).toISOString()}">${fmtStamp(st.at)}</time>
    </li>`;
  }).join('');

  return `<div class="apms-head">
      <div>
        <div class="apms-title">Day milestones · ${esc(plan.plan || 'Plan')}</div>
        <div class="apms-sub" data-ms-sub>Day 0/${days} · 0% complete</div>
      </div>
      <span class="apms-badge" data-ms-badge>Running</span>
    </div>
    <div class="apms-progress"><i data-ms-bar style="width:0%"></i></div>
    <div class="apms-next" data-ms-next>Next milestone in —</div>
    <ol class="apms-list">${rows}</ol>`;
}

/** Mount a live milestone panel. A step becomes "completed" only when its
    ‎86,400 s block has elapsed AND a result is recorded; future steps stay
    pending with no figure, and an elapsed-but-unclosed day reads "in progress". */
export function renderMilestonePanel(host, plan) {
  if (!host) return null;
  const bounds = milestoneSteps(plan, Date.now());
  if (!bounds.start || !bounds.end || bounds.end <= bounds.start) {
    host.innerHTML = '';
    return null;
  }
  host.classList.add('apms');
  host.innerHTML = milestonePanelHtml(plan, Date.now());

  const sub = host.querySelector('[data-ms-sub]');
  const badge = host.querySelector('[data-ms-badge]');
  const bar = host.querySelector('[data-ms-bar]');
  const next = host.querySelector('[data-ms-next]');
  const rows = [...host.querySelectorAll('[data-step]')];

  const paintRow = (row, step, now) => {
    const s = milestoneState(plan, step, now);
    row.dataset.state = s.status;
    row.classList.toggle('done', s.status === 'completed' || s.status === 'matured');
    row.classList.toggle('current', s.status === 'in_progress' || s.status === 'payout_pending');
    row.classList.toggle('final-done', s.status === 'matured');
    const desc = row.querySelector('[data-desc]');
    if (desc) desc.textContent = s.desc;
    const cell = row.querySelector('[data-roi-cell]');
    if (!cell) return;
    cell.innerHTML = roiCellHtml(s);
  };

  let painted = -1;
  const tick = () => {
    if (!document.body.contains(host)) { clearInterval(timer); return; }
    const now = Date.now();
    const { steps, days, matured } = milestoneSteps(plan, now);
    const doneIndex = steps.filter((s) => s.done).length - 1;

    if (doneIndex !== painted) {
      painted = doneIndex;
      const pctDone = Math.min(100, (doneIndex / days) * 100);
      if (bar) bar.style.width = `${pctDone.toFixed(2)}%`;
      if (sub) {
        sub.textContent = matured
          ? `${days}/${days} · 100% complete`
          : `Day ${Math.max(0, doneIndex)}/${days} · ${pctDone.toFixed(2)}% complete`;
      }
      if (badge) {
        const settled = plan.net_profit !== null && plan.net_profit !== void 0 || plan.status === 'completed';
        badge.textContent = matured ? (settled ? 'Completed · paid' : 'Matured · payout pending') : 'Running';
        badge.className = `apms-badge${matured && settled ? ' apms-badge-done' : ''}`;
      }
    }
    rows.forEach((row, i) => paintRow(row, i, now));

    if (next) {
      if (matured) next.textContent = 'Cycle complete — 100% reached, profit locked and queued for payout.';
      else {
        const upcoming = steps.find((s) => !s.done);
        next.textContent = upcoming
          ? `Next milestone ${upcoming.step}/${days} in ${shortClock(upcoming.at - now)}`
          : '';
      }
    }
  };

  tick();
  const timer = setInterval(tick, 1000);
  host._apMsStop = () => clearInterval(timer);
  return { stop: () => clearInterval(timer) };
}

/* ------------------------------------------------------------------ card */

export async function renderLedgerCard(host, { days = 30, showPlans = true, height = 208, publicView = false } = {}) {
  if (!host) return null;
  const [revenue, me] = await Promise.all([
    api(`/api/revenue/series?days=${days}`).catch(() => null),
    api('/api/me').catch(() => ({ user: null })),
  ]);
  const rev = revenue || { series: [], up: true, total: 0, target: 0, today: null };
  const up = rev.up !== false;
  const series = rev.series || [];
  const upDays = series.filter((d) => NUM(d.net_return) >= 0).length;
  const bestDay = series.reduce((best, d) => (!best || NUM(d.net_return) > NUM(best.net_return) ? d : best), null);
  /* only the signed-in investor's own plans — never another account's */
  const uid = me && me.user && me.user.id;
  const plans = ((me && me.investments) || []).filter((i) => i.status === 'active' && (i.user_id == null || uid == null || Number(i.user_id) === Number(uid)));
  const latest = rev.latest || rev.today || null;
  const today = rev.today || null;
  const shown = today || latest;
  const cycleSettled = !!(rev.cycle && rev.cycle.settled);
  const cycleState = today ? (cycleSettled ? 'closed' : 'live') : '';
  const dayLabel = today ? "Today's revenue" : (latest ? `Latest revenue · ${fmtDay(latest.day)}` : 'Latest revenue');

  const total = NUM(me && me.todayEstimate);
  const perSecond = NUM(me && me.perSecond);
  const liveBase = NUM(me && me.liveEarnings);

  host.innerHTML = `
  <div class="aprev${up ? '' : ' down'}" data-aprev>
    <div class="aprev-head">
      <div class="aprev-total-wrap">
        <div class="aprev-total numeric" data-rev-total>${fmtUSD(rev.total, 2)}</div>
        <div class="aprev-total-lbl">cumulative revenue · last ${rev.series.length || days} days</div>
      </div>
      <span class="aprev-badge" title="${today ? `${cycleSettled ? "Today's cycle has closed (23:00 UTC)" : "Today's cycle is live — the desk settles at 23:00 UTC"}` : (latest ? `Latest closed cycle · ${fmtDay(latest.day)}` : 'No cycle has closed yet')}">
        <i class="aprev-live-dot"></i>${today ? `${up ? 'Profit today' : 'Loss today'} · ${cycleState}` : (latest ? (up ? 'Latest cycle in profit' : 'Latest cycle at a loss') : 'Awaiting cycle')}
      </span>
    </div>

    <div class="aprev-chart" data-rev-chart>${revenueChartSvg(rev.series, { up, target: NUM(rev.target), height })}</div>

    <div class="aprev-strip">
      <div class="aprev-strip-tile">
        <span class="aprev-strip-lbl">${dayLabel}</span>
        <b class="numeric">${shown ? fmtUSD(shown.revenue, 0) : '—'}</b>
      </div>
      <div class="aprev-strip-tile">
        <span class="aprev-strip-lbl">${today ? `Day result · ${cycleState}` : 'Latest day result'}</span>
        <b class="numeric ${shown && NUM(shown.net_return) < 0 ? 'aprev-neg' : 'aprev-pos'}">${shown ? `${NUM(shown.net_return) >= 0 ? '+' : ''}${NUM(shown.net_return).toFixed(2)}%` : '—'}</b>
      </div>
      ${publicView ? `<div class="aprev-strip-tile">
        <span class="aprev-strip-lbl">Best day</span>
        <b class="numeric aprev-pos">${bestDay ? `+${NUM(bestDay.net_return).toFixed(2)}%` : '—'}</b>
      </div>
      <div class="aprev-strip-tile">
        <span class="aprev-strip-lbl">Days in profit</span>
        <b class="numeric">${upDays}/${rev.series.length || days}</b>
      </div>` : `<div class="aprev-strip-tile">
        <span class="aprev-strip-lbl">Your live earnings</span>
        <b class="numeric" data-live-total>${fmtUSD(liveBase, 4)}</b>
      </div>
      <div class="aprev-strip-tile">
        <span class="aprev-strip-lbl">Today's estimate</span>
        <b class="numeric" data-today-live>${fmtUSD(total, 2)}</b>
      </div>`}
    </div>

    ${showPlans ? `
    <div class="aprev-plans">
      <div class="aprev-plans-h">
        <span>My active investment plans (<b data-plan-count>${plans.length}</b>)</span>
        <a href="/active-plans">Manage</a>
      </div>
      <div data-plan-list>
        ${plans.length ? plans.map(planRow).join('')
          : `<div class="aprev-no-plans">
               <b>No plan is running yet.</b>
               <span>Activate a strategy and this card starts counting your profit, second by second.</span>
               <a class="aprev-cta" href="/invest">Open a plan</a>
             </div>`}
      </div>
    </div>` : ''}
  </div>`;

  /* ------------------------------------------------------------- live tick */
  const card = host.querySelector('[data-aprev]');
  if (!card) return null;
  const rows = [...card.querySelectorAll('[data-plan]')];
  const totalActive = rows.reduce((s, r) => s + NUM(r.dataset.principal), 0);
  const liveTotalEl = card.querySelector('[data-live-total]');
  const todayEl = card.querySelector('[data-today-live]');
  const startedAt = Date.now();

  /* each plan earns its share of the day's pool: pool ÷ 86400 × (capital ÷ total capital),
     and falls back to the plan's own daily rate before the first pool cycle lands */
  rows.forEach((row) => {
    const principal = NUM(row.dataset.principal);
    const dailyPct = NUM(row.dataset.daily);
    const share = totalActive > 0 ? principal / totalActive : 0;
    const fromPool = (total / 86400) * share;
    row._ratePerSecond = fromPool > 0 ? fromPool : (principal * (dailyPct / 100)) / 86400;
    row._accrued = NUM(row.dataset.accrued);
  });

  const tick = () => {
    if (!document.body.contains(card)) { stop(); return; }
    const now = Date.now();

    if (liveTotalEl) liveTotalEl.textContent = fmtUSD(liveBase + perSecond * ((now - startedAt) / 1000), 4);
    if (todayEl) todayEl.textContent = fmtUSD(total + perSecond * ((now - startedAt) / 1000), 2);

    rows.forEach((row) => {
      const start = NUM(row.dataset.start);
      const end = NUM(row.dataset.end);
      const days = NUM(row.dataset.days) || 7;
      const totalSecs = Math.max(1, (end - start) / 1000);
      const doneSecs = Math.min(totalSecs, Math.max(0, (now - start) / 1000));
      const mature = now >= end;

      /* the counter runs off the wall clock (no drift when the tab sleeps)
         and locks at maturity, exactly like the payout engine */
      if (!mature) row._shown = row._accrued + row._ratePerSecond * ((now - startedAt) / 1000);
      else if (row._shown == null) row._shown = row._accrued;
      const shown = row._shown;

      const roiEl = row.querySelector('[data-roi]');
      const timerEl = row.querySelector('[data-timer]');
      const milestoneEl = row.querySelector('[data-milestone]');
      const barEl = row.querySelector('[data-bar]');

      if (roiEl) roiEl.textContent = roiText(shown);
      if (timerEl) timerEl.textContent = mature ? 'Cycle completed' : `⏱ ${countdown(end - now)} left`;
      if (milestoneEl) {
        /* a row with no start date must read Day 1, never a bogus Day 7/7 */
        const dayNow = start > 0 ? Math.min(days, Math.floor(doneSecs / 86400)) : 0;
        milestoneEl.textContent = `Day ${Math.max(1, dayNow || 1)}/${days}`;
      }
      if (barEl) barEl.style.width = `${Math.min(100, (doneSecs / totalSecs) * 100).toFixed(2)}%`;
    });
  };

  tick();
  const timer = setInterval(tick, 1000);

  /* the revenue series only needs refreshing once in a while */
  const refresh = setInterval(async () => {
    if (!document.body.contains(card)) return;
    try {
      const fresh = await api(`/api/revenue/series?days=${days}`);
      if (!fresh || !fresh.series) return;
      const chartEl = card.querySelector('[data-rev-chart]');
      const totalEl = card.querySelector('[data-rev-total]');
      if (chartEl) chartEl.innerHTML = revenueChartSvg(fresh.series, { up: fresh.up !== false, target: NUM(fresh.target), height });
      if (totalEl) totalEl.textContent = fmtUSD(fresh.total, 2);
      card.classList.toggle('down', fresh.up === false);
    } catch (_) { /* offline: keep the last curve */ }
  }, 5 * 60000);

  const stop = () => { clearInterval(timer); clearInterval(refresh); };
  host._apLedgerStop = stop;
  return { stop, refresh: tick };
}

/* ----------------------------------------------------------------- styles */

export function injectLedgerStyles() {
  if (document.getElementById('ap-ledger-style')) return;
  const st = document.createElement('style');
  st.id = 'ap-ledger-style';
  st.textContent = `
  .aprev{border:1px solid #e6e8ee;border-radius:16px;background:#fff;padding:16px 16px 6px;box-shadow:0 1px 2px #1018280a,0 18px 40px -34px #10182859}
  .aprev-head{display:flex;align-items:flex-start;justify-content:space-between;gap:10px}
  .aprev-total{font-family:var(--font-display);font-size:24px;font-weight:700;letter-spacing:-.02em;line-height:1.1;color:#0f172a}
  .aprev-total-lbl{font-size:11px;color:#6b7280;margin-top:3px}
  .aprev-badge{display:inline-flex;align-items:center;gap:6px;font-size:10.5px;font-weight:600;border-radius:999px;padding:4px 9px;color:#0f9b6c;background:#e7f8f0;white-space:nowrap}
  .aprev.down .aprev-badge{color:#c53434;background:#fdeaea}
  .aprev-live-dot{width:6px;height:6px;border-radius:99px;background:currentColor;box-shadow:0 0 0 0 currentColor;animation:aprev-pulse 1.9s infinite}
  .aprev.down .aprev-live-dot{animation:none;opacity:.9}
  @keyframes aprev-pulse{0%{box-shadow:0 0 0 0 #10b98166}70%{box-shadow:0 0 0 7px #10b98100}100%{box-shadow:0 0 0 0 #10b98100}}
  .aprev-chart{margin-top:8px;height:auto}
  .aprev-svg{width:100%;height:208px;display:block}
  @media(max-width:640px){.aprev-svg{height:172px}}
  .aprev-empty{border:1px dashed #dbe1ea;border-radius:12px;padding:26px 14px;text-align:center;font-size:11.5px;color:#6b7280;background:#fbfcfe}
  .aprev-strip{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:6px 0 14px}
  @media(min-width:640px){.aprev-strip{grid-template-columns:repeat(4,minmax(0,1fr))}}
  .aprev-strip-tile{background:#f7f9fc;border:1px solid #eef1f6;border-radius:10px;padding:8px 10px;min-width:0}
  .aprev-strip-lbl{display:block;font-size:9px;letter-spacing:.06em;text-transform:uppercase;color:#8b93a1;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .aprev-strip-tile b{display:block;margin-top:2px;font-size:13.5px;font-weight:700;color:#0f172a}
  .aprev-pos{color:#0f9b6c!important}
  .aprev-neg{color:#c53434!important}
  .aprev-plans{border-top:1px solid #eef1f6;padding-top:11px;padding-bottom:10px}
  .aprev-plans-h{display:flex;align-items:center;justify-content:space-between;font-size:10px;letter-spacing:.06em;text-transform:uppercase;color:#8b93a1;font-weight:700;margin-bottom:9px}
  .aprev-plans-h a{color:#1a6def;text-transform:none;letter-spacing:0;font-weight:600;font-size:11px}
  .aprev-plan{display:flex;align-items:center;gap:12px;background:#f7f9fc;border:1px solid #eef1f6;border-radius:11px;padding:10px 12px;margin-bottom:8px}
  .aprev-plan-main{flex:1;min-width:0}
  .aprev-plan-h{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
  .aprev-dot{width:7px;height:7px;border-radius:99px;background:#10b981;box-shadow:0 0 6px #10b981;flex:none}
  .aprev-plan-name{font-size:12.5px;font-weight:700;color:#0f172a}
  .aprev-milestone{font-size:9.5px;font-weight:700;color:#1a6def;background:#e8f2ff;border-radius:99px;padding:2px 7px}
  .aprev-bar{height:5px;border-radius:99px;background:#e7ebf2;margin:6px 0 5px;overflow:hidden}
  .aprev-bar i{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,#1a6def,#10b981);transition:width .5s linear}
  .aprev-plan-meta{font-size:10px;color:#6b7280;line-height:1.4}
  .aprev-timer{color:#5b6ef5;font-variant-numeric:tabular-nums}
  .aprev-roi{text-align:right;flex:none}
  .aprev-roi-lbl{display:block;font-size:8.5px;letter-spacing:.08em;text-transform:uppercase;color:#8b93a1;font-weight:700}
  .aprev-roi b{display:block;font-size:14px;font-weight:800;color:#10b981;font-variant-numeric:tabular-nums;white-space:nowrap}
  .aprev-no-plans{display:flex;flex-direction:column;gap:4px;align-items:flex-start;background:#f7f9fc;border:1px dashed #dbe1ea;border-radius:11px;padding:12px 14px}
  .aprev-no-plans b{font-size:12px;color:#0f172a}
  .aprev-no-plans span{font-size:10.5px;color:#6b7280;line-height:1.45}
  .aprev-cta{margin-top:4px;font-size:11px;font-weight:600;color:#fff;background:#1a6def;border-radius:8px;padding:6px 11px}
  @media(prefers-reduced-motion:reduce){.aprev-live-dot{animation:none}.aprev-bar i{transition:none}}
  /* ---- 7-day milestone ladder ---- */
  .apms{border:1px solid #e6e8ee;border-radius:14px;background:#fff;padding:14px 14px 8px;margin-top:10px}
  .apms-head{display:flex;align-items:flex-start;justify-content:space-between;gap:10px}
  .apms-title{font-family:var(--font-display);font-size:13px;font-weight:700;color:#0f172a}
  .apms-sub{font-size:11px;color:#6b7280;margin-top:2px}
  .apms-badge{flex:none;font-size:10px;font-weight:700;letter-spacing:.02em;border-radius:999px;padding:3px 9px;color:#1a6def;background:#e8f2ff;white-space:nowrap}
  .apms-badge-done{color:#0f9b6c;background:#e7f8f0}
  .apms-progress{height:6px;border-radius:99px;background:#eef1f6;overflow:hidden;margin:10px 0 6px}
  .apms-progress i{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,#1a6def,#10b981);transition:width .6s ease}
  .apms-next{font-size:10px;color:#8b93a1;margin-bottom:8px;font-variant-numeric:tabular-nums}
  .apms-list{position:relative;padding-left:2px}
  .apms-step{position:relative;display:flex;align-items:flex-start;gap:9px;padding:7px 0 7px 2px;border-top:1px solid #f1f3f7}
  .apms-step:first-child{border-top:0}
  .apms-dot{position:relative;z-index:1;flex:none;width:13px;height:13px;border-radius:99px;border:2px solid #dbe1ea;background:#fff;margin-top:2px}
  .apms-step.done .apms-dot{border-color:#10b981;background:#10b981}
  .apms-step.done .apms-dot:after{content:"";position:absolute;left:2.5px;top:0.5px;width:4px;height:7px;border:1.6px solid #fff;border-top:0;border-left:0;transform:rotate(45deg)}
  .apms-step.current .apms-dot{border-color:#1a6def;background:#fff;box-shadow:0 0 0 3px #1a6def1f}
  .apms-step.current .apms-dot:after{content:"";position:absolute;inset:2px;border-radius:99px;background:#1a6def;animation:apms-blink 1.6s infinite}
  .apms-step.final-done .apms-dot{border-color:#f0b429;background:#f0b429;box-shadow:0 0 0 3px #f0b42924}
  .apms-step.final-done .apms-dot:after{content:"";position:absolute;left:2.5px;top:0.5px;width:4px;height:7px;border:1.6px solid #fff;border-top:0;border-left:0;transform:rotate(45deg)}
  @keyframes apms-blink{0%,100%{opacity:1}50%{opacity:.35}}
  .apms-step-main{flex:1;min-width:0}
  .apms-step-h{display:flex;flex-wrap:wrap;align-items:baseline;gap:6px;font-size:11.5px;color:#5b6270;line-height:1.25}
  .apms-step-h b{font-size:11.5px;font-weight:800;color:#0f172a;font-variant-numeric:tabular-nums}
  .apms-step.done .apms-step-h b{color:#0f9b6c}
  .apms-step.current .apms-step-h b{color:#1a6def}
  .apms-step.final-done .apms-step-h b{color:#b07d0a}
  .apms-step-meta{font-size:9.5px;color:#9aa1ad;margin-top:2px;font-variant-numeric:tabular-nums}
  .apms-step-t{flex:none;font-size:9.5px;color:#8b93a1;text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums;margin-top:1px}
  .apms-step.done .apms-step-t{color:#0f9b6c}
  .apms-step.current .apms-step-t{color:#1a6def;font-weight:700}
  .apms-step.pending .apms-step-t{color:#b3b9c4}
  .apms-step-roi{flex:none;margin-left:auto;align-self:center;font-size:10.5px;font-weight:800;color:#0f9b6c;font-variant-numeric:tabular-nums;white-space:nowrap;margin-top:1px}
  .apms-step-roi.is-neg{color:#c53434}
  @media(max-width:520px){
    .apms-step{flex-wrap:wrap}
    .apms-step-t{width:100%;text-align:left;padding-left:22px;margin-top:-2px}
  }
  @media(prefers-reduced-motion:reduce){.apms-step.current .apms-dot:after{animation:none}.apms-progress i{transition:none}}
  `;
  document.head.appendChild(st);
}
