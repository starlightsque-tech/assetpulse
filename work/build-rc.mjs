import { readFileSync, writeFileSync } from 'node:fs';
const src = readFileSync(new URL('../worker/app-worker.js', import.meta.url), 'utf8');
const start = src.indexOf('async function ensureInvestorCount');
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
