#!/usr/bin/env node
/* Assetpulse — production health probe.
 *
 * Usage:
 *   node tools/healthcheck.mjs                       # app.assetpulse.workers.dev
 *   BASE=https://assetpulse.pages.dev node tools/healthcheck.mjs
 *
 * Checks the surfaces the desk actually depends on: worker liveness, the cron
 * engine, plan catalogue, trade desk data and the live video newsroom. Exits 1
 * when a critical surface is down, so it can run from CI or a cron.
 */
const base = (process.env.BASE || 'https://app.assetpulse.workers.dev').replace(/\/$/, '');

const checks = [
  { name: 'worker', path: '/api/public-config', critical: true },
  { name: 'plans', path: '/api/plans', critical: true, expect: (d) => Array.isArray(d.plans) && d.plans.length > 0, note: 'empty = D1 over quota or plans table empty' },
  { name: 'stats', path: '/api/stats', critical: true },
  { name: 'performance', path: '/api/performance?days=30', critical: false, expect: (d) => Array.isArray(d.series) && d.series.length > 0, note: 'empty series = settlement has not run' },
  { name: 'news', path: '/api/news?limit=3', critical: false, expect: (d) => Array.isArray(d.news) && d.news.length > 0, note: 'empty = news cache not built' },
  { name: 'live video', path: '/api/news/video', critical: false, expect: (d) => Array.isArray(d.channels) && d.channels.length > 0, note: 'no channels configured' },
  { name: 'cron', path: '/api/health/cron', critical: true, expect: (d) => d.ok === true, note: 'cron jobs stale or never run' },
];

let failed = 0;
const rows = [];

for (const c of checks) {
  const started = Date.now();
  let status = 0;
  let data = null;
  let err = '';
  try {
    const res = await fetch(base + c.path, { signal: AbortSignal.timeout(15000) });
    status = res.status;
    try {
      data = await res.json();
    } catch (_) {}
  } catch (e) {
    err = String(e && e.message ? e.message : e);
  }
  const ms = Date.now() - started;
  let state = 'OK';
  if (err) state = 'UNREACHABLE';
  else if (!status || status >= 500) state = 'DOWN';
  else if (c.expect && data && !c.expect(data)) state = 'DEGRADED';
  if (!err && c.expect && data && !c.expect(data)) state = 'DEGRADED';
  if (state !== 'OK' && c.critical) failed++;
  rows.push({ check: c.name, state, http: status || '-', ms, note: state === 'OK' ? '' : c.note || err });
}

const w = Math.max(...rows.map((r) => r.check.length), 6);
console.log(`Assetpulse health — ${base}\n`);
console.log('  ' + 'CHECK'.padEnd(w) + '  STATE      HTTP   ms');
for (const r of rows) {
  console.log('  ' + r.check.padEnd(w) + '  ' + r.state.padEnd(10) + ' ' + String(r.http).padEnd(6) + ' ' + String(r.ms).padStart(5) + (r.note ? '   ' + r.note : ''));
}

try {
  const [cron, video, plans] = await Promise.all([
    fetch(base + '/api/health/cron').then((r) => r.json()).catch(() => null),
    fetch(base + '/api/news/video').then((r) => r.json()).catch(() => null),
    fetch(base + '/api/plans').then((r) => r.json()).catch(() => null),
  ]);
  console.log('');
  if (cron) {
    const jobs = cron.jobs || [];
    const stale = jobs.filter((j) => j.stale || !j.last_run_at);
    console.log(`  cron engine: ${jobs.length - stale.length}/${jobs.length} jobs fresh` + (stale.length ? ` — stale: ${stale.map((j) => j.job).join(', ')}` : ''));
  }
  if (video) console.log(`  newsroom: ${video.on_air || 0} channel(s) live, ${(video.channels || []).length} configured, ${(video.clips || []).length} desk clip(s)`);
  if (plans) console.log(`  plan catalogue: ${(plans.plans || []).length} plan(s)${plans.stale ? ' (stale fallback)' : ''}`);
} catch (_) {}

console.log(failed ? `\n${failed} critical surface(s) failing.` : '\nAll critical surfaces healthy.');
process.exit(failed ? 1 : 0);
