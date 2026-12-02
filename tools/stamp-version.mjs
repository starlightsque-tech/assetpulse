#!/usr/bin/env node
/* Stamp version.json before a Pages upload:
 *   node tools/stamp-version.mjs
 * Records commit, repository, Cloudflare account and publish time. */
import { execSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';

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
console.log('stamped', data.version, String(data.git_commit).slice(0, 8));
