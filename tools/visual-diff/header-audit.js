/**
 * Header overlap audit: on every page, at every test size in src/config/breakpoints.json (phones,
 * both sides of each breakpoint, tablets, laptop, desktop),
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
const { baseUrl, listPages, chromePath, testSizes, contextOptions, freezeClock, SATURDAY } = require('./common');
const BASE = baseUrl();
const pages = listPages();
(async () => {
  const b = await chromium.launch({ executablePath: chromePath() });
  const problems = [];
  for (const size of testSizes()) {
    const name = size.name;
    for (const hello of [true, false]) {
      const ctx = await b.newContext(contextOptions(size));
      await ctx.route('**/*', r => r.request().url().startsWith(BASE) ? r.continue() : r.abort());
      await ctx.addInitScript(freezeClock(SATURDAY));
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
