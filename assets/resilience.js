/* =========================================================================
   Assetpulse — resilience helpers (degraded mode)
   -------------------------------------------------------------------------
   The API gateway in front of the Worker keeps a snapshot of every GET and
   queues writes when D1 is over its daily limit. This module is the browser
   half of that promise:

     · a GET that fails falls back to the last good copy for this tab
       (sessionStorage, so an investor's data is never shared across sessions);
     · GETs are retried once on a transient error;
     · every write carries an idempotency key so the gateway can replay it
       after a quota error without double-charging an investment;
     · a queued write (202 {queued:true}) is a success, not an exception —
       the UI shows the ticket message and the app stays unusable-free.
   ========================================================================= */

const SNAP_PREFIX = 'ap_snap:v1:';
const SNAP_TTL_MS = 6 * 3600 * 1000;
const WRITE_PATHS_OK = /^\/api\//;

const mem = new Map();

function store() {
  try {
    return window.sessionStorage;
  } catch (_) {
    return null;
  }
}

function nowIso() {
  return new Date().toISOString();
}

export function snapshotSet(path, data) {
  const entry = JSON.stringify({ at: Date.now(), data });
  mem.set(path, entry);
  const s = store();
  if (!s) return;
  try {
    s.setItem(SNAP_PREFIX + path, entry);
  } catch (_) {
    /* quota on sessionStorage — the in-memory copy still works */
  }
}

export function snapshotGet(path) {
  let raw = mem.get(path);
  if (!raw) {
    const s = store();
    if (s) {
      try {
        raw = s.getItem(SNAP_PREFIX + path);
      } catch (_) {
        raw = null;
      }
    }
  }
  if (!raw) return null;
  try {
    const entry = JSON.parse(raw);
    if (!entry || Date.now() - entry.at > SNAP_TTL_MS) return null;
    return entry.data;
  } catch (_) {
    return null;
  }
}

export function clearSnapshots() {
  mem.clear();
  const s = store();
  if (!s) return;
  try {
    Object.keys(s)
      .filter((k) => k.indexOf(SNAP_PREFIX) === 0)
      .forEach((k) => s.removeItem(k));
  } catch (_) {}
}

function idemKey() {
  try {
    if (crypto.randomUUID) return crypto.randomUUID();
  } catch (_) {}
  return 'ap-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
}

function announce(kind, detail) {
  try {
    window.dispatchEvent(new CustomEvent('ap:' + kind, { detail }));
  } catch (_) {}
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* Account identity and tier are never served from a tab snapshot. An admin
   approval writes the user record; a cached copy from before that write must
   never reach the screen (that is what showed "upgraded to VIP" while the pill
   still said Premium). These reads are always network, and no fallback copy is
   kept for them. */
const IDENTITY_PATH = /^\/api\/(me|session|limits|upgrade|notifications)(\/|$)/;

const INFLIGHT = new Map();
export async function apFetch(path, opts = {}) {
  const method = String(opts.method || 'GET').toUpperCase();
  /* Collapse concurrent identical GETs (chrome, view and admin console each
     ask for /api/me on load) into one network request. */
  if (method === 'GET' && /^\/api\/(me|public-config|content|admin\/overview)(\?|$)/.test(path) && !opts._noDedupe) {
    const key = method + ' ' + path;
    if (INFLIGHT.has(key)) return INFLIGHT.get(key);
    const p = apFetch(path, { ...opts, _noDedupe: true }).finally(() => { INFLIGHT.delete(key); });
    INFLIGHT.set(key, p);
    return p;
  }
  const isRead = method === 'GET' || method === 'HEAD';
  const identity = isRead && IDENTITY_PATH.test(path);
  const cacheable = !opts.fresh && !identity && isRead && WRITE_PATHS_OK.test(path) && !path.startsWith('/api/admin/');

  const headers = { 'content-type': 'application/json', ...(opts.headers || {}) }; if (opts.fresh) headers['cache-control'] = 'no-cache';
  if (!isRead) headers['x-ap-idem'] = idemKey();

  const init = { ...opts, method, headers, credentials: 'same-origin', cache: 'no-store' };
  /* Login/sign-up are safe to retry on a transient 503 and must not leave the
     investor staring at "Request failed (503)" during a brief cold start. */
  const retryableWrite = path === '/api/auth/login' || path === '/api/auth/signup';
  const attempts = isRead ? 3 : (retryableWrite ? 3 : 1);
  let lastErr = null;

  for (let i = 0; i < attempts; i++) {
    try {
      const res = await fetch(path, init);
      let data = null;
      try {
        data = await res.json();
      } catch (_) {
        data = null;
      }

      /* 202: accepted into the durable queue while D1 is out of quota. */
      if (res.status === 202 && data && data.queued) {
        announce('queued', { path, ticket: data.ticket, message: data.message });
        return data;
      }

      if (res.ok && (data === null || data.ok !== false)) {
        if (cacheable && data) snapshotSet(path, data);
        if (data && data._stale) announce('stale', { path });
        return data || {};
      }

      const message = (data && data.error) || `Request failed (${res.status}).`;
      const err = new Error(message);
      err.status = res.status;
      err.payload = data;
      /* A quota/5xx answer is worth one read retry; a 4xx is final. */
      if ((!isRead && !retryableWrite) || res.status < 500) throw err;
      lastErr = err;
    } catch (err) {
      lastErr = err;
      if (!isRead && !retryableWrite) break;
    }
    if (i + 1 < attempts) await sleep(400 * (i + 1));
  }

  if (isRead && !identity && !opts.fresh) {
    const snap = snapshotGet(path);
    if (snap) {
      announce('stale', { path, reason: lastErr ? lastErr.message : 'network' });
      return { ...snap, _stale: true, _stale_reason: lastErr ? lastErr.message : 'offline' };
    }
  }

  throw lastErr || new Error('Network unavailable.');
}

export function installApiBridge() {
  window.__apApi = (path, opts = {}) =>
    apFetch(path, {
      ...opts,
      body: opts.body && typeof opts.body !== 'string' ? JSON.stringify(opts.body) : opts.body,
    });
  window.__apClearSnapshots = clearSnapshots;
}

if (typeof window !== 'undefined') {
  installApiBridge();
  /* drop identity snapshots written by older builds: a tier cached before an
     admin approval must not survive in this tab */
  try {
    const s = window.sessionStorage;
    Object.keys(s).filter((k) => k.indexOf(SNAP_PREFIX) === 0 && IDENTITY_PATH.test(k.slice(SNAP_PREFIX.length)))
      .forEach((k) => s.removeItem(k));
  } catch (_) {}
}
