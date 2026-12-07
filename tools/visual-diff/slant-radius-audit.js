/**
 * Slant radius audit: every slanted box/widget has rounded corners.
 *
 *   node tools/visual-diff/slant-radius-audit.js [baseUrl]   (default http://localhost:4329)
 *   PAGES=/ SIZES=desktop1440 node tools/visual-diff/slant-radius-audit.js
 *
 * A "slanted box" is any visible element (or its ::before) clipped to a
 * polygon that is NOT full width (full-width blocks are page sections, which
 * stay square). Its top-right and bottom-left corners (the ones the slant
 * leaves square) must have a border radius > 0, like the home hero cards.
 * The default comes from .slant-box (src/styles/slant.css, --box-radius).
 * A clean run prints "Every slanted box has rounded corners."
 */
const { chromium } = require('playwright-core');
const { baseUrl, listPages, chromePath, testSizes, contextOptions, freezeClock, SATURDAY } = require('./common');

const BASE = baseUrl();

(async () => {
  const b = await chromium.launch({ executablePath: chromePath() });
  const sizes = testSizes().filter(s => !process.env.SIZES ? ['desktop1440', 'iphone15'].includes(s.name) : true);
  const problems = new Map();
  for (const size of sizes) {
    const ctx = await b.newContext(contextOptions(size));
    const page = await ctx.newPage();
    await freezeClock(page, SATURDAY);
    for (const path of listPages()) {
      // Redirect pages (e.g. /subscribe/apple/ → webcal:) never finish loading: skip
      try { await page.goto(BASE + path, { waitUntil: 'load', timeout: 15000 }); } catch { continue; }
      const found = await page.evaluate(() => {
        const out = [];
        const vw = document.documentElement.clientWidth;
        const name = el => {
          const cls = [...el.classList].filter(c => !c.startsWith('astro-')).slice(0, 3).join('.');
          return `${el.tagName.toLowerCase()}${cls ? '.' + cls : ''}`;
        };
        for (const el of document.querySelectorAll('body *')) {
          for (const pseudo of [null, '::before']) {
            const cs = getComputedStyle(el, pseudo);
            if (!cs.clipPath.startsWith('polygon')) continue;
            if (pseudo && cs.content === 'none') continue;
            const r = el.getBoundingClientRect();
            if (r.width < 40 || r.height < 30 || r.width >= vw * 0.95) continue; // tiny, or a full-width section
            if (cs.visibility === 'hidden' || cs.display === 'none') continue;
            if (el.closest('header, .hello-bar, footer')) continue; // fixed chrome: own rules
            const tr = parseFloat(cs.borderTopRightRadius), bl = parseFloat(cs.borderBottomLeftRadius);
            if (!(tr > 0 && bl > 0)) out.push(name(el) + (pseudo || ''));
          }
        }
        return [...new Set(out)];
      });
      for (const f of found) {
        const key = f;
        if (!problems.has(key)) problems.set(key, new Set());
        problems.get(key).add(`${path} @${size.name}`);
      }
    }
    await ctx.close();
  }
  await b.close();
  if (!problems.size) { console.log('Every slanted box has rounded corners.'); return; }
  console.log(`${problems.size} slanted box type(s) with square corners:`);
  for (const [k, where] of problems) console.log(`  ${k}  (${[...where].slice(0, 4).join(', ')}${where.size > 4 ? ` +${where.size - 4}` : ''})`);
  process.exitCode = 1;
})();
