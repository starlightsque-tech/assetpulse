import { makeDB, sql } from './d1shim.mjs';
const worker = (await import('./worker-test.mjs')).default;
const { buildAutoPost, telegramRoutes, investorCountStatus } = await import('./worker-test.mjs');

const env = { DB: makeDB(), DB_CALLS: 0 };
const bodyOf = (o) => async () => o;
const json = (o) => o;
const bad = (m) => ({ ok: false, error: m });
const adminUser = { id: 17, username: 'admin', email: 'admin@assetpulse.com', role: 'admin' };

const line = (t) => t.split('\n').filter((l) => /ASSETPULSE TODAY|building with us|OPEN PLANS|MARKETS NOW/.test(l)).join('\n');

await sql("DELETE FROM settings WHERE key = 'tg_investor_count'");

const out = {};
out.auto1 = await buildAutoPost(env, { day: '2026-12-07' });
await sql('DELETE FROM investor_count_daily WHERE day IN (?, ?)', ['2026-12-08', '2026-12-09']);
out.auto2 = await buildAutoPost(env, { day: '2026-12-08' });

const setRes = await telegramRoutes({
  env, path: '/api/admin/telegram/investor-count', method: 'POST',
  body: bodyOf({ value: 130001, day: '2026-12-08' }), user: adminUser, json, bad,
});
out.setRes = setRes;
out.adminDay = await buildAutoPost(env, { day: '2026-12-08' });

const readStatus = await investorCountStatus(env);
out.statusAfterSet = readStatus;

const clearRes = await telegramRoutes({
  env, path: '/api/admin/telegram/investor-count', method: 'POST',
  body: bodyOf({ clear: true, day: '2026-12-08' }), user: adminUser, json, bad,
});
out.clearRes = clearRes;
out.autoAgain = await buildAutoPost(env, { day: '2026-12-08' });
out.auto3 = await buildAutoPost(env, { day: '2026-12-09' });

const standing = await telegramRoutes({
  env, path: '/api/admin/telegram/investor-count', method: 'POST',
  body: bodyOf({ value: 140500 }), user: adminUser, json, bad,
});
out.standingRes = standing;
out.standingView = await buildAutoPost(env, { day: '2026-12-10' });
await telegramRoutes({
  env, path: '/api/admin/telegram/investor-count', method: 'POST',
  body: bodyOf({ clear: true }), user: adminUser, json, bad,
});
out.auto10 = await buildAutoPost(env, { day: '2026-12-10' });

console.log(JSON.stringify({
  day1: { value: out.auto1.text.match(/• <b>([\d,]+)<\/b> investor/) ?.[1], text: out.auto1.text },
  day2auto: { value: out.auto2.text.match(/• <b>([\d,]+)<\/b> investor/) ?.[1], text: out.auto2.text },
  setResponse: out.setRes.message, setStatus: out.statusAfterSet,
  day2admin: { value: out.adminDay.text.match(/• <b>([\d,]+)<\/b> investor/) ?.[1], text: out.adminDay.text },
  clearResponse: out.clearRes.message,
  day2autoAgain: { value: out.autoAgain.text.match(/• <b>([\d,]+)<\/b> investor/) ?.[1], text: out.autoAgain.text },
  day3auto: { value: out.auto3.text.match(/• <b>([\d,]+)<\/b> investor/) ?.[1], text: out.auto3.text },
  standingSave: out.standingRes.message,
  standingDay: { value: out.standingView.text.match(/• <b>([\d,]+)<\/b> investor/) ?.[1], text: out.standingView.text },
  afterClearStanding: { value: out.auto10.text.match(/• <b>([\d,]+)<\/b> investor/) ?.[1], text: out.auto10.text },
}, null, 2));
