#!/usr/bin/env node
/* Install the PIX direct-deposit module into worker/app-worker.js.
 * Idempotent: does nothing when apPixRoutes is already wired. */
import fs from 'node:fs';

const workerPath = 'worker/app-worker.js';
const patchPath = 'worker-patches/2026-12-14-pix.js';
let src = fs.readFileSync(workerPath, 'utf8');
const patch = fs.readFileSync(patchPath, 'utf8');

if (src.includes('apPixRoutes')) {
  console.log('already installed');
  process.exit(0);
}

// 1. dispatch the PIX routes next to the existing Privy dispatch
const dispatchAnchor = `  {
    const privyRes = await apPrivyRoutes({ request, env, url, path, method, body, json: json3, bad });
    if (privyRes) return privyRes;
  }`;
if (!src.includes(dispatchAnchor)) throw new Error('dispatch anchor not found');
src = src.replace(
  dispatchAnchor,
  dispatchAnchor +
    `
  {
    const pixRes = await apPixRoutes({ request, env, path, method, body, json: json3, bad });
    if (pixRes) return pixRes;
  }`
);

// 2. module body, before the worker definition so the function declarations hoist
const workerAnchor = 'var worker = {';
if (!src.includes(workerAnchor)) throw new Error('worker anchor not found');
src = src.replace(workerAnchor, `${patch}\n\n${workerAnchor}`);

// 3. pretty page routes
const pagesAnchor = `  "/admin/privy": "admin/privy.html",`;
if (src.includes(pagesAnchor)) {
  src = src.replace(pagesAnchor, `  "/pix-deposit": "pix-deposit.html",\n  "/admin/pix": "admin-pix.html",`);
} else {
  const p2 = `var PAGES = {\n  "/": "index.html",`;
  src = src.replace(p2, `var PAGES = {\n  "/": "index.html",\n  "/pix-deposit": "pix-deposit.html",\n  "/admin/pix": "admin-pix.html",`);
}

fs.writeFileSync(workerPath, src);
console.log('installed PIX module into', workerPath, `(${src.length} bytes)`);
