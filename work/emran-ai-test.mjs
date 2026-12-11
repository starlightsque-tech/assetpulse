/**
 * Emran AI engine + no-key fallback test.
 *
 *   node work/emran-ai-build.mjs && node work/emran-ai-test.mjs
 *
 * Proves, without any network:
 *   1. with no key, supportAnswer returns the OLD deterministic answer and never
 *      calls fetch;
 *   2. a provider error falls back to the deterministic answer;
 *   3. a working provider answers first (general questions only);
 *   4. money-flow text (withdrawal/deposit/reversal/guide) never reaches the LLM;
 *   5. the system prompt carries the operator instructions, the knowledge base
 *      and the account facts.
 */
import assert from 'node:assert/strict';
import {
  supportAnswer, emranAiEligible, emranAiSystemPrompt, emranAIConfig, invalidateEmranAI, emranAiRoutes,
  calls, testState, testEnv,
} from './emran-ai.mjs';

const reset = () => {
  testState.instructions = [];
  testState.knowledge = [];
  testState.settings = {};
  testState.envKeys = {};
  calls.fetch = 0;
  calls.warned = [];
  invalidateEmranAI();
};

let passed = 0;
const ok = async (name, fn) => {
  await fn();
  passed += 1;
  console.log('  ok  ' + name);
};

/* 1 — no key: old deterministic answer, zero network calls */
await ok('no key → deterministic answer, fetch never called', async () => {
  reset();
  const r = await supportAnswer(testEnv, 'Tell me about Assetpulse and how the platform works', 'case-DJ501', {
    name: 'Ada Obi', isVisitor: false,
  });
  assert.equal(r.body, 'DETERMINISTIC_ANSWER');
  assert.equal(calls.fetch, 0);
  assert.equal(r.engine, undefined);
});

/* 2 — key saved but provider fails: fall back, warn server-side, never leak */
await ok('provider error → deterministic fallback + server warning', async () => {
  reset();
  testState.settings = { AI_API_KEY: 'test-key-1234567890', AI_MODEL: 'gpt-4o-mini' };
  globalThis.fetch = async () => { calls.fetch += 1; throw new Error('boom sk-abcdefghijklmnop'); };
  const r = await supportAnswer(testEnv, 'Explain how the split balances work on my dashboard', 'case-DJ7', { name: 'Ada' });
  assert.equal(r.body, 'DETERMINISTIC_ANSWER');
  assert.ok(calls.fetch >= 1, 'provider was attempted');
  assert.ok(calls.warned.length >= 1, 'a warning was logged');
  assert.ok(!JSON.stringify(calls.warned).includes('sk-abcdefghijklmnop'), 'key never logged');
});

/* 3 — working provider answers first and wins over the rule engine */
await ok('working provider → AI answer first', async () => {
  reset();
  testState.settings = { AI_API_KEY: 'test-key-1234567890', AI_BASE_URL: 'https://llm.example/v1', AI_MODEL: 'gpt-4o-mini' };
  globalThis.fetch = async (url, init) => {
    calls.fetch += 1;
    if (String(url).includes('version.json')) return { ok: true, status: 200, json: async () => ({ version: '2026.12.10-0000', published_at: '2026-12-10T00:00:00Z' }) };
    assert.equal(url, 'https://llm.example/v1/chat/completions');
    const body = JSON.parse(init.body);
    assert.equal(body.model, 'gpt-4o-mini');
    assert.equal(body.temperature, 0.3);
    assert.equal(body.max_tokens, 1600);
    assert.ok(body.messages[0].content.includes('You are Emran'));
    return { ok: true, status: 200, json: async () => ({ choices: [{ message: { content: 'AI_ANSWER' } }] }) };
  };
  const r = await supportAnswer(testEnv, 'Explain how the split balances work on my dashboard', 'case-DJ7', { name: 'Ada' });
  assert.equal(r.body, 'AI_ANSWER');
  assert.equal(r.engine, 'ai');
});

/* 4 — money flows and guided intents never use the model */
await ok('money flows / guides are not AI-eligible', async () => {
  reset();
  assert.equal(emranAiEligible('my withdrawal is still pending, where is it'), false);
  assert.equal(emranAiEligible('I deposited 500 but it is not credited'), false);
  assert.equal(emranAiEligible('my balance is wrong, where is my money'), false);
  assert.equal(emranAiEligible('how do i withdraw'), false);
  assert.equal(emranAiEligible('I want a reversal of my card payment'), false);
  assert.equal(emranAiEligible('please connect me to a human operator'), false);
  assert.equal(emranAiEligible('hello'), false);
  assert.equal(emranAiEligible('What documents does verification need and how long does it usually take'), true);
});

/* 5 — the prompt is built from instructions + knowledge + account facts */
await ok('prompt builder includes instructions, knowledge and account facts', async () => {
  reset();
  testState.instructions = [
    { id: 1, title: 'Never quote a payout date', body: 'Tell the investor the payout team confirms it.', match: 'payout', active: 1, priority: 10 },
    { id: 2, title: 'Always mention the fee', body: 'State the 2% fee before any withdrawal step.', match: '', active: 1, priority: 20 },
    { id: 3, title: 'Paused rule', body: 'SHOULD_NOT_APPEAR', match: '', active: 0, priority: 30 },
  ];
  testState.knowledge = [
    { topic: 'Plans', question: 'How do plans work?', answer: 'Capital is locked for the plan duration.', source: 'admin' },
  ];
  const system = await emranAiSystemPrompt(testEnv, 'case-DJ501', { name: 'Ada Obi', isVisitor: false });
  assert.ok(system.includes('You are Emran'), 'house style present');
  assert.ok(system.includes('Never quote a payout date'), 'active instruction present');
  assert.ok(system.includes('Always mention the fee'), 'second instruction present');
  assert.ok(!system.includes('SHOULD_NOT_APPEAR'), 'paused instruction excluded');
  assert.ok(system.includes('Capital is locked for the plan duration'), 'knowledge present');
  assert.ok(system.includes('Ada Obi'), 'account name present');
  assert.ok(system.includes('case-DJ501'), 'case id present');
  assert.ok(system.includes("owner's do's and don'ts"), 'instructions declared as highest authority');
  const first = system.indexOf('Never quote a payout date');
  const second = system.indexOf('Always mention the fee');
  assert.ok(first < second, 'instructions follow priority order');
});

/* 6 — config: settings beat env, OpenAI defaults, key never leaves the config */
await ok('config resolution: settings > env > none, defaults', async () => {
  reset();
  let cfg = await emranAIConfig(testEnv, true);
  assert.equal(cfg.apiKey, '');
  assert.equal(cfg.keySource, 'none');
  assert.equal(cfg.baseUrl, 'https://api.openai.com/v1');
  assert.equal(cfg.model, 'gpt-4o');
  assert.equal(cfg.fallbackModel, 'gpt-4o-mini');

  testState.envKeys = { OPENAI_API_KEY: 'env-key' };
  cfg = await emranAIConfig(testEnv, true);
  assert.equal(cfg.apiKey, 'env-key');
  assert.equal(cfg.keySource, 'env');

  testState.settings = { AI_API_KEY: 'settings-key', AI_MODEL: 'gpt-4.1-mini', AI_BASE_URL: 'https://openrouter.ai/api/v1/' };
  cfg = await emranAIConfig(testEnv, true);
  assert.equal(cfg.apiKey, 'settings-key');
  assert.equal(cfg.keySource, 'settings');
  assert.equal(cfg.model, 'gpt-4.1-mini');
  assert.equal(cfg.baseUrl, 'https://openrouter.ai/api/v1');
});

/* 7 — admin routes: save, mask, and a test/ping that never echoes the key */
await ok('admin routes: save, never return the key, test masks errors', async () => {
  reset();
  const callsOut = [];
  const env = testEnv;
  const json = (data, status) => { callsOut.push({ data, status }); return { data, status }; };
  const bad = (msg, status) => { callsOut.push({ bad: msg, status }); return { bad: msg, status }; };
  const call = (method, path, payload) => emranAiRoutes({
    env, path, method, user: { id: 1, email: 'owner@example.com' },
    body: async () => payload || {}, json, bad,
  });

  // GET before anything is saved
  let r = await call('GET', '/api/admin/emran-ai');
  assert.equal(r.data.key_set, false);
  assert.equal(r.data.key_hint, '');

  // Saving a key never returns it
  r = await call('POST', '/api/admin/emran-ai', { base_url: 'https://api.openai.com/v1', model: 'gpt-4o-mini', api_key: 'sk-live-SECRETVALUE123' });
  assert.equal(r.data.ok, true);
  assert.equal(r.data.key_set, true);
  assert.equal(r.data.key_hint.includes('SECRETVALUE'), false, 'hint must be masked');
  assert.equal(JSON.stringify(r.data).includes('sk-live-SECRETVALUE123'), false, 'raw key never returned');
  assert.equal(testState.settings.AI_API_KEY, 'sk-live-SECRETVALUE123');

  // A bad base URL is rejected
  r = await call('POST', '/api/admin/emran-ai', { base_url: 'ftp://nope', model: 'm' });
  assert.ok(r.bad, 'invalid base url rejected');

  // Test/ping success
  globalThis.fetch = async () => ({ ok: true, status: 200, json: async () => ({ choices: [{ message: { content: 'pong' } }] }) });
  r = await call('POST', '/api/admin/emran-ai/test', {});
  assert.equal(r.data.ok, true);
  assert.equal(typeof r.data.latency_ms, 'number');
  assert.equal(r.data.sample, 'pong');

  // Test/ping failure: status only, key scrubbed
  globalThis.fetch = async () => ({ ok: false, status: 401, text: async () => 'invalid key sk-live-SECRETVALUE123' });
  r = await call('POST', '/api/admin/emran-ai/test', {});
  assert.equal(r.data.ok, false);
  assert.ok(r.data.error.includes('HTTP 401'));
  assert.equal(r.data.error.includes('sk-live-SECRETVALUE123'), false, 'key scrubbed from error');
});

console.log(`\n${passed} checks passed`);
