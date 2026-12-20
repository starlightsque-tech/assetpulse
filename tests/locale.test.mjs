import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolveLang, normalizeLang } from '../assets/lang.js';
import * as depositUi from '../assets/deposit-ui.js';

const appSrc = readFileSync(new URL('../assets/app.js', import.meta.url), 'utf8');
const flowSrc = readFileSync(new URL('../assets/deposit-flow.js', import.meta.url), 'utf8');

function withEnv({ lang, device }, fn) {
  const store = new Map();
  if (lang !== undefined) store.set('ap_lang', lang);
  const prevStorage = globalThis.localStorage;
  const prevNavigator = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  globalThis.localStorage = { getItem: (k) => (store.has(k) ? store.get(k) : null) };
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: { language: device || 'en-US', languages: device ? [device] : [] }
  });
  try {
    return fn();
  } finally {
    if (prevStorage === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = prevStorage;
    if (prevNavigator) Object.defineProperty(globalThis, 'navigator', prevNavigator);
    else delete globalThis.navigator;
  }
}

test('resolver: selector ap_lang wins over device language', () => {
  withEnv({ lang: 'pt-BR', device: 'en-US' }, () => {
    assert.equal(resolveLang(['en', 'pt']), 'pt');
    assert.equal(resolveLang(['en', 'pt-BR', 'es']), 'pt-BR');
  });
  withEnv({ lang: 'en', device: 'pt-BR' }, () => {
    assert.equal(resolveLang(['en', 'pt']), 'en');
    assert.equal(resolveLang(['en', 'pt-BR', 'es']), 'en');
  });
});

test('resolver: unset ap_lang falls back to device language, never country', () => {
  withEnv({ device: 'en-US' }, () => {
    assert.equal(resolveLang(['en', 'pt']), 'en');
    assert.equal(depositUi.detectDepositLang('BR', true), 'en');
    assert.equal(depositUi.detectDepositLang('NG', false), 'en');
  });
  withEnv({ device: 'pt-BR' }, () => {
    assert.equal(resolveLang(['en', 'pt']), 'pt');
    assert.equal(resolveLang(['en', 'pt-BR', 'es']), 'pt-BR');
    assert.equal(depositUi.detectDepositLang('US', true), 'pt');
  });
  withEnv({ device: 'pt-PT' }, () => {
    assert.equal(resolveLang(['en', 'pt']), 'pt');
  });
});

test('resolver: other supported device languages map when available, otherwise English', () => {
  assert.equal(normalizeLang('es-MX', ['en', 'pt-BR', 'es']), 'es');
  assert.equal(normalizeLang('fr-FR', ['en', 'pt']), '');
  withEnv({ device: 'fr-FR' }, () => {
    assert.equal(resolveLang(['en', 'pt']), 'en');
    assert.equal(resolveLang(['en', 'pt-BR', 'es', 'fr']), 'fr');
  });
});

test('deposit UI keeps Portuguese selectable and does not desync legacy pt', () => {
  withEnv({ lang: 'pt-BR', device: 'en-US' }, () => {
    assert.equal(depositUi.detectDepositLang('NG', true), 'pt');
    assert.equal(depositUi.tDep('pt', 'cryptoSlipSubmit'), 'Enviar comprovante para confirmação');
  });
  withEnv({ lang: 'pt', device: 'en-US' }, () => {
    assert.equal(depositUi.detectDepositLang('US', true), 'pt');
  });
});

test('app and deposit-flow use the shared resolver and no country-based language switch', () => {
  assert.match(appSrc, /from"\.\/lang\.js\?v=1"/);
  assert.match(appSrc, /export function lang\(\)\{return resolveUiLang\(Object\.keys\(\$\)\)\}/);
  assert.doesNotMatch(appSrc, /navigator\.language|navigator\.languages/);
  assert.match(flowSrc, /from '\.\/lang\.js\?v=1'/);
  assert.match(flowSrc, /function langOf\(\) \{\s*return resolveLang\(\['en', 'pt'\]\);/);
  assert.doesNotMatch(flowSrc, /user\.country.*['"]pt['"]|country.*===.*['"]br['"]/);
});
