/* =========================================================================
   Assetpulse admin — Trade Portal command centre (v9)
   · KPIs: capital deployed, active deals, today's realised turnup,
     investor payout coverage, the 70/20/10 slice of the last cycle
   · Bots: both sides, autonomy switches, limits, partner keys
   · Live bot feed (admin-only ticker of completed deals and pool moves)
   ========================================================================= */
import { api, toast, esc, fmtUSD, pct, dateShort } from './app.js?v=62';

const money = (n, d = 2) => fmtUSD(Number(n) || 0, d);


/* ---------------------------------------------------------------- payout pool
   70% investor pool · 20% liquidity reserve · 10% treasury, per settled day,
   plus the per-plan daily return and what each plan pays at maturity. */
function donut(inv, res, tre) {
  const total = (Number(inv) || 0) + (Number(res) || 0) + (Number(tre) || 0);
  if (total <= 0) {
    return `<div style="width:64px;height:64px;border-radius:50%;background:conic-gradient(#e6ebf2 0 100%)"></div>`;
  }
  const a = (Number(inv) / total) * 100;
  const b = a + (Number(res) / total) * 100;
  return `<div style="position:relative;width:64px;height:64px;border-radius:50%;
      background:conic-gradient(#1a6def 0 ${a}%, #16a34a ${a}% ${b}%, #c8a24a ${b}% 100%)">
      <div style="position:absolute;inset:11px;border-radius:50%;background:#fff"></div></div>`;
}

function payoutCard(p) {
  if (!p || !p.ok) return `<div class="card p-4"><h2 class="display text-[13.5px] font-bold">Payout pool · 70 / 20 / 10</h2>
    <p class="mt-1 text-[11.5px] text-muted">Apply <code>schema_v9.sql</code> and close a cycle to see the daily split.</p></div>`;
  const days = p.days || [];
  const plans = p.plans || [];
  const t = p.totals || {};
  const capOn = Number(p.cap && p.cap.pool_max_daily_rate) > 0;
  return `<div class="card p-4">
    <div class="flex flex-wrap items-start justify-between gap-2">
      <div>
        <h2 class="display text-[13.5px] font-bold">Payout pool · 70% investors / 20% reserve / 10% treasury</h2>
        <p class="mt-0.5 text-[11px] text-muted">Each settled day's net PnL is split three ways (70/20/10); the investor slice divided by active capital gives the day's pool rate, and every running plan earns principal × pool rate × its trade multiplier that day.</p>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <a class="pill ${capOn ? 'y' : 'g'}" href="/api/pool/chart.png" target="_blank" rel="noopener" title="Server-rendered daily payout-pool analysis chart (PNG)">${capOn ? 'daily cap ' + pct(Number(p.cap.pool_max_daily_rate) * 100, 2) : 'daily cap OFF — pool paid in full'} · chart PNG</a>
      </div>
    </div>

    <div class="mt-3 grid gap-2 sm:grid-cols-3">
      ${(days.length ? days : [null]).slice(0, 3).map((d) => d ? `<div class="rounded-xl border border-line p-3">
        <div class="flex items-center gap-3">
          ${donut(d.investor_pool, d.reserve, d.treasury)}
          <div>
            <div class="text-[10px] uppercase tracking-wide text-muted font-bold">${esc(d.day)}</div>
            <div class="numeric text-[13px] font-bold">${money(d.investor_pool)}</div>
            <div class="text-[10px] text-muted">investor pool · rate ${pct((Number(d.pool_rate) || 0) * 100, 3)}</div>
          </div>
        </div>
        <div class="mt-2 grid grid-cols-3 gap-1 text-[10px]">
          <div><span class="text-blue font-bold">70%</span> ${money(d.investor_pool)}</div>
          <div><span class="text-green font-bold">20%</span> ${money(d.reserve)}</div>
          <div><span class="font-bold" style="color:#c8a24a">10%</span> ${money(d.treasury)}</div>
        </div>
        <div class="mt-1 text-[10px] text-muted">net ${money(d.net_pnl)} · capital ${money(d.active_capital)} · ${Number(d.distributed) === 1 ? 'distributed' : 'awaiting distribution'}</div>
      </div>` : '<div class="rounded-xl border border-line p-3 text-[11.5px] text-muted">No settled day yet — close a business day to record the split.</div>').join('')}
    </div>

    <div class="mt-4 overflow-x-auto">
      <table class="tbl w-full text-[11.5px]">
        <thead><tr>
          <th class="text-left">Plan</th><th class="text-left">Investor</th><th class="text-right">Principal</th>
          <th class="text-right">Day return</th><th class="text-right">Accrued</th><th class="text-right">At maturity</th><th class="text-right">Ends</th>
        </tr></thead>
        <tbody>
          ${plans.length ? plans.map((r) => `<tr>
            <td>${esc(r.plan)} <span class="text-[10px] text-muted">${r.daily_rate}%/${r.duration_days}d</span></td>
            <td class="text-muted">@${esc(r.username || '—')}</td>
            <td class="numeric text-right">${money(r.principal)}</td>
            <td class="numeric text-right text-blue">${money(r.daily_return)}</td>
            <td class="numeric text-right">${money(r.accrued)}${r.accrued_days ? ` <span class="text-[10px] text-muted">${r.accrued_days}d</span>` : ''}</td>
            <td class="numeric text-right font-semibold">${money(r.maturity_payout)}</td>
            <td class="text-right text-[10px] text-muted">${r.ends_at ? dateShort(r.ends_at) : '—'}</td>
          </tr>`).join('') : '<tr><td colspan="7" class="text-muted">No active plans.</td></tr>'}
        </tbody>
        <tfoot><tr class="font-semibold">
          <td colspan="2">Active book</td>
          <td class="numeric text-right">${money(t.principal)}</td>
          <td class="numeric text-right text-blue">${money(t.daily_return)}</td>
          <td class="numeric text-right">${money(t.accrued)}</td>
          <td class="numeric text-right">${money(t.maturity_payout)}</td><td></td>
        </tr></tfoot>
      </table>
    </div>
    <div class="mt-2 rounded-lg bg-page p-2.5 text-[10.5px] text-muted">
      Settled so far: <b>${p.settled ? p.settled.plans : 0}</b> plan(s) · capital <b>${money(p.settled && p.settled.principal)}</b> +
      profit <b>${money(p.settled && p.settled.profit)}</b> =
      <b>${money(p.settled && p.settled.payout)}</b> returned to Capital balances at maturity.
    </div>
  </div>` + '';
}

export async function renderPortal(panel) {
  panel.innerHTML = '<div class="h-40 skeleton"></div>';
  let data;
  try {
    data = await api('/api/admin/portal/overview');
  } catch (err) {
    panel.innerHTML = `<div class="card p-4"><h2 class="display text-[13.5px] font-bold">Trade portal</h2>
      <p class="mt-1 text-[12px] text-red-600">${esc(err.message)}</p>
      <p class="mt-2 text-[11px] text-muted">Apply <code>schema_book_v3.sql</code> to the <code>assetpulse_book</code> D1 database and <code>schema_v9.sql</code> to <code>assetpulse_database</code>.</p></div>`;
    return;
  }
  const payout = await api('/api/admin/portal/pool-days?limit=7').catch(() => null);
  const k = data.kpis || {};
  const bots = data.bots || [];
  const feed = data.feed || [];
  const pool = data.pool || [];
  const coverage = Number(k.coverage_ratio) || 0;
  const covColor = coverage >= 100 ? 'text-green' : coverage >= 70 ? 'text-amber-600' : 'text-red-600';

  panel.innerHTML = `
  <div class="space-y-3">
    <div class="card p-4">
      <div class="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 class="display text-[14px] font-bold">Trade portal · command centre</h2>
          <p class="mt-0.5 text-[11px] text-muted">Two-sided bot operations. The bots earn the day's revenue; the 70% investor slice is what pays user returns.</p>
        </div>
        <div class="flex flex-wrap gap-2">
          <button class="btn btn-ghost btn-sm" data-portal-run>Run bot cycle now</button>
          <button class="btn btn-ghost btn-sm" data-portal-mirror>Mirror closed cycle → investor pool</button>
          <button class="btn btn-dark btn-sm" data-portal-cycle>Close cycle &amp; pay investors</button>
        </div>
      </div>
      <div class="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        ${[
          ['Capital deployed', money(k.capital_deployed), `${k.active_deals || 0} active deal${(k.active_deals || 0) === 1 ? '' : 's'}`],
          ['Today realised', money(k.realised_today), `gross ${money(k.gross_today)} · fees ${money(k.fees_today)}`],
          ['Investor pool (last cycle)', money(k.investor_pool), k.last_cycle ? `cycle ${esc(k.last_cycle.day)}` : 'no closed cycle yet'],
          ['Coverage ratio', coverage >= 999 ? '∞' : pct(coverage, 0), `obligation ${money(k.investor_obligation)} · paid ${money(k.paid_today)} · carried ${money(k.carried_forward)}`],
        ].map(([l, v, h]) => `<div class="rounded-xl bg-page p-3">
          <div class="text-[9.5px] uppercase tracking-wide text-muted font-bold">${l}</div>
          <div class="display numeric mt-1 text-[16px] font-bold ${l === 'Coverage ratio' ? covColor : ''}">${v}</div>
          <div class="text-[10px] text-muted mt-0.5">${h}</div></div>`).join('')}
      </div>
      <div data-cycle-out class="mt-3"></div>
      ${k.last_cycle ? `<div class="mt-3 rounded-xl border border-line p-3">
        <div class="text-[11px] font-semibold">Last cycle ${esc(k.last_cycle.day)} · net PnL ${money(k.last_cycle.net_pnl)}</div>
        <div class="mt-2 grid grid-cols-3 gap-2 text-center">
          <div><div class="text-[9.5px] uppercase text-muted font-bold">Investor 70%</div><div class="numeric text-[13px] font-bold text-blue">${money(k.last_cycle.investor_pool)}</div></div>
          <div><div class="text-[9.5px] uppercase text-muted font-bold">Reserve 20%</div><div class="numeric text-[13px] font-bold">${money(k.last_cycle.reserve)}</div></div>
          <div><div class="text-[9.5px] uppercase text-muted font-bold">Treasury 10%</div><div class="numeric text-[13px] font-bold">${money(k.last_cycle.treasury)}</div></div>
        </div>
        <div class="mt-1 text-[10px] ${k.last_cycle.mirrored ? 'text-green' : 'text-amber-600'}">${k.last_cycle.mirrored ? 'mirrored to the investor pool' : 'not mirrored yet — use the button above'}</div>
      </div>` : ''}
    </div>

    <div class="card p-4">
      <div class="flex items-center justify-between">
        <h2 class="display text-[13.5px] font-bold">Bots (both sides)</h2>
        <span class="text-[10.5px] text-muted">${bots.length} registered · ${bots.filter((b) => Number(b.autonomy) === 1).length} autonomous</span>
      </div>
      <div class="mt-2 overflow-x-auto">
        <table class="tbl w-full text-[11.5px]">
          <thead><tr><th class="text-left">Bot</th><th class="text-left">Side</th><th class="text-right">Target</th><th class="text-right">Max deal</th><th class="text-center">Auto</th><th class="text-right">Actions</th></tr></thead>
          <tbody>${bots.map((b) => `<tr>
            <td><div class="font-semibold">${esc(b.name)}</div><div class="text-[10px] text-muted">${esc(b.handle)}${b.partner_name ? ' · ' + esc(b.partner_name) : ''}</div></td>
            <td><span class="risk-pill">${esc(b.side)}</span> <span class="text-[10px] text-muted">${esc(b.kind)}</span></td>
            <td class="numeric text-right">${pct(Number(b.target_margin) || 0, 1)}</td>
            <td class="numeric text-right">${money(b.max_deploy, 0)}</td>
            <td class="text-center"><input type="checkbox" data-bot-auto="${b.id}" ${Number(b.autonomy) === 1 ? 'checked' : ''} /></td>
            <td class="text-right"><button class="btn btn-ghost btn-sm" data-bot-limits="${b.id}">Limits</button>
              <button class="btn btn-ghost btn-sm" data-bot-key="${b.id}">Key</button></td>
          </tr>`).join('')}</tbody>
        </table>
      </div>
    </div>

    <div class="card p-4">
      <div class="flex items-center justify-between">
        <h2 class="display text-[13.5px] font-bold">Bot feed · admin only</h2>
        <span class="inline-flex items-center gap-1 text-[10px] text-muted"><span class="pulse-dot"></span>live</span>
      </div>
      <div class="mt-2 space-y-1.5" data-feed>
        ${feed.length ? feed.map(feedRow).join('') : '<div class="text-[11.5px] text-muted">No bot activity yet — run a bot cycle to see proposals and settlements.</div>'}
      </div>
    </div>

    ${payoutCard(payout)}

    <div class="card p-4">
      <h2 class="display text-[13.5px] font-bold">Investor pool ledger</h2>
      <div class="mt-2 overflow-x-auto">
        <table class="tbl w-full text-[11.5px]"><thead><tr><th class="text-left">Day</th><th class="text-right">Pool</th><th class="text-right">Active capital</th><th class="text-right">Rate</th><th class="text-right">Obligation</th><th class="text-center">Paid</th></tr></thead>
        <tbody>${pool.length ? pool.map((p) => `<tr>
          <td>${esc(p.day)}</td><td class="numeric text-right">${money(p.investor_pool)}</td>
          <td class="numeric text-right">${money(p.active_capital)}</td>
          <td class="numeric text-right">${pct((Number(p.pool_rate) || 0) * 100, 3)}</td>
          <td class="numeric text-right">${money((Number(p.active_capital) || 0) * (Number(p.pool_rate) || 0))}</td>
          <td class="text-center text-[10px] ${Number(p.distributed) === 1 ? 'text-green' : 'text-amber-600'}">${Number(p.distributed) === 1 ? 'yes' : 'pending'}</td>
        </tr>`).join('') : '<tr><td colspan="6" class="text-muted">No pool days recorded yet.</td></tr>'}</tbody></table>
      </div>
    </div>
  </div>`;

  const $ = (s) => panel.querySelector(s);

  $('[data-portal-run]') && ($('[data-portal-run]').onclick = async (e) => {
    const btn = e.currentTarget; btn.disabled = true;
    try { const r = await api('/api/admin/portal/run', { method: 'POST', body: '{}' }); toast(`Bot cycle done · ${r.proposed || 0} new proposal(s).`); }
    catch (err) { toast(err.message, 'err'); }
    renderPortal(panel);
  });

  $('[data-portal-cycle]') && ($('[data-portal-cycle]').onclick = async (e) => {
    const btn = e.currentTarget;
    if (!confirm('Close the current business day, mirror the 70% investor pool and pay the active plans now?')) return;
    btn.disabled = true;
    const label = btn.textContent;
    btn.textContent = 'Closing…';
    const out = $('[data-cycle-out]');
    try {
      const r = await api('/api/admin/portal/cycle', { method: 'POST', body: JSON.stringify({ bootstrap: true }) });
      if (r.ok === false) {
        if (out) out.innerHTML = `<div class="ap-note">${esc(r.hint || r.error || 'The cycle could not be closed.')}</div>`;
        toast(r.hint || r.error || 'Cycle not closed', 'err');
      } else {
        toast(`Cycle ${r.day} closed · ${r.pool.plans_paid} plan(s) paid ${money(r.pool.paid_total)}`);
        if (out) out.innerHTML = cycleReport(r);
      }
    } catch (err) { toast(err.message, 'err'); }
    btn.disabled = false;
    btn.textContent = label;
  });

  $('[data-portal-mirror]') && ($('[data-portal-mirror]').onclick = async (e) => {
    const btn = e.currentTarget; btn.disabled = true;
    try {
      const r = await api('/api/admin/portal/mirror', { method: 'POST', body: '{}' });
      toast(`Cycle ${r.ingest.day} mirrored · rate ${pct((r.ingest.pool_rate || 0) * 100, 3)} · paid ${money(r.distribution && r.distribution.paid)}`);
    } catch (err) { toast(err.message, 'err'); }
    renderPortal(panel);
  });

  panel.querySelectorAll('[data-bot-auto]').forEach((c) => (c.onchange = async () => {
    try {
      await api('/api/admin/portal/bots', { method: 'POST', body: JSON.stringify({ id: Number(c.dataset.botAuto), patch: { autonomy: c.checked } }) });
      toast(c.checked ? 'Bot is autonomous.' : 'Bot decisions are now manual.');
    } catch (err) { toast(err.message, 'err'); c.checked = !c.checked; }
  }));

  panel.querySelectorAll('[data-bot-key]').forEach((b) => (b.onclick = async () => {
    if (!confirm('Issue a new portal key for this bot? The previous key stops working.')) return;
    try {
      const r = await api('/api/admin/portal/bot-key', { method: 'POST', body: JSON.stringify({ id: Number(b.dataset.botKey) }) });
      alert(`Portal key for this bot (copy it now):\n\n${r.key}\n\nIt is used as the X-Bot-Key header on /api/portal/bot/*.`);
    } catch (err) { toast(err.message, 'err'); }
  }));

  panel.querySelectorAll('[data-bot-limits]').forEach((b) => (b.onclick = async () => {
    const id = Number(b.dataset.botLimits);
    const bot = bots.find((x) => Number(x.id) === id) || {};
    const margin = prompt(`Target margin % for ${bot.name || 'bot'}`, bot.target_margin ?? 4);
    if (margin === null) return;
    const maxDeploy = prompt('Largest single deal (USD)', bot.max_deploy ?? 50000);
    if (maxDeploy === null) return;
    try {
      await api('/api/admin/portal/bots', { method: 'POST', body: JSON.stringify({ id, patch: { target_margin: Number(margin), max_deploy: Number(maxDeploy) } }) });
      toast('Bot limits updated.');
      renderPortal(panel);
    } catch (err) { toast(err.message, 'err'); }
  }));

  /* live feed refresh — appends only, never rebuilds the page */
  const feedBox = $('[data-feed]');
  let lastId = feed.length ? Math.max(...feed.map((f) => Number(f.id) || 0)) : 0;
  const timer = setInterval(async () => {
    if (!document.body.contains(panel)) { clearInterval(timer); return; }
    try {
      const r = await api('/api/admin/portal/feed?limit=40');
      const fresh = (r.feed || []).filter((f) => Number(f.id) > lastId);
      if (!fresh.length || !feedBox) return;
      lastId = Math.max(...fresh.map((f) => Number(f.id)));
      feedBox.insertAdjacentHTML('afterbegin', fresh.reverse().map(feedRow).join(''));
      while (feedBox.children.length > 60) feedBox.lastElementChild.remove();
    } catch (_) {}
  }, 20000);
}

function feedRow(f) {
  const tone = f.kind === 'pool' ? 'text-blue' : f.kind === 'loan' ? 'text-green' : f.kind === 'decision' ? 'text-muted' : 'text-green';
  return `<div class="flex items-start gap-2 border-b border-line/60 py-1.5 last:border-0">
    <span class="mt-0.5 text-[10px] ${tone}">●</span>
    <div class="flex-1"><div class="text-[11.5px]">${esc(f.text)}</div>
    <div class="text-[9.5px] text-muted">${dateShort(f.created_at)}${f.amount ? ' · ' + money(f.amount) : ''}</div></div>
  </div>`;
}


function cycleReport(r) {
  const rows = r.payouts || [];
  const cov = r.coverage || {};
  const covOk = Number(cov.ratio) >= 100;
  return `<div class="rounded-xl border border-line p-3">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="text-[12px] font-bold">Cycle ${esc(r.day)} closed</div>
      <span class="badge-on">${money(r.pool.paid_total)} paid to ${r.pool.plans_paid} plan(s)</span>
    </div>
    <div class="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
      <div class="rounded-lg bg-page p-2"><div class="text-[9px] uppercase text-muted font-bold">Net PnL</div><div class="numeric text-[13px] font-bold">${money(r.cycle.net_pnl)}</div></div>
      <div class="rounded-lg bg-page p-2"><div class="text-[9px] uppercase text-muted font-bold">Investor pool (70%)</div><div class="numeric text-[13px] font-bold text-blue">${money(r.pool.investor_pool)}</div></div>
      <div class="rounded-lg bg-page p-2"><div class="text-[9px] uppercase text-muted font-bold">Active capital</div><div class="numeric text-[13px] font-bold">${money(r.pool.active_capital)}</div></div>
      <div class="rounded-lg bg-page p-2"><div class="text-[9px] uppercase text-muted font-bold">Pool rate</div><div class="numeric text-[13px] font-bold">${pct((r.pool.pool_rate || 0) * 100, 4)}</div></div>
    </div>
    <div class="mt-2 rounded-lg ${covOk ? 'bg-green/10' : 'bg-amber-50'} p-2 text-[11px]">
      <b>Coverage ratio ${Number(cov.ratio) >= 999 ? '∞' : pct(cov.ratio || 0, 0)}</b> — pool ${money(cov.investor_pool)} vs daily obligation ${money(cov.investor_obligation)}.
    </div>
    <div class="mt-2 overflow-x-auto">
      <table class="tbl w-full text-[11px]"><thead><tr><th class="text-left">User</th><th class="text-left">Plan</th><th class="text-right">Capital</th><th class="text-right">Rate</th><th class="text-right">Daily return</th></tr></thead>
      <tbody>${rows.length ? rows.map((x) => `<tr>
        <td>${esc(x.username || x.full_name || ('user ' + x.user_id))}</td>
        <td>${esc(x.plan)}</td>
        <td class="numeric text-right">${money(x.principal)}</td>
        <td class="numeric text-right">${pct((x.pool_rate || 0) * 100, 4)}</td>
        <td class="numeric text-right font-semibold text-blue">${money(x.amount)}</td>
      </tr>`).join('') : '<tr><td colspan="5" class="text-muted">No active plans were eligible for this day.</td></tr>'}</tbody></table>
    </div>
  </div>`;
}

/* =========================================================================
   2026-12-14 — index funding fee, capital sources, trade-centre results
   Three admin cards. Every figure is read from the API exactly as returned;
   a missing field hides its cell instead of printing undefined / NaN.
   ========================================================================= */

const numOrNull = (v) => (v === null || v === undefined || v === '' || !Number.isFinite(Number(v)) ? null : Number(v));
const signedMoney = (v) => {
  const n = numOrNull(v);
  if (n === null) return '—';
  return `${n > 0 ? '+' : n < 0 ? '−' : ''}$${Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};
const pnlTone = (v) => { const n = numOrNull(v); return n === null ? 'text-muted' : n < 0 ? 'text-red-600' : n > 0 ? 'text-green' : 'text-muted'; };
const sourceBadge = (src) => (src === 'company'
  ? '<span class="pill y">Company desk</span>'
  : '<span class="pill g">Real users</span>');

/* ------------------------------------------------ (A) capital sources */
export async function renderCapitalSourcesCard(host) {
  host.innerHTML = '<div class="h-40 skeleton"></div>';
  let data;
  try {
    data = await api('/api/admin/capital-sources?days=30');
  } catch (err) {
    host.innerHTML = `<div class="card p-4"><h2 class="display text-[13.5px] font-bold">How each day's active capital was sourced</h2>
      <p class="mt-1 text-[12px] text-red-600">${esc(err.message)}</p></div>`;
    return;
  }
  const days = data.days || [];
  const company = data.company_capital || {};
  const companyDays = days.filter((d) => d.capital_source === 'company').length;
  host.innerHTML = `<div class="card p-4">
    <div class="flex flex-wrap items-start justify-between gap-2">
      <div>
        <h2 class="display text-[13.5px] font-bold">How each day's active capital was sourced</h2>
        <p class="mt-0.5 text-[11px] text-muted">The investor pool is sized on real investors' active plan principal. Only when no real plan is running does the company desk's own capital size it — and the day is tagged so it can never be mistaken for investor money.</p>
      </div>
      <div class="flex flex-wrap items-center gap-1.5">
        ${companyDays ? `<span class="pill y">${companyDays} company-desk day${companyDays === 1 ? '' : 's'}</span>` : '<span class="pill g">all real-user days</span>'}
      </div>
    </div>
    ${numOrNull(company.amount) !== null ? `<div class="mt-2 rounded-lg bg-page p-2.5 text-[10.5px] text-muted">
      Company desk capital available today: <b class="text-ink">${money(company.amount)}</b>${company.note ? ` · ${esc(company.note)}` : ''}
    </div>` : ''}
    <div class="mt-3 space-y-2" data-cap-days>
      ${days.length ? days.map((d) => {
        const isCompany = d.capital_source === 'company';
        const contrib = Array.isArray(d.contributions) ? d.contributions : [];
        return `<div class="rounded-xl border ${isCompany ? 'border-[#f0e0b0] bg-[#fffdf5]' : 'border-line'} p-2.5" data-cap-day="${esc(d.day || '')}">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="flex flex-wrap items-center gap-1.5">
              <b class="text-[11.5px]">${esc(d.day || '—')}</b>
              ${sourceBadge(d.capital_source)}
              ${numOrNull(d.net_pnl) !== null && Number(d.net_pnl) < 0 ? '<span class="pill" style="background:#fde8e8;color:#b42318">loss day</span>' : ''}
            </div>
            <div class="text-[10.5px] text-muted">
              ${numOrNull(d.total_active_capital) !== null ? `total capital <b class="text-ink">${money(d.total_active_capital)}</b>` : ''}
              ${numOrNull(d.investor_pool) !== null ? ` · pool ${money(d.investor_pool)}` : ''}
              ${numOrNull(d.pool_rate) !== null ? ` · rate ${pct(Number(d.pool_rate) * 100, 3)}` : ''}
              ${numOrNull(d.net_pnl) !== null ? ` · net <b class="${pnlTone(d.net_pnl)}">${signedMoney(d.net_pnl)}</b>` : ''}
            </div>
          </div>
          <div class="mt-2 grid grid-cols-2 gap-2 text-[10.5px] sm:grid-cols-4">
            <div><span class="text-[9px] uppercase tracking-wide text-muted font-bold block">Real users</span><b class="${isCompany ? 'text-muted' : 'text-green'}">${numOrNull(d.capital_users) === null ? '—' : money(d.capital_users)}</b></div>
            <div><span class="text-[9px] uppercase tracking-wide text-muted font-bold block">Company desk</span><b class="${isCompany ? 'text-[#8a6d1f]' : 'text-muted'}">${numOrNull(d.capital_company) === null ? '—' : money(d.capital_company)}</b></div>
            <div><span class="text-[9px] uppercase tracking-wide text-muted font-bold block">Distributed</span><b>${d.distributed === true ? 'yes' : d.distributed === false ? 'pending' : '—'}</b></div>
            <div><span class="text-[9px] uppercase tracking-wide text-muted font-bold block">Carried in</span><b class="${pnlTone(d.carried_in)}">${numOrNull(d.carried_in) === null ? '—' : signedMoney(d.carried_in)}</b></div>
          </div>
          ${d.note ? `<div class="mt-1 text-[10px] text-muted">${esc(d.note)}</div>` : ''}
          ${contrib.length ? `<details class="mt-1.5">
            <summary class="cursor-pointer text-[10.5px] text-blue font-semibold">${contrib.length} active plan${contrib.length === 1 ? '' : 's'}${numOrNull(d.contributions_total) !== null ? ` · ${money(d.contributions_total)}` : ''}</summary>
            <div class="mt-1.5 divide-y divide-line/60">
              ${contrib.map((c) => `<div class="flex items-center justify-between gap-2 py-1 text-[10.5px]">
                <span>@${esc(c.handle || ('user ' + c.user_id))} <span class="text-muted">· ${esc(c.plan || '')}</span></span>
                <b class="numeric">${numOrNull(c.principal) === null ? '—' : money(c.principal)}</b>
              </div>`).join('')}
            </div>
          </details>` : (isCompany ? '<div class="mt-1 text-[10px] text-[#8a6d1f]">No real investor plans were active — the pool was sized on company desk capital.</div>' : '')}
        </div>`;
      }).join('') : '<div class="rounded-xl border border-line p-3 text-[11.5px] text-muted">No pool days recorded yet.</div>'}
    </div>
  </div>`;
}

/* ------------------------------------------------ (B) index funding fee */
export async function renderIndexFeeCard(host) {
  host.innerHTML = '<div class="h-40 skeleton"></div>';
  const load = async () => {
    let data;
    try {
      data = await api('/api/admin/index-funding');
    } catch (err) {
      host.innerHTML = `<div class="card p-4"><h2 class="display text-[13.5px] font-bold">Index funding fee</h2>
        <p class="mt-1 text-[12px] text-red-600">${esc(err.message)}</p></div>`;
      return;
    }
    paint(data);
  };
  const paint = (data) => {
    const plans = data.plans || [];
    const def = numOrNull(data.default_fee);
    const t = data.totals || {};
    host.innerHTML = `<div class="card p-4" data-index-fee>
      <div class="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 class="display text-[13.5px] font-bold">Index funding fee</h2>
          <p class="mt-0.5 text-[11px] text-muted">Deducted from profit only when a plan matures; capital is returned in full. Applied to new and running plans.</p>
        </div>
        <span class="pill ${def === 0 ? 'y' : 'g'}">default ${def === null ? '—' : def + '%'}</span>
      </div>
      <div class="mt-3 flex flex-wrap items-end gap-2">
        <div>
          <label class="text-[9.5px] uppercase tracking-wide text-muted font-bold block">Default fee (%)</label>
          <input class="field numeric" data-fee-default type="number" min="0" max="100" step="0.5" value="${def === null ? '' : def}" style="max-width:110px" />
        </div>
        <span class="text-[10px] text-muted pb-2">0 = waived · blank on a plan = inherit the default</span>
      </div>
      <div class="mt-3 overflow-x-auto">
        <table class="tbl w-full text-[11.5px]">
          <thead><tr><th class="text-left">Plan</th><th class="text-right">Override (%)</th><th class="text-right">Effective</th><th class="text-left">Source</th></tr></thead>
          <tbody>
            ${plans.length ? plans.map((p) => `<tr data-plan-fee="${esc(String(p.id || ''))}">
              <td>${esc(p.name || p.slug || ('Plan ' + p.id))}<div class="text-[10px] text-muted">${esc(p.slug || '')}</div></td>
              <td class="text-right"><input class="field numeric" data-fee-plan="${esc(String(p.id || ''))}" data-fee-slug="${esc(p.slug || '')}" type="number" min="0" max="100" step="0.5" value="${numOrNull(p.index_funding_fee) === null ? '' : p.index_funding_fee}" placeholder="inherit" style="max-width:100px;margin-left:auto" /></td>
              <td class="text-right numeric font-semibold">${numOrNull(p.effective_fee) === null ? '—' : p.effective_fee + '%'}</td>
              <td class="text-[10px] ${p.fee_source === 'plan' ? 'text-blue' : 'text-muted'}">${p.fee_source === 'plan' ? 'plan override' : 'default'}</td>
            </tr>`).join('') : '<tr><td colspan="4" class="text-muted">No plans yet.</td></tr>'}
          </tbody>
        </table>
      </div>
      <div class="mt-3 flex flex-wrap items-center gap-2">
        <button class="btn btn-dark btn-sm" data-fee-save>Save fees</button>
        <span class="text-[10px] text-muted">Settlement totals: ${numOrNull(t.settlements) ?? 0} plan(s) · gross profit ${money(t.gross_profit || 0)} · fee ${money(t.fee_amount || 0)} · capital ${money(t.capital || 0)} · net credited ${money(t.net_credited || 0)}</span>
      </div>
      ${(data.recent || []).length ? `<details class="mt-2">
        <summary class="cursor-pointer text-[10.5px] text-blue font-semibold">Recent settlements</summary>
        <div class="mt-1 divide-y divide-line/60">
          ${data.recent.slice(0, 12).map((r) => `<div class="flex flex-wrap items-center justify-between gap-2 py-1 text-[10.5px]">
            <span>${esc(r.plan_name || ('Investment #' + r.investment_id))} <span class="text-muted">· ${esc(r.day || '')}${r.reinvested ? ' · reinvested' : ''}</span></span>
            <span class="numeric">profit ${money(r.gross_profit)} → fee <b>${money(r.fee_amount)}</b> (${numOrNull(r.fee_pct) ?? 0}%) → net ${money(r.net_credited)}</span>
          </div>`).join('')}
        </div>
      </details>` : ''}
    </div>`;

    const save = host.querySelector('[data-fee-save]');
    if (save) save.onclick = async () => {
      const defEl = host.querySelector('[data-fee-default]');
      const defVal = defEl && defEl.value !== '' ? Number(defEl.value) : null;
      if (defVal !== null && (!Number.isFinite(defVal) || defVal < 0 || defVal > 100)) return toast('Default fee must be between 0 and 100.', 'err');
      const plans = [];
      host.querySelectorAll('[data-fee-plan]').forEach((el) => {
        const raw = String(el.value || '').trim();
        if (raw === '') return; // leave the plan inheriting the default
        const v = Number(raw);
        if (!Number.isFinite(v) || v < 0 || v > 100) { toast('Every plan fee must be between 0 and 100.', 'err'); return; }
        plans.push({ id: Number(el.dataset.feePlan) || null, slug: el.dataset.feeSlug || null, index_funding_fee: v });
      });
      if ([...host.querySelectorAll('[data-fee-plan]')].some((el) => String(el.value || '').trim() !== '' && !(Number(el.value) >= 0 && Number(el.value) <= 100))) return;
      save.disabled = true;
      try {
        await api('/api/admin/index-funding', { method: 'POST', body: JSON.stringify({ default_fee: defVal, plans }) });
        toast('Fees saved.');
        await load();
      } catch (err) {
        toast(err.message, 'err');
        save.disabled = false;
      }
    };
  };
  await load();
}

/* ------------------------------------------------ (C) trade results */
export async function renderTradeResultsCard(host) {
  host.innerHTML = '<div class="h-40 skeleton"></div>';
  let data;
  try {
    data = await api('/api/admin/trade-results?days=30');
  } catch (err) {
    host.innerHTML = `<div class="card p-4"><h2 class="display text-[13.5px] font-bold">Trade centre deals &amp; results</h2>
      <p class="mt-1 text-[12px] text-red-600">${esc(err.message)}</p></div>`;
    return;
  }
  const days = data.days || [];
  const t = data.totals || {};
  host.innerHTML = `<div class="card p-4">
    <div class="flex flex-wrap items-start justify-between gap-2">
      <div>
        <h2 class="display text-[13.5px] font-bold">Trade centre deals &amp; results</h2>
        <p class="mt-0.5 text-[11px] text-muted">Every settled deal, its segment and its signed result. Losses are real: a day's net P&amp;L can close negative and is carried by the desk.</p>
      </div>
      <div class="flex flex-wrap items-center gap-1.5 text-[10.5px]">
        <span class="pill g">${numOrNull(t.wins) ?? 0} won</span>
        <span class="pill" style="background:#fde8e8;color:#b42318">${numOrNull(t.losses) ?? 0} lost</span>
        <span class="pill">${numOrNull(t.flats) ?? 0} flat</span>
        <span class="text-muted">win rate ${numOrNull(t.win_rate) === null ? '—' : pct(t.win_rate, 1)} · net <b class="${pnlTone(t.net_pnl)}">${signedMoney(t.net_pnl)}</b></span>
      </div>
    </div>
    <div class="mt-3 space-y-2">
      ${days.length ? days.map((d) => `<div class="rounded-xl border border-line p-2.5" data-trade-day="${esc(d.day || '')}">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <b class="text-[11.5px]">${esc(d.day || '—')}</b>
          <div class="text-[10.5px] text-muted">
            ${numOrNull(d.wins) === null ? '' : `${d.wins}W / ${d.losses || 0}L / ${d.flats || 0}F`}
            ${numOrNull(d.win_rate) === null ? '' : ` · ${pct(d.win_rate, 1)} win rate`}
            ${numOrNull(d.net_pnl) === null ? '' : ` · net <b class="${pnlTone(d.net_pnl)}">${signedMoney(d.net_pnl)}</b>`}
            ${numOrNull(d.pnl) === null ? '' : ` · deals ${signedMoney(d.pnl)}`}
          </div>
        </div>
        ${(d.deals || []).length ? `<div class="mt-1.5 divide-y divide-line/60">
          ${d.deals.map((x) => `<div class="flex flex-wrap items-center justify-between gap-2 py-1 text-[10.5px]">
            <span class="min-w-0">${esc(x.label || 'Deal')} <span class="text-muted">· ${esc(x.segment || '—')}</span></span>
            <span class="flex items-center gap-2">
              <span class="numeric text-muted">${numOrNull(x.capital) === null ? '' : money(x.capital)}</span>
              <b class="numeric ${pnlTone(x.pnl)}">${signedMoney(x.pnl)}</b>
              <span class="pill ${x.status === 'loss' ? '' : x.status === 'win' ? 'g' : ''}" ${x.status === 'loss' ? 'style="background:#fde8e8;color:#b42318"' : ''}>${x.status === 'loss' ? 'LOST' : x.status === 'win' ? 'WON' : 'FLAT'}</span>
            </span>
          </div>`).join('')}
        </div>` : '<div class="mt-1 text-[10.5px] text-muted">No settled deals this day.</div>'}
      </div>`).join('') : '<div class="rounded-xl border border-line p-3 text-[11.5px] text-muted">No settled deals in the last 30 days.</div>'}
    </div>
    ${data.error ? `<div class="mt-2 text-[10.5px] text-red-600">${esc(data.error)}</div>` : ''}
  </div>`;
}
