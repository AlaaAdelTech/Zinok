#!/usr/bin/env node
/**
 * @file scripts/check-bundle-budget.mjs
 * @description Fails the build when the shipped JavaScript grows past its budget.
 *
 * Why this exists: the entry chunk has been 1.5 MB for a while and nothing stopped it from
 * growing. `vite build` only prints a warning above 500 kB, which is easy to ignore in a log
 * and impossible to diff. This script turns the numbers into a gate.
 *
 * What is measured
 *   entry        the module script referenced by dist/index.html — the bytes every visitor
 *                downloads before the first view renders
 *   largest      the biggest lazy view chunk, so one view cannot quietly swallow the savings
 *                from code splitting
 *   total        every emitted .js file, so "just add another lazy chunk" is not a loophole
 *
 * Sizes are both raw and gzipped (gzip level 9, which is what a CDN will serve).
 *
 * Usage: npm run budget   (after npm run build)
 */

import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const DIST = path.resolve(process.cwd(), 'dist');

/**
 * Budgets in kB. Deliberately 1000-based so the numbers match `vite build`'s own report —
 * a gate that disagrees with the log it is guarding is worse than no gate.
 */
const BUDGET = {
  entry: 1550,
  entryGzip: 470,
  largestChunk: 300,
  totalJs: 2850,
};

function kb(bytes) {
  return Math.round((bytes / 1000) * 100) / 100;
}

function gzipSize(buffer) {
  return zlib.gzipSync(buffer).length;
}

function fail(message) {
  console.error(`\n  bundle budget: ${message}`);
}

if (!fs.existsSync(DIST)) {
  console.error('bundle budget: dist/ not found — run `npm run build` first.');
  process.exit(1);
}

// 1. The entry chunk is whatever dist/index.html loads as a module.
const html = fs.readFileSync(path.join(DIST, 'index.html'), 'utf8');
const entryMatch = html.match(/<script[^>]+type="module"[^>]+src="([^"]+)"/);
if (!entryMatch) {
  console.error('bundle budget: could not find the module script in dist/index.html.');
  process.exit(1);
}
const entryPath = path.join(DIST, entryMatch[1].replace(/^\//, ''));

// 2. Every emitted .js file.
function walkJs(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkJs(full, out);
    else if (entry.name.endsWith('.js')) out.push(full);
  }
  return out;
}

const jsFiles = walkJs(DIST).map((file) => {
  const buffer = fs.readFileSync(file);
  return { file: path.relative(DIST, file), raw: buffer.length, gzip: gzipSize(buffer) };
});

const entry = jsFiles.find((f) => path.resolve(DIST, f.file) === path.resolve(entryPath));
if (!entry) {
  console.error('bundle budget: the entry script from index.html was not emitted.');
  process.exit(1);
}

const lazy = jsFiles.filter((f) => f !== entry).sort((a, b) => b.raw - a.raw);
const largest = lazy[0];
const totalRaw = jsFiles.reduce((sum, f) => sum + f.raw, 0);

const rows = [
  ['entry (raw)', entry.raw, BUDGET.entry * 1000],
  ['entry (gzip)', entry.gzip, BUDGET.entryGzip * 1000],
  ['largest lazy chunk', largest?.raw ?? 0, BUDGET.largestChunk * 1000],
  ['all js (raw)', totalRaw, BUDGET.totalJs * 1000],
];

console.log('\n  bundle budget');
console.log('  ' + '-'.repeat(52));
for (const [name, actual, limit] of rows) {
  const pct = Math.round((actual / limit) * 100);
  console.log(
    `  ${name.padEnd(20)} ${String(kb(actual)).padStart(8)} kB  /  ${String(kb(limit)).padStart(8)} kB  (${pct}%)`
  );
}
console.log('  ' + '-'.repeat(52));
if (largest) console.log(`  largest lazy chunk: ${largest.file}`);
console.log('');

let failed = false;
for (const [name, actual, limit] of rows) {
  if (actual > limit) {
    fail(`${name} is ${kb(actual)} kB, over the ${kb(limit)} kB budget.`);
    failed = true;
  }
}

if (failed) {
  console.error('  Either shrink the bundle or raise the budget in scripts/check-bundle-budget.mjs.\n');
  process.exit(1);
}

console.log('  bundle budget: ok\n');
