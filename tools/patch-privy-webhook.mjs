import fs from 'node:fs';

const OLD_WEBHOOK_START = `  // ---- Privy / svix webhook ----------------------------------------------
  if (path === '/api/privy/webhook' && method === 'POST') {
    const raw = await request.clone().text();
    const secret = apPrivyEnv(env).webhookSecret;
    const id = request.headers.get('svix-id') || '';
    const ts = request.headers.get('svix-timestamp') || '';
    const sig = request.headers.get('svix-signature') || '';
    if (!secret) return bad('Webhook signing secret is not configured.', 503);
    if (!id || !ts || !sig) return bad('Missing webhook signature headers.', 401);`;

const NEW_WEBHOOK_START = `  // ---- onramp availability (read-only, no redirect, no provider key) ------
  if (path === '/api/privy/onramp' && method === 'GET') {
    const apEnv = apPrivyEnv(env);
    if (!apEnv.secret) {
      return json({
        ok: true,
        enabled: false,
        reason: 'secret_missing',
        providers: [],
        methods: [],
        meld: false,
        currency: null,
      });
    }
    const cfg = await apPrivyAppConfig(env);
    const availability = cfg ? apPrivyOnrampAvailability(cfg) : { enabled: false, providers: [], methods: [], meld: false, currency: null };
    return json({ ok: true, ...availability });
  }

  // ---- Privy / svix webhook ----------------------------------------------
  if (path === '/api/privy/webhook' && method === 'POST') {
    const raw = await request.clone().text();
    const secret = apPrivyEnv(env).webhookSecret;
    const id = request.headers.get('svix-id') || '';
    const ts = request.headers.get('svix-timestamp') || '';
    const sig = request.headers.get('svix-signature') || '';
    /* No signing key yet.
       Privy only issues the svix signing key in the dashboard, and there is no
       API to create a webhook endpoint (checked against Privy's OpenAPI). The
       endpoint still acknowledges the delivery with 200 so Privy does not
       retry and auto-disable it, but it refuses to trust the payload: the event
       is stored as unverified and it can only annotate onramp_status. It can
       never credit a balance -- crediting needs an admin approval.
       With a signing key configured, an invalid signature is a hard 401. */
    if (!secret) {
      let unverified = null;
      try { unverified = raw ? JSON.parse(raw) : null; } catch (_) {}
      const type = (unverified && (unverified.type || unverified.event_type)) || 'unknown';
      if (id) {
        await env.DB.prepare(
          \`INSERT OR IGNORE INTO privy_webhook_events (svix_id, event_type, payload) VALUES (?, ?, ?)\`
        ).bind(id, \`unverified:\${type}\`, raw.slice(0, 4000)).run().catch(() => {});
      }
      return json({ ok: true, received: true, verified: false, note: 'PRIVY_WEBHOOK_SECRET is not set; event stored but not trusted.' });
    }
    if (!id || !ts || !sig) return bad('Missing webhook signature headers.', 401);`;

for (const file of ['worker/app-worker.js', 'worker-patches/2026-12-14-privy.js']) {
  let src = fs.readFileSync(file, 'utf8');
  if (!src.includes(OLD_WEBHOOK_START)) {
    console.log('skip (anchor not found):', file);
    continue;
  }
  src = src.replace(OLD_WEBHOOK_START, NEW_WEBHOOK_START);
  // a verification-success response should say so explicitly
  src = src.replace(
    `    return json({ ok: true, received: true });
  }

  return null;
}`,
    `    return json({ ok: true, received: true, verified: true });
  }

  return null;
}`
  );
  fs.writeFileSync(file, src);
  console.log('patched', file);
}
