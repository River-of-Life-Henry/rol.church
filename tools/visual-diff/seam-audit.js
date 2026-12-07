/**
 * Seam audit: white streaks where two slanted, colored blocks meet.
 *
 *   node tools/visual-diff/seam-audit.js [baseUrl]   (default http://localhost:4329)
 *   PAGES=/ SIZES=desktop1440 node tools/visual-diff/seam-audit.js
 *
 * When a colored block with a slanted bottom (a page header, a light-blue
 * .slant-section, the service bar) meets a colored block with a slanted top
 * (another section, the footer), the two edges must coincide. If their slants
 * differ, or the second one starts too low, the white page background shows
 * through as a thin wedge ("white streak") between them.
 *
 * How: every page, at every test size (src/config/breakpoints.json), is
 * screenshotted full length with fixed chrome (header, hello bar, popups)
 * hidden. Down the far-left and far-right pixel columns (only full-width
 * blocks reach the edges), it looks for a short run of white (≤ 120px, i.e. a
 * wedge, not a white section) with color directly above AND below it.
 * A clean run prints "No white streaks between colored sections."
 */
const { chromium } = require('playwright-core');
const { PNG } = require('pngjs');
const { baseUrl, listPages, chromePath, testSizes, contextOptions, freezeClock, SATURDAY } = require('./common');

const BASE = baseUrl();
const MAX_STREAK = 120;
const isWhite = (d, i) => d[i] >= 250 && d[i + 1] >= 250 && d[i + 2] >= 250;
const hex = (d, i) => '#' + [d[i], d[i + 1], d[i + 2]].map(v => v.toString(16).padStart(2, '0')).join('');

(async () => {
  const b = await chromium.launch({ executablePath: chromePath() });
  const problems = [];
  for (const size of testSizes()) {
    const ctx = await b.newContext({ ...contextOptions(size), deviceScaleFactor: 1 });
    await ctx.route('**/*', r => r.request().url().startsWith(BASE) ? r.continue() : r.abort());
    await ctx.addInitScript(freezeClock(SATURDAY));
    for (const pagePath of listPages()) {
      const p = await ctx.newPage();
      await p.goto(BASE + pagePath, { waitUntil: 'networkidle' }).catch(() => {});
      await p.addStyleTag({ content: '*,*::before,*::after{animation:none!important;transition:none!important}' });
      await p.evaluate(() => {
        for (const el of document.querySelectorAll('body *')) {
          if (getComputedStyle(el).position === 'fixed') el.style.setProperty('display', 'none', 'important');
        }
      });
      await p.waitForTimeout(200);
      const png = PNG.sync.read(await p.screenshot({ fullPage: true }));
      const { width, height, data } = png;
      const found = new Set();
      for (const x of [1, width - 2]) {
        let y = 0;
        while (y < height) {
          const i = (y * width + x) * 4;
          if (!isWhite(data, i)) { y++; continue; }
          const start = y;
          while (y < height && isWhite(data, (y * width + x) * 4)) y++;
          const len = y - start;
          if (start > 0 && y < height && len <= MAX_STREAK) {
            const above = hex(data, ((start - 1) * width + x) * 4);
            const below = hex(data, (y * width + x) * 4);
            // Which elements are there (by page position)
            const who = await p.evaluate(({ x, a, c }) => {
              const at = yy => { window.scrollTo(0, yy - 200); const e = document.elementFromPoint(x, yy - window.scrollY); return e ? `${e.tagName.toLowerCase()}.${String(e.className).trim().split(/\s+/)[0] || ''}` : '?'; };
              return `${at(a)} → ${at(c)}`;
            }, { x, a: start - 1, c: y });
            found.add(`${size.name} ${pagePath}: ${len}px white streak at y=${start} (${x < 5 ? 'left' : 'right'} edge) between ${above} and ${below}: ${who}`);
          }
        }
      }
      problems.push(...found);
      await p.close();
    }
    await ctx.close();
  }
  await b.close();
  console.log(problems.length ? problems.join('\n') : 'No white streaks between colored sections.');
})();
