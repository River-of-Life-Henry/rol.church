/**
 * Screenshot every built page at desktop (1300px) and mobile (390px) width.
 *
 *   node shoot.js <outdir> [baseUrl]        (default baseUrl http://localhost:4329)
 *   PAGES=pages.txt node shoot.js <outdir>  (only the paths listed, one per line)
 *
 * Without PAGES, the page list is every index.html under ../../dist.
 * Pages are made deterministic: the clock is frozen (Sat 2 PM Chicago, not a
 * service time), Math.random is fixed, animations/transitions are off, and any
 * request to another host (analytics, Church Center, video) is blocked.
 * Chrome: CHROME_PATH, else the newest Playwright Chromium in the user cache.
 */
const { chromium } = require('playwright-core');
const fs = require('fs');
const path = require('path');
const os = require('os');

const out = process.argv[2];
const base = (process.argv[3] || 'http://localhost:4329').replace(/\/$/, '');
if (!out) { console.error('usage: node shoot.js <outdir> [baseUrl]'); process.exit(1); }

function pageList() {
  if (process.env.PAGES) return fs.readFileSync(process.env.PAGES, 'utf8').trim().split('\n');
  const dist = path.resolve(__dirname, '../../dist');
  const found = [];
  (function walk(dir) {
    for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, f.name);
      if (f.isDirectory()) walk(p);
      else if (f.name === 'index.html') found.push('/' + path.relative(dist, path.dirname(p)).split(path.sep).join('/') + '/');
    }
  })(dist);
  return found.map(p => p.replace(/\/+/g, '/')).sort();
}

function chromePath() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  const cache = path.join(os.homedir(), 'Library/Caches/ms-playwright');
  const dirs = fs.existsSync(cache) ? fs.readdirSync(cache).filter(d => /^chromium-\d+$/.test(d)).sort() : [];
  if (!dirs.length) throw new Error('No Chrome found: set CHROME_PATH or install a Playwright Chromium');
  return path.join(cache, dirs.pop(), 'chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing');
}

const FIXED = Date.parse('2026-12-05T20:00:00Z');
const VIEWPORTS = [['desktop', { width: 1300, height: 900 }], ['mobile', { width: 390, height: 844 }]];

(async () => {
  const browser = await chromium.launch({ executablePath: chromePath() });
  fs.mkdirSync(out, { recursive: true });
  const pages = pageList();
  for (const [name, viewport] of VIEWPORTS) {
    const ctx = await browser.newContext({ viewport, deviceScaleFactor: 1 });
    await ctx.route('**/*', r => (r.request().url().startsWith(base) ? r.continue() : r.abort()));
    await ctx.addInitScript(`{ const F=${FIXED}; const D=Date; class FD extends D { constructor(...a){ super(...(a.length?a:[F])); } static now(){ return F; } } window.Date=FD; Math.random=()=>0.42; }`);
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
