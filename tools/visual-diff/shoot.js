/**
 * Screenshot every built page at desktop (1300px) and mobile (390px) width.
 *
 *   node shoot.js <outdir> [baseUrl]        (default baseUrl http://localhost:4329)
 *   PAGES=pages.txt node shoot.js <outdir>  (only the paths listed, one per line, or PAGES=/,/live/)
 *   ALL=1 node shoot.js <outdir>            (every breakpoint test size, src/config/breakpoints.json)
 *
 * Without PAGES, the page list is every index.html under ../../dist.
 * Pages are made deterministic: the clock is frozen (Sat 2 PM Chicago, not a
 * service time), Math.random is fixed, animations/transitions are off, and any
 * request to another host (analytics, Church Center, video) is blocked.
 * Chrome: CHROME_PATH, else the newest Playwright Chromium in the user cache.
 */
const { chromium } = require('playwright-core');
const fs = require('fs');
const { listPages, chromePath, testSizes, freezeClock, SATURDAY } = require('./common');

const out = process.argv[2];
const base = (process.argv[3] || 'http://localhost:4329').replace(/\/$/, '');
if (!out) { console.error('usage: node shoot.js <outdir> [baseUrl]'); process.exit(1); }

// Default: the two sizes used for before/after diffs. ALL=1: every test size
// in src/config/breakpoints.json (or SIZES=name,name).
const VIEWPORTS = process.env.ALL || process.env.SIZES
  ? testSizes().map(s => [s.name, { width: s.width, height: s.height }])
  : [['desktop', { width: 1300, height: 900 }], ['mobile', { width: 390, height: 844 }]];

(async () => {
  const browser = await chromium.launch({ executablePath: chromePath() });
  fs.mkdirSync(out, { recursive: true });
  const pages = listPages();
  for (const [name, viewport] of VIEWPORTS) {
    const ctx = await browser.newContext({ viewport, deviceScaleFactor: 1 });
    await ctx.route('**/*', r => (r.request().url().startsWith(base) ? r.continue() : r.abort()));
    await ctx.addInitScript(freezeClock(SATURDAY, { fixRandom: true }));
    for (const p of pages) {
      const page = await ctx.newPage();
      await page.goto(base + p, { waitUntil: 'networkidle' }).catch(() => {});
      await page.addStyleTag({ content: '*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}' });
      await page.evaluate(async () => {
        for (const img of document.images) img.loading = 'eager';
        window.scrollTo(0, document.body.scrollHeight);
        await new Promise(r => setTimeout(r, 400));
        window.scrollTo(0, 0);
      });
      await page.waitForTimeout(600);
      await page.screenshot({ path: `${out}/${name}${p.replace(/\//g, '_') || '_'}.png`, fullPage: true });
      await page.close();
    }
    await ctx.close();
  }
  await browser.close();
  console.log(`${pages.length} pages x ${VIEWPORTS.length} widths -> ${out}`);
})();
