import { readFileSync } from 'node:fs';
const src = readFileSync('assets/ledger-card.js', 'utf8');
const grab = (a, b) => { const i = src.indexOf(a); const j = src.indexOf(b, i); if (i < 0 || j < 0) throw new Error('slice ' + a); return src.slice(i, j); };
const sqlTime = grab('export function sqlTime(', '/* ------------------------------------------------------------------ chart */').replace('export function', 'function');
const helpers = grab('const DAY_MONTHS =', '/* ---------------------------------------------------------------- markup */').replaceAll('export const', 'const').replaceAll('export function', 'function');
const ordinal = grab('function ordinal(', '/** "Mon 23rd Nov');
const fmtStamp = grab('export function fmtStamp(', '/** Short clock').replace('export function', 'function');
const steps = grab('export function milestoneSteps(', 'export function milestonePanelHtml(').replace('export function', 'function');
const panel = grab('export function milestonePanelHtml(', '/** Mount a live milestone panel').replace('export function', 'function');
const esc = (s) => String(s ?? '');
const fmtUSD = (n, d = 2) => `$${Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d })}`;
const code = `${sqlTime}\n${helpers}\n${ordinal}\n${fmtStamp}\n${steps}\n${panel}\nreturn milestonePanelHtml;`;
const milestonePanelHtml = new Function('esc', 'fmtUSD', code)(esc, fmtUSD);

const plan = {
  plan: 'Elite', duration_days: 14,
  started_at: '2026-11-29 09:01:12', ends_at: '2026-12-13 09:01:12',
  daily_returns: [
    { day: '2026-11-29', amount: 7543.21 },
    { day: '2026-11-30', amount: 7610.44 },
    { day: '2026-12-01', amount: 7002.18 },
  ],
};
const html = milestonePanelHtml(plan);
const rows = [...html.matchAll(/<li class="apms-step[^>]*data-step="(\d+)"[\s\S]*?<\/li>/g)].map((m) => m[0]);
console.log('rows:', rows.length);
for (const r of rows.slice(0, 4)) {
  const step = /data-step="(\d+)"/.exec(r)[1];
  const roi = /class="apms-step-roi[^"]*"[^>]*>([^<]+)</.exec(r);
  console.log(`step ${step}: roi=${roi ? roi[1] : '(none)'}`);
}
const ok = rows[0] && !rows[0].includes('apms-step-roi') && rows[1].includes('+$7,543.21') && rows[2].includes('+$7,610.44') && rows[3].includes('+$7,002.18') && !rows[4].includes('apms-step-roi');
console.log(ok ? 'PASS day-by-day credited ROI rendered on each completed day' : 'FAIL');
if (!ok) process.exit(1);
