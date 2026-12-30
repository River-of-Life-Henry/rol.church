#!/usr/bin/env node
/**
 * Build-time "faces in frame" check (runs after `astro build`).
 *
 * The site keeps the people in every photo in frame at any screen size
 * (utils/faceData.ts → components/ui/FaceFrame.astro). That needs two things,
 * and this fails the build when either is missing:
 *
 *   1. Face data: every local photo a page shows (an <img>, or a
 *      background-image in a style attribute) is in src/data/photo_faces.json.
 *      Fix: `python3 scripts/update-photo-faces.py` (macOS). Only a notice, never a
 *      failure: new photos arrive with the sync, and one without face data just shows centered.
 *   2. Wiring: every such photo that has faces carries data-face (it goes
 *      through <Photo> or spreads faceAttrs(src)), so FaceFrame can frame it.
 *
 * It also lists (warning only) photo FILES whose own edge cuts through a main
 * face: framing can't bring back what the file doesn't have. Those are
 * fixed at the source: the daily sync's re-crop mode (fb_recrop = 1) re-downloads
 * them full size and crops so every face fits (scripts/sync_facebook_photos.rb).
 *
 * The real, in-browser check of every face at every screen size is
 * tools/visual-diff/face-audit.js (docs/visual-testing.md).
 */
import { readdir, readFile } from 'fs/promises';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { finish } from './check-report.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(ROOT, process.env.DIST || 'dist');
const faces = JSON.parse(await readFile(join(ROOT, 'src/data/photo_faces.json'), 'utf8'));
const { mainFaces } = await import(join(ROOT, 'src/utils/faceFraming.mjs'));

async function htmlFiles(dir) {
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...await htmlFiles(p)); else if (e.name.endsWith('.html')) out.push(p);
  }
  return out;
}

/** A photo path as photo_faces.json keys it ('/hero/a.jpg'), or null if not a local photo. */
function key(url) {
  const path = url.replace(/^https?:\/\/[^/]+/, '').split(/[?#]/)[0];
  return /^\/(hero|team|groups|chillicothe)\/.+\.jpe?g$|^\/[^/]+\.jpe?g$/i.test(path) && !/^\/og-/.test(path) ? path : null;
}

const missingData = new Map();   // photo → first page
const unwired = new Map();       // photo → first page
const used = new Set();

for (const file of await htmlFiles(dist)) {
  const page = file.slice(dist.length).replace(/index\.html$/, '');
  if (page.startsWith('/preview/') || page.startsWith('/content-check')) continue;
  const html = await readFile(file, 'utf8');
  // Every tag with a photo: <img src> or style="background-image: url(…)"
  for (const m of html.matchAll(/<(img|section|div|a|figure)\b[^>]*>/gi)) {
    const tag = m[0];
    const src = (tag.match(/\s(?:data-)?src="([^"]+)"/) || tag.match(/background-image:\s*url\(&#39;([^&]+)&#39;\)|background-image:\s*url\('([^']+)'\)/) || [])
      .slice(1).find(Boolean);
    const k = src && key(src);
    if (!k) continue;
    used.add(k);
    const d = faces[k];
    if (!d) { if (!missingData.has(k)) missingData.set(k, page); continue; }
    if (mainFaces(d.faces).length && !/\sdata-face="/.test(tag) && !unwired.has(k)) unwired.set(k, page);
  }
}

// Files that already cut a main face at their edge (the geometric half of
// faces_cut_by_file? in sync_facebook_photos.rb; its people-count half is left
// to the re-crop, since Vision misses small faces Rekognition counts)
const cutByFile = [...used].filter(k => {
  const d = faces[k];
  if (!d) return false;
  return mainFaces(d.faces).some(([x, y, w, h]) => y - h * 0.25 < 0 || y + h > d.h || x < 0 || x + w > d.w);
});

const notices = [...missingData].map(([k, p]) => `${k} (on ${p}): no face data. Run: python3 scripts/update-photo-faces.py`);
const problems = [
  ...[...unwired].map(([k, p]) => `${k} (on ${p}): has faces but no data-face. Use <Photo> or spread faceAttrs(src) (utils/faceData.ts)`),
];
if (cutByFile.length) {
  console.log(`⚠ ${cutByFile.length} photo file(s) on the site may cut someone off at the edge of the file itself`);
  console.log('  (re-crop at the source: run the daily sync with fb_recrop = 1):');
  for (const k of cutByFile.sort()) console.log(`  - ${k}`);
}
finish('Face check', { problems, notices });
console.log(`✓ Face check passed (${used.size} photos${notices.length ? `, ${notices.length} without face data` : ': all have face data and are framed on their faces'}).`);
