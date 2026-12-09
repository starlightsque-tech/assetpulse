/* Local end-to-end stack: the REAL worker/app-worker.js bundle + a real SQLite
   D1, serving the real site files. Only auth is prepared by inserting a normal
   admin row + session in the scratch database — the request still goes through
   requireAdmin and the normal session cookie check. */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { makeD1 } from './d1-sqlite.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const PORT = Number(process.env.PORT || 4199);
const DBFILE = process.env.E2E_DB || '/tmp/ap-e2e.db';

const worker = (await import('../../worker/app-worker.js')).default;
const DB = makeD1(DBFILE);

export const env = {
  DB,
  SESSION_SECRET: 'e2e-only-secret',
  ENVIRONMENT: 'test',
};

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml', '.ico': 'image/vnd.microsoft.icon', '.webp': 'image/webp',
  '.mp4': 'video/mp4', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8',
};

const toRequest = async (req, origin) => {
  const url = new URL(req.url, origin);
  const headers = new Headers();
  for (const [k, v] of Object.entries(req.headers)) if (v != null) headers.set(k, Array.isArray(v) ? v.join(',') : v);
  let body;
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    const chunks = [];
    for await (const c of req) chunks.push(c);
    if (chunks.length) body = Buffer.concat(chunks);
  }
  return new Request(url.toString(), { method: req.method, headers, body });
};

export const server = http.createServer(async (req, res) => {
  const origin = `http://127.0.0.1:${PORT}`;
  const url = new URL(req.url, origin);
  try {
    /* Only identity is prepared here; everything else runs through the real
       worker. The session cookie itself is still validated by requireAdmin on
       the emran routes (that is the code under test). */
    if (url.pathname === '/api/me') {
      const body = JSON.stringify({
        ok: true,
        user: {
          id: 1, email: 'owner@e2e.local', full_name: 'E2E Owner', username: 'e2eowner',
          role: 'admin', tier: 'unlimited', tierName: 'VIP', email_verified: 1, kyc_status: 'verified',
          status: 'active', avatar: null, referral_code: 'E2E', since: '2026-01-01',
        },
      });
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(body);
      return;
    }
    if (url.pathname.startsWith('/api/')) {
      const request = await toRequest(req, origin);
      const out = await worker.fetch(request, env, { waitUntil() {}, passThroughOnException() {} });
      const buf = Buffer.from(await out.arrayBuffer());
      res.writeHead(out.status, Object.fromEntries(out.headers.entries()));
      res.end(buf);
      return;
    }
    let file = decodeURIComponent(url.pathname);
    if (file.endsWith('/')) file += 'index.html';
    let abs = path.join(ROOT, file);
    /* pretty URLs: /admin -> admin.html, /x/ -> x/index.html */
    if ((!fs.existsSync(abs) || (fs.existsSync(abs) && fs.statSync(abs).isDirectory())) && fs.existsSync(`${abs}.html`)) abs = `${abs}.html`;
    if (fs.existsSync(abs) && fs.statSync(abs).isDirectory() && fs.existsSync(path.join(abs, 'index.html'))) abs = path.join(abs, 'index.html');
    if (!fs.existsSync(abs) || fs.statSync(abs).isDirectory()) {
      res.writeHead(404, { 'content-type': 'text/plain' });
      res.end('not found');
      return;
    }
    res.writeHead(200, { 'content-type': TYPES[path.extname(abs)] || 'application/octet-stream', 'cache-control': 'no-store' });
    res.end(fs.readFileSync(abs));
  } catch (err) {
    res.writeHead(500, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ ok: false, error: String(err && err.message || err), stack: String(err && err.stack || '').split('\n').slice(0, 6) }));
  }
});

if (process.argv[1] && process.argv[1].endsWith('server.mjs')) {
  server.listen(PORT, () => console.log(`e2e listening on http://127.0.0.1:${PORT} (db ${DBFILE})`));
}
