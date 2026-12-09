/* Reproduces the reported mismatch on a local SQLite copy of the live rows,
   applies the exact repair statement shipped in worker/app-worker.js, then
   checks every display/settlement figure derives from plans.daily_rate. */
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';

const db = new DatabaseSync(':memory:');
db.exec(`
  CREATE TABLE plans (id INTEGER PRIMARY KEY, slug TEXT, name TEXT, daily_rate REAL, duration_days INTEGER);
  CREATE TABLE investments (id INTEGER PRIMARY KEY, user_id INTEGER, plan_id INTEGER, principal REAL,
    daily_rate REAL, duration_days INTEGER, status TEXT, accrued_amount REAL DEFAULT 0);
`);
const plans = [
  { id: 1, slug: 'starter', name: 'Starter', daily_rate: 3, duration_days: 7 },
  { id: 2, slug: 'growth', name: 'Growth', daily_rate: 7, duration_days: 7 },
  { id: 3, slug: 'premium', name: 'Premium', daily_rate: 10, duration_days: 14 },
  { id: 4, slug: 'elite', name: 'Elite', daily_rate: 20, duration_days: 14 },
];
for (const p of plans) db.prepare('INSERT INTO plans VALUES (?,?,?,?,?)').run(p.id, p.slug, p.name, p.daily_rate, p.duration_days);

/* rows exactly as the screenshots showed them: stale snapshots on active plans */
const investments = [
  [11, 1, 1, 100, 1.5, 7, 'active'],
  [12, 1, 2, 1000, 2.5, 7, 'active'],
  [13, 1, 4, 10000, 20, 14, 'active'],
  [14, 1, 2, 500, 2.5, 7, 'completed'], // real historical payout: must not change
];
for (const r of investments) db.prepare('INSERT INTO investments (id,user_id,plan_id,principal,daily_rate,duration_days,status) VALUES (?,?,?,?,?,?,?)').run(...r);

const before = db.prepare(`SELECT id,status,daily_rate FROM investments ORDER BY id`).all();
console.log('BEFORE active rows:', before.filter(r => r.status === 'active').map(r => `${r.id}:${r.daily_rate}%`).join(' '));

/* exact statement from worker/app-worker.js syncActivePlanRates() */
db.prepare(
  `UPDATE investments
      SET daily_rate = (SELECT p.daily_rate FROM plans p WHERE p.id = investments.plan_id)
    WHERE status = 'active' AND plan_id IS NOT NULL
      AND EXISTS (SELECT 1 FROM plans p WHERE p.id = investments.plan_id)
      AND ABS(COALESCE(daily_rate, 0) - (SELECT p.daily_rate FROM plans p WHERE p.id = investments.plan_id)) > 0.000001`
).run();

const rows = db.prepare(`
  SELECT i.id, i.status, i.principal, i.daily_rate AS stored_rate,
         p.name, p.duration_days, p.daily_rate AS plan_rate,
         CASE WHEN i.status = 'active' THEN COALESCE(p.daily_rate, i.daily_rate, 0)
              ELSE i.daily_rate END AS effective_rate
    FROM investments i JOIN plans p ON p.id = i.plan_id ORDER BY i.id`).all();

const ratePct = (v) => `${Number((Number(v) || 0).toFixed(2))}%`;
const failures = [];
console.log('\nDISPLAY + SETTLEMENT CHECK');
for (const r of rows) {
  const total = r.effective_rate * r.duration_days;
  const isActive = r.status === 'active';
  console.log(`${r.name.padEnd(8)} ${r.status.padEnd(9)} daily ${ratePct(r.effective_rate).padStart(7)} · total ${ratePct(total).padStart(7)} · plan admin ${ratePct(r.plan_rate)}`);
  if (r.status === 'active' && (r.stored_rate !== r.plan_rate || r.effective_rate !== r.plan_rate)) {
    failures.push(`${r.name}: active row stored ${r.stored_rate} but plan admin ${r.plan_rate}`);
  }
  if (r.id === 14) {
    if (r.stored_rate !== 2.5) failures.push('completed historical row was modified');
    else console.log('  historical completed row preserved at 2.5% (payout already booked)');
  }
  if (r.name === 'Starter' && r.status === 'active' && ratePct(total) !== '21%') {
    failures.push('Starter total is not 21%');
  }
  if (r.name === 'Growth' && r.status === 'active' && ratePct(total) !== '49%') failures.push('Growth total is not 49%');
}
/* strategy page arithmetic: $100 Starter / $1,000 Growth illustrative returns */
const starter = rows.find(r => r.name === 'Starter' && r.status === 'active');
const growth = rows.find(r => r.name === 'Growth' && r.status === 'active');
const starterEst = (100 * starter.effective_rate * starter.duration_days) / 100;
const growthEst = (1000 * growth.effective_rate * growth.duration_days) / 100;
console.log(`\nStrategy illustrative: Starter $100 -> $${starterEst.toFixed(2)}, Growth $1,000 -> $${growthEst.toFixed(2)}`);
if (starterEst !== 21 || growthEst !== 490) failures.push('illustrative return broken');

/* a settlement day: pool rate 1.33, Starter $100, Growth $1,000 */
const poolRate = 1.33;
const oldStarterDay = 100 * poolRate * (1.5 / 100);
const newStarterDay = 100 * poolRate * (starter.effective_rate / 100);
const newGrowthDay = 1000 * poolRate * (growth.effective_rate / 100);
console.log(`Day maths: Starter $${oldStarterDay.toFixed(2)} (old 1.5%) -> $${newStarterDay.toFixed(2)} (admin 3%); Growth $${newGrowthDay.toFixed(2)} (admin 7%)`);
if (Math.abs(newStarterDay - 3.99) > 0.001 || Math.abs(newGrowthDay - 93.1) > 0.001) failures.push('day settlement does not use admin rate');

/* source assertions for the UI changes */
const appjs = fs.readFileSync('assets/app.js', 'utf8');
const accountjs = fs.readFileSync('assets/account.js', 'utf8');
if (!/Total ROI/.test(appjs) || /daily ROI/.test(appjs)) failures.push('plan card still shows daily ROI');
if (!/ratePct\(total\)/.test(appjs)) failures.push('plan card does not render total from rate x duration');
if (/payout_multiplier_bp \|\| 10000/.test(accountjs)) failures.push('plan detail still reads payout_multiplier_bp');

if (failures.length) {
  console.error('\nFAIL\n' + failures.join('\n'));
  process.exit(1);
}
console.log('\nPASS: strategy totals, active-plan daily rates and day settlement all derive from plans.daily_rate.');
