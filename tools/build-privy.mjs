#!/usr/bin/env node
/* Build the Privy React island that is committed to assets/privy-app.js.
 *
 * Cloudflare Pages has no build step for this project, so the bundle is
 * committed. Rebuild it only when src/privy/* changes:
 *
 *   npm install
 *   npm run build:privy
 *   git add assets/privy-app.js assets/privy.css
 */
import { build } from 'esbuild';

await build({
  entryPoints: ['src/privy/entry.jsx'],
  bundle: true,
  format: 'esm',
  minify: true,
  jsx: 'automatic',
  target: ['es2020'],
  define: { 'process.env.NODE_ENV': '"production"' },
  outfile: 'assets/privy-app.js',
  logLevel: 'info',
});
console.log('built assets/privy-app.js');
