import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const worker = readFileSync(new URL('../worker/app-worker.js', import.meta.url), 'utf8');
const flow = readFileSync(new URL('../assets/deposit-flow.js', import.meta.url), 'utf8');
const account = readFileSync(new URL('../assets/account.js', import.meta.url), 'utf8');

test('TRC20 intent is created with a long TTL and no 45-minute countdown copy', () => {
  assert.match(worker, /AP_TRON_INTENT_TTL_MS = 7 \* 24 \* 60 \* 60 \* 1000/);
  assert.match(worker, /AP_TRON_VERIFY_WINDOW_MS = 30 \* 60 \* 1000/);
  const createFn = worker.slice(worker.indexOf('async function apTronCreateIntent'), worker.indexOf('async function apTronSubmitTxid'));
  assert.match(createFn, /AP_TRON_INTENT_TTL_MS/);
  assert.doesNotMatch(createFn, /45 \* 60 \* 1000/);
  assert.doesNotMatch(createFn, /within 45 minutes/);
});

test('TRC20 TXID submission starts a 30-minute verification window and polling does not extend it', () => {
  assert.match(worker, /async function apTronVerifyWindow/);
  assert.match(worker, /const restartWindow = !\(opts && opts\.poll\)/);
  assert.match(worker, /expires_in_seconds: Math\.round\(AP_TRON_VERIFY_WINDOW_MS \/ 1000\)/);
  assert.match(worker, /\{ poll: !!\(b\.poll \|\| b\.poll_only\) \}/);
  const submitFn = worker.slice(worker.indexOf('async function apTronSubmitTxid'), worker.indexOf('async function apTronClaimTxid'));
  assert.ok((submitFn.match(/apTronVerifyWindow\(/g) || []).length >= 2);
  assert.match(submitFn, /\.\.\.\(win \|\| \{\}\)/);
});

test('deposit flow removes pre-submit countdown and adds processing/success/timeout overlays', () => {
  assert.doesNotMatch(flow, /Waiting for your transfer… expires in/);
  assert.match(flow, /Please wait while your payment is processing\.\.\.\./);
  assert.match(flow, /Payment successful/);
  assert.match(flow, /More deposit/);
  assert.match(flow, /Return to dashboard/);
  assert.match(flow, /ap-trx-blue/);
  assert.match(flow, /ap-trx-green/);
  assert.match(flow, /30 \* 60 \* 1000/);
  assert.match(flow, /data-more-deposit/);
  assert.match(flow, /data-return-dashboard/);
  assert.match(flow, /href="\/dashboard"/);
  assert.match(flow, /body\.poll = true/);
  assert.match(flow, /renderTimeoutOverlay/);
  assert.match(flow, /renderErrorOverlay/);
});

test('cache-busting versions are bumped', () => {
  assert.match(account, /deposit-flow\.js\?v=10/);
  assert.match(readFileSync(new URL('../deposit.html', import.meta.url), 'utf8'), /account\.js\?v=173/);
});
