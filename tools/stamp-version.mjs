#!/usr/bin/env node
/* Stamp version.json before a Pages upload:
 *   node tools/stamp-version.mjs
 * Records commit, repository, Cloudflare account and publish time. */
import { execSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';

const run = (c, fallback = '') => { try { return execSync(c, { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); } catch { return fallback; } };
const now = new Date();
const version = `${now.toISOString().slice(0, 10).replace(/-/g, '.')}-${now.toISOString().slice(11, 16).replace(':', '')}`;
const data = {
  version,
  published_at: now.toISOString(),
  git_commit: process.env.GIT_COMMIT || run('git rev-parse HEAD', 'unknown'),
  repo_url: process.env.REPO_URL || run('git config --get remote.origin.url', '').replace(/https:\/\/[^@]*@/, 'https://').replace(/\.git$/, '') || 'https://github.com/starlightsque-tech/assetpulse',
  cloudflare_account_id: process.env.CLOUDFLARE_ACCOUNT_ID || 'e9df2ba58c4555fd121c9175630770ad',
  pages_project: process.env.PAGES_PROJECT || 'assetpulse-app',
};
writeFileSync(new URL('../version.json', import.meta.url), JSON.stringify(data, null, 2) + '\n');

/* Keep the runtime constants on the same stamp: package.json carries the site
   version and sw.js carries SW_BUILD (the PWA build constant). */
const pkgUrl = new URL('../package.json', import.meta.url);
try {
  const pkg = JSON.parse(readFileSync(pkgUrl, 'utf8'));
  pkg.version = version;
  writeFileSync(pkgUrl, JSON.stringify(pkg, null, 2) + '\n');
} catch (e) {
  console.warn('package.json not stamped:', String(e && e.message || e));
}
const swUrl = new URL('../sw.js', import.meta.url);
try {
  const sw = readFileSync(swUrl, 'utf8');
  const next = sw.replace(/const SW_BUILD = '[^']*';/, `const SW_BUILD = '${version}';`);
  if (next !== sw) writeFileSync(swUrl, next);
} catch (e) {
  console.warn('sw.js not stamped:', String(e && e.message || e));
}
/* Stamp the Worker build constant so any agent reading worker/app-worker.js
   knows the exact published version it must start from. */
const workerUrl = new URL('../worker/app-worker.js', import.meta.url);
try {
  const src = readFileSync(workerUrl, 'utf8');
  const next = src.replace(/var AP_BUILD_VERSION = '[^']*';/, `var AP_BUILD_VERSION = '${version}';`);
  if (next !== src) writeFileSync(workerUrl, next);
  else if (!src.includes('AP_BUILD_VERSION')) writeFileSync(workerUrl, `var AP_BUILD_VERSION = '${version}';\n` + src);
} catch (e) {
  console.warn('worker build constant not stamped:', String(e && e.message || e));
}
console.log('stamped', data.version, String(data.git_commit).slice(0, 8));
