/**
 * Measures the live type scale on dev.rol.church (computed styles) for the brand guide.
 *   node brand/guide/build/measure.cjs  → brand/guide/build/measured.json
 */
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '../../..');
const { chromium } = require(require.resolve('playwright-core', { paths: [path.join(ROOT, 'tools/visual-diff')] }));
const { chromePath } = require(path.join(ROOT, 'tools/visual-diff/common'));
const BASE = process.env.BASE || 'https://dev.rol.church';
const PAGES = ['/', '/about/', '/events/', '/groups/', '/next-steps/visit/', '/give/', '/contact/'];
const SEL = {
  'Page hero title (h1)': '.page-hero h1',
  'Page hero kicker/subtitle': '.page-hero p',
  'Section title (h2)': 'main h2',
  'Card / sub title (h3)': 'main h3',
  'Body paragraph': 'main p',
  'Intro / lead': '.intro p',
  'Button .btn': '.btn:not(.btn-large):not(.btn-cta)',
  'Button .btn-large': '.btn-large',
  'Button .btn-cta': '.btn-cta',
  'Script accent (.script-font)': '.script-font',
  'Event name': '.event-name',
  'Event meta': '.event-meta',
  'Event day number': '.event-day-num',
  'Event day name': '.event-day-name',
  'Event month (featured)': '.event-month',
  'Featured flag': '.flag-featured',
  'Hello bar': '.hello-bar',
  'Header nav link': 'header nav a',
  'Footer text': 'footer p',
  'Footer heading': 'footer h3, footer h4',
  'Service bar label': '.service-info-bar *',
};
(async () => {
  const browser = await chromium.launch({ executablePath: chromePath() });
  const out = {};
  for (const width of [1440, 390]) {
    const p = await browser.newPage({ viewport: { width, height: 900 } });
    for (const url of PAGES) {
      await p.goto(BASE + url, { waitUntil: 'networkidle' }).catch(() => {});
      await p.evaluate(() => document.fonts.ready);
      const r = await p.evaluate(SEL => {
        const res = {};
        for (const [name, sel] of Object.entries(SEL)) {
          const el = [...document.querySelectorAll(sel)].find(e => e.offsetParent && e.textContent.trim());
          if (!el) continue;
          const s = getComputedStyle(el);
          res[name] = { sel, text: el.textContent.trim().slice(0, 40), fontFamily: s.fontFamily.split(',')[0], fontSize: s.fontSize, fontWeight: s.fontWeight, lineHeight: s.lineHeight, letterSpacing: s.letterSpacing, textTransform: s.textTransform, color: s.color, bg: s.backgroundColor, padding: s.padding, radius: s.borderRadius, marginBottom: s.marginBottom };
        }
        return res;
      }, SEL);
      for (const [k, v] of Object.entries(r)) { out[width] ??= {}; out[width][k] ??= { ...v, page: url }; }
    }
    await p.close();
  }
  fs.writeFileSync(path.join(__dirname, 'measured.json'), JSON.stringify(out, null, 1));
  await browser.close();
  console.log('ok');
})();
