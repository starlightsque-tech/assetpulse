import { readFileSync } from 'node:fs';
const src = readFileSync('worker/app-worker.js', 'utf8');
const start = src.indexOf('async function buildPoolPost(');
const end = src.indexOf('__name(buildPoolPost, "buildPoolPost")');
let fn = src.slice(start, end);

// stubs matching the worker's helpers
const num2 = (v) => Number(v) || 0;
const pct = (v) => `${(Number(v) * 100).toFixed(3)}%`;
const usd = (v, d = 2) => Number(v).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const esc = (s) => String(s ?? '');
const clip = (s) => s;
const niceDate = (d) => d;
const today2 = () => '2026-12-09';

// the REAL settlement row for 08 Dec 2026, exactly as the app's Invest page reads it
const poolRowRecord = {
  day: '2026-12-08', net_pnl: 134080, investor_pool: 93856, reserve: 38308.57, treasury: 19154.29,
  active_capital: 17189.01, pool_rate: 5.46, distributed: 1, paid_amount: 93856, remainder: 0, carried_in: 0,
};
// admin "home page stat" overrides deliberately set to different numbers
const stats = { stat_capital: '999999', stat_deposits: '1234567', stat_live: '999', stat_investors: '888' };

const env = {
  DB: {
    prepare(sql) {
      return { bind: () => ({ first: async () => (sql.includes('investor_pool_daily WHERE day') ? poolRowRecord : null), all: async () => ({ results: [] }) }) };
    },
  },
};
const tgConfig = async () => ({ site: 'https://assetpulse-app.pages.dev', footer_on: false, signature: '', chat_id: 'x' });
const poolRow = async () => poolRowRecord;
const poolStats = async () => ({ plans: 3, investors: 42, credited: 93856, rate: 5.46 });
const tgSetting = async (_e, k) => stats[k] ?? '';
const resolveInvestorCount = async () => ({ value: 888 });
const footer = async () => '';

const run = new Function('env', 'tgConfig', 'poolRow', 'poolStats', 'tgSetting', 'resolveInvestorCount', 'footer', 'num2', 'pct', 'usd', 'esc', 'clip', 'niceDate', 'today2',
  `${fn}; return buildPoolPost;`);
const buildPoolPost = run(env, tgConfig, poolRow, poolStats, tgSetting, resolveInvestorCount, footer, num2, pct, usd, esc, clip, niceDate, today2);
const out = await buildPoolPost(env, { day: '2026-12-08' });
console.log(out.ok ? out.text : out.error);
const must = [
  ['investor pool 93,856.00', out.text.includes('Investor pool: <b>$93,856.00</b>')],
  ['active capital 17,189.01 (settlement, not 999,999)', out.text.includes('Active capital: <b>$17,189.01</b>') && !out.text.includes('999,999')],
  ['credited 93,856.00 (settlement, not 1,234,567)', out.text.includes('Credited to investors: <b>$93,856.00</b>') && !out.text.includes('1,234,567')],
  ['rate 546.000%', out.text.includes('546.000%')],
  ['net P&L 134,080.00', out.text.includes('Net P&amp;L: $134,080.00')],
];
console.log('\nCHECKS');
for (const [n, ok] of must) console.log((ok ? 'PASS' : 'FAIL'), n);
if (must.some(([, ok]) => !ok)) process.exit(1);
