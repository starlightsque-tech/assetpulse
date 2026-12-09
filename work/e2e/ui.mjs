/* Real-browser end-to-end proof for Admin → Worker training.
   Drives the actual page with the real train-emran.js and the real Worker bundle
   (work/e2e/server.mjs). Captures console errors and network failures. */
import { chromium } from '/home/user/.npm-global/lib/node_modules/playwright/index.mjs';

const ORIGIN = process.env.E2E_ORIGIN || 'http://127.0.0.1:4199';
const TOKEN = process.env.E2E_TOKEN || 'e2e-admin-token';
const results = [];
const step = async (name, fn) => {
  try {
    await fn();
    results.push({ name, ok: true });
    console.log('  ok  ' + name);
  } catch (err) {
    results.push({ name, ok: false, error: String(err && err.message || err) });
    console.log('  FAIL ' + name + ' — ' + String(err && err.message || err).split('\n')[0]);
  }
};
const assert = (cond, msg) => { if (!cond) throw new Error(msg); };

const browser = await chromium.launch({ args: ['--no-sandbox'] });
const ctx = await browser.newContext({ viewport: { width: 1280, height: 1600 } });
await ctx.addCookies([{ name: 'ap_session', value: TOKEN, domain: '127.0.0.1', path: '/' }]);
const page = await ctx.newPage();

const consoleErrors = [];
const badResponses = [];
page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });
page.on('pageerror', (e) => consoleErrors.push('pageerror: ' + e.message));
page.on('response', (r) => {
  if (r.url().includes('/api/admin/emran') && r.status() >= 400) badResponses.push(`${r.status()} ${r.request().method()} ${r.url()}`);
});

const api = async (path) => page.evaluate(async (p) => {
  const r = await fetch(p, { headers: { 'content-type': 'application/json' }, cache: 'no-store' });
  return { status: r.status, body: await r.json().catch(() => null) };
}, path);

await step('open /admin?tab=worker and render the Worker training tab', async () => {
  await page.goto(ORIGIN + '/admin?tab=worker', { waitUntil: 'networkidle' });
  await page.waitForSelector('#te-instructions', { timeout: 15000 });
  const heading = await page.textContent('#te-instructions h3');
  assert(/Do's .* don'ts/i.test(heading), 'instructions card missing, got: ' + heading);
});

await step('AI card shows the Grok / xAI preset', async () => {
  const sel = await page.inputValue('[data-ai-preset]');
  assert(sel === 'grok', 'provider preset should default to grok, got ' + sel);
  const base = await page.inputValue('#te-ai-base');
  assert(base === 'https://api.x.ai/v1', 'base url should be xAI, got ' + base);
  const model = await page.inputValue('#te-ai-model');
  assert(model === 'grok-4', 'model should be grok-4, got ' + model);
});

const stamp = Date.now().toString().slice(-6);
const title = 'E2E never confirm a deposit before credit ' + stamp;

await step('add an instruction from the form (title + body + match + priority)', async () => {
  await page.fill('#te-ins-title', title);
  await page.fill('#te-ins-body', 'Never confirm a deposit before it is credited. Ask for the coin, network, amount and transaction id.');
  await page.fill('#te-ins-match', 'deposit, not credited');
  await page.fill('#te-ins-priority', '35');
  await page.click('[data-ins-save]');
  await page.waitForFunction((t) => document.body.innerText.includes(t), title, { timeout: 10000 });
});

await step('the new row appears in the list and GET returns it', async () => {
  const listText = await page.textContent('#te-instructions');
  assert(listText.includes(title), 'row not rendered');
  const rows = await page.$$eval('#te-instructions .te-row', (els) => els.length);
  assert(rows >= 1, 'no rows rendered');
  const got = await api('/api/admin/emran-instructions');
  assert(got.status === 200, 'GET status ' + got.status);
  const row = (got.body.instructions || []).find((i) => i.title === title);
  assert(row, 'GET did not return the saved instruction');
  assert(row.match === 'deposit, not credited', 'match not persisted: ' + row.match);
  assert(Number(row.priority) === 35, 'priority not persisted: ' + row.priority);
  assert(Number(row.active) === 1, 'not active');
});

await step('edit the instruction and see it persisted', async () => {
  const id = await page.evaluate((t) => {
    const rows = [...document.querySelectorAll('#te-instructions .te-row')];
    const row = rows.find((r) => r.innerText.includes(t));
    return row && row.querySelector('[data-ins-edit]').dataset.insEdit;
  }, title);
  assert(id, 'edit button not found');
  await page.click(`[data-ins-edit="${id}"]`);
  await page.waitForSelector('#te-ins-title');
  const newTitle = title + ' (edited)';
  await page.fill('#te-ins-title', newTitle);
  await page.click('[data-ins-save]');
  await page.waitForFunction((t) => document.body.innerText.includes(t), newTitle, { timeout: 10000 });
  const got = await api('/api/admin/emran-instructions');
  const row = got.body.instructions.find((i) => String(i.id) === String(id));
  assert(row && row.title === newTitle, 'edit not persisted');
});

await step('disable then enable the instruction', async () => {
  const id = await page.evaluate((t) => {
    const rows = [...document.querySelectorAll('#te-instructions .te-row')];
    const row = rows.find((r) => r.innerText.includes(t));
    return row && row.querySelector('[data-ins-toggle]').dataset.insToggle;
  }, title);
  await page.click(`[data-ins-toggle="${id}"]`);
  await page.waitForFunction(() => document.body.innerText.includes('Instruction paused'), { timeout: 10000 });
  let got = await api('/api/admin/emran-instructions');
  assert(Number(got.body.instructions.find((i) => String(i.id) === String(id)).active) === 0, 'disable not persisted');
  await page.click(`[data-ins-toggle="${id}"]`);
  await page.waitForFunction(() => document.body.innerText.includes('Instruction enabled'), { timeout: 10000 });
  got = await api('/api/admin/emran-instructions');
  assert(Number(got.body.instructions.find((i) => String(i.id) === String(id)).active) === 1, 'enable not persisted');
});

await step('reorder changes the stored priority order', async () => {
  // add a second instruction through the form first, then move the first down
  const second = 'E2E second rule ' + stamp;
  await page.fill('#te-ins-title', second);
  await page.fill('#te-ins-body', 'Never promise a withdrawal release time.');
  await page.fill('#te-ins-match', 'withdraw, release');
  await page.fill('#te-ins-priority', '60');
  await page.click('[data-ins-save]');
  await page.waitForFunction((t) => document.body.innerText.includes(t), second, { timeout: 10000 });
  const before = (await api('/api/admin/emran-instructions')).body.instructions.map((i) => i.id);
  assert(before.length >= 2, 'need two instructions for a reorder test (got ' + before.length + ')');
  const firstId = before[0];
  await page.click(`[data-ins-down="${firstId}"]`);
  await page.waitForFunction(() => document.body.innerText.includes('Order saved'), { timeout: 10000 });
  const after = (await api('/api/admin/emran-instructions')).body.instructions.map((i) => i.id);
  assert(after[0] === before[1] && after[1] === before[0], 'order did not change: ' + before + ' -> ' + after);
});

await step('delete removes the instruction', async () => {
  const id = await page.evaluate((t) => {
    const rows = [...document.querySelectorAll('#te-instructions .te-row')];
    const row = rows.find((r) => r.innerText.includes(t));
    return row && row.querySelector('[data-ins-del]').dataset.insDel;
  }, title);
  page.once('dialog', (d) => d.accept());
  await page.click(`[data-ins-del="${id}"]`);
  await page.waitForFunction(() => document.body.innerText.includes('Instruction deleted'), { timeout: 10000 });
  const got = await api('/api/admin/emran-instructions');
  assert(!got.body.instructions.some((i) => String(i.id) === String(id)), 'row still present after delete');
});

await step('AI engine: save xAI base/model without a key, then Test reports the missing key', async () => {
  await page.click('[data-ai-save]');
  await page.waitForTimeout(1500);
  const toastText = await page.textContent('#toast-stack').catch(() => '');
  const cardText = await page.textContent('#te-ai-engine').catch(() => '');
  assert(/Emran AI engine saved/.test(toastText || ''), 'save toast missing; toast=' + JSON.stringify(toastText) + ' card=' + JSON.stringify((cardText || '').slice(0, 300)));
  const cfg = await page.evaluate(async () => (await fetch('/api/admin/emran-ai')).json());
  assert(cfg.base_url === 'https://api.x.ai/v1', 'saved base ' + cfg.base_url);
  assert(cfg.model === 'grok-4', 'saved model ' + cfg.model);
  assert(!JSON.stringify(cfg).toLowerCase().includes('api_key'), 'GET leaked a key field');
  await page.click('[data-ai-test]');
  await page.waitForFunction(() => document.body.innerText.includes('No API key is saved yet'), { timeout: 10000 });
});

await step('no 4xx/5xx on any emran admin call, no console errors', async () => {
  assert(badResponses.length === 0, 'bad admin responses: ' + badResponses.join(' | '));
  /* the harness has no chat/content tables, so the console's background polls
     log unrelated 500/400s; what matters is an uncaught script error or any
     failure on an Emran admin call (checked separately above). */
  const relevant = consoleErrors.filter((e) => !/favicon|manifest|net::ERR_ABORTED|Failed to load resource|cloudflareinsights/i.test(e));
  assert(relevant.length === 0, 'console errors: ' + relevant.join(' | '));
});

await page.screenshot({ path: '/tmp/ap-e2e-tab.png', fullPage: false });
await browser.close();

const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} e2e checks passed`);
if (failed.length) {
  console.log(JSON.stringify(failed, null, 2));
  process.exit(1);
}
