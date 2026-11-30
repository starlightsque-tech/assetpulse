/* Assetpulse — Business & Trade Center: admin trade-book view.
 * Renders inside the existing admin panel. Admin-only: every request goes to
 * /api/admin/book/*, which the Worker guards with requireAdmin(). Reads and
 * writes the separate BOOK_DB database. No investor balances are involved. */

import { api, toast, esc, fmtUSD, fmtNum, dateShort } from './app.js?v=44';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

const badge = (s) => {
  const map = {
    proposed: 'badge-on', active: 'badge-live', settled: 'badge-live', cancelled: 'badge-warn',
    repaid: 'badge-live', due: 'badge-warn', verified: 'badge-live', loss: 'badge-warn',
  };
  return `<span class="${map[s] || 'badge-on'}">${esc(String(s).replace(/_/g, ' '))}</span>`;
};

const kpi = (label, value, note = '', cls = '') =>
  `<div class="card p-4"><div class="label-xs">${esc(label)}</div>
     <div class="display mt-1.5 text-[20px] font-bold numeric ${cls}">${value}</div>
     <div class="mt-0.5 text-[10.5px] text-muted">${note}</div></div>`;

const KIND_LABEL = { trade: 'Trade', real_estate: 'Real estate', loan: 'Loan' };
const PARTNER_LABEL = {
  trade_merchant: 'Trade merchant', real_estate: 'Real estate', lender: 'Lender', borrower: 'Borrower',
};

export async function renderBook(panel, tab = 'desk') {
  panel.innerHTML = '<div class="h-40 skeleton"></div>';
  const base = '/api/admin/book';
  let data;
  try {
    data = await loadAll(base, tab);
  } catch (err) {
    panel.innerHTML = `<div class="card p-4"><h2 class="display text-[13.5px] font-bold">Trade book</h2>
      <p class="mt-1 text-[12px] text-red-600">${esc(err.message)}</p>
      <p class="mt-2 text-[11px] text-muted">The book database is separate from the investor database. If this is the first run, apply <code>schema_book.sql</code> to the <code>assetpulse_book</code> D1 database.</p></div>`;
    return;
  }

  panel.innerHTML = `
    <div class="space-y-3">
      <div class="card p-4">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 class="display text-[13.5px] font-bold">Business &amp; Trade Center — internal book</h2>
            <p class="mt-0.5 text-[11px] text-muted">Real deal and treasury bookkeeping on its own database. Independent of investor balances: no deposits, withdrawals or payouts are posted here.</p>
          </div>
          <div class="flex flex-wrap gap-1.5">
            <button class="btn ${tab === 'desk' ? 'btn-dark' : 'btn-ghost'} btn-sm" data-btab="desk">Deal desk</button>
            <button class="btn ${tab === 'loans' ? 'btn-dark' : 'btn-ghost'} btn-sm" data-btab="loans">Loans</button>
            <button class="btn ${tab === 'treasury' ? 'btn-dark' : 'btn-ghost'} btn-sm" data-btab="treasury">Treasury</button>
            <button class="btn ${tab === 'ledger' ? 'btn-dark' : 'btn-ghost'} btn-sm" data-btab="ledger">Ledger &amp; feed</button>
          </div>
        </div>
      </div>
      <div data-bbody></div>
    </div>`;

  $$('[data-btab]').forEach((b) => (b.onclick = () => renderBook(panel, b.dataset.btab)));

  const body = $('[data-bbody]', panel);
  body.innerHTML = tab === 'treasury' ? treasuryHtml(data) : tab === 'loans' ? loansHtml(data) : tab === 'ledger' ? ledgerHtml(data) : deskHtml(data);

  wire(panel, tab, data, base);
}

async function loadAll(base, tab) {
  const need = {
    desk: ['overview', 'partners', 'deals', 'portal'],
    loans: ['loans', 'partners', 'portal'],
    treasury: ['overview', 'runs', 'turnup', 'portal'],
    ledger: ['turnup', 'feed', 'audit', 'runs'],
  }[tab] || ['overview'];

  const entries = await Promise.all(need.map((k) => api(`${base}/${k}`).then((r) => [k, r])));
  return Object.fromEntries(entries);
}

/* ------------------------------------------------------------------- views */

function deskHtml(d) {
  const o = d.overview || {};
  const deals = d.deals?.deals || [];
  const partners = d.partners?.partners || [];

  return `
    <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      ${kpi('Capital deployed', fmtUSD(o.capital_deployed || 0), `${o.active_deals || 0} active · ${o.proposed_deals || 0} proposed`)}
      ${kpi('Active deals value', fmtUSD(o.active_deals_value || 0), `loan book ${fmtUSD(o.loan_book || 0)}`)}
      ${kpi('Open cycle turnup', fmtUSD(o.cycle?.gross_in || 0), `${o.cycle?.date || '—'} · fees ${fmtUSD(o.cycle?.fees || 0)}`)}
      ${kpi('Open cycle net PnL', fmtUSD(o.cycle?.net_pnl || 0), (o.cycle?.net_pnl || 0) >= 0 ? 'positive cycle' : 'loss cycle', (o.cycle?.net_pnl || 0) < 0 ? 'text-red-600' : '')}
    </div>

    ${portalCard(d.portal)}

    <div class="mt-3 grid gap-3 lg:grid-cols-2">
      <div class="card p-4">
        <h2 class="display text-[13px] font-bold">Record a deal</h2>
        <p class="mt-0.5 text-[11px] text-muted">Commercial trade, real-estate deal or loan contract.</p>
        <form data-deal-form class="mt-2">
          <label class="field-label">Counterparty</label>
          <select class="field" data-f-partner required>
            ${partners.map((p) => `<option value="${p.id}">${esc(p.name)} · ${esc(p.bot_handle)}</option>`).join('') || '<option value="">Add a partner first</option>'}
          </select>
          <div class="grid gap-2 sm:grid-cols-2">
            <div>
              <label class="field-label">Desk</label>
              <select class="field" data-f-kind>
                <option value="trade">Commercial trade</option>
                <option value="real_estate">Real estate</option>
                <option value="loan">Loan contract</option>
              </select>
            </div>
            <div>
              <label class="field-label">Capital deployed (USD)</label>
              <input class="field numeric" type="number" min="1" step="1" value="50000" data-f-principal required />
            </div>
          </div>
          <label class="field-label">Title</label>
          <input class="field" data-f-title placeholder="Copper parcel — 400t Rotterdam" maxlength="160" required />
          <div class="grid gap-2 sm:grid-cols-3">
            <div><label class="field-label">Expected margin %</label><input class="field numeric" type="number" step="0.1" value="4.5" data-f-margin /></div>
            <div><label class="field-label">Fee (USD)</label><input class="field numeric" type="number" min="0" step="1" value="500" data-f-fee /></div>
            <div><label class="field-label">Settles in (days)</label><input class="field numeric" type="number" min="1" max="365" value="30" data-f-days /></div>
          </div>
          <div class="mt-3 flex items-center gap-2">
            <button class="btn btn-dark btn-sm" type="submit">Record deal</button>
            <span class="text-[11px] text-red-600" data-deal-err></span>
          </div>
        </form>
      </div>

      <div class="card p-4">
        <h2 class="display text-[13px] font-bold">Counterparties</h2>
        <form data-partner-form class="mt-2">
          <div class="grid gap-2 sm:grid-cols-2">
            <div><label class="field-label">Name</label><input class="field" data-p-name placeholder="Meridian Commodities" maxlength="120" required /></div>
            <div><label class="field-label">Handle</label><input class="field" data-p-handle placeholder="bot.meridian" maxlength="60" /></div>
          </div>
          <div class="grid gap-2 sm:grid-cols-2">
            <div>
              <label class="field-label">Type</label>
              <select class="field" data-p-kind>
                ${Object.entries(PARTNER_LABEL).map(([v, l]) => `<option value="${v}">${l}</option>`).join('')}
              </select>
            </div>
            <div class="flex items-end"><button class="btn btn-ghost btn-sm w-full" type="submit">Add counterparty</button></div>
          </div>
          <span class="text-[11px] text-red-600" data-partner-err></span>
        </form>
        <div class="mt-3 divide-y divide-line">
          ${partners.map((p) => `<div class="flex items-center justify-between gap-2 py-2 text-[11.5px]">
            <div><b>${esc(p.name)}</b><div class="text-[10px] text-muted">${esc(p.bot_handle)} · ${esc(PARTNER_LABEL[p.kind] || p.kind)}</div></div>
            <div class="text-right"><div class="numeric">${fmtUSD(p.deployed || 0)}</div><div class="text-[10px] text-muted">${p.deals} deal(s)</div></div>
          </div>`).join('') || '<p class="py-2 text-[11px] text-muted">No counterparties yet.</p>'}
        </div>
      </div>
    </div>

    <div class="card p-4 mt-3">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h2 class="display text-[13px] font-bold">Deal book</h2>
        <div class="flex gap-1.5">
          <button class="btn btn-ghost btn-sm" data-run-desk>Run desk cycle</button>
        </div>
      </div>
      <div class="table-wrap mt-2">
        <table class="data">
          <thead><tr><th>#</th><th>Counterparty</th><th>Desk</th><th>Contract</th><th class="text-right">Capital</th><th class="text-right">Margin</th><th>Settles</th><th>Status</th><th></th></tr></thead>
          <tbody>
            ${deals.map((x) => `<tr>
              <td class="numeric">${x.id}</td>
              <td>${esc(x.partner_name)}<div class="text-[10px] text-muted">${esc(x.bot_handle)}</div></td>
              <td class="text-[11px]">${esc(KIND_LABEL[x.kind] || x.kind)}</td>
              <td class="text-[11px]">${esc(x.title)}</td>
              <td class="text-right numeric">${fmtUSD(x.principal, 0)}</td>
              <td class="text-right numeric">${Number(x.margin_pct).toFixed(1)}%</td>
              <td class="text-[10.5px]">${dateShort(x.settles_at)}</td>
              <td>${badge(x.status)}${x.realized_pnl !== null && x.realized_pnl !== undefined ? `<div class="text-[10px] ${Number(x.realized_pnl) < 0 ? 'text-red-600' : 'text-muted'}">${Number(x.realized_pnl) >= 0 ? '+' : ''}${fmtUSD(x.realized_pnl)}</div>` : ''}</td>
              <td class="text-right"><div class="flex justify-end gap-1">
                ${x.status === 'proposed' ? `<button class="btn btn-ghost btn-sm" data-sign="${x.id}">Sign</button>` : ''}
                ${x.status === 'active' ? `<button class="btn btn-dark btn-sm" data-settle="${x.id}">Settle</button>` : ''}
              </div></td>
            </tr>`).join('') || '<tr><td colspan="9" class="py-3 text-center text-[11px] text-muted">No deals recorded yet.</td></tr>'}
          </tbody>
        </table>
      </div>
    </div>`;
}

function portalCard(portal) {
  const balance = Number(portal?.balance || 0);
  const entries = portal?.entries || [];
  return `<div class="card p-4 mt-3">
    <div class="flex flex-wrap items-start justify-between gap-2">
      <div>
        <h2 class="display text-[13px] font-bold">Portal balance</h2>
        <p class="mt-0.5 text-[11px] text-muted">The desk's own working capital. Top it up here; the bots deploy it into deals and loans, and settlements pay it back. It is not investor money.</p>
      </div>
      <div class="text-right">
        <div class="display text-[22px] font-bold numeric ${balance < 0 ? 'text-red-600' : ''}">${fmtUSD(balance)}</div>
        <div class="text-[10px] text-muted">available to deploy</div>
      </div>
    </div>
    <form data-topup-form class="mt-3 flex flex-wrap items-end gap-2">
      <div style="min-width:170px;flex:0 0 auto"><label class="field-label">Top-up amount (USD)</label><input class="field numeric" type="number" min="100" step="100" placeholder="250000" data-topup-amount required /></div>
      <div style="flex:1 1 220px"><label class="field-label">Reference / note</label><input class="field" placeholder="Treasury transfer — ref 8842" data-topup-note maxlength="200" /></div>
      <div style="flex:0 0 auto"><button class="btn btn-dark btn-sm" type="submit">Add to portal</button></div>
      <span class="text-[11px] text-red-600 sm:col-span-3" data-topup-err></span>
    </form>
    <div class="mt-3 divide-y divide-line">
      ${entries.slice(0, 6).map((e) => `<div class="flex items-center justify-between gap-2 py-1.5 text-[11px]">
        <span>${esc(String(e.kind).replace(/_/g, ' '))}${e.ref_id ? ` <span class="text-muted">#${e.ref_id}</span>` : ''}<div class="text-[10px] text-muted">${dateShort(e.created_at)} · ${esc(e.created_by || '')}</div></span>
        <span class="numeric ${e.amount < 0 ? 'text-red-600' : 'text-green'}">${e.amount >= 0 ? '+' : ''}${fmtUSD(e.amount)}</span>
      </div>`).join('') || '<p class="py-2 text-[11px] text-muted">No portal movements yet — add working capital to start deploying.</p>'}
    </div>
  </div>`;
}

function loansHtml(d) {
  const loans = d.loans?.loans || [];
  const partners = d.partners?.partners || [];
  return `
    ${portalCard(d.portal)}
    <div class="grid gap-3 lg:grid-cols-2">
      <div class="card p-4">
        <h2 class="display text-[13px] font-bold">Record a loan</h2>
        <form data-loan-form class="mt-2">
          <label class="field-label">Borrower</label>
          <select class="field" data-l-partner required>
            ${partners.map((p) => `<option value="${p.id}">${esc(p.name)} · ${esc(PARTNER_LABEL[p.kind] || p.kind)}</option>`).join('') || '<option value="">Add a counterparty first</option>'}
          </select>
          <div class="grid gap-2 sm:grid-cols-3">
            <div><label class="field-label">Principal</label><input class="field numeric" type="number" min="1" step="1" value="50000" data-l-principal required /></div>
            <div><label class="field-label">Annual rate %</label><input class="field numeric" type="number" step="0.1" min="0.1" max="60" value="9" data-l-rate required /></div>
            <div><label class="field-label">Term (days)</label><input class="field numeric" type="number" min="1" max="730" value="90" data-l-term required /></div>
          </div>
          <label class="field-label">Purpose</label>
          <input class="field" data-l-purpose placeholder="SME receivables line" maxlength="200" />
          <div class="mt-3 flex items-center gap-2">
            <button class="btn btn-dark btn-sm" type="submit">Record loan</button>
            <span class="text-[11px] text-red-600" data-loan-err></span>
          </div>
        </form>
      </div>
      <div class="card p-4">
        <h2 class="display text-[13px] font-bold">Interest accrual</h2>
        <p class="mt-1 text-[11px] leading-relaxed text-muted">Active loans accrue <b>principal × annual rate ÷ 365</b> per day. Accrual is written once per loan per business day, so re-running it cannot double-count.</p>
        <button class="btn btn-ghost btn-sm mt-3" data-accrue>Accrue today's interest</button>
      </div>
    </div>

    <div class="card p-4 mt-3">
      <h2 class="display text-[13px] font-bold">Loan book</h2>
      <div class="table-wrap mt-2">
        <table class="data">
          <thead><tr><th>#</th><th>Borrower</th><th class="text-right">Principal</th><th class="text-right">Rate</th><th>Term</th><th class="text-right">Repaid</th><th>Status</th><th></th></tr></thead>
          <tbody>
            ${loans.map((l) => `<tr>
              <td class="numeric">${l.id}</td>
              <td>${esc(l.partner_name)}<div class="text-[10px] text-muted">${esc(l.purpose || '')}</div></td>
              <td class="text-right numeric">${fmtUSD(l.principal, 0)}</td>
              <td class="text-right numeric">${Number(l.annual_rate).toFixed(1)}%</td>
              <td class="text-[11px]">${l.term_days}d</td>
              <td class="text-right numeric">${fmtUSD(l.repaid || 0)}</td>
              <td>${badge(l.status)}</td>
              <td class="text-right"><button class="btn btn-ghost btn-sm" data-repay="${l.id}" data-outstanding="${Number(l.interest_outstanding || 0)}">Repay interest</button></td>
            </tr>`).join('') || '<tr><td colspan="8" class="py-3 text-center text-[11px] text-muted">No loans recorded yet.</td></tr>'}
          </tbody>
        </table>
      </div>
    </div>`;
}

function treasuryHtml(d) {
  const o = d.overview || {};
  const runs = d.runs?.runs || [];
  const rows = d.turnup?.rows || [];
  const buckets = o.buckets || {};
  const net = Math.max(0, Number(o.cycle?.net_pnl || 0));

  return `
    <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      ${kpi('Capital deployed', fmtUSD(o.capital_deployed || 0), `${o.active_deals || 0} active contract(s)`)}
      ${kpi('Open cycle net PnL', fmtUSD(o.cycle?.net_pnl || 0), `${o.cycle?.date || '—'} · gross ${fmtUSD(o.cycle?.gross_in || 0)}`)}
      ${kpi('Reserve coverage', `${((o.reserve_coverage || 0) * 100).toFixed(2)}%`, 'buffers ÷ deployed capital')}
      ${kpi('Portal balance', fmtUSD(d.portal?.balance || 0), 'desk working capital, topped up by admin')}
    </div>

    <div class="grid gap-3 sm:grid-cols-3 mt-3">
      ${kpi('Liquidity reserve', fmtUSD(buckets.reserve || 0), `${Number(o.ratios?.reserve || 0).toFixed(0)}% of net PnL`)}
      ${kpi('Company treasury', fmtUSD(buckets.treasury || 0), `${Number(o.ratios?.treasury || 0).toFixed(0)}% of net PnL`)}
      ${kpi('Redeployment pool', fmtUSD(buckets.redeploy || 0), `${Number(o.ratios?.redeploy || 0).toFixed(0)}% of net PnL`)}
    </div>

    <div class="grid gap-3 lg:grid-cols-2 mt-3">
      <div class="card p-4">
        <h2 class="display text-[13px] font-bold">Settlement ratios</h2>
        <p class="mt-0.5 text-[11px] text-muted">Applied to each cycle when it closes. Must total 100%.</p>
        <form data-ratio-form class="mt-2">
          <div class="grid gap-2 sm:grid-cols-3">
            <div><label class="field-label">Reserve %</label><input class="field numeric" type="number" min="0" max="100" step="1" value="${Number(o.ratios?.reserve || 0)}" data-r-reserve /></div>
            <div><label class="field-label">Treasury %</label><input class="field numeric" type="number" min="0" max="100" step="1" value="${Number(o.ratios?.treasury || 0)}" data-r-treasury /></div>
            <div><label class="field-label">Redeploy %</label><input class="field numeric" type="number" min="0" max="100" step="1" value="${Number(o.ratios?.redeploy || 0)}" data-r-redeploy /></div>
          </div>
          <div class="mt-3 flex items-center gap-2">
            <button class="btn btn-dark btn-sm" type="submit">Save ratios</button>
            <button class="btn btn-ghost btn-sm" type="button" data-close-cycle>Close cycle</button>
            <span class="text-[11px] text-red-600" data-ratio-err></span>
          </div>
        </form>
      </div>
      <div class="card p-4">
        <h2 class="display text-[13px] font-bold">This cycle&rsquo;s turnup — ${esc(d.turnup?.date || '')}</h2>
        <p class="mt-0.5 text-[11px] text-muted">Inflow ${fmtUSD(o.cycle?.gross_in || 0)} − losses ${fmtUSD(o.cycle?.losses || 0)} − fees ${fmtUSD(o.cycle?.fees || 0)} = <b>${fmtUSD(net)}</b></p>
        <div class="mt-2 max-h-[300px] overflow-y-auto">
          ${rows.slice(0, 40).map((r) => `<div class="flex items-center justify-between gap-2 border-b border-line/70 py-1.5 text-[11px]">
            <span>${esc(String(r.source).replace(/_/g, ' '))} <span class="text-muted">#${r.ref_id ?? '—'}</span></span>
            <span class="numeric ${r.amount < 0 ? 'text-red-600' : 'text-green'}">${Number(r.amount) >= 0 ? '+' : ''}${fmtUSD(r.amount)}</span>
          </div>`).join('') || '<p class="py-2 text-[11px] text-muted">No turnup recorded for this cycle yet.</p>'}
        </div>
      </div>
    </div>

    <div class="card p-4 mt-3">
      <h2 class="display text-[13px] font-bold">Closed cycles</h2>
      <div class="table-wrap mt-2">
        <table class="data">
          <thead><tr><th>Cycle</th><th class="text-right">Gross in</th><th class="text-right">Losses</th><th class="text-right">Fees</th><th class="text-right">Net PnL</th><th class="text-right">Reserve</th><th class="text-right">Treasury</th><th class="text-right">Redeploy</th></tr></thead>
          <tbody>
            ${runs.map((r) => `<tr>
              <td class="text-[11px]">${esc(r.cycle_date)}</td>
              <td class="text-right numeric">${fmtUSD(r.gross_in, 0)}</td>
              <td class="text-right numeric">${fmtUSD(r.losses, 0)}</td>
              <td class="text-right numeric">${fmtUSD(r.fees, 0)}</td>
              <td class="text-right numeric ${r.net_pnl < 0 ? 'text-red-600' : ''}">${fmtUSD(r.net_pnl)}</td>
              <td class="text-right numeric">${fmtUSD(r.reserve_amt, 0)}</td>
              <td class="text-right numeric">${fmtUSD(r.treasury_amt, 0)}</td>
              <td class="text-right numeric">${fmtUSD(r.redeploy_amt, 0)}</td>
            </tr>`).join('') || '<tr><td colspan="8" class="py-3 text-center text-[11px] text-muted">No cycles closed yet.</td></tr>'}
          </tbody>
        </table>
      </div>
    </div>`;
}

function ledgerHtml(d) {
  const rows = d.turnup?.rows || [];
  const feed = d.feed?.feed || [];
  const audit = d.audit?.audit || [];
  return `
    <div class="grid gap-3 lg:grid-cols-2">
      <div class="card p-4">
        <h2 class="display text-[13px] font-bold">Turnup — ${esc(d.turnup?.date || '')}</h2>
        <div class="mt-2 max-h-[300px] overflow-y-auto">
          <table class="data"><thead><tr><th>Source</th><th>Ref</th><th class="text-right">Amount</th><th>Recorded</th></tr></thead><tbody>
            ${rows.map((r) => `<tr><td class="text-[11px]">${esc(String(r.source).replace(/_/g, ' '))}</td><td class="numeric">${r.ref_id ?? '—'}</td>
              <td class="text-right numeric ${r.amount < 0 ? 'text-red-600' : ''}">${Number(r.amount) >= 0 ? '+' : ''}${fmtUSD(r.amount)}</td>
              <td class="text-[10px]">${dateShort(r.created_at)}</td></tr>`).join('') || '<tr><td colspan="4" class="py-3 text-center text-[11px] text-muted">Nothing recorded.</td></tr>'}
          </tbody></table>
        </div>
      </div>
      <div class="card p-4">
        <h2 class="display text-[13px] font-bold">Settled contracts</h2>
        <div class="mt-2 max-h-[300px] overflow-y-auto divide-y divide-line">
          ${feed.map((f) => `<div class="flex items-center justify-between gap-2 py-2 text-[11.5px]">
            <span>${esc(f.label)}<div class="text-[10px] text-muted">${dateShort(f.at)}</div></span>
            <span class="numeric ${f.amount < 0 ? 'text-red-600' : 'text-green'}">${f.amount >= 0 ? '+' : ''}${fmtUSD(f.amount)}</span>
          </div>`).join('') || '<p class="py-2 text-[11px] text-muted">No settled contracts yet.</p>'}
        </div>
      </div>
    </div>

    <div class="card p-4 mt-3">
      <h2 class="display text-[13px] font-bold">Audit trail</h2>
      <div class="table-wrap mt-2">
        <table class="data"><thead><tr><th>When</th><th>Actor</th><th>Action</th><th>Entity</th><th>Detail</th></tr></thead><tbody>
          ${audit.map((a) => `<tr>
            <td class="text-[10.5px]">${dateShort(a.created_at)}</td>
            <td class="text-[11px]">${esc(a.actor)}</td>
            <td class="text-[11px]">${esc(a.action)}</td>
            <td class="text-[11px]">${esc(a.entity || '—')}${a.entity_id ? ` #${a.entity_id}` : ''}</td>
            <td class="text-[10.5px] text-muted">${esc(a.detail || '')}</td>
          </tr>`).join('') || '<tr><td colspan="5" class="py-3 text-center text-[11px] text-muted">Nothing logged yet.</td></tr>'}
        </tbody></table>
      </div>
    </div>`;
}

/* ------------------------------------------------------------------ actions */

function wire(panel, tab, data, base) {
  const rerender = () => renderBook(panel, tab);
  const guard = async (btn, fn) => {
    const label = btn.textContent;
    btn.disabled = true;
    try {
      await fn();
    } catch (err) {
      toast(err.message, 'err');
      btn.disabled = false;
      btn.textContent = label;
    }
  };

  const dealForm = $('[data-deal-form]', panel);
  if (dealForm) {
    dealForm.onsubmit = (e) => {
      e.preventDefault();
      const errEl = $('[data-deal-err]', panel);
      errEl.textContent = '';
      guard($('button[type=submit]', dealForm), async () => {
        const r = await api(`${base}/deals`, {
          method: 'POST',
          body: JSON.stringify({
            partnerId: +$('[data-f-partner]', panel).value,
            kind: $('[data-f-kind]', panel).value,
            title: $('[data-f-title]', panel).value,
            principal: +$('[data-f-principal]', panel).value,
            marginPct: +$('[data-f-margin]', panel).value,
            fee: +$('[data-f-fee]', panel).value,
            settleInDays: +$('[data-f-days]', panel).value,
          }),
        }).catch((err) => {
          errEl.textContent = err.message;
          throw err;
        });
        toast(r.message);
        rerender();
      });
    };
  }

  const topupForm = $('[data-topup-form]', panel);
  if (topupForm) {
    topupForm.onsubmit = (e) => {
      e.preventDefault();
      const errEl = $('[data-topup-err]', panel);
      errEl.textContent = '';
      guard($('button[type=submit]', topupForm), async () => {
        const r = await api(`${base}/portal/topup`, { method: 'POST', body: JSON.stringify({
          amount: +$('[data-topup-amount]', panel).value,
          note: $('[data-topup-note]', panel).value,
        }) }).catch((err) => { errEl.textContent = err.message; throw err; });
        toast(r.message);
        rerender();
      });
    };
  }

  const partnerForm = $('[data-partner-form]', panel);
  if (partnerForm) {
    partnerForm.onsubmit = (e) => {
      e.preventDefault();
      const errEl = $('[data-partner-err]', panel);
      errEl.textContent = '';
      guard($('button[type=submit]', partnerForm), async () => {
        const r = await api(`${base}/partners`, {
          method: 'POST',
          body: JSON.stringify({
            name: $('[data-p-name]', panel).value,
            kind: $('[data-p-kind]', panel).value,
            botHandle: $('[data-p-handle]', panel).value,
          }),
        }).catch((err) => {
          errEl.textContent = err.message;
          throw err;
        });
        toast(r.message);
        rerender();
      });
    };
  }

  const loanForm = $('[data-loan-form]', panel);
  if (loanForm) {
    loanForm.onsubmit = (e) => {
      e.preventDefault();
      const errEl = $('[data-loan-err]', panel);
      errEl.textContent = '';
      guard($('button[type=submit]', loanForm), async () => {
        const r = await api(`${base}/loans`, {
          method: 'POST',
          body: JSON.stringify({
            partnerId: +$('[data-l-partner]', panel).value,
            principal: +$('[data-l-principal]', panel).value,
            annualRate: +$('[data-l-rate]', panel).value,
            termDays: +$('[data-l-term]', panel).value,
            purpose: $('[data-l-purpose]', panel).value,
          }),
        }).catch((err) => {
          errEl.textContent = err.message;
          throw err;
        });
        toast(r.message);
        rerender();
      });
    };
  }

  $$('[data-sign]', panel).forEach((b) => (b.onclick = () => guard(b, async () => {
    const r = await api(`${base}/deals/sign`, { method: 'POST', body: JSON.stringify({ id: +b.dataset.sign }) });
    toast(r.message);
    rerender();
  })));

  $$('[data-settle]', panel).forEach((b) => (b.onclick = () => guard(b, async () => {
    const r = await api(`${base}/deals/settle`, { method: 'POST', body: JSON.stringify({ id: +b.dataset.settle }) });
    toast(r.message);
    rerender();
  })));

  $$('[data-repay]', panel).forEach((b) => (b.onclick = () => guard(b, async () => {
    const amount = prompt('Interest repayment amount (USD):', Number(b.dataset.outstanding || 0).toFixed(2));
    if (amount === null) return;
    const r = await api(`${base}/loans/repay`, {
      method: 'POST',
      body: JSON.stringify({ loanId: +b.dataset.repay, amount: Number(amount), kind: 'interest' }),
    });
    toast(r.message);
    rerender();
  })));

  const accrue = $('[data-accrue]', panel);
  if (accrue) accrue.onclick = () => guard(accrue, async () => {
    const r = await api(`${base}/bots/cycle`, { method: 'POST', body: JSON.stringify({ closeDay: false }) });
    toast(`Interest accrued for ${r.interest?.loans || 0} active loan(s).`);
    rerender();
  });

  const runDesk = $('[data-run-desk]', panel);
  if (runDesk) runDesk.onclick = () => guard(runDesk, async () => {
    const r = await api(`${base}/bots/cycle`, { method: 'POST', body: JSON.stringify({ closeDay: false }) });
    toast(`Desk cycle: ${r.settled.length} settled · ${r.decisions.approved} accepted · ${r.decisions.declined} declined`);
    rerender();
  });

  const ratioForm = $('[data-ratio-form]', panel);
  if (ratioForm) {
    ratioForm.onsubmit = (e) => {
      e.preventDefault();
      const errEl = $('[data-ratio-err]', panel);
      errEl.textContent = '';
      guard($('button[type=submit]', ratioForm), async () => {
        const r = await api(`${base}/settings`, {
          method: 'POST',
          body: JSON.stringify({
            reserve: +$('[data-r-reserve]', panel).value,
            treasury: +$('[data-r-treasury]', panel).value,
            redeploy: +$('[data-r-redeploy]', panel).value,
          }),
        }).catch((err) => {
          errEl.textContent = err.message;
          throw err;
        });
        toast(r.message);
        rerender();
      });
    };
  }

  const closeBtn = $('[data-close-cycle]', panel);
  if (closeBtn) closeBtn.onclick = () => guard(closeBtn, async () => {
    const r = await api(`${base}/cycle/close`, { method: 'POST', body: JSON.stringify({}) });
    toast(r.message);
    rerender();
  });
}
