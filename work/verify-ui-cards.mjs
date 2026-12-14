/* Front-end render check for the pool-results card and the three new admin
   cards. The asset files are ES modules importing './app.js?v=61', which Node
   cannot resolve, so this harness strips the import and evaluates the real
   module body with the same helper bindings the browser provides. Rendered into
   a real DOM (jsdom), then the markup is asserted on.

   node work/verify-ui-cards.mjs
*/
import { readFileSync } from 'node:fs';
/* Minimal DOM surface: the render functions only set innerHTML, read it back and
   (in the fee editor) wire a button, so a stub is enough and keeps this check
   dependency-free. */
class El {
  constructor() { this._html = ''; this.onclick = null; }
  set innerHTML(v) { this._html = String(v); }
  get innerHTML() { return this._html; }
  querySelector() { return null; }
  querySelectorAll() { return []; }
}
const document = { body: { contains: () => true }, createElement: () => new El() };

const fmtUSD = (v, d = 2) => `$${(Number(v) || 0).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d })}`;
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pct = (v, d = 2) => `${(Number(v) || 0).toFixed(d)}%`;
const areaChart = () => '<svg></svg>';
const ICONS = { chevron: 'v', bolt: '*' };
const dateShort = (s) => String(s || '').slice(0, 10);
const compact = (v) => `$${Math.round(Number(v) || 0)}`;
const toast = () => {};
const calls = [];
let apiImpl = async () => ({});
const api = async (path, opts) => { calls.push(path); return apiImpl(path, opts); };

function loadModule(file, exportNames) {
  let src = readFileSync(file, 'utf8');
  src = src.replace(/^import[^\n]*\n/gm, '');
  src = src.replace(/^export\s+(?=(async\s+)?(function|const|let|var|class)\b)/gm, '');
  const names = exportNames.join(', ');
  const factory = new Function(
    'api', 'toast', 'esc', 'fmtUSD', 'pct', 'areaChart', 'ICONS', 'dateShort', 'compact', 'document', 'setInterval', 'clearInterval',
    `${src}\nreturn { ${names} };`
  );
  return factory(api, toast, esc, fmtUSD, pct, areaChart, ICONS, dateShort, compact, document, setInterval, clearInterval);
}

const invest = loadModule('assets/invest-card.js', [
  'poolHistoryHtml', 'planMeta', 'renderPoolResultsCard', 'tilesHtml', 'dayKey'
]);
const admin = loadModule('assets/portal-admin.js', [
  'renderCapitalSourcesCard', 'renderIndexFeeCard', 'renderTradeResultsCard'
]);
const ledger = loadModule('assets/ledger-card.js', [
  'milestoneState', 'milestonePanelHtml', 'milestoneSteps', 'creditedForStep'
]);

let pass = 0, fail = 0;
const fails = [];
async function check(name, fn) {
  try { await fn(); pass++; console.log(`  PASS  ${name}`); }
  catch (e) { fail++; fails.push(`${name}: ${e.message}`); console.log(`  FAIL  ${name} — ${e.message}`); }
}
function assert(cond, msg) { if (!cond) throw new Error(msg); }
function noNaN(html, label) {
  assert(!/undefined|NaN/.test(html), `${label}: rendered undefined/NaN`);
}

/* ------------------------------------------------------- pool history card */
await check('pool rows keep the 5-column grid with Active capital', () => {
  const html = invest.poolHistoryHtml([{ day: '2026-12-13', investor_pool: 420, active_capital: 6000, net_pnl: 600, pool_rate: 0.07, distributed: 1, capital_source: 'users' }], '2026-12-14');
  assert(html.includes('ap-pool-active'), 'missing ap-pool-active cell');
  assert(html.includes('active cap.'), 'legend lost the active capital column');
  assert(html.includes('$6,000.00'), 'active capital value missing');
  assert(html.includes('Daily profit = pool × (your capital ÷ total active capital) × plan %'), 'formula line missing');
  assert(!html.includes('company desk'), 'users day must not show the company tag');
});

await check('company day shows the company desk tag on a second line', () => {
  const html = invest.poolHistoryHtml([{ day: '2026-12-13', investor_pool: 70, active_capital: 8000, net_pnl: 100, pool_rate: 0.00875, distributed: 1, capital_source: 'company', capital_note: 'no real investor plans — company desk capital' }], '2026-12-14');
  assert(/ap-pool-src[^>]*>company desk</.test(html), 'company tag missing');
});

await check('negative day renders red P&L', () => {
  const html = invest.poolHistoryHtml([{ day: '2026-12-12', investor_pool: 0, active_capital: 5000, net_pnl: -88.5, pool_rate: 0, distributed: 1, capital_source: 'users' }], '2026-12-14');
  assert(/ap-pool-pnl numeric ap-neg/.test(html), 'loss row not red');
  assert(html.includes('−$88.50'), 'signed loss text missing');
});

await check('missing fields never render undefined/NaN', () => {
  const html = invest.poolHistoryHtml([{ day: '2026-12-11' }, {}], '2026-12-14');
  noNaN(html, 'pool history');
});

await check('planMeta carries the index funding fee fine print', () => {
  const meta = invest.planMeta({ duration_days: 30, min_deposit: 100, max_deposit: 1000, index_funding_fee: 15 });
  assert(meta.includes('15% index funding fee on profit at maturity — capital returned in full'), meta);
  const waived = invest.planMeta({ duration_days: 7, min_deposit: 50, index_funding_fee: 0 });
  assert(waived.includes('0% index funding fee'), waived);
});

await check('renderPoolResultsCard mounts, honours one timer, clears on remount', () => {
  const host = document.createElement('div');
  apiImpl = async () => ({
    today: '2026-12-14',
    poolHistory: [{ day: '2026-12-13', investor_pool: 420, active_capital: 6000, net_pnl: 600, pool_rate: 0.07, distributed: 1, capital_source: 'company' }]
  });
  // renderPoolResultsCard is async; run it synchronously in a microtask drain
  const p = invest.renderPoolResultsCard(host);
  const firstTimer = host._apPoolTimer;
  return p.then(() => {
    assert(host.innerHTML.includes('ap-pool-active'), 'card body missing');
    assert(host.innerHTML.includes('company desk'), 'company tag missing');
    assert(host._apPoolTimer != null, 'no refresh timer set');
    const old = host._apPoolTimer;
    return invest.renderPoolResultsCard(host).then(() => {
      assert(host._apPoolTimer !== old || old == null, 're-mount did not replace the timer');
      clearInterval(host._apPoolTimer);
      clearInterval(firstTimer);
    });
  });
});

/* ------------------------------------------------------------- admin cards */
function host() {
  return document.createElement('div');
}

await check('capital-sources card: users day, company day, negative net, missing fields', async () => {
  const el = host();
  apiImpl = async () => ({
    ok: true,
    company_capital: { amount: 8000, note: 'no real investor plans — company desk capital (live trade book)' },
    days: [
      { day: '2026-12-13', capital_source: 'users', capital_users: 6000, capital_company: 0, total_active_capital: 6000, investor_pool: 420, pool_rate: 0.07, net_pnl: 600, distributed: true, carried_in: 0, contributions: [{ user_id: 1, handle: 'alice', plan: 'Starter', principal: 6000 }], contributions_total: 6000 },
      { day: '2026-12-12', capital_source: 'company', capital_users: 0, capital_company: 8000, total_active_capital: 8000, investor_pool: 70, pool_rate: 0.00875, net_pnl: -140, distributed: true, note: 'no real investor plans — company desk capital', contributions: [], contributions_total: 0 },
      { day: '2026-12-11' }
    ]
  });
  await admin.renderCapitalSourcesCard(el);
  const html = el.innerHTML;
  assert(html.includes('Real users') && html.includes('Company desk'), 'source badges missing');
  assert(html.includes('loss day'), 'negative day not flagged');
  assert(html.includes('alice'), 'contributor list missing');
  noNaN(html, 'capital sources');
});

await check('index funding fee card: default + per-plan inputs + copy', async () => {
  const el = host();
  apiImpl = async () => ({
    ok: true,
    default_fee: 15,
    plans: [
      { id: 1, slug: 'starter', name: 'Starter', index_funding_fee: null, effective_fee: 15, fee_source: 'default' },
      { id: 2, slug: 'vip', name: 'VIP', index_funding_fee: 40, effective_fee: 40, fee_source: 'plan' }
    ],
    totals: { settlements: 2, gross_profit: 220, fee_amount: 33, capital: 2000, net_credited: 187 },
    recent: [{ investment_id: 9, plan_name: 'Starter', gross_profit: 120, fee_pct: 15, fee_amount: 18, capital: 1000, net_credited: 102, reinvested: true, day: '2026-12-13' }]
  });
  await admin.renderIndexFeeCard(el);
  const html = el.innerHTML;
  assert(html.includes('Deducted from profit only when a plan matures; capital is returned in full. Applied to new and running plans.'), 'copy missing');
  assert(html.includes('data-fee-default') && html.includes('value="15"'), 'default input missing');
  assert((html.match(/data-fee-plan=/g) || []).length === 2, 'per-plan inputs missing');
  noNaN(html, 'index fee');
});

await check('trade-results card: win/loss/flat pills, red loss, missing fields', async () => {
  const el = host();
  apiImpl = async () => ({
    ok: true,
    days: [
      { day: '2026-12-13', wins: 2, losses: 1, flats: 0, win_rate: 66.67, pnl: 120, net_pnl: -35.5,
        deals: [
          { id: 1, label: 'Copper lot #412', segment: 'Commodities', capital: 10000, pnl: 180, status: 'win' },
          { id: 2, label: 'Container cargo #88', segment: 'Logistics', capital: 8000, pnl: -220, status: 'loss' },
          { id: 3, label: 'Server batch #12', segment: 'Crypto desk', capital: 5000, pnl: 0, status: 'flat' }
        ] },
      { day: '2026-12-12' }
    ],
    totals: { deals: 3, wins: 2, losses: 1, flats: 0, win_rate: 66.67, pnl: 120, net_pnl: -35.5 }
  });
  await admin.renderTradeResultsCard(el);
  const html = el.innerHTML;
  assert(html.includes('WON') && html.includes('LOST') && html.includes('FLAT'), 'result pills missing');
  assert(/text-red-600[^>]*>−\$220\.00/.test(html), 'loss not rendered red and signed');
  assert(html.includes('Copper lot #412'), 'deal label missing');
  noNaN(html, 'trade results');
});

/* ------------------------------------------------------- plan milestones */
const iso = (ms) => new Date(ms).toISOString();
function planFor(startMs, days, extra = {}) {
  return {
    id: 1, plan: 'Growth', principal: 1000, daily_rate: 3, duration_days: days,
    started_at: iso(startMs).replace('T', ' ').slice(0, 19),
    ends_at: iso(startMs + days * 864e5).replace('T', ' ').slice(0, 19),
    accrued_amount: 18, daily_returns: [], ...extra
  };
}

await check('a future milestone never renders as completed and carries no figure', () => {
  const start = Date.now() - 1 * 864e5;
  const plan = planFor(start, 7, { daily_returns: [{ day: iso(start).slice(0, 10), amount: 18 }] });
  const six = ledger.milestoneState(plan, 6, Date.now());
  assert(six.status === 'pending', `future state ${six.status}`);
  assert(six.amount === null, 'future step has an amount');
  assert(six.desc === 'Day 6 pending', six.desc);
  const html = ledger.milestonePanelHtml(plan, Date.now());
  assert(!/Day 6 completed/.test(html), 'future day labelled completed');
  assert(!/Day 7 completed/.test(html), 'future final labelled completed');
});

await check('an elapsed day with a recorded result is completed with its amount', () => {
  const start = Date.now() - 1.2 * 864e5;
  const plan = planFor(start, 7, { daily_returns: [{ day: iso(start).slice(0, 10), amount: 18 }] });
  const one = ledger.milestoneState(plan, 1, Date.now());
  assert(one.status === 'completed', `state ${one.status}`);
  assert(one.amount === 18, `amount ${one.amount}`);
  assert(one.desc === 'Day 1 completed', one.desc);
});

await check('an elapsed day whose cycle has not closed reads in progress (no figure)', () => {
  const start = Date.now() - 2.2 * 864e5;
  const plan = planFor(start, 7, { daily_returns: [{ day: iso(start).slice(0, 10), amount: 18 }] });
  const two = ledger.milestoneState(plan, 2, Date.now());
  assert(two.status === 'in_progress', `state ${two.status}`);
  assert(two.amount === null, 'in-progress step has an amount');
  assert(two.desc === 'Day 2 in progress', two.desc);
});

await check('a matured row shows net after a 15% index funding fee', () => {
  const start = Date.now() - 8 * 864e5;
  const plan = planFor(start, 7, {
    status: 'completed', gross_profit: 120, fee_amount: 18, fee_pct: 15, net_profit: 102, fee_net: 102
  });
  const last = ledger.milestoneState(plan, 7, Date.now());
  assert(last.status === 'matured', `state ${last.status}`);
  assert(last.gross === 120 && last.fee === 18 && last.net === 102, 'fee breakdown lost');
  const html = ledger.milestonePanelHtml(plan, Date.now());
  assert(html.includes('net +$102.00'), 'net figure missing from matured row');
  assert(html.includes('fee $18.00') && html.includes('15%'), 'fee not disclosed on matured row');
  assert(!/Day 7 completed/.test(html), 'matured row still labelled a completed day');
});

console.log(`\n${fail ? 'FAILED' : 'ALL PASS'} — ${pass} passed, ${fail} failed`);
if (fail) { console.log(fails.map((f) => '  · ' + f).join('\n')); process.exit(1); }
process.exit(0);
