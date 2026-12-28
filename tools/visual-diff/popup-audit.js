/**
 * Pop-up audit: every form pop-up (FormModal: each Planning Center form +
 * giving) and the prayer and "Watch live?" pop-ups, at every test size in
 * src/config/breakpoints.json. Church Center is answered with a stand-in page,
 * so this sends NO requests to Planning Center (their login gets blocked after
 * too many). Checks: opens, box on screen, close button >= 44px, photo loaded,
 * form area >= 250px tall; pop-ups fit without scrolling. Screenshots: out/popups/.
 *
 *   npm run build && npx astro preview &      (port 4321)
 *   node tools/visual-diff/popup-audit.js [http://localhost:4321]
 *   SIZES=iphone15,ipad1024 node tools/visual-diff/popup-audit.js   (some sizes only; run groups side by side)
 */
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright-core');
const { baseUrl, chromePath, BREAKPOINTS } = require('./common');
const ONLY = process.env.SIZES?.split(',');
const BP = BREAKPOINTS.test.filter(s => !ONLY || ONLY.includes(s.name));
const BASE = baseUrl();
const OUT = path.join(__dirname, 'out', 'popups') + '/';
fs.mkdirSync(OUT, { recursive: true });
const FORMS = [
  ['visit', '/next-steps/visit/', 'main a[href*="forms/1102408"]'],
  ['foundations', '/next-steps/foundations/', 'main a[href*="forms/1102413"]'],
  ['baptism', '/next-steps/baptism/', 'main a[href*="forms/1102414"]'],
  ['volunteer', '/next-steps/volunteer/', 'main a[href*="forms/1102447"]'],
  ['contact', '/about/contact/', 'main a[href*="forms/1102449"]'],
  ['prayer', '/about/', '.prayer-request-btn'],
  ['giving', '/give/', null],
];
(async () => {
  const b = await chromium.launch({ executablePath: chromePath() });
  const problems = [];
  for (const s of BP) {
    const ctx = await b.newContext({ viewport: { width: s.width, height: s.height }, isMobile: s.mobile, hasTouch: s.mobile });
    await ctx.route(/churchcenter\.com/, r => r.fulfill({ status: 200, contentType: 'text/html', body: '<body style="margin:0;background:#fafafa;font:16px sans-serif"><div style="padding:20px">FORM</div></body>' }));
    const p = await ctx.newPage();
    for (const [name, path, sel] of FORMS) {
      await p.goto(BASE + path); await p.waitForTimeout(400);
      if (sel) {
        const el = await p.$(sel);
        if (!el) { problems.push(`${s.name} ${name}: no link ${sel}`); continue; }
        await el.scrollIntoViewIfNeeded(); await el.click();
      }
      await p.waitForTimeout(700);
      const r = await p.evaluate(() => {
        const d = document.getElementById('form-modal'); if (!d.open) return { open: false };
        const box = d.getBoundingClientRect(), ph = d.querySelector('.form-modal-photo').getBoundingClientRect();
        const c = d.querySelector('.form-modal-close').getBoundingClientRect(), f = d.querySelector('iframe');
        const fr = d.querySelector('.form-modal-frame').getBoundingClientRect();
        const img = d.querySelector('.form-modal-photo img');
        return { open: true, box: [box.left, box.top, box.width, box.height].map(Math.round), vw: innerWidth, vh: innerHeight,
          photoH: Math.round(ph.height), close: [Math.round(c.width), Math.round(c.top), Math.round(c.right)], frameArea: [Math.round(fr.width), Math.round(fr.height)],
          scale: f.style.transform || 'none', img: img.complete && img.naturalWidth > 0, src: img.src.split('/').pop(), noPhoto: d.classList.contains('no-photo') };
      });
      if (!r.open) { problems.push(`${s.name} ${name}: did not open`); continue; }
      const [l, t, w, h] = r.box;
      if (l < 0 || t < 0 || l + w > r.vw + 1 || t + h > r.vh + 1) problems.push(`${s.name} ${name}: box off screen ${r.box} vw${r.vw} vh${r.vh}`);
      if (r.close[0] < 44) problems.push(`${s.name} ${name}: close ${r.close[0]}px`);
      if (!r.img && !r.noPhoto) problems.push(`${s.name} ${name}: photo not loaded ${r.src}`);
      if (r.frameArea[1] < 250) problems.push(`${s.name} ${name}: form area only ${r.frameArea[1]}px tall`);
      
      if (['foundations', 'giving'].includes(name)) await p.screenshot({ path: `${OUT}${s.name}-${name}.png` });
      await p.keyboard.press('Escape');
      // closing takes back the pop-up's history entry; let that finish before the next page
      await p.waitForTimeout(150);
    }
    // Prayer + live popups, forced open for the look
    // The prayer popup only ever shows on desktop (mouse exit intent)
    for (const id of s.mobile ? ['live-popup'] : ['prayer-popup', 'live-popup']) {
      await p.goto(BASE + '/about/'); await p.waitForTimeout(300);
      const r = await p.evaluate((id) => { const d = document.getElementById(id); d.showModal(); const b = d.getBoundingClientRect(); return [b.left, b.top, b.width, b.height, d.scrollHeight > d.clientHeight + 1, innerWidth, innerHeight].map(x => typeof x === 'number' ? Math.round(x) : x); }, id);
      if (r[0] < 0 || r[1] < 0 || r[0] + r[2] > r[5] + 1 || r[1] + r[3] > r[6] + 1 || r[4]) problems.push(`${s.name} ${id}: ${r}`);
      await p.screenshot({ path: `${OUT}${s.name}-${id}.png` });
    }
    await ctx.close();
  }
  console.log(problems.length ? 'PROBLEMS:\n' + problems.join('\n') : 'No problems: every pop-up works at every size.');
  process.exitCode = problems.length ? 1 : 0;
  await b.close();
})();
