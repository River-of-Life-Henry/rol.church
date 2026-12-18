/**
 * Screenshots real site components from dev.rol.church for the brand guide (assets/shots/*.png).
 * Red missing-content helpers (dev only) are hidden, as they are on the live site.
 *   node brand/guide/build/shoot.cjs
 */
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '../../..');
const { chromium } = require(require.resolve('playwright-core', { paths: [path.join(ROOT, 'tools/visual-diff')] }));
const { chromePath } = require(path.join(ROOT, 'tools/visual-diff/common'));
const BASE = process.env.BASE || 'https://dev.rol.church';
const OUT = path.join(__dirname, '../assets/shots');
fs.mkdirSync(OUT, { recursive: true });
const HIDE = `.missing-content, [class*="missing"], .live-popup, dialog, .prayer-request-container { display: none !important; } .dropdown { opacity: 0 !important; visibility: hidden !important; }`;
const ONLY = process.env.ONLY && process.env.ONLY.split(',');
const SHOTS = [
  // name, page, width, selector (first visible), full-viewport clip height
  ['home-desktop', '/', 1440, null, 900],
  ['home-phone', '/', 390, null, 844],
  ['about-hero', '/about/', 1440, '.page-hero', null],
  ['events-desktop', '/events/', 1440, null, 1100],
  ['event-featured', '/events/', 1280, '.event-card.featured', null],
  ['event-card', '/events/', 1280, '.event-card:not(.featured):not(.is-past)', null],
  ['group-card', '/groups/', 1280, '.group-card', null],
  ['groups-grid', '/groups/', 1440, null, 1200],
  ['hero-cards', '/', 1440, '.hero-cards', null],
  ['service-info', '/', 1440, '.service-info', null],
  ['footer', '/', 1440, 'footer', null],
  ['visit-invite', '/', 1440, '.visit-invite', null],
  ['header', '/about/', 1440, 'header', null],
  ['visit-phone', '/next-steps/visit/', 390, null, 844],
];
(async () => {
  const browser = await chromium.launch({ executablePath: chromePath() });
  for (const [name, url, width, sel, h] of SHOTS) {
    if (ONLY && !ONLY.includes(name)) continue;
    const p = await browser.newPage({ viewport: { width, height: h || 900 }, deviceScaleFactor: 2 });
    try {
      await p.goto(BASE + url, { waitUntil: 'networkidle' });
      await p.addStyleTag({ content: HIDE });
      await p.evaluate(() => document.fonts.ready);
      // load lazy images
      await p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 600) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 80)); } window.scrollTo(0, 0); });
      await p.waitForTimeout(800);
      const file = path.join(OUT, name + '.jpg');
      if (sel) {
        const el = p.locator(sel).first();
        await el.scrollIntoViewIfNeeded();
        await p.waitForTimeout(400);
        await el.screenshot({ path: file, type: 'jpeg', quality: 82 });
      } else {
        await p.evaluate(() => window.scrollTo(0, 0));
        await p.mouse.move(width - 5, (h || 900) - 5);
        await p.waitForTimeout(400);
        await p.screenshot({ path: file, type: 'jpeg', quality: 80, clip: { x: 0, y: 0, width, height: h } , fullPage: h > 900 });
      }
      console.log('✓', name);
    } catch (e) { console.log('✗', name, e.message.split('\n')[0]); }
    await p.close();
  }
  await browser.close();
})();
