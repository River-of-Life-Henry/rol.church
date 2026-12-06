/**
 * Header overlap audit: on every page, at desktop, tablet and phone sizes,
 * with and without the hello bar, find content hidden under the fixed header.
 *
 *   node tools/visual-diff/header-audit.js [baseUrl]   (default http://localhost:4329)
 *
 * At scroll 0 it measures the header's bottom edge, then lists every visible
 * text, button, link, image or video in <main> whose top is above that edge
 * (i.e. covered by the header). Page-header background photos are meant to
 * sit behind the transparent header and are not checked (only their text is).
 * A clean run prints "No content under the header."
 */
const { chromium } = require('playwright-core');
const fs = require('fs');
const path = require('path');
const os = require('os');
const BASE = (process.argv[2] || 'http://localhost:4329').replace(/\/$/, '');
const dist = path.resolve(__dirname, '../../dist');
const pages = [];
(function walk(dir) {
  for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, f.name);
    if (f.isDirectory()) walk(p);
    else if (f.name === 'index.html') pages.push(('/' + path.relative(dist, path.dirname(p)).split(path.sep).join('/') + '/').replace(/\/+/g, '/'));
  }
})(dist);
pages.sort();
function chromePath() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  const cache = path.join(os.homedir(), 'Library/Caches/ms-playwright');
  const dirs = fs.readdirSync(cache).filter(d => /^chromium-\d+$/.test(d)).sort();
  return path.join(cache, dirs.pop(), 'chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing');
}
const SIZES = [
  ['desktop', { width: 1440, height: 900 }, false],
  ['laptop', { width: 1024, height: 768 }, false],
  ['tablet', { width: 820, height: 1180 }, true],
  ['iphone15', { width: 390, height: 844 }, true],
  ['iphoneSE', { width: 375, height: 667 }, true],
  ['android360', { width: 360, height: 800 }, true],
];
// A time before the next service, so /live shows its countdown
const FIXED = Date.parse('2026-12-05T20:00:00Z');
(async () => {
  const b = await chromium.launch({ executablePath: chromePath() });
  const problems = [];
  for (const [name, viewport, mobile] of SIZES) {
    for (const hello of [true, false]) {
      const ctx = await b.newContext({ viewport, isMobile: mobile, hasTouch: mobile });
      await ctx.route('**/*', r => r.request().url().startsWith(BASE) ? r.continue() : r.abort());
      await ctx.addInitScript(`{ const F=${FIXED}; const D=Date; class FD extends D { constructor(...a){ super(...(a.length?a:[F])); } static now(){ return F; } } window.Date=FD; }`);
      for (const pagePath of pages) {
        const p = await ctx.newPage();
        await p.goto(BASE + pagePath, { waitUntil: 'networkidle' }).catch(() => {});
        if (!hello) await p.evaluate(() => { document.querySelector('.hello-bar')?.remove(); document.body.classList.remove('has-hello-bar'); });
        await p.waitForTimeout(400);
        const found = await p.evaluate(() => {
          const header = document.querySelector('header');
          const hb = header.getBoundingClientRect().bottom;
          const out = [];
          const els = document.querySelectorAll('main h1, main h2, main h3, main p, main a, main button, main img, main video, main iframe, main span, main li, main label');
          for (const el of els) {
            const s = getComputedStyle(el); const r = el.getBoundingClientRect();
            if (s.visibility === 'hidden' || s.display === 'none' || r.width === 0 || r.height === 0 || parseFloat(s.opacity) === 0) continue;
            if (el.closest('[style*="display: none"], .hero-slide:not(.active), dialog:not([open]), .sr-only')) continue;
            // The home slider's photos are a backdrop behind the see-through header on purpose
            if (el.tagName === 'IMG' && el.closest('.hero-slider')) continue;
            if (r.top < hb - 1 && r.bottom > 0) {
              out.push(`${el.tagName.toLowerCase()}.${[...el.classList].join('.')} top=${Math.round(r.top)} headerBottom=${Math.round(hb)} "${(el.textContent || el.alt || '').trim().slice(0, 40)}"`);
            }
          }
          return out;
        });
        for (const f of found) problems.push(`${name}${hello ? '' : ' (no hello bar)'} ${pagePath}: ${f}`);
        await p.close();
      }
      await ctx.close();
    }
  }
  await b.close();
  console.log(problems.length ? problems.join('\n') : 'No content under the header.');
})();
