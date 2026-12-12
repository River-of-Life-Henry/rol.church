#!/usr/bin/env node
/**
 * Build-time photo age check (runs after `astro build`).
 *
 * Standing rule: no photo of people older than 3 years anywhere on the site
 * (logos/branding exempt). Synced photos carry their date in the filename
 * (/hero/fb_YYYYMMDD_…, /hero/stream_YYYYMMDD_…). Fails the build if any page uses one older than
 * 3 years; warns about ones that age out within 90 days. Fix by choosing a
 * newer photo in src/utils/pagePhotos.ts (docs/recipes.md → Add a photo).
 */
import { readdir, readFile } from 'fs/promises';
import { join, dirname, relative } from 'path';
import { fileURLToPath } from 'url';

const dist = join(dirname(fileURLToPath(import.meta.url)), '..', 'dist');
const MAX_YEARS = 3;
const now = new Date();
const cutoff = new Date(now); cutoff.setFullYear(now.getFullYear() - MAX_YEARS);
const soon = new Date(cutoff); soon.setDate(soon.getDate() + 90);

async function html(dir) {
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...await html(p)); else if (e.name.endsWith('.html')) out.push(p);
  }
  return out;
}

const old = new Map();
const aging = new Map();
for (const file of await html(dist)) {
  const page = '/' + relative(dist, dirname(file)) + '/';
  const body = await readFile(file, 'utf8');
  for (const m of body.matchAll(/\/hero\/((?:fb|stream)_(\d{4})(\d{2})(\d{2})_[\w-]+)\.(?:jpe?g|webp)/g)) {
    const date = new Date(Number(m[2]), Number(m[3]) - 1, Number(m[4]));
    const map = date < cutoff ? old : date < soon ? aging : null;
    if (map) map.set(m[1], (map.get(m[1]) || new Set()).add(page.replace(/\/+/g, '/')));
  }
}

for (const [photo, pages] of aging) console.warn(`⚠ ${photo} turns ${MAX_YEARS} years old within 90 days (${[...pages].join(', ')})`);
if (old.size) {
  console.error(`\n✗ Photo check: ${old.size} photo(s) older than ${MAX_YEARS} years:`);
  for (const [photo, pages] of old) console.error(`  ${photo} on ${[...pages].join(', ')}`);
  process.exit(1);
}
console.log(`\n✓ Photo check passed (no photos older than ${MAX_YEARS} years).`);
