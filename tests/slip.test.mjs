import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../worker/app-worker.js', import.meta.url), 'utf8');
const start = src.indexOf('function apSlipAmountFromText(text) {');
const end = src.indexOf('async function apSlipVisionCall(', start);
assert.ok(start >= 0 && end > start, 'slip parser functions found in worker');
const factory = new Function(`${src.slice(start, end)}; return { apSlipAmountFromText, apSlipParseVisionContent };`);
const { apSlipAmountFromText, apSlipParseVisionContent } = factory();

test('parses the signed wallet-style USDT amount from the Tron receipt', () => {
  const text = [
    'Send',
    '-55.6 USDT',
    'TQ4KCr...sH3R5',
    'Date',
    'May 20, 2026, 5:24 PM',
    'Recipient',
    'TQ4KCr6...a4sH3R5',
    'Transaction',
    '8c4ce2...6690',
    'Network',
    'Tron',
    'Network fee',
    '0.345 TRX',
    '$0.0961',
  ].join('\n');
  const parsed = apSlipAmountFromText(text);
  assert.ok(parsed);
  assert.equal(parsed.amount, 55.6);
  assert.equal(parsed.currency, 'USDT');
});

test('parses labelled amounts and ignores fee lines', () => {
  const parsed = apSlipAmountFromText('Amount Sent\n100.00 USDT\nNetwork fee\n0.345 TRX');
  assert.ok(parsed);
  assert.equal(parsed.amount, 100);
  assert.equal(apSlipAmountFromText('Network fee\n0.345 TRX\nGas fee 1.2 TRX'), null);
});

test('handles comma decimal amounts', () => {
  const parsed = apSlipAmountFromText('-55,6 USDT');
  assert.ok(parsed);
  assert.equal(parsed.amount, 55.6);
});

test('parses vision JSON responses, including fenced JSON', () => {
  const parsed = apSlipParseVisionContent('```json\n{"amount": 55.6, "currency": "USDT", "confidence": 0.98, "reason": "sent"}\n```');
  assert.ok(parsed);
  assert.equal(parsed.amount, 55.6);
  assert.equal(parsed.currency, 'USDT');
  assert.equal(parsed.confidence, 0.98);
});
