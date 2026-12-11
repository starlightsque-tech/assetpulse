/**
 * Provider failover / recovery test for the Emran AI engine.
 *
 *   node work/emran-ai-build.mjs && node work/emran-failover-test.mjs
 *
 * Drives the real extracted code path (work/emran-ai.mjs) with a mocked fetch:
 *   1. Groq 200                         → answer from Groq
 *   2. Groq 500                         → answer from Cerebras, Groq marked down
 *   3. cooldown active                  → Cerebras directly, no Groq attempt
 *   4. cooldown elapsed + Groq 200      → Groq again, health reset
 *   5. streaming: fallback before first delta, and partial-stream finalize
 */
import assert from 'node:assert/strict';
import {
  emranAiAnswer, invalidateEmranAI, emranAiHealthGet, emranAiHealthSave,
  calls, testState, testEnv,
} from './emran-ai.mjs';

const QUESTION = 'Explain how the daily pool split works in simple terms';
const GROQ = 'https://api.groq.com';
const CERE = 'https://api.cerebras.ai';

const reset = () => {
  testState.instructions = [];
  testState.knowledge = [];
  testState.settings = {};
  testState.envKeys = {
    GROQ_API_KEY: 'gsk-test-groq-key-000000',
    CEREBRAS_API_KEY: 'csk-test-cerebras-key-000000',
  };
  calls.fetch = 0;
  calls.warned = [];
  invalidateEmranAI();
};

const healthBase = () => ({
  updated_at: new Date().toISOString(),
  groq: { state: 'active', cooldown_until: 0, last_error: '', last_ok_at: '', latency_ms: 0, fails: 0 },
  cerebras: { state: 'standby', cooldown_until: 0, last_error: '', last_ok_at: '', latency_ms: 0, fails: 0 },
});

const jsonRes = (content, status = 200) => ({
  ok: status >= 200 && status < 300,
  status,
  json: async () => ({ choices: [{ message: { content } }] }),
  text: async () => content,
});

const sseRes = (chunks, { throwAfter = -1 } = {}) => {
  const enc = new TextEncoder();
  let i = 0;
  return {
    ok: true,
    status: 200,
    body: {
      getReader() {
        return {
          async read() {
            if (throwAfter >= 0 && i >= throwAfter) throw new Error('connection reset');
            if (i >= chunks.length) return { done: true, value: undefined };
            const c = `data: ${JSON.stringify({ choices: [{ delta: { content: chunks[i] } }] })}\n\n`;
            i += 1;
            return { done: false, value: enc.encode(c) };
          },
        };
      },
    },
  };
};

const routeFetch = (handlers) => async (url, init) => {
  const u = String(url);
  if (u.includes('version.json')) {
    return { ok: true, status: 200, json: async () => ({ version: 'test', published_at: '2026-12-11T00:00:00Z' }) };
  }
  const host = u.startsWith(GROQ) ? 'groq' : u.startsWith(CERE) ? 'cerebras' : 'other';
  return handlers[host](JSON.parse(init.body), u);
};

let passed = 0;
const ok = async (name, fn) => {
  await fn();
  passed += 1;
  console.log('  ok  ' + name);
};

await ok('Groq 200 → Groq answers, provider=groq, health active', async () => {
  reset();
  await emranAiHealthSave(testEnv, healthBase());
  let groqCalls = 0;
  let cereCalls = 0;
  globalThis.fetch = routeFetch({
    groq: async () => { groqCalls += 1; return jsonRes('GROQ_ANSWER'); },
    cerebras: async () => { cereCalls += 1; return jsonRes('CEREBRAS_ANSWER'); },
    other: async () => jsonRes('nope', 500),
  });
  const r = await emranAiAnswer(testEnv, QUESTION, 'case-1', { name: 'Ada' });
  assert.equal(r.body, 'GROQ_ANSWER');
  assert.equal(r.ai.provider, 'groq');
  assert.equal(groqCalls, 1);
  assert.equal(cereCalls, 0);
  const h = await emranAiHealthGet(testEnv);
  assert.equal(h.groq.state, 'active');
  assert.equal(h.groq.fails, 0);
});

await ok('Groq 500 → Cerebras answers, Groq marked down with cooldown', async () => {
  reset();
  await emranAiHealthSave(testEnv, healthBase());
  let groqCalls = 0;
  let cereCalls = 0;
  globalThis.fetch = routeFetch({
    groq: async () => { groqCalls += 1; return { ok: false, status: 500, text: async () => 'upstream boom' }; },
    cerebras: async () => { cereCalls += 1; return jsonRes('CEREBRAS_ANSWER'); },
    other: async () => jsonRes('nope', 500),
  });
  const r = await emranAiAnswer(testEnv, QUESTION, 'case-2', { name: 'Ada' });
  assert.equal(r.body, 'CEREBRAS_ANSWER');
  assert.equal(r.ai.provider, 'cerebras');
  assert.ok(groqCalls >= 1);
  assert.ok(cereCalls >= 1);
  const h = await emranAiHealthGet(testEnv);
  assert.equal(h.groq.state, 'down');
  assert.ok(h.groq.cooldown_until > Date.now());
  assert.ok(h.groq.fails >= 1);
  assert.equal(h.cerebras.state, 'active');
});

await ok('cooldown active → Cerebras used directly, zero Groq attempts', async () => {
  let groqCalls = 0;
  let cereCalls = 0;
  globalThis.fetch = routeFetch({
    groq: async () => { groqCalls += 1; return jsonRes('GROQ_SHOULD_NOT_BE_CALLED'); },
    cerebras: async () => { cereCalls += 1; return jsonRes('CEREBRAS_DIRECT'); },
    other: async () => jsonRes('nope', 500),
  });
  const r = await emranAiAnswer(testEnv, QUESTION, 'case-3', { name: 'Ada' });
  assert.equal(r.body, 'CEREBRAS_DIRECT');
  assert.equal(r.ai.provider, 'cerebras');
  assert.equal(groqCalls, 0, 'Groq must not be attempted while cooling down');
  assert.equal(cereCalls, 1);
});

await ok('cooldown elapsed + Groq 200 → Groq again and health reset', async () => {
  const health = await emranAiHealthGet(testEnv);
  health.groq.cooldown_until = Date.now() - 1000;
  await emranAiHealthSave(testEnv, health);
  let groqCalls = 0;
  let cereCalls = 0;
  globalThis.fetch = routeFetch({
    groq: async () => { groqCalls += 1; return jsonRes('GROQ_BACK'); },
    cerebras: async () => { cereCalls += 1; return jsonRes('CEREBRAS_ANSWER'); },
    other: async () => jsonRes('nope', 500),
  });
  const r = await emranAiAnswer(testEnv, QUESTION, 'case-4', { name: 'Ada' });
  assert.equal(r.body, 'GROQ_BACK');
  assert.equal(r.ai.provider, 'groq');
  assert.equal(groqCalls, 1);
  assert.equal(cereCalls, 0);
  const h = await emranAiHealthGet(testEnv);
  assert.equal(h.groq.state, 'active');
  assert.equal(h.groq.fails, 0);
  assert.equal(h.groq.cooldown_until, 0);
});

await ok('stream: Groq fails before first delta → Cerebras streams, no duplicate', async () => {
  reset();
  await emranAiHealthSave(testEnv, healthBase());
  let groqCalls = 0;
  let cereCalls = 0;
  globalThis.fetch = routeFetch({
    groq: async () => { groqCalls += 1; return { ok: false, status: 503, text: async () => 'down' }; },
    cerebras: async () => { cereCalls += 1; return sseRes(['Hello', ' from', ' Cerebras']); },
    other: async () => jsonRes('nope', 500),
  });
  const seen = [];
  const r = await emranAiAnswer(testEnv, QUESTION, 'case-5', { name: 'Ada', onDelta: (d) => seen.push(d) });
  assert.equal(r.body, 'Hello from Cerebras');
  assert.equal(r.ai.provider, 'cerebras');
  assert.ok(groqCalls >= 1, 'Groq was attempted (primary + fallback model)');
  assert.equal(cereCalls, 1);
  assert.equal(seen.join(''), 'Hello from Cerebras', 'each delta emitted once');
});

await ok('stream: partial delta then drop → finalize partial, never a second answer', async () => {
  reset();
  await emranAiHealthSave(testEnv, healthBase());
  let groqCalls = 0;
  let cereCalls = 0;
  globalThis.fetch = routeFetch({
    groq: async () => { groqCalls += 1; return sseRes(['Partial', ' answer'], { throwAfter: 1 }); },
    cerebras: async () => { cereCalls += 1; return sseRes(['DUPLICATE']); },
    other: async () => jsonRes('nope', 500),
  });
  const seen = [];
  const r = await emranAiAnswer(testEnv, QUESTION, 'case-6', { name: 'Ada', onDelta: (d) => seen.push(d) });
  assert.equal(r.ai.provider, 'groq');
  assert.equal(r.body, 'Partial');
  assert.equal(groqCalls, 1);
  assert.equal(cereCalls, 0, 'no backup after text was already streamed');
  assert.equal(seen.join(''), 'Partial', 'partial text not duplicated');
});

console.log(`\n${passed} failover checks passed`);
