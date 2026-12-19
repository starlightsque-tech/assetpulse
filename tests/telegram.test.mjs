import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../worker/app-worker.js', import.meta.url), 'utf8');

function sliceBetween(startMarker, endMarker) {
  const start = src.indexOf(startMarker);
  const end = src.indexOf(endMarker, start);
  assert.ok(start >= 0 && end > start, `found ${startMarker} .. ${endMarker}`);
  return src.slice(start, end);
}

const newsCode = [
  'var MAX_KEEP = 150;',
  sliceBetween('var AP_COIN_PATTERNS = [', '__name(apSentimentFor, "apSentimentFor");'),
  sliceBetween('function insightsFor(articles) {', '__name(insightsFor, "insightsFor");'),
].join('\n');
const news = new Function(`const __name = (f) => f; ${newsCode}; return { apExtractCoins, apCryptoRelevant, apCryptoHeadline, apNewsArticleOk, apSentimentFor, insightsFor };`)();

const pngCode = sliceBetween('var AP_CRC_TABLE = (() => {', '__name(apPayoutCardPng, "apPayoutCardPng");');
const png = new Function(`const __name = (f) => f; ${pngCode}; return { apPayoutCardPng, apPoolChartPng, apNewsCardPng };`)();

test('extracts trending coin tickers from crypto headlines', () => {
  const coins = news.apExtractCoins('Bitcoin and Ethereum rally while USDC and $SNT gain');
  assert.ok(coins.includes('BTC'));
  assert.ok(coins.includes('ETH'));
  assert.ok(coins.includes('USDC'));
  assert.ok(coins.includes('SNT'));
});

test('filters out non-crypto wire stories', () => {
  assert.equal(news.apCryptoRelevant('Top Pharma by Market Cap: Eli Lilly leads'), false);
  assert.equal(news.apCryptoRelevant('Bitcoin ETFs snap six-week outflow streak'), true);
  assert.equal(news.apCryptoRelevant('Solana validators approve upgrade'), true);
});

test('rejects package releases and non-crypto headlines', () => {
  assert.equal(news.apNewsArticleOk({ title: 'lumibot 4.6.132', source: 'Pypi.org', link: 'https://pypi.org/project/lumibot/' }), false);
  assert.equal(news.apNewsArticleOk({ title: 'Top Pharma by Market Cap: Eli Lilly leads', source: 'Globe Newswire', link: 'https://example.com/a' }), false);
  assert.equal(news.apNewsArticleOk({ title: 'Bitcoin ETFs snap six-week outflow streak', source: 'The Daily Bell', link: 'https://example.com/b' }), true);
  assert.equal(news.apNewsArticleOk({ title: 'SEC Staff Says Some Crypto Lending Pools Fall Outside Securities Laws', source: 'pymnts.com', link: 'https://example.com/c' }), true);
});

test('sentiment and insights percentages are derived from the batch', () => {
  const articles = [
    { title: 'Bitcoin ETF inflows surge to record', description: 'BTC rally continues', source: 'A', sentiment: 'positive', coins: ['BTC'], category: [] },
    { title: 'Ethereum upgrade launches on mainnet', description: 'ETH validators approve', source: 'B', sentiment: 'positive', coins: ['ETH'], category: [] },
    { title: 'Crypto exchange hacked, funds lost', description: 'Security risk warning', source: 'A', sentiment: 'negative', coins: ['BTC'], category: [] },
    { title: 'Solana network activity steady', description: 'SOL validators', source: 'C', sentiment: 'neutral', coins: ['SOL'], category: [] },
  ];
  const ins = news.insightsFor(articles);
  assert.equal(ins.total, 4);
  assert.equal(ins.positive + ins.neutral + ins.negative, 100);
  assert.equal(ins.tone, 'constructive');
  assert.equal(ins.top_coins[0].coin, 'BTC');
});

test('payout pool analysis card renders a compressed PNG with the day rows', async () => {
  const bytes = await png.apPayoutCardPng({
    days: [
      { day: '2026-12-16', investor_pool: 293.63, reserve: 83.89, treasury: 41.95, net_pnl: 419.47, active_capital: 2670000, pool_rate: 0.00011, distributed: 1 },
      { day: '2026-12-15', investor_pool: 3073.13, reserve: 878.04, treasury: 439.02, net_pnl: 4390.19, active_capital: 10000, pool_rate: 0.30731, distributed: 1 },
      { day: '2026-12-14', investor_pool: 252, reserve: 72, treasury: 36, net_pnl: 360, active_capital: 10000, pool_rate: 0.0252, distributed: 0 },
    ],
    capOn: false,
    capRate: 0,
  });
  assert.equal(bytes[0], 137);
  assert.equal(bytes[1], 80);
  assert.equal(bytes[2], 78);
  assert.equal(bytes[3], 71);
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  assert.equal(dv.getUint32(16), 1000);
  assert.ok(dv.getUint32(20) > 700);
  assert.ok(bytes.length < 400000, `card PNG should be compressed, got ${bytes.length} bytes`);
});

test('daily pool post is not duplicated by the hourly scheduler', () => {
  const cronFn = sliceBetween('async function telegramCron(env, { cron = "" } = {}) {', '__name(telegramCron, "telegramCron");');
  assert.equal(/postToChannel\(env, \{ kind: "pool"/.test(cronFn), false);
  const liveFn = sliceBetween('async function telegramLiveDesk(env) {', '__name(telegramLiveDesk, "telegramLiveDesk");');
  assert.ok(/postPoolIfDue\(env, cfg\)/.test(liveFn));
  const dueFn = sliceBetween('async function postPoolIfDue(env, cfgIn = null) {', '__name(postPoolIfDue, "postPoolIfDue");');
  assert.ok(/postedPoolDay\(env, settledDay\)/.test(dueFn));
  assert.ok(/claimTgPost\(env, "pool", settledDay\)/.test(dueFn));
  const postedFn = sliceBetween('async function postedPoolDay(env, day) {', '__name(postedPoolDay, "postedPoolDay");');
  assert.ok(/niceDate\(target\)/.test(postedFn));
  assert.ok(/txt\.includes\(label\)/.test(postedFn));
});

test('news refresh uses the connected NewsAPI key and stores coins', () => {
  const refreshFn = sliceBetween('async function refreshNewsLive(env, { maxPages = MAX_PAGES } = {}) {', '__name(refreshNewsLive, "refreshNewsLive");');
  assert.ok(/fetchNewsApi\(env, \{ pageSize: 100 \}\)/.test(refreshFn));
  assert.ok(/newsapi\.org/.test(refreshFn));
  const fetchFn = sliceBetween('async function fetchNewsApi(env, { q, pageSize = 30 } = {}) {', '__name(fetchNewsApi, "fetchNewsApi");');
  assert.ok(/apCryptoRelevant\(blob\)/.test(fetchFn));
  assert.ok(/apExtractCoins\(blob\)/.test(fetchFn));
});
