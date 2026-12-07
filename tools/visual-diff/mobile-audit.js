/**
 * Mobile usability audit: every page on every touch-device test size in
 * src/config/breakpoints.json (phones from 360 to 430, landscape phone, iPad
 * mini, iPad Air, iPad 1024).
 *
 *   node tools/visual-diff/mobile-audit.js [baseUrl]   (default http://localhost:4329)
 *
 * Reports (docs/mobile.md):
 *   - tap targets smaller than 44x44 (Apple HIG 44pt; Material 48dp), and
 *     small ones closer than 8px to another target ("CROWDED"); inline text
 *     links in sentences are exempt (WCAG 2.5.8); .tap-target links count as 44
 *   - horizontal overflow (page wider than the screen)
 *   - visible text under 12px
 * A clean run prints only "--- tiny text (<12px):" with nothing under it.
 */
const { chromium } = require('playwright-core');
const fs = require('fs');
const path = require('path');
const { baseUrl, listPages, chromePath, testSizes, contextOptions, freezeClock, SATURDAY } = require('./common');
const BASE = baseUrl();
const pages = listPages();
// Touch devices only (phones and tablets, from src/config/breakpoints.json)
const DEVICES = testSizes(s => s.mobile);
(async () => {
  const b = await chromium.launch({ executablePath: chromePath() });
  const results = [];
  for (const size of DEVICES) {
    const dev = size.name;
    const ctx = await b.newContext(contextOptions(size, { deviceScaleFactor: 2 }));
    await ctx.route('**/*', r => r.request().url().startsWith(BASE) ? r.continue() : r.abort());
    await ctx.addInitScript(freezeClock(SATURDAY));
    for (const pagePath of pages) {
      const p = await ctx.newPage();
      await p.goto(BASE + pagePath, { waitUntil: 'networkidle' }).catch(() => {});
      await p.waitForTimeout(300);
      const r = await p.evaluate(() => {
        const vw = document.documentElement.clientWidth;
        const out = { overflowX: document.documentElement.scrollWidth - vw, targets: [], tinyText: [] };
        const sel = 'a[href], button, summary, input, select, textarea, [role="button"]';
        const els = [...document.querySelectorAll(sel)].filter(el => {
          const s = getComputedStyle(el); const r = el.getBoundingClientRect();
          if (s.visibility === 'hidden' || s.display === 'none' || r.width === 0 || r.height === 0 || parseFloat(s.opacity) === 0) return false;
          if (el.closest('dialog:not([open]), [hidden], .dropdown, .cal-menu, .nav-menu:not(.active)')) return false;
          return true;
        });
        const boxes = els.map(el => ({ el, r: el.getBoundingClientRect() }));
        const label = el => (el.textContent || el.getAttribute('aria-label') || el.getAttribute('href') || el.tagName).trim().replace(/\s+/g, ' ').slice(0, 50);
        const path = el => { const parts = []; let e = el; for (let i = 0; e && i < 3; i++, e = e.parentElement) parts.unshift(e.tagName.toLowerCase() + (e.classList[0] ? '.' + e.classList[0] : '')); return parts.join('>'); };
        for (const { el, r } of boxes) {
          // inline text links inside paragraphs are exempt from size (WCAG 2.5.8 inline exception)
          const inline = getComputedStyle(el).display === 'inline' && el.closest('p, li') && el.parentElement.textContent.trim().length > el.textContent.trim().length + 10;
          let nearest = Infinity;
          for (const o of boxes) { if (o.el === el || o.el.contains(el) || el.contains(o.el)) continue;
            const dx = Math.max(0, Math.max(o.r.left - r.right, r.left - o.r.right)); const dy = Math.max(0, Math.max(o.r.top - r.bottom, r.top - o.r.bottom));
            nearest = Math.min(nearest, Math.hypot(dx, dy)); }
          const tt = el.classList.contains('tap-target'); out.targets.push({ label: label(el), where: path(el), w: Math.round(tt ? Math.max(r.width, 44) : r.width), h: Math.round(tt ? Math.max(r.height, 44) : r.height), gap: nearest === Infinity ? null : Math.round(nearest), inline, offscreen: r.right > vw + 1 || r.left < -1 });
        }
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        const seen = new Set();
        while (walker.nextNode()) { const t = walker.currentNode; if (!t.textContent.trim()) continue; const el = t.parentElement; if (seen.has(el)) continue; seen.add(el);
          const s = getComputedStyle(el); const r = el.getBoundingClientRect(); if (r.width === 0 || s.visibility === 'hidden' || parseFloat(s.opacity) === 0 || el.closest('dialog:not([open]),.sr-only,[hidden]')) continue;
          const fs = parseFloat(s.fontSize); if (fs < 12) out.tinyText.push({ text: t.textContent.trim().slice(0, 40), where: path(el), fs }); }
        const inputs = [...document.querySelectorAll('input, select, textarea')].filter(i => parseFloat(getComputedStyle(i).fontSize) < 16).length;
        out.zoomInputs = inputs;
        return out;
      });
      results.push({ dev, path: pagePath, ...r });
      await p.close();
    }
    await ctx.close();
  }
  await b.close();
  fs.writeFileSync(path.join(__dirname, 'shots-mobile-audit.json'), JSON.stringify(results, null, 1));
  // summary: unique small targets (h or w < 44) across devices
  const agg = new Map();
  for (const r of results) {
    if (r.overflowX > 0) console.log('OVERFLOW', r.dev, r.path, r.overflowX + 'px');
    for (const t of r.targets) {
      if (t.inline) continue;
      const small = t.h < 44 || t.w < 44;
      const crowded = t.gap !== null && t.gap < 8 && (t.h < 44 || t.w < 44);
      if (!small && !t.offscreen) continue;
      const k = t.where + ' | ' + t.label;
      const a = agg.get(k) || { min: [999, 999], pages: new Set(), crowded: false, off: false };
      a.min = [Math.min(a.min[0], t.w), Math.min(a.min[1], t.h)]; a.pages.add(r.path); a.crowded ||= crowded; a.off ||= t.offscreen;
      agg.set(k, a);
    }
  }
  const rows = [...agg.entries()].sort((x, y) => x[1].min[1] - y[1].min[1]);
  for (const [k, a] of rows) console.log(`${a.min[0]}x${a.min[1]}${a.crowded ? ' CROWDED' : ''}${a.off ? ' OFFSCREEN' : ''}  ${k}  (${a.pages.size} pages)`);
  const tiny = new Map(); for (const r of results) for (const t of r.tinyText) tiny.set(t.where + ' ' + t.fs, t.text);
  console.log('--- tiny text (<12px):'); for (const [k, v] of tiny) console.log(k, '|', v);
})();
