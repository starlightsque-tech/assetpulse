import { readFileSync, writeFileSync } from 'node:fs';
const src = readFileSync(new URL('../worker/app-worker.js', import.meta.url), 'utf8');
const start = src.indexOf('var investorSchemaReady = false;');
const fnStart = src.indexOf('async function ensureInvestorCount');
if (start < 0) throw new Error('schema flag not found');
const end = src.indexOf('__name(investorCountStatus, "investorCountStatus");');
const code = src.slice(start, end + '__name(investorCountStatus, "investorCountStatus");'.length);
const prelude = `
export const state = { settings: new Map(), rows: new Map(), today: '2026-12-07' };
const __name = (f, n) => f;
const num2 = (v) => Number(v) || 0;
const today2 = () => state.today;
async function tgSetting(env, key, fallback = null) {
  return state.settings.has(key) ? state.settings.get(key) : fallback;
}
`;
writeFileSync(new URL('./rc.mjs', import.meta.url),
  prelude + code + '\nexport { resolveInvestorCount, investorCountStatus };\n');
