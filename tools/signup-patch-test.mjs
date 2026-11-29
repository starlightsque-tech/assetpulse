import fs from 'node:fs';
const src = fs.readFileSync('/home/user/work/app-worker-patched.js', 'utf8');
const grab = (name) => {
  const start = src.indexOf(`async function ${name}(`);
  const end = src.indexOf(`__name(${name},`, start);
  return src.slice(start, end);
};
const quota = () => { const e = new Error("Your account has exceeded D1's free tier daily row read limit."); return e; };
const slugify = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '');
const limitError = (e) => /exceeded d1'?s free tier|daily row (read|write) limit|d1_error:.*limit|too many (rows|requests)/i.test(String(e && e.message || e));
const prelude = `
const slugify = (v) => String(v || '').toLowerCase().replace(/[^a-z0-9]+/g, '');
const limitError = (e) => /exceeded d1'?s free tier|daily row (read|write) limit|d1_error:.*limit|too many (rows|requests)/i.test(String(e && e.message || e));
`;
const code = `${prelude}\n${grab('uniqueUsername')}\n${grab('uniqueRefCode')}\nexport { uniqueUsername, uniqueRefCode };`;
fs.writeFileSync('/tmp/signup-fn.mjs', code.replace(/__name\([^)]*\)/g, '() => {}'));
const { uniqueUsername, uniqueRefCode } = await import('/tmp/signup-fn.mjs');

const blockedDb = { prepare: () => ({ bind: () => ({ first: async () => { throw quota(); } }) }) };
const okDb = { prepare: () => ({ bind: () => ({ first: async () => null }) }) };

const u = await uniqueUsername({ DB: blockedDb }, 'QA Probe', 'qa@example.com');
const r = await uniqueRefCode({ DB: blockedDb }, 'QAPROBE');
const u2 = await uniqueUsername({ DB: okDb }, 'QA Probe', 'qa@example.com');
const r2 = await uniqueRefCode({ DB: okDb }, 'QAPROBE');
console.log('quota username:', u, '| ref:', r);
console.log('healthy username:', u2, '| ref:', r2);
if (!u || !r || u2 !== 'qaprobe' || r2 !== 'QAPROBE') { console.error('FAIL'); process.exit(1); }
// a non-quota error must still surface
const broken = { prepare: () => ({ bind: () => ({ first: async () => { throw new Error('SQLITE_ERROR: no such table'); } }) }) };
try { await uniqueUsername({ DB: broken }, 'X', 'x@y.z'); console.error('FAIL: non-quota error swallowed'); process.exit(1); }
catch (e) { console.log('non-quota error still raised:', e.message); }
console.log('PASS');
