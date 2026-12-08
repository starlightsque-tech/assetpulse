import { makeDB } from './d1shim.mjs';
const { buildPoolPost } = await import('./worker-test.mjs');
const env = { DB: makeDB() };
const r = await buildPoolPost(env, {});
console.log(r.ok, r.day);
console.log(r.text.split('\n').filter((l) => /ASSETPULSE|investor|active plan/.test(l)).join('\n'));
