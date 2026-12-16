#!/usr/bin/env node
/* Build the "Download site version" archive for the admin Site version card.
 *
 *   node tools/build-site-archive.mjs
 *
 * Writes (into the deploy directory, ignored by git):
 *   download/assetpulse-site-latest.zip  — the published public site
 *   download/manifest.json               — version, build, file list for the API
 *
 * Run by .github/workflows/publish.yml right before `wrangler pages deploy`.
 * The files are never committed; they ride along with the Pages upload. */
import { execSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync, existsSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { deflateRawSync } from 'node:zlib';

const run = (c, fb = '') => { try { return execSync(c, { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); } catch { return fb; } };

/* Paths .assetsignore keeps out of the deployment — the archive mirrors the
   deployed site, so they stay out of the zip too. */
const ignoreDirs = ['failover-worker/', 'tools/', 'backups/', '.secrets/', 'src/', 'work/', 'node_modules/', '.github/', 'cloudflare/', 'worker/', 'worker-patches/', 'android/', '.git/', '.wrangler/', 'assets/video/'];
/* Pages caps a single uploaded file at 25 MiB; keep the archive well under it. */
const maxFileBytes = 8 * 1024 * 1024;
const skipNames = new Set(['.assetsignore', '.gitignore', '.dev.vars', '.dev.vars.example']);
const skipExt = ['.md', '.log', '.sh'];

const tracked = run('git ls-files').split('\n').filter(Boolean);
const files = tracked.filter((p) => {
  if (skipNames.has(p)) return false;
  if (ignoreDirs.some((d) => p.startsWith(d))) return false;
  if (skipExt.some((e) => p.endsWith(e))) return false;
  if (p === 'download/manifest.json' || p === 'download/assetpulse-site-latest.zip') return false;
  if (!existsSync(p)) return false;
  try { if (statSync(p).size > maxFileBytes) return false; } catch (_) { return false; }
  return true;
});

/* ---- minimal store+deflate ZIP writer (no dependencies) ---- */
function dosTime(d) {
  const time = ((d.getHours() & 31) << 11) | ((d.getMinutes() & 63) << 5) | ((d.getSeconds() / 2) & 31);
  const date = (((d.getFullYear() - 1980) & 127) << 9) | (((d.getMonth() + 1) & 15) << 5) | (d.getDate() & 31);
  return { time, date };
}
const chunks = [];
const central = [];
let offset = 0;
const { time, date } = dosTime(new Date());
const crcTable = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; }
  return t;
})();
for (const p of files) {
  const data = readFileSync(p);
  let crc = 0xffffffff;
  for (let i = 0; i < data.length; i++) crc = crcTable[(crc ^ data[i]) & 0xff] ^ (crc >>> 8);
  crc = (crc ^ 0xffffffff) >>> 0;
  const nameBuf = Buffer.from(p, 'utf8');
  const comp = deflateRawSync(data, { level: 6 });
  const useDeflate = comp.length < data.length;
  const payload = useDeflate ? comp : data;
  const method = useDeflate ? 8 : 0;
  const localOffset = offset;

  const local = Buffer.alloc(30);
  local.writeUInt32LE(0x04034b50, 0);
  local.writeUInt16LE(20, 4);
  local.writeUInt16LE(0x0800, 6);
  local.writeUInt16LE(method, 8);
  local.writeUInt16LE(time, 10);
  local.writeUInt16LE(date, 12);
  local.writeUInt32LE(crc, 14);
  local.writeUInt32LE(payload.length, 18);
  local.writeUInt32LE(data.length, 22);
  local.writeUInt16LE(nameBuf.length, 26);
  local.writeUInt16LE(0, 28);
  chunks.push(local, nameBuf, payload);

  const cd = Buffer.alloc(46);
  cd.writeUInt32LE(0x02014b50, 0);
  cd.writeUInt16LE(20, 4);          // version made by
  cd.writeUInt16LE(20, 6);          // version needed
  cd.writeUInt16LE(0x0800, 8);      // flags: UTF-8 names
  cd.writeUInt16LE(method, 10);
  cd.writeUInt16LE(time, 12);
  cd.writeUInt16LE(date, 14);
  cd.writeUInt32LE(crc, 16);
  cd.writeUInt32LE(payload.length, 20);
  cd.writeUInt32LE(data.length, 24);
  cd.writeUInt16LE(nameBuf.length, 28);
  cd.writeUInt16LE(0, 30);          // extra length
  cd.writeUInt16LE(0, 32);          // comment length
  cd.writeUInt16LE(0, 34);          // disk number start
  cd.writeUInt16LE(0, 36);          // internal attrs
  cd.writeUInt32LE(0, 38);          // external attrs
  cd.writeUInt32LE(localOffset, 42); // relative offset of local header
  central.push(cd, nameBuf);
  offset += local.length + nameBuf.length + payload.length;
}

const centralBuf = Buffer.concat(central);
const end = Buffer.alloc(22);
end.writeUInt32LE(0x06054b50, 0);
end.writeUInt16LE(0, 4);
end.writeUInt16LE(0, 6);
end.writeUInt16LE(files.length, 8);
end.writeUInt16LE(files.length, 10);
end.writeUInt32LE(centralBuf.length, 12);
end.writeUInt32LE(offset, 16);
end.writeUInt16LE(0, 20);

mkdirSync('download', { recursive: true });
const zip = Buffer.concat([...chunks, centralBuf, end]);
writeFileSync('download/assetpulse-site-latest.zip', zip);

let version = {};
try { version = JSON.parse(readFileSync('version.json', 'utf8')); } catch (_) {}
const manifest = {
  version: version.version || run('node -p "require(\'./package.json\').version"', 'unknown'),
  publishedAt: version.published_at || new Date().toISOString(),
  git_commit: version.git_commit || run('git rev-parse HEAD', 'unknown'),
  repo_url: version.repo_url || 'https://github.com/starlightsque-tech/assetpulse',
  pages_project: version.pages_project || 'assetpulse-app',
  download: '/download/assetpulse-site-latest.zip',
  fileCount: files.length,
  bytes: zip.length,
  sha256: createHash('sha256').update(zip).digest('hex'),
  files: ['/download/assetpulse-site-latest.zip'],
  note: 'Published site pages, scripts, styles and data. Large video media (assets/video) is excluded from the archive.',
  built_at: new Date().toISOString(),
};
writeFileSync('download/manifest.json', JSON.stringify(manifest, null, 2) + '\n');
console.log(`site archive: ${files.length} files, ${(zip.length / 1024 / 1024).toFixed(2)} MB, version ${manifest.version}`);
