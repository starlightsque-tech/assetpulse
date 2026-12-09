import { chromium } from 'playwright';
const base = 'http://127.0.0.1:4173';
const browser = await chromium.launch();
const errors = [];
const mk = async (session) => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await ctx.addCookies([{ name: 'ap_session', value: session, domain: '127.0.0.1', path: '/' }]);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
  return { ctx, page };
};
const pill = (page) => page.locator('[data-tier-pill]').first().innerText();
const attr = (page) => page.evaluate(() => document.body.dataset.tier);

await fetch(base + '/api/dev/reset');
const member = await mk('member');
const admin = await mk('admin');

// 1. Free-tier baseline on a clean account
await fetch(base + '/api/dev/tier?value=free&notice=0');
await member.page.goto(base + '/dashboard', { waitUntil: 'networkidle' }); await member.page.waitForTimeout(900);
console.log('free  ->', await attr(member.page), '|', await pill(member.page));
await member.page.goto(base + '/settings', { waitUntil: 'networkidle' }); await member.page.waitForTimeout(900);
await member.page.screenshot({ path: 'work/shots/settings-free.png' });

// 2. Premium baseline + a STALE /api/me snapshot planted in sessionStorage (the old bug)
await fetch(base + '/api/dev/tier?value=premium&notice=0');
await member.page.goto(base + '/dashboard', { waitUntil: 'networkidle' }); await member.page.waitForTimeout(900);
console.log('premium ->', await attr(member.page), '|', await pill(member.page));
await member.page.screenshot({ path: 'work/shots/premium.png' });
await member.page.evaluate(() => {
  sessionStorage.setItem('ap_snap:v1:/api/me', JSON.stringify({ at: Date.now(), data: { ok: true, user: { id: 9001, tier: 'premium', tierName: 'Premium' } } }));
});

// 3. Approve Premium -> Supreme in the REAL admin panel, then tap Open dashboard
await fetch(base + '/api/dev/reset');
await member.page.goto(base + '/dashboard', { waitUntil: 'networkidle' }); await member.page.waitForTimeout(800);
await admin.page.goto(base + '/admin?tab=upgrades', { waitUntil: 'networkidle' }); await admin.page.waitForTimeout(1200);
await admin.page.locator('[data-up-ok="501"]').click();
await admin.page.waitForTimeout(800);
const adminMsg = await admin.page.locator('[data-up-msg]').first().innerText().catch(() => '');
console.log('admin approve supreme:', adminMsg.replace(/\s+/g, ' ').trim());

await member.page.reload({ waitUntil: 'networkidle' }); await member.page.waitForTimeout(900);
console.log('after supreme ->', await attr(member.page), '|', await pill(member.page));
const notice = await member.page.locator('.card').filter({ hasText: 'Account upgraded' }).first().innerText().catch(() => '');
console.log('notice:', notice.replace(/\s+/g, ' ').slice(0, 120));
await member.page.screenshot({ path: 'work/shots/supreme.png' });
// tap the notice's real "Open dashboard" link
await member.page.locator('a', { hasText: 'Open dashboard' }).first().click();
await member.page.waitForLoadState('networkidle'); await member.page.waitForTimeout(800);
console.log('after Open dashboard ->', await attr(member.page), '|', await pill(member.page));

// 4. Approve Supreme -> VIP
await admin.page.reload({ waitUntil: 'networkidle' }); await admin.page.waitForTimeout(1000);
await admin.page.locator('[data-up-ok="502"]').click();
await admin.page.waitForTimeout(700);
await member.page.goto(base + '/dashboard', { waitUntil: 'networkidle' }); await member.page.waitForTimeout(900);
console.log('after vip ->', await attr(member.page), '|', await pill(member.page));
await member.page.screenshot({ path: 'work/shots/unlimited.png' });

// 5. hard reload with the stale snapshot still in the tab: must stay VIP
await member.page.evaluate(() => {
  sessionStorage.setItem('ap_snap:v1:/api/me', JSON.stringify({ at: Date.now(), data: { ok: true, user: { id: 9001, tier: 'premium', tierName: 'Premium' } } }));
});
await member.page.reload({ waitUntil: 'networkidle' }); await member.page.waitForTimeout(900);
console.log('hard reload + stale snapshot ->', await attr(member.page), '|', await pill(member.page));

// 6. downgrade to Free: the pill and design must follow immediately
await fetch(base + '/api/dev/tier?value=free');
await member.page.reload({ waitUntil: 'networkidle' }); await member.page.waitForTimeout(900);
console.log('downgraded ->', await attr(member.page), '|', await pill(member.page));
await member.page.screenshot({ path: 'work/shots/free.png' });

// 7. drawer + settings surfaces on VIP
await fetch(base + '/api/dev/tier?value=unlimited&notice=0');
await member.page.goto(base + '/dashboard', { waitUntil: 'networkidle' }); await member.page.waitForTimeout(900);
await member.page.locator('[data-burger]').click(); await member.page.waitForTimeout(400);
await member.page.screenshot({ path: 'work/shots/vip-drawer.png' });
console.log('drawer pill:', await member.page.locator('[data-mobile-menu] [data-tier-pill]').innerText().catch(() => 'none'));
await member.page.goto(base + '/settings', { waitUntil: 'networkidle' }); await member.page.waitForTimeout(900);
await member.page.screenshot({ path: 'work/shots/settings-vip.png' });
console.log('settings pill:', await pill(member.page));

console.log('page errors:', errors.length ? errors : 'none');
await browser.close();
