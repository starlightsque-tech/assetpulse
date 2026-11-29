/**
 * Assetpulse — D1 overage failover gateway.
 *
 * The Assetpulse Worker owns D1 (assetpulse_database + assetpulse_book). D1 has
 * a hard daily row-read / row-write allowance: once it is spent every query
 * fails, and with it sign-in, the portal, the trade desk and the admin console.
 *
 * This worker is a thin, dependency-free shell around that Worker:
 *
 *   1. Every request is forwarded upstream unchanged (cookies included).
 *   2. Successful GETs are snapshotted in KV — public responses under
 *      `pub:<path>`, authenticated ones under `priv:<hash(cookie)>:<path>` so a
 *      snapshot can never leak between investors.
 *   3. If upstream fails (quota text, 429, 5xx, timeout, unreachable):
 *        GET  → the last good snapshot, marked `x-ap-fallback: snapshot`
 *        POST → accepted into the KV queue and answered 202 {queued:true,
 *               ticket}, so an investment, a stock order, a deposit or a
 *               support message is never lost to a quota error.
 *   4. A cron every 5 minutes replays the queue (in order, with backoff and a
 *      dead-letter after 8 attempts) and refreshes the public snapshots.
 *
 * Writes carry an idempotency key (`x-ap-idem`, minted by the browser). The
 * gateway de-duplicates on it and forwards it upstream, so a replay after a
 * timeout cannot double-charge an investment.
 */

const JSON_HEADERS = { 'content-type': 'application/json; charset=utf-8' };
const UPSTREAM_TIMEOUT_MS = 9000;
const QUEUE_TTL = 7 * 24 * 3600;
const MAX_ATTEMPTS = 8;

/* Paths whose writes must never be dropped while D1 is over quota. */
const QUEUEABLE = [
  /* auth is deliberately NOT queued: a queued sign-in would hand the browser a
     "success" with no session, and a queued sign-up with no verification email.
     Those two fail fast with a clear message instead. */
  /^\/api\/invest(\/|$)/,
  /^\/api\/stocks\/(buy|sell)$/,
  /^\/api\/deposit$/,
  /^\/api\/withdraw$/,
  /^\/api\/transfer$/,
  /^\/api\/convert$/,
  /^\/api\/chat\//,
  /^\/api\/support(\/|$)/,
  /^\/api\/admin\//,
  /^\/api\/kyc$/,
  /^\/api\/push\//,
  /^\/api\/newsletter$/,
  /^\/api\/suggestions$/,
];

/* Public GETs refreshed by the cron so the marketing site never goes blank. */
/* Deliberately small: every entry costs KV writes (free tier: 1k/day). */
const PUBLIC_SNAPSHOTS = [
  '/api/public-config',
  '/api/plans',
  '/api/stats',
  '/api/performance?days=90',
  '/api/news?limit=50',
];
const PRIVATE_SNAPSHOT_PATHS = new Set(['/api/me']);

/* ---- queue payload sealing ---------------------------------------------
 * A queued authenticated write has to carry the investor's session cookie so it
 * can be replayed as that investor. When QUEUE_SECRET is set (strongly advised)
 * the whole queue record is sealed with AES-GCM before it touches KV, so a KV
 * dump never exposes live session cookies. */
const enc = new TextEncoder();
const dec = new TextDecoder();

function b64(buf) {
  let s = '';
  for (const b of new Uint8Array(buf)) s += String.fromCharCode(b);
  return btoa(s);
}
function unb64(str) {
  const raw = atob(str);
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

async function queueCipher(env) {
  if (!env.QUEUE_SECRET) return null;
  const digest = await crypto.subtle.digest('SHA-256', enc.encode(env.QUEUE_SECRET));
  return crypto.subtle.importKey('raw', digest, 'AES-GCM', false, ['encrypt', 'decrypt']);
}

async function seal(env, value) {
  const key = await queueCipher(env);
  if (!key) return JSON.stringify({ plain: value });
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(JSON.stringify(value)));
  return JSON.stringify({ sealed: b64(ct), iv: b64(iv) });
}

async function unseal(env, raw) {
  const outer = JSON.parse(raw);
  if (outer && outer.plain !== undefined) return outer.plain;
  const key = await queueCipher(env);
  if (!key) throw new Error('queue_secret_missing');
  const pt = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: unb64(outer.iv) },
    key,
    unb64(outer.sealed)
  );
  return JSON.parse(dec.decode(pt));
}

const isQueueable = (path, method) =>
  method !== 'GET' && method !== 'HEAD' && QUEUEABLE.some((re) => re.test(path));

function isQuotaFailure(status, text) {
  /* A successful response is usable whatever its payload mentions: cron health,
     for example, quotes past D1 errors in its detail strings. */
  if (status >= 200 && status < 400) return false;
  const t = String(text || '');
  const re = /exceeded d1'?s free tier|daily row (read|write) limit|d1_error|too many (rows|requests)|database is locked/i;
  if (status === 429) return true;
  if (status >= 500) {
    /* If the origin answered with JSON it is the app talking (e.g. cron health
       returns 503 when a job is stale) — only its own error field can mean D1.
       A non-JSON 5xx is an edge/origin failure page: fall back. */
    try {
      const j = JSON.parse(t);
      const msg = String((j && (j.error || j.message)) || '');
      return re.test(msg);
    } catch (_) {
      return true;
    }
  }
  return re.test(t);
}

async function sha256(str) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(str));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function makeSnapshotKey(request, url) {
  const cookie = request.headers.get('cookie') || '';
  if (url.pathname.startsWith('/api/admin/')) return null;
  if (!cookie) return `snap:pub:${url.pathname}${url.search}`;
  /* Private snapshots are expensive in KV writes and sensitive; keep them to
     the one endpoint the portal cannot render without. Everything else falls
     back to the browser's own per-tab copy. */
  if (!PRIVATE_SNAPSHOT_PATHS.has(url.pathname)) return null;
  return `snap:priv:${(await sha256(cookie)).slice(0, 32)}:${url.pathname}${url.search}`;
}

const SNAPSHOT_MIN_SECONDS = 600; /* KV free tier allows 1k writes/day */
/* Serve a recent snapshot without touching D1 at all. This is the read-volume
   fix: repeat page loads collapse into one query per TTL instead of one per
   user per screen.
   Only public, non-volatile endpoints take the fast path — an investor's
   balance (/api/me) is always read live and only falls back to a snapshot when
   D1 actually fails, so money is never shown from a stale cache. */
const FRESH_PUBLIC_SECONDS = 600;
const HOUSEWORK_SECONDS = 600;
const FAST_PUBLIC = new Set([
  '/api/plans',
  '/api/stats',
  '/api/performance',
  '/api/news',
  '/api/public-config',
  '/api/public-settings',
  '/api/reviews',
  '/api/company',
]);

/* Endpoints that must reflect reality immediately — never served from a
   fast-path snapshot. */
const NO_FAST_PATH = new Set([
  '/api/failover/status',
  '/api/failover/replay',
  '/api/news/live',
  '/api/news/video',
  '/api/auth/logout',
]);

async function readSnapshot(env, key, maxBytes) {
  if (!key) return null;
  const raw = await env.AP_FAILOVER.get(key);
  if (!raw) return null;
  try {
    const snap = JSON.parse(raw);
    if (!snap || !snap.body) return null;
    if (snap.body.length > maxBytes) return null;
    return snap;
  } catch (_) {
    return null;
  }
}

async function writeSnapshot(env, key, res, bodyText, maxBytes, minSeconds = SNAPSHOT_MIN_SECONDS) {
  if (!key || !bodyText || bodyText.length > maxBytes) return;
  try {
    /* Throttle: a snapshot older than minSeconds is refreshed, otherwise the
       cached copy is kept. This keeps KV writes well inside the free allowance. */
    const effectiveMin = key.startsWith('snap:priv:') ? 3600 : minSeconds;
  if (effectiveMin > 0) {
      const prev = await env.AP_FAILOVER.get(key, { type: 'json' });
      if (prev && prev.at) {
        const age = (Date.now() - Date.parse(prev.at)) / 1000;
        if (age >= 0 && age < effectiveMin) return;
      }
    }
    await env.AP_FAILOVER.put(
      key,
      JSON.stringify({
        status: res.status,
        contentType: res.headers.get('content-type') || 'application/json; charset=utf-8',
        body: bodyText,
        at: new Date().toISOString(),
      }),
      { expirationTtl: 7 * 24 * 3600 }
    );
  } catch (_) {
    /* a KV hiccup must never break the proxied response */
  }
}

function snapshotResponse(snap, extra = {}) {
  return new Response(snap.body, {
    status: snap.status >= 200 && snap.status < 300 ? snap.status : 200,
    headers: {
      'content-type': snap.contentType || JSON_HEADERS['content-type'],
      'cache-control': 'no-store',
      'x-ap-fallback': 'snapshot',
      'x-ap-snapshot-at': snap.at || '',
      ...extra,
    },
  });
}

/* Workers cannot fetch a same-zone workers.dev URL, so the gateway talks to the
   Assetpulse Worker through a service binding when one is configured. */
function upFetch(env, path, init) {
  if (env.UPSTREAM_SERVICE) {
    const u = new URL(path, 'https://upstream.internal');
    return env.UPSTREAM_SERVICE.fetch(new Request(u.toString(), init));
  }
  return fetch(new URL(path, env.UPSTREAM).toString(), init);
}

async function callUpstream(env, request, url, rawBody) {
  const headers = new Headers(request.headers);
  /* Let fetch derive Host from the upstream URL: forwarding the gateway's own
     Host makes Cloudflare route the request back to this worker (404 loop). */
  headers.delete('host');
  headers.delete('cf-connecting-ip');
  headers.set('x-forwarded-host', url.host);
  headers.set('x-forwarded-proto', 'https');
  headers.set('x-ap-failover', '1');

  const init = { method: request.method, headers, redirect: 'manual' };
  if (request.method !== 'GET' && request.method !== 'HEAD' && rawBody) {
    init.body = rawBody;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);
  init.signal = controller.signal;
  try {
    const path = url.pathname + url.search;
    const res = await upFetch(env, path, init);
    const text = await res.clone().text();
    return { res, text, ok: true };
  } catch (e) {
    return { ok: false, error: String(e && e.message ? e.message : e) };
  } finally {
    clearTimeout(timer);
  }
}

async function enqueue(env, request, url, rawBody, idem) {
  const ticket = idem || crypto.randomUUID();
  const existing = await env.AP_FAILOVER.get(`idem:${ticket}`);
  if (existing) return { ticket, duplicate: true };

  const cookie = request.headers.get('cookie') || '';
  const item = {
    ticket,
    method: request.method,
    path: url.pathname + url.search,
    body: rawBody ? new TextDecoder().decode(rawBody) : null,
    contentType: request.headers.get('content-type') || 'application/json',
    cookie, // replayed for the original investor only; expires with the queue item
    at: Date.now(),
    attempts: 0,
    next_at: Date.now(),
  };
  const seq = String(Date.now()).padStart(15, '0') + ':' + ticket;
  await env.AP_FAILOVER.put(`q:${seq}`, await seal(env, item), { expirationTtl: QUEUE_TTL });
  await env.AP_FAILOVER.put(`idem:${ticket}`, '1', { expirationTtl: QUEUE_TTL });
  return { ticket, duplicate: false };
}

async function queuedResponse(env, request, url, rawBody) {
  const idem = request.headers.get('x-ap-idem') || '';
  const { ticket, duplicate } = await enqueue(env, request, url, rawBody, idem);
  return new Response(
    JSON.stringify({
      ok: true,
      queued: true,
      duplicate,
      ticket,
      message: duplicate
        ? 'This request was already accepted and is waiting for the database — it will not be charged twice.'
        : 'Accepted. The database is at its daily limit, so your request is queued and will be applied automatically — usually within a few minutes. Keep this ticket: ' + ticket,
      retry_after: 300,
    }),
    { status: 202, headers: { ...JSON_HEADERS, 'x-ap-fallback': 'queue', 'cache-control': 'no-store' } }
  );
}

async function handle(request, env) {
  const url = new URL(request.url);
  const maxBytes = Number(env.SNAPSHOT_MAX_BYTES || 1500000);

  if (url.pathname === '/api/failover/status') {
    const list = await env.AP_FAILOVER.list({ prefix: 'q:', limit: 1000 });
    return new Response(
      JSON.stringify({
        ok: true,
        queue_depth: list.keys.length,
        upstream: env.UPSTREAM,
        checked_at: new Date().toISOString(),
      }),
      { headers: JSON_HEADERS }
    );
  }

  if (url.pathname === '/api/failover/replay') {
    const healthy = await upstreamHealthy(env);
    if (!healthy) {
      return new Response(JSON.stringify({ ok: false, healthy, replayed: null }), { status: 503, headers: JSON_HEADERS });
    }
    const result = await replay(env, 10);
    const refreshed = await refreshSnapshots(env);
    return new Response(JSON.stringify({ ok: true, healthy, replayed: result, snapshots: refreshed }), { headers: JSON_HEADERS });
  }

  const rawBody =
    request.method !== 'GET' && request.method !== 'HEAD' ? await request.arrayBuffer() : null;
  const snapKey = await makeSnapshotKey(request, url);

  /* Fast path: a warm snapshot inside its TTL answers without an upstream call. */
  if (
    (request.method === 'GET' || request.method === 'HEAD') &&
    snapKey &&
    snapKey.startsWith('snap:pub:') &&
    FAST_PUBLIC.has(url.pathname) &&
    !NO_FAST_PATH.has(url.pathname)
  ) {
    const warm = await readSnapshot(env, snapKey, maxBytes);
    if (warm && warm.at) {
      const age = (Date.now() - Date.parse(warm.at)) / 1000;
      if (age >= 0 && age < FRESH_PUBLIC_SECONDS) {
        return snapshotResponse(warm, { 'x-ap-cache': 'fresh', 'x-ap-age': String(Math.round(age)) });
      }
    }
  }

  const up = await callUpstream(env, request, url, rawBody);

  if (up.ok) {
    if (isQuotaFailure(up.res.status, up.text)) {
      /* fall through to the fallback path below */
    } else {
      if (request.method === 'GET' && up.res.ok) await writeSnapshot(env, snapKey, up.res, up.text, maxBytes);
      const out = new Headers(up.res.headers);
      out.delete('content-encoding');
      out.delete('content-length');
      out.set('x-ap-via', 'failover');
      return new Response(up.res.body, { status: up.res.status, headers: out });
    }
  }

  /* ---- upstream (or D1) is unavailable ---------------------------------- */

  if (request.method === 'GET' || request.method === 'HEAD') {
    const snap = await readSnapshot(env, snapKey, maxBytes);
    if (snap) return snapshotResponse(snap, { 'x-ap-degraded': '1' });
    return new Response(
      JSON.stringify({
        ok: false,
        error: 'The service is briefly unavailable. Please retry in a moment.',
        degraded: true,
      }),
      { status: 503, headers: { ...JSON_HEADERS, 'x-ap-fallback': 'none', 'retry-after': '60' } }
    );
  }

  if (isQueueable(url.pathname, request.method)) {
    return queuedResponse(env, request, url, rawBody);
  }

  return new Response(
    JSON.stringify({
      ok: false,
      error: 'The database is at its daily limit. This action cannot be queued — please try again in a few minutes.',
      degraded: true,
    }),
    { status: 503, headers: { ...JSON_HEADERS, 'retry-after': '300' } }
  );
}

async function replay(env, limit = 10) {
  const list = await env.AP_FAILOVER.list({ prefix: 'q:', limit });
  const now = Date.now();
  let sent = 0;
  let kept = 0;

  for (const k of list.keys) {
    const raw = await env.AP_FAILOVER.get(k.name);
    if (!raw) continue;
    let item;
    try {
      item = await unseal(env, raw);
    } catch (_) {
      await env.AP_FAILOVER.delete(k.name);
      continue;
    }
    if (item.next_at && item.next_at > now) {
      kept++;
      continue;
    }

    const headers = new Headers({ 'content-type': item.contentType, 'x-ap-replay': '1', 'x-ap-idem': item.ticket });
    if (item.cookie) headers.set('cookie', item.cookie);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);
    let res = null;
    let text = '';
    try {
      res = await upFetch(env, item.path, {
        method: item.method,
        headers,
        body: item.body == null ? undefined : item.body,
        signal: controller.signal,
      });
      text = await res.text();
    } catch (_) {
      res = null;
    } finally {
      clearTimeout(timer);
    }

    const retryable = !res || isQuotaFailure(res.status, text);
    if (!retryable) {
      await env.AP_FAILOVER.delete(k.name);
      await env.AP_FAILOVER.delete(`idem:${item.ticket}`);
      sent++;
      continue;
    }

    item.attempts = (item.attempts || 0) + 1;
    if (item.attempts >= MAX_ATTEMPTS) {
      await env.AP_FAILOVER.put(`dead:${k.name}`, raw, { expirationTtl: 30 * 24 * 3600 });
      await env.AP_FAILOVER.delete(k.name);
      await env.AP_FAILOVER.delete(`idem:${item.ticket}`);
      continue;
    }
    item.next_at = Date.now() + Math.min(3600, 60 * Math.pow(2, item.attempts)) * 1000;
    await env.AP_FAILOVER.put(k.name, await seal(env, item), { expirationTtl: QUEUE_TTL });
    kept++;
  }
  return { sent, kept };
}

async function refreshSnapshots(env) {
  const maxBytes = Number(env.SNAPSHOT_MAX_BYTES || 1500000);
  let ok = 0;
  for (const path of PUBLIC_SNAPSHOTS) {
    try {
      const res = await upFetch(env, path, { headers: { 'x-ap-cron': 'snapshot' } });
      const text = await res.text();
      if (res.ok && !isQuotaFailure(res.status, text)) {
            await writeSnapshot(env, `snap:pub:${path}`, res, text, maxBytes);
        ok++;
      }
    } catch (_) {
      /* keep the previous snapshot */
    }
  }
  return ok;
}

async function upstreamHealthy(env) {
  try {
    const res = await upFetch(env, env.UPSTREAM_HEALTH_PATH || '/api/public-config', {
      headers: { 'x-ap-cron': 'probe' },
      signal: AbortSignal.timeout(5000),
    });
    const text = await res.text();
    return res.ok && !isQuotaFailure(res.status, text);
  } catch (_) {
    return false;
  }
}

/* Free-plan friendly housekeeping: no cron trigger needed. At most once a
   minute, a request that finds a non-empty queue (or stale snapshots) kicks a
   background replay — so the product heals as soon as traffic returns. */
async function maybeHousekeeping(env) {
  try {
    const last = Number(await env.AP_FAILOVER.get('state:last_housekeeping')) || 0;
    if (Date.now() - last < HOUSEWORK_SECONDS * 1000) return;
    await env.AP_FAILOVER.put('state:last_housekeeping', String(Date.now()), { expirationTtl: 86400 });
    if (!(await upstreamHealthy(env))) {
      await env.AP_FAILOVER.put('state:last_cron', JSON.stringify({ at: new Date().toISOString(), healthy: false }), { expirationTtl: 604800 });
      return;
    }
    const queue = await env.AP_FAILOVER.list({ prefix: 'q:', limit: 1 });
    if (queue.keys.length) await replay(env, 10);
    await refreshSnapshots(env);
    await env.AP_FAILOVER.put('state:last_cron', JSON.stringify({ at: new Date().toISOString(), healthy: true }), { expirationTtl: 604800 });
  } catch (_) {}
}

export default {
  async fetch(request, env, ctx) {
    if (ctx && ctx.waitUntil) ctx.waitUntil(maybeHousekeeping(env));
    try {
      return await handle(request, env);
    } catch (e) {
      return new Response(JSON.stringify({ ok: false, error: 'failover_gateway_error', detail: String(e) }), {
        status: 500,
        headers: JSON_HEADERS,
      });
    }
  },

  async scheduled(event, env, ctx) {
    ctx.waitUntil(
      (async () => {
        const healthy = await upstreamHealthy(env);
        await env.AP_FAILOVER.put(
          'state:last_cron',
          JSON.stringify({ at: new Date().toISOString(), healthy }),
          { expirationTtl: 7 * 24 * 3600 }
        );
        if (!healthy) return; // keep the queue parked; D1 still over quota
        await replay(env);
        await refreshSnapshots(env);
        if (env.UPSTREAM_CRON_PATH) {
          try {
            await upFetch(env, env.UPSTREAM_CRON_PATH, {
              headers: { 'x-ap-cron': 'engine' },
              signal: AbortSignal.timeout(8000),
            });
          } catch (_) {}
        }
      })()
    );
  },
};
