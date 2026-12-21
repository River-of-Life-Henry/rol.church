#!/usr/bin/env node
/**
 * Go-live checker (docs/go-live.md). Reads a built dist/ and says whether it is
 * safe to serve as production (rol.church) or as the hidden dev site.
 *
 *   SITE_URL=https://rol.church npm run build && node scripts/check-golive.mjs prod
 *   SITE_URL=https://dev.rol.church npm run build && node scripts/check-golive.mjs dev
 *   node scripts/check-golive.mjs prod /path/to/dist      (another dist folder)
 *
 * prod: no red missing-content helper or its text, no /content-check pages, no
 *       /print/calendar/<month>/check/ pages, no dev.rol.church outside the internal
 *       /preview/ folder, canonical / og:url / og:image / JSON-LD @id all on
 *       https://rol.church, robots.txt open to crawlers with the rol.church sitemap,
 *       sitemap and llms.txt on rol.church.
 * dev:  every page noindex, robots.txt blocks nothing (or crawlers never see the noindex), no sitemap
 *       line, no rol.church-competing sitemap.
 * Exit 1 with the list of problems, 0 when clean. Read-only.
 */
import { readdir, readFile } from 'fs/promises';
import { existsSync } from 'fs';
import { join, dirname, relative } from 'path';
import { fileURLToPath } from 'url';

const mode = process.argv[2];
if (!['prod', 'dev'].includes(mode)) { console.error('usage: check-golive.mjs prod|dev [dist]'); process.exit(2); }
const dist = process.argv[3] || join(dirname(fileURLToPath(import.meta.url)), '..', 'dist');
const host = mode === 'prod' ? 'https://rol.church' : 'https://dev.rol.church';

const files = [];
const walk = async (d) => {
  for (const e of await readdir(d, { withFileTypes: true })) {
    const f = join(d, e.name);
    if (e.isDirectory()) await walk(f); else files.push(f);
  }
};
await walk(dist);
const rel = (f) => '/' + relative(dist, f);
const text = files.filter(f => /\.(html|css|js|txt|xml|json|webmanifest)$/.test(f));
const html = text.filter(f => f.endsWith('.html'));
const problems = [];
const stats = { html: html.length, indexable: 0, noindex: 0 };

for (const f of text) {
  const body = await readFile(f, 'utf8');
  const p = rel(f);
  if (mode === 'prod') {
    if (/missing-content|content-check|Update it in Planning Center/.test(body)) problems.push(`${p}: red missing-content helper / content-check trace`);
    if (body.includes('dev.rol.church') && !p.startsWith('/preview/')) problems.push(`${p}: mentions dev.rol.church`);
  }
  if (!f.endsWith('.html')) continue;
  const noindex = /<meta name="robots" content="noindex/.test(body);
  noindex ? stats.noindex++ : stats.indexable++;
  if (mode === 'dev' && !noindex) problems.push(`${p}: indexable on dev (needs noindex)`);
  if (mode === 'prod') {
    for (const [what, re] of [
      ['canonical', /<link rel="canonical" href="(https?:\/\/[^/"]+)/g],
      ['og:url', /property="og:url" content="(https?:\/\/[^/"]+)/g],
      ['og:image', /property="og:image" content="(https?:\/\/[^/"]+)/g],
      ['JSON-LD @id', /"@id":"(https?:\/\/[^/"]+)/g],
    ]) for (const m of body.matchAll(re)) if (m[1] !== host) problems.push(`${p}: ${what} on ${m[1]}`);
  }
}

if (mode === 'prod') {
  for (const p of ['content-check', 'content-check.txt']) if (existsSync(join(dist, p))) problems.push(`/${p} exists`);
  const checks = html.filter(f => /\/print\/calendar\/[^/]+\/check\//.test(rel(f)));
  if (checks.length) problems.push(`${checks.length} red check calendar pages, e.g. ${rel(checks[0])}`);
}

const robots = existsSync(join(dist, 'robots.txt')) ? await readFile(join(dist, 'robots.txt'), 'utf8') : '';
if (!robots) problems.push('robots.txt missing');
const blocksAll = /^Disallow:\s*\/\s*$/m.test(robots);
if (mode === 'prod') {
  if (blocksAll) problems.push('robots.txt blocks everything ("Disallow: /") on prod');
  if (!robots.includes(`Sitemap: ${host}/sitemap-index.xml`)) problems.push(`robots.txt: no "Sitemap: ${host}/sitemap-index.xml"`);
  const sm = existsSync(join(dist, 'sitemap-0.xml')) ? await readFile(join(dist, 'sitemap-0.xml'), 'utf8') : '';
  const locs = [...sm.matchAll(/<loc>([^<]+)/g)].map(m => m[1]);
  if (!locs.length) problems.push('sitemap-0.xml missing or empty');
  for (const l of locs) if (!l.startsWith(host + '/')) problems.push(`sitemap: ${l}`);
  stats.sitemap = locs.length;
  const llms = existsSync(join(dist, 'llms.txt')) ? await readFile(join(dist, 'llms.txt'), 'utf8') : '';
  for (const m of llms.matchAll(/https?:\/\/[a-z.]*rol\.church/g)) if (m[0] !== host) problems.push(`llms.txt: ${m[0]}`);
} else {
  if (/^Disallow:\s*\//m.test(robots)) problems.push('robots.txt blocks pages on dev, so crawlers cannot see their noindex');
  if (/^Sitemap:/m.test(robots)) problems.push('robots.txt advertises a sitemap on dev');
}

console.log(`${mode} build at ${dist}: ${stats.html} HTML files, ${stats.indexable} indexable, ${stats.noindex} noindex${stats.sitemap != null ? `, ${stats.sitemap} sitemap URLs` : ''}`);
if (problems.length) {
  const shown = problems.slice(0, 40);
  console.log(`✗ ${problems.length} problem(s):\n  - ${shown.join('\n  - ')}${problems.length > shown.length ? `\n  … and ${problems.length - shown.length} more` : ''}`);
  process.exit(1);
}
console.log(`✓ Ready for ${mode === 'prod' ? 'rol.church' : 'a hidden dev.rol.church'}.`);
