/**
 * Re-measure Church Center form pages (run after editing a form in Planning
 * Center People → Forms, or adding one to config FORMS) and rewrite
 * src/config/churchCenterForms.json, which FormModal uses to crop and size the
 * form. One Church Center request per form, spaced out (be gentle: Planning
 * Center blocks the church's login after too many requests).
 *
 *   node tools/visual-diff/measure-forms.js            # every form
 *   node tools/visual-diff/measure-forms.js 1384870    # just these (fewer Church Center requests)
 */
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright-core');
const { ROOT, chromePath } = require('./common');
const FILE = path.join(ROOT, 'src/config/churchCenterForms.json');
const CONFIG = JSON.parse(fs.readFileSync(FILE, 'utf8'));
(async () => {
  const b = await chromium.launch({ executablePath: chromePath() });
  const p = await (await b.newContext({ viewport: { width: 1200, height: 900 } })).newPage();
  const out = {};
  const only = process.argv.slice(2);
  const urls = Object.keys(CONFIG.forms).filter(k => !CONFIG.forms[k].fill && (!only.length || only.includes(k))).map(id => [id, `https://rolhenry.churchcenter.com/people/forms/${id}`]);
  for (const [k, url] of urls) {
    await p.setContent(`<iframe id=f style="width:480px;height:900px;border:0" src="${url}"></iframe>`);
    await p.waitForTimeout(4500);
    const fr = p.frames().find(f => f.url().includes('churchcenter'));
    out[k] = await fr.evaluate(() => {
      const c = document.querySelector('.page-container'); const r = c?.getBoundingClientRect(); const s = c && getComputedStyle(c);
      return { sh: document.documentElement.scrollHeight, sw: document.documentElement.scrollWidth, card: c && [r.left, r.top, r.width, r.height].map(Math.round), border: s?.borderTopWidth, bg: s?.backgroundColor };
    });
    console.log(k, JSON.stringify(out[k]));
    if (out[k].card) CONFIG.forms[k].card = out[k].card[3];
    if (out[k].card && (out[k].card[2] !== CONFIG.cardWidth || out[k].card[1] !== CONFIG.cardTop)) console.log(`WARN ${k}: Church Center's card layout changed (${out[k].card}); update cardWidth/cardTop`);
    await p.waitForTimeout(2500);
  }
  await b.close();
  fs.writeFileSync(FILE, JSON.stringify(CONFIG, null, 2) + '\n');
  console.log('Wrote', path.relative(ROOT, FILE));
})();
