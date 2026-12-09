/* Proves the SEEDED rows reach Emran's LLM prompt: reads the real remote D1 and
   feeds those rows through the real prompt builder extracted from the bundle.
     CF_TOKEN / CF_ACCOUNT / CF_D1_ID env (same vars as work/d1shim.mjs)
*/
import { sql } from '../d1shim.mjs';

/* the extracted prompt-builder module stubs global fetch to prove it makes no
   calls; keep the real fetch for the D1 REST reads here */
const realFetch = globalThis.fetch;
const { emranAiSystemPrompt, testState, invalidateEmranAI } = await import('../emran-ai.mjs');
globalThis.fetch = realFetch;

const rows = await sql(
  `SELECT title, body, COALESCE(match,'') AS match, active, priority
     FROM emran_instructions ORDER BY priority ASC, id ASC`
);
const list = rows.results || [];
console.log('live emran_instructions rows:', list.length);
if (list.length < 20) throw new Error('expected the starter seed to be present');

testState.instructions = list;
testState.knowledge = [];
invalidateEmranAI();

const prompt = await emranAiSystemPrompt({ DB: null }, 'case-SEEDCHECK', { name: 'Seed Check', isVisitor: false });
const checks = [
  ['house style', /You are Emran/],
  ['operator instructions declared highest', /do's and don'ts/i],
  ['deposits rule', /never confirm before credit/i],
  ['withdrawals secrets rule', /never ask for secrets/i],
  ['payouts rule', /only figures from investor_pool_daily/i],
  ['security rule', /never reveal another user's data/i],
  ['escalation rule', /three repeats/i],
];
let failed = 0;
for (const [name, re] of checks) {
  const ok = re.test(prompt);
  if (!ok) failed += 1;
  console.log((ok ? '  ok  ' : '  FAIL ') + name);
}
const missing = list.filter((r) => r.active && !prompt.includes(r.title));
console.log('active rows missing from prompt:', missing.length);
if (failed || missing.length) process.exit(1);
console.log(`prompt built from ${list.length} live instructions (${prompt.length} chars)`);
