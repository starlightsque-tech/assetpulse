import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const depositUiSrc = readFileSync(new URL('../assets/deposit-ui.js', import.meta.url), 'utf8');
const appSrc = readFileSync(new URL('../assets/app.js', import.meta.url), 'utf8');
const depositUi = await import(`data:text/javascript;base64,${Buffer.from(depositUiSrc).toString('base64')}`);

function withLang(value, fn) {
  const store = new Map();
  if (value !== undefined) store.set('ap_lang', value);
  globalThis.localStorage = { getItem: (k) => (store.has(k) ? store.get(k) : null) };
  try {
    return fn();
  } finally {
    delete globalThis.localStorage;
  }
}

test('deposit UI defaults to English on first load, regardless of country', () => {
  withLang(undefined, () => {
    assert.equal(depositUi.detectDepositLang('BR', true), 'en');
    assert.equal(depositUi.detectDepositLang('NG', false), 'en');
  });
});

test('deposit UI follows the selector language and keeps Portuguese selectable', () => {
  withLang('pt-BR', () => {
    assert.equal(depositUi.detectDepositLang('NG', true), 'pt');
    assert.equal(depositUi.tDep('pt', 'cryptoSlipSubmit'), 'Enviar comprovante para confirmação');
  });
  withLang('en', () => {
    assert.equal(depositUi.detectDepositLang('BR', true), 'en');
    assert.equal(depositUi.tDep('en', 'cryptoSlipSubmit'), 'Upload slip for confirmation');
  });
});

test('an unsupported legacy pt value does not desync the page from the English selector', () => {
  withLang('pt', () => {
    assert.equal(depositUi.detectDepositLang('BR', true), 'en');
  });
});

test('app language helper defaults to English and never auto-selects browser Portuguese', () => {
  assert.match(appSrc, /export function lang\(\)\{[^}]*return \$\[e\]\?e:"en"\}/);
  assert.doesNotMatch(appSrc, /navigator\.language|navigator\.languages/);
});
