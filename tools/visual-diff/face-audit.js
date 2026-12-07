/**
 * Face audit: is every face in every photo actually visible?
 *
 *   node tools/visual-diff/face-audit.js [baseUrl]      (default http://localhost:4329)
 *   PAGES=/,/next-steps/visit/ SIZES=iphone15,desktop1440 node tools/visual-diff/face-audit.js
 *   JSON=out.json node tools/visual-diff/face-audit.js  (also write every result)
 *
 * For every photo on every page (an <img> with object-fit: cover, or an element
 * with a background-image and background-size: cover) whose file has face data
 * in src/data/photo_faces.json, at every test size in src/config/breakpoints.json:
 *
 *   1. Works out where each main face (utils/faceFraming.mjs mainFaces: the
 *      background people are ignored) is drawn, from the box size, the photo's
 *      size and the computed object-position / background-position, with a
 *      little room for the forehead (AUDIT_ROOM).
 *   2. Samples 5 points per face (top of the head, chin, both cheeks, middle)
 *      and asks the browser what is painted there (elementsFromPoint, which
 *      respects clip-path slants and overflow: hidden):
 *        - cut      the point is outside the photo's box, or clipped away
 *                   (slanted corner, rounded/overflow edge)
 *        - covered  the hello bar, a caption, or the header once it is solid, is on top
 *        - behind   the header while it is see-through (top of the page): the
 *                   face shows through, under the logo/menu (counted apart)
 *   Photos at the very top of a page are tested at scroll 0 with the header
 *   showing; everything else is scrolled to the middle of the screen with the
 *   fixed chrome hidden (as a visitor scrolling past sees it).
 *
 * Animations are stopped (Ken Burns zoom, slide fades) and pointer-events
 * forced on, so hidden slides and backdrops are tested too.
 * Prints each cut/covered face and a summary; exits 1 if any face is cut.
 */
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright-core');
const { ROOT, baseUrl, listPages, chromePath, testSizes, contextOptions, freezeClock, SATURDAY } = require('./common');

const BASE = baseUrl();
const FACES = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/photo_faces.json'), 'utf8'));
/** Room around the bare Vision face box that must be visible too (share of face size). */
const AUDIT_ROOM = { top: 0.25, bottom: 0.05, side: 0.05 };

/** Runs in the page: every cover photo → { key, kind, ... } with a stable id. */
function collect() {
  const out = [];
  const keyOf = url => { try { return new URL(url, location.href).pathname; } catch { return null; } };
  document.querySelectorAll('body *').forEach(el => {
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') return;
    const r = el.getBoundingClientRect();
    if (r.width < 40 || r.height < 40) return;
    let key = null, kind = null;
    if (el.tagName === 'IMG' && cs.objectFit === 'cover') { key = keyOf(el.getAttribute('src')); kind = 'img'; }
    else if ((cs.backgroundSize === 'cover' || el.hasAttribute('data-face')) && /url\(/.test(cs.backgroundImage)) {
      const m = cs.backgroundImage.match(/url\("?([^")]+)"?\)/); key = m && keyOf(m[1]); kind = 'bg';
    }
    if (!key) return;
    el.setAttribute('data-face-audit', String(out.length));
    const label = (el.closest('section,figure,article,header,footer,main > div')?.className || el.parentElement?.className || '').toString().split(' ')[0];
    out.push({ id: out.length, key, kind, label });
  });
  return out;
}

/** Runs in the page: checks one photo's faces. */
async function checkOne({ id, kind, w, h, faces, top }) {
  const el = document.querySelector(`[data-face-audit="${id}"]`);
  if (!el) return null;
  // Fixed chrome (header, hello bar, popups), except whatever holds this photo (the prayer button)
  const chrome = [...document.querySelectorAll('body *')].filter(e => ['fixed', 'sticky'].includes(getComputedStyle(e).position) && !e.contains(el));
  const docTop = el.getBoundingClientRect().top + scrollY;
  const atTop = docTop < innerHeight * 0.5;
  if (atTop) { scrollTo(0, 0); chrome.forEach(e => e.style.removeProperty('display')); }
  else {
    chrome.forEach(e => e.style.setProperty('display', 'none', 'important'));
    const r0 = el.getBoundingClientRect();
    scrollTo(0, r0.top + scrollY - Math.max(0, (innerHeight - r0.height) / 2));
  }
  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  const cs = getComputedStyle(el);
  // The photo is drawn in the content box (img) / padding box (background)
  const b = el.getBoundingClientRect();
  if (b.width < 20 || b.height < 20) return null;
  const n = v => parseFloat(v) || 0;
  const inset = kind === 'img'
    ? [n(cs.borderTopWidth) + n(cs.paddingTop), n(cs.borderRightWidth) + n(cs.paddingRight), n(cs.borderBottomWidth) + n(cs.paddingBottom), n(cs.borderLeftWidth) + n(cs.paddingLeft)]
    : [n(cs.borderTopWidth), n(cs.borderRightWidth), n(cs.borderBottomWidth), n(cs.borderLeftWidth)];
  const r = { left: b.left + inset[3], top: b.top + inset[0], right: b.right - inset[1], bottom: b.bottom - inset[2] };
  r.width = r.right - r.left; r.height = r.bottom - r.top;
  const scale = Math.max(r.width / w, r.height / h);
  let rw = w * scale, rh = h * scale;
  // A background zoomed past cover (FaceFrame --face-max-zoom): background-size in px
  const size = kind === 'bg' && cs.backgroundSize.match(/^([\d.]+)px ([\d.]+)px$/);
  if (size) { rw = parseFloat(size[1]); rh = parseFloat(size[2]); }
  const pos = (kind === 'img' ? cs.objectPosition : cs.backgroundPosition).split(',')[0].trim().split(/\s+/);
  const off = (v, box, len) => v.endsWith('%') ? (box - len) * parseFloat(v) / 100 : parseFloat(v);
  const ox = off(pos[0] || '50%', r.width, rw), oy = off(pos[1] || '50%', r.height, rh);
  const results = [];
  for (const [fx0, fy0, fx1, fy1] of faces) {
    const x0 = r.left + ox + fx0 * rw, x1 = r.left + ox + fx1 * rw;
    const y0 = r.top + oy + fy0 * rh, y1 = r.top + oy + fy1 * rh;
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    const pts = [['top', cx, y0 + 1], ['chin', cx, y1 - 1], ['left', x0 + 1, cy], ['right', x1 - 1, cy], ['middle', cx, cy]];
    let problem = null;
    for (const [name, x, y] of pts) {
      if (x < r.left - 0.5 || x > r.right + 0.5 || y < r.top - 0.5 || y > r.bottom + 0.5) { problem = `cut (${name} outside the frame)`; break; }
      if (x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) continue; // off screen: frame check only
      const stack = document.elementsFromPoint(x, y);
      const i = stack.indexOf(el);
      if (i < 0) { problem = `cut (${name} clipped: ${stack[0]?.tagName.toLowerCase()}.${(stack[0]?.className || '').toString().split(' ')[0]})`; break; }
      const over = stack.slice(0, i).map(e => e.closest('header, .hello-bar, figcaption, [class*="caption"]')).find(Boolean);
      if (!over) continue;
      // The header is see-through at the top of the page: a face behind it is
      // visible but under the logo/menu (reported apart from "cut")
      const seeThrough = over.tagName === 'HEADER' && /rgba\(0, 0, 0, 0\)|transparent/.test(getComputedStyle(over).backgroundColor);
      problem = seeThrough ? `behind the see-through header (${name})` : `covered (${name} under ${over.className.toString().split(' ')[0] || over.tagName.toLowerCase()})`;
      if (!seeThrough) break;
    }
    results.push(problem);
  }
  return { atTop, results, box: [Math.round(r.width), Math.round(r.height)] };
}

(async () => {
  const { mainFaces, withHeadroom } = await import(path.join(ROOT, 'src/utils/faceFraming.mjs'));
  const browser = await chromium.launch({ executablePath: chromePath() });
  const pages = listPages().filter(p => !p.startsWith('/content-check') && !p.startsWith('/preview'));
  const sizes = testSizes();
  const all = [];
  let usages = 0, usagesCut = 0, faces = 0, facesCut = 0, facesBehind = 0;
  const noData = new Set();
  for (const size of sizes) {
    const ctx = await browser.newContext(contextOptions(size));
    await ctx.addInitScript(freezeClock(SATURDAY));
    const page = await ctx.newPage();
    for (const p of pages) {
      await page.goto(BASE + p, { waitUntil: 'networkidle' }).catch(() => {});
      await page.addStyleTag({ content: '*,*::before,*::after{animation-play-state:paused!important;animation-delay:0s!important;transition:none!important;pointer-events:auto!important}' });
      await page.waitForTimeout(150);
      const found = await page.evaluate(collect);
      for (const f of found) {
        const data = FACES[f.key];
        if (!data) { noData.add(f.key); continue; }
        const main = mainFaces(data.faces).map(b => withHeadroom(b, data, AUDIT_ROOM)).map(([a, b, c, d]) => [a / data.w, b / data.h, c / data.w, d / data.h]);
        if (!main.length) continue;
        const res = await page.evaluate(checkOne, { id: f.id, kind: f.kind, w: data.w, h: data.h, faces: main });
        if (!res) continue;
        usages++; faces += main.length;
        const bad = res.results.filter(p => p && !p.startsWith('behind'));
        const behind = res.results.filter(p => p && p.startsWith('behind')).length;
        facesCut += bad.length; facesBehind += behind;
        if (bad.length) usagesCut++;
        const row = { size: size.name, page: p, photo: f.key, where: f.label, box: res.box, faces: main.length, problems: res.results };
        all.push(row);
        if (bad.length) console.log(`${size.name.padEnd(12)} ${p.padEnd(28)} ${f.label.padEnd(18)} ${path.basename(f.key).slice(0, 40).padEnd(40)} ${bad.length}/${main.length} faces: ${[...new Set(bad)].join('; ')}`);
      }
    }
    await ctx.close();
  }
  await browser.close();
  if (process.env.JSON) fs.writeFileSync(process.env.JSON, JSON.stringify(all, null, 1));
  if (noData.size) console.log(`\nNo face data (run faces.swift, docs/recipes.md): ${[...noData].join(', ')}`);
  console.log(`\n${usagesCut} of ${usages} photo views have a face cut off or covered (${facesCut} of ${faces} faces), ${sizes.length} sizes × ${pages.length} pages.`);
  console.log(`${facesBehind} face views are behind the see-through header at the top of a page (visible, under the logo/menu).`);
  if (!usagesCut) console.log('Every face is in frame.');
  process.exit(usagesCut ? 1 : 0);
})();
