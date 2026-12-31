#!/usr/bin/env node
/**
 * Build-time SEO / AI-readiness checker (runs after `astro build`).
 *
 * Fails the build when a built page breaks a rule in docs/research/seo.md (when only synced
 * data changed, most rules warn instead: scripts/check-report.mjs):
 *   - exactly one <h1>, a <title>, a meta description (≤ 160 chars, not cut
 *     mid-word), a canonical on SITE_URL (default https://rol.church) with a trailing slash,
 *     og:image, and valid JSON-LD
 *   - titles and descriptions are unique across indexable pages
 *   - "Chillicothe" appears only on /chillicothe/ (pages, llms.txt, sitemap),
 *     except in events (event cards and /events/<slug>/ pages), which are listed
 *   - the site's own wording (src/, not synced data) says "Pentecostal", never "Apostolic".
 *     Anything from Planning Center may say it (David, 2026-12-30)
 *   - Event markup (utils/eventSchema.ts) has what Google needs: name, dates with
 *     a timezone, a named place with an address; events at the church also have
 *     offers, performer, organizer and description; no free price on paid events
 *   - no leader's bio is on a page or inside a script (David, 2026-12-28)
 */
import { readdir, readFile, stat } from 'fs/promises';
import { join, dirname, relative, sep } from 'path';
import { fileURLToPath } from 'url';
import { finish } from './check-report.mjs';

const dist = join(dirname(fileURLToPath(import.meta.url)), '..', 'dist');
// The address the site was built for (SITE_URL, same default as src/config/church.ts)
const SITE = (process.env.SITE_URL || 'https://rol.church').replace(/\/$/, '');

async function files(dir, ext) {
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...await files(p, ext));
    else if (ext.some(x => e.name.endsWith(x))) out.push(p);
  }
  return out;
}

const decode = s => s.replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"');
const meta = (html, attr, name) => {
  const m = html.match(new RegExp(`<meta ${attr}="${name}" content="([^"]*)"`));
  return m ? decode(m[1]) : null;
};

/** EVENT RULES: Google's required and recommended Event fields (Search Console "Events" report). */
function eventProblems(ev) {
  const out = [];
  const when = /^\d{4}-\d\d-\d\d(T\d\d:\d\d(:\d\d(\.\d+)?)?([+-]\d\d:\d\d|Z))?$/;
  if (!ev.name) out.push('no name');
  if (!when.test(ev.startDate || '')) out.push(`bad startDate ${ev.startDate}`);
  if (!when.test(ev.endDate || '')) out.push(`bad endDate ${ev.endDate}`);
  if (!ev.location?.name || !ev.location?.address) out.push('location needs a name and an address');
  if (!ev.description) out.push('no description');
  if (!ev.eventStatus) out.push('no eventStatus');
  // Hosted at the church: we know who hosts it and what it costs (unless the signup price is unknown)
  if (ev.location?.['@id']) {
    if (!ev.performer?.name) out.push('no performer');
    if (!ev.organizer?.name || !ev.organizer?.url) out.push('no organizer name/url');
  }
  if (ev.offers) for (const k of ['url', 'price', 'priceCurrency', 'availability']) if (ev.offers[k] === undefined) out.push(`offers.${k} missing`);
  if (ev.isAccessibleForFree && ev.offers?.price !== 0) out.push('marked free without a 0 price');
  return out;
}

/** Synced event names and slugs that mention Chillicothe: they also show outside event cards (hello bar, links) */
const events = JSON.parse(await readFile(join(dist, '../src/data/events.json'), 'utf8')).events || [];
const watchedNames = events.flatMap(e => [e.name.trim(), e.slug]).filter(n => /chillicothe/i.test(n)).sort((a, b) => b.length - a.length);
const withoutEventNames = s => watchedNames.reduce((t, n) => t.replaceAll(n, ''), decode(s));

const problems = [];
const blocking = []; // never deploy: private or internal content
const seenTitle = new Map();
const seenDesc = new Map();

for (const file of await files(dist, ['.html'])) {
  const path = '/' + relative(dist, dirname(file)).split(sep).join('/') + '/';
  const page = path.replace(/\/+/g, '/');
  const html = await readFile(file, 'utf8');
  if (page === '/presentation/' || file.endsWith('presentation.html')) continue; // internal deck (noindex)
  // Printable calendars (docs/printable-calendar.md): bare print documents, only noindex required
  if (page.startsWith('/print/')) { if (!/<meta name="robots" content="noindex/.test(html)) blocking.push(`${page}: print page without noindex`); continue; }
  if (page.startsWith('/social/')) { if (!/<meta name="robots" content="noindex/.test(html)) blocking.push(`${page}: social graphics page without noindex`); continue; } // docs/social-calendar.md
  if (page.startsWith('/preview/')) { if (!/<meta name="robots" content="noindex/.test(html)) blocking.push(`${page}: preview page without noindex`); continue; } // internal previews
  const err = msg => problems.push(`${page}: ${msg}`);
  const noindex = /<meta name="robots" content="noindex/.test(html);

  const h1 = (html.match(/<h1[\s>]/g) || []).length;
  if (h1 !== 1) err(`${h1} <h1> elements (want 1)`);

  const title = (html.match(/<title>([^<]*)<\/title>/) || [])[1];
  if (!title) err('no <title>');
  const desc = meta(html, 'name', 'description');
  if (!desc) err('no meta description');
  else {
    if (desc.length > 160) err(`description is ${desc.length} chars (max 160)`);
    if (/\w$/.test(desc) && !/[.!?)]$/.test(desc) && desc.length > 140) err('description looks cut mid-word');
  }
  const canonical = (html.match(/<link rel="canonical" href="([^"]+)"/) || [])[1];
  if (!canonical || !canonical.startsWith(SITE + '/') || !canonical.endsWith('/')) err(`bad canonical ${canonical} (want ${SITE}/…/)`);
  if (!meta(html, 'property', 'og:image')) err('no og:image');

  // Link previews (docs/research/social-sharing.md): one of each tag, og:url =
  // canonical, the page's own share card (absolute, exists, JPEG ≤ 300 KB for
  // WhatsApp), alt text, the large X card, and no non-standard twitter:url
  for (const [attr, name] of [['property', 'og:title'], ['property', 'og:description'], ['property', 'og:url'], ['property', 'og:image'], ['property', 'og:image:width'], ['property', 'og:image:height'], ['property', 'og:image:alt'], ['name', 'twitter:card'], ['name', 'twitter:image:alt']]) {
    const count = (html.match(new RegExp(`<meta ${attr}="${name}" `, 'g')) || []).length;
    if (count !== 1) err(`${count} ${name} tags (want 1)`);
  }
  if (meta(html, 'property', 'og:url') !== canonical) err('og:url differs from the canonical URL');
  if (meta(html, 'name', 'twitter:card') !== 'summary_large_image') err('twitter:card is not summary_large_image');
  if (/<meta name="twitter:url"/.test(html)) err('twitter:url is not a real tag: remove it');
  const ogImage = meta(html, 'property', 'og:image') || '';
  const ogMatch = ogImage.startsWith(SITE) ? ogImage.slice(SITE.length).match(/^(\/og\/[a-z0-9-]+-[0-9a-f]{8}\.jpg)$/) : null;
  if (!ogMatch) err(`og:image is not a share card: ${ogImage}`);
  else {
    try {
      const { size } = await stat(join(dist, ogMatch[1]));
      if (size > 300 * 1024) err(`share card ${ogMatch[1]} is ${Math.round(size / 1024)} KB (max 300, WhatsApp)`);
    } catch { err(`share card missing in dist: ${ogMatch[1]}`); }
  }

  for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    let ld;
    try { ld = JSON.parse(m[1]); } catch (e) { err(`invalid JSON-LD: ${e.message}`); continue; }
    if (ld['@type'] === 'Event') for (const p of eventProblems(ld)) err(`Event markup: ${p}`);
  }

  const text = html.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '');
  // Events may mention Chillicothe (Chillicothe Life Group): ignore event cards and event pages
  const textOutsideEvents = text.replace(/<article[^>]*class="[^"]*\bevent-card\b[\s\S]*?<\/article>/g, '');
  const isEventPage = page.startsWith('/events/') && page !== '/events/';
  // Internal pages (content check: lists every event, blocked for crawlers) may too
  const isInternal = page.startsWith('/content-check/');
  if (page !== '/chillicothe/' && !isEventPage && !isInternal && /chillicothe/i.test(withoutEventNames(textOutsideEvents))) err('mentions Chillicothe (only /chillicothe/ may)');

  if (!noindex) {
    if (title) { if (seenTitle.has(title)) err(`same <title> as ${seenTitle.get(title)}`); else seenTitle.set(title, page); }
    if (desc) { if (seenDesc.has(desc)) err(`same description as ${seenDesc.get(desc)}`); else seenDesc.set(desc, page); }
  }
}

for (const file of await files(dist, ['.txt', '.xml'])) {
  const body = await readFile(file, 'utf8');
  // An event page URL or title may mention it (/events/chillicothe-…); nothing else may
  const outsideEvents = body.split('\n').filter(l => !/\/events\/[^/\s<]*chillicothe/i.test(l)).join('\n');
  if (!/content-check/.test(file) && /chillicothe/i.test(outsideEvents)) problems.push(`/${relative(dist, file)}: mentions Chillicothe`);
}

// Internal files: blocked for crawlers/AI, never listed, and no docs in the build
{
  const churchTs = await readFile(join(dist, '../src/config/church.ts'), 'utf8');
  const internal = JSON.parse((churchTs.match(/INTERNAL_PATHS = (\[[^\]]*\])/) || [])[1].replace(/'/g, '"'));
  const robots = await readFile(join(dist, 'robots.txt'), 'utf8');
  for (const p of internal) {
    if (!/dev\.rol\.church/.test(robots) && !robots.includes(`Disallow: ${p}`)) blocking.push(`robots.txt: missing "Disallow: ${p}" (INTERNAL_PATHS)`);
  }
  for (const file of await files(dist, ['.txt', '.xml'])) {
    if (file.endsWith('robots.txt')) continue;
    const body = await readFile(file, 'utf8');
    for (const p of internal) if (body.includes(`${SITE}${p}`) || (file.endsWith('llms.txt') && body.includes(p))) blocking.push(`/${relative(dist, file)}: lists internal ${p}`);
  }
  for (const file of await files(dist, ['.md', '.mdx'])) blocking.push(`/${relative(dist, file)}: a docs file is in the build`);
  for (const dir of ['docs', 'design', 'research']) {
    try { await readFile(join(dist, dir, 'README.md')); blocking.push(`/${dir}/ is in the build`); } catch {}
  }
}

// No bios anywhere: not on a page, and not in a script visitors download (a browser
// script that imports groups.json or team.json, even through config/, sends all of it)
{
  const read = async f => JSON.parse(await readFile(join(dist, '../src/data', f), 'utf8'));
  const people = [...(await read('team.json')).team, ...(await read('groups.json')).groups.flatMap(g => g.leaders)];
  // Each line of a bio; very short ones could match by chance
  const lines = [...new Set(people.flatMap(p => (p.bio || '').split(/\r?\n/).map(l => l.trim()).filter(l => l.length > 12)))];
  for (const file of await files(dist, ['.html', '.js', '.txt', '.xml'])) {
    const body = decode(await readFile(file, 'utf8'));
    const hit = lines.find(l => body.includes(l));
    if (hit) blocking.push(`/${relative(dist, file)}: contains a leader's bio ("${hit.slice(0, 40)}"); never show bios or import src/data/*.json in a browser script`);
  }
}

// Our own wording says "Pentecostal". Read from the source, not the built pages: there, text from
// Planning Center (events, groups, bios, video titles) is mixed in, and that may say "Apostolic".
{
  const root = join(dist, '..');
  const blank = m => m.replace(/[^\n]/g, ' '); // comments may say it; keep the line numbers
  const own = [...await files(join(root, 'src'), ['.astro', '.ts', '.js', '.mjs']), ...await files(join(root, 'public'), ['.html', '.txt', '.webmanifest'])]
    .filter(f => !f.includes(`${sep}src${sep}data${sep}`) && !f.endsWith(join('pages', 'live.astro'))); // both written by the sync
  for (const file of own) {
    const code = (await readFile(file, 'utf8')).replace(/\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->|(?<![:\w"'])\/\/.*/g, blank);
    code.split('\n').forEach((line, i) => {
      if (/\bapostolic\b/i.test(line)) problems.push(`${relative(root, file)}:${i + 1}: our own wording says "Apostolic" (say "Pentecostal")`);
    });
  }
}

finish('SEO check', { blocking, problems });
console.log('\n✓ SEO check passed.');
