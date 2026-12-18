/**
 * Extract Emran's AI-engine block + supportAnswer from the deployed bundle into
 * work/emran-ai.mjs so the prompt builder and the no-key fallback can be proven
 * without a network or a database. Same slicing approach as work/build-rc.mjs.
 */
import { readFileSync, writeFileSync } from 'node:fs';

const src = readFileSync(new URL('../worker/app-worker.js', import.meta.url), 'utf8');

const aiStart = src.indexOf('var EM_AI_CFG =');
const aiEnd = src.indexOf('async function supportAnswer(env, text, caseId, opts = {}) {');
if (aiStart < 0 || aiEnd < 0 || aiEnd <= aiStart) throw new Error('AI block markers not found');

const saStart = aiEnd;
const saEnd = src.indexOf('async function learnAppPages(env) {', saStart);
if (saEnd < 0) throw new Error('supportAnswer end marker not found');

const aiCode = src.slice(aiStart, aiEnd);
const saCode = src.slice(saStart, saEnd);

const prelude = `
/* ---- test stubs: everything the extracted code touches outside itself ---- */
export const calls = { fetch: 0, warned: [] };
const __name = (f) => f;
globalThis.fetch = async () => { calls.fetch += 1; throw new Error('fetch must not be called'); };
console.warn = (...args) => { calls.warned.push(args.join(' ')); };

export const testState = {
  instructions: [],
  knowledge: [],
  settings: {},
  envKeys: {},
  deterministic: 'DETERMINISTIC_ANSWER',
};

const stripTags = (s) => String(s == null ? '' : s).replace(/<[^>]*>/g, ' ').replace(/\\s+/g, ' ').trim();
const emranInstructionSet = async () => ({
  list: testState.instructions,
  active: testState.instructions.filter((i) => Number(i.active) !== 0),
  version: 7,
  updatedAt: '2026-12-09 12:00:00',
});
const isAcknowledgement = (t) => String(t || '').trim().split(/\\s+/).length <= 2;
const crewBridgeStatus = async () => ({ url_set: false, url_hint: '', secret_set: false, reachable: null, status: 0, checked_at: null });
const crewAccountStatus = async () => ({ ok: false });
const crewEscalate = async () => ({ ok: false });
const crewNativeTurn = async () => null;
const crewBridgeConfig = () => ({ url: '', secret: '' });
const crewBridgeCall = async () => null;
const crewBridgeEligible = () => false;
const isWithdrawalNotReceived = (t) => /withdraw/i.test(t) && /(not|stuck|pending)/i.test(t);
const isDepositNotCredited = (t) => /deposit/i.test(t) && /(not|stuck|pending)/i.test(t);
const isBalanceDispute = (t) => /balance/i.test(t) && /(wrong|missing|where)/i.test(t);
const guideFlowIntent = (t) => (/how do i|walk me/i.test(t) ? 'withdraw' : null);

function makeDB() {
  return {
    prepare(sql) {
      const q = String(sql);
      const api = {
        bind: () => api,
        all: async () => {
          if (q.includes('FROM settings')) {
            const rows = Object.entries(testState.settings).map(([key, value]) => ({ key, value }));
            return { results: rows.filter((r) => q.includes("'" + r.key + "'")) };
          }
          if (q.includes('FROM support_knowledge')) return { results: testState.knowledge };
          return { results: [] };
        },
        first: async () => null,
        run: async () => ({ meta: {} }),
      };
      return api;
    },
  };
}
export const testEnv = {
  get DB() { return makeDB(); },
  get AI_API_KEY() { return testState.envKeys.AI_API_KEY; },
  get GROQ_API_KEY() { return testState.envKeys.GROQ_API_KEY; },
  get CEREBRAS_API_KEY() { return testState.envKeys.CEREBRAS_API_KEY; },
  get OPENAI_API_KEY() { return testState.envKeys.OPENAI_API_KEY; },
};
`;

const routeStart = src.indexOf('async function emranAiRoutes(');
const routeEnd = src.indexOf('__name(emranAiRoutes, "emranAiRoutes");', routeStart);
if (routeStart < 0 || routeEnd < 0) throw new Error('emranAiRoutes not found');
const routeCode = src.slice(routeStart, routeEnd + '__name(emranAiRoutes, "emranAiRoutes");'.length);

const supportStubs = `
/* ---- supportAnswer collaborators ---- */
const instructionDirective = async () => null;
const workerRules = async () => ({ rules: [], instructions: '' });
const supportAnswerRaw = async () => ({ topic: 'general', body: testState.deterministic });
const polishReply = (s) => String(s || '').trim();
const logWorkerQuestion = async () => {};
const guardReply = (_env, reply) => reply;
`;

const routeStubs = `
/* ---- admin-route collaborators ---- */
const saveSetting = async (_env, key, value) => { testState.settings[key] = String(value); };
const adminRequestBody = async (b) => { const r = typeof b === 'function' ? await b() : b; return r && typeof r === 'object' ? r : {}; };
const apAudit = async () => {};
`;

const mod =
  prelude +
  aiCode +
  supportStubs +
  saCode +
  routeStubs +
  routeCode +
  '\nexport { supportAnswer, emranAiAnswer, emranAiEligible, emranAiSystemPrompt, emranAIConfig, invalidateEmranAI, emranAiRoutes, emranAiProviderChain, emranAiHealthGet, emranAiHealthSave, emranAiHealthProbe, emranAiMarkDown, emranAiMarkUp, EM_AI_PROVIDERS };\n';

writeFileSync(new URL('./emran-ai.mjs', import.meta.url), mod);
console.log('work/emran-ai.mjs written,', mod.length, 'bytes');
