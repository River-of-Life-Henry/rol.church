/**
 * Church Center graphics renderer.
 *
 *   node design/church-center/render.cjs            (every graphic → out/*.jpg, plus the mockups)
 *   ONLY=tile-give.jpg node design/church-center/render.cjs
 *
 * Church Center (Planning Center Publishing) has no custom HTML, CSS or fonts,
 * so the website's brand reaches it only through images. This renders each
 * graphic in graphics.json from the SAME brand pieces as the website:
 *   - colors: src/styles/tokens.css (read at render time, never copied)
 *   - icons: src/utils/icons.ts (Material paths)
 *   - photos: public/hero/fb_<YYYYMMDD>_….jpg (real River of Life people; the
 *     render fails on a photo older than 3 years, the site-wide rule)
 *   - fonts: Montserrat + Dancing Script (Google Fonts, as on the site)
 *   - shapes: slanted panels with rounded corners, rising left to right
 *
 * Three kinds (all text sized for phones, where a 1920px image is shown ~390px
 * wide, i.e. at about 1/5):
 *   header  1920×1080 (16:9)  photo + navy slanted panel: script line, title, info lines, logo
 *   banner  1920×720          photo + navy slanted panel: script line, title, pill button
 *   tile    1080×1080         photo + bottom slanted band: icon, title, script line
 *
 * Then mockup.html (the proposed Church Center home + Next Steps pages, built
 * from these images) is screenshotted to out/mockup-*.jpg at desktop and phone
 * widths, light and dark mode.
 *
 * Needs playwright-core (tools/visual-diff/node_modules or NODE_PATH) and a
 * Chrome (CHROME_PATH or the newest Playwright Chromium).
 */
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright-core');
const { chromePath } = require('../../tools/visual-diff/common');

const ROOT = path.resolve(__dirname, '../..');
const OUT = path.join(__dirname, 'out');
const PUBLIC = path.join(ROOT, 'public');
const { graphics } = JSON.parse(fs.readFileSync(path.join(__dirname, 'graphics.json'), 'utf8'));

/** Brand tokens straight from the site's tokens.css (:root block). */
function tokens() {
  const css = fs.readFileSync(path.join(ROOT, 'src/styles/tokens.css'), 'utf8');
  const root = css.slice(css.indexOf(':root'), css.indexOf('}') + 1);
  return root;
}

/** Icon SVG paths from the site's icons.ts. */
function icon(name, size, color) {
  const src = fs.readFileSync(path.join(ROOT, 'src/utils/icons.ts'), 'utf8');
  const m = src.match(new RegExp(`\\b${name}: "((?:[^"\\\\]|\\\\.)*)"`));
  if (!m) throw new Error(`No icon "${name}" in src/utils/icons.ts`);
  const paths = JSON.parse(`"${m[1]}"`);
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="${color}" aria-hidden="true">${paths}</svg>`;
}

/** The 3-year photo rule (same as scripts/check-photos.mjs). */
function checkPhoto(photo) {
  const file = path.join(PUBLIC, photo);
  if (!fs.existsSync(file)) throw new Error(`Photo not found: ${photo}`);
  const m = photo.match(/fb_(\d{4})(\d{2})(\d{2})_/);
  if (m) {
    const taken = new Date(`${m[1]}-${m[2]}-${m[3]}T12:00:00Z`);
    const limit = new Date(); limit.setFullYear(limit.getFullYear() - 3);
    if (taken < limit) throw new Error(`Photo older than 3 years: ${photo}`);
  }
  return 'file://' + file;
}

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

/** Shared page: fonts, brand tokens, and the slant shapes. */
function page(body, [w, h]) {
  return `<!DOCTYPE html><html><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Dancing+Script:wght@600;700&family=Montserrat:wght@500;600;700;800&display=block" rel="stylesheet">
<style>
${tokens()}
* { margin: 0; padding: 0; box-sizing: border-box; }
html, body { width: ${w}px; height: ${h}px; overflow: hidden; background: var(--color-navy); }
body { font-family: var(--font-sans); color: white; position: relative; }
.photo { position: absolute; inset: 0; background-size: cover; }
.script { font-family: var(--font-script); color: var(--color-gold); font-weight: 700; line-height: 1; }
.title { font-weight: 800; line-height: 1.02; letter-spacing: -0.01em; }
/* Slanted panel with rounded corners (like .slant-box on the site): top and
   bottom edges rise left to right */
.panel { position: absolute; border-radius: 36px; clip-path: polygon(0 var(--s), 100% 0, 100% calc(100% - var(--s)), 0 100%); }
.stripe { position: absolute; background: var(--color-gold); border-radius: 12px; }
</style></head><body>${body}</body></html>`;
}

function header(g) {
  const [w, h] = g.size;
  return page(`
<div class="photo" style="background-image:url('${checkPhoto(g.photo)}'); background-position:${g.focus || 'center'}"></div>
<div style="position:absolute; inset:0; background:linear-gradient(90deg, rgba(26,58,74,.92) 0%, rgba(26,58,74,.75) 45%, rgba(26,58,74,.15) 75%, rgba(26,58,74,0) 100%)"></div>
<div style="position:absolute; left:0; right:0; bottom:0; height:200px; background:linear-gradient(0deg, rgba(26,58,74,.7), rgba(26,58,74,0))"></div>
<div class="panel" style="--s:40px; left:90px; top:110px; bottom:110px; width:1240px; padding:80px 90px; display:flex; flex-direction:column; justify-content:center; background:rgba(26,58,74,.55)">
  <div class="script" style="font-size:130px; margin-bottom:20px; white-space:nowrap">${esc(g.script)}</div>
  <div class="title" style="font-size:136px; margin-bottom:40px; white-space:nowrap">${esc(g.title)}</div>
  ${(g.lines || []).map(l => `<div style="font-size:60px; font-weight:600; line-height:1.3; white-space:nowrap">${esc(l)}</div>`).join('')}
</div>
<div class="stripe" style="left:180px; bottom:84px; width:360px; height:22px; transform:skewY(-2deg)"></div>
<img src="file://${PUBLIC}/favicon.png" style="position:absolute; right:90px; top:80px; width:200px; height:200px; border-radius:50%; box-shadow:0 10px 40px rgba(0,0,0,.35)">
`, g.size);
}

function banner(g) {
  const accent = g.accent === 'gold' ? 'var(--color-gold)' : 'var(--color-teal)';
  const btnText = g.accent === 'gold' ? 'var(--color-navy)' : 'white';
  return page(`
<div class="photo" style="left:640px; background-image:url('${checkPhoto(g.photo)}'); background-position:${g.focus || 'center'}"></div>
<div style="position:absolute; inset:0; background:linear-gradient(90deg, var(--color-navy) 0%, var(--color-navy) 42%, rgba(26,58,74,.4) 62%, rgba(26,58,74,0) 85%)"></div>
<div class="panel" style="--s:0px; left:0; top:0; bottom:0; width:1200px; border-radius:0; clip-path: polygon(0 0, 100% 0, 88% 100%, 0 100%); background:var(--color-navy)"></div>
<div style="position:absolute; left:110px; top:0; bottom:0; display:flex; flex-direction:column; justify-content:center; width:1000px">
  <div class="script" style="font-size:110px; margin-bottom:18px">${esc(g.script)}</div>
  <div class="title" style="font-size:${g.title.length > 18 ? 104 : 128}px; margin-bottom:48px">${esc(g.title)}</div>
  <div style="align-self:flex-start; display:inline-flex; align-items:center; gap:22px; padding:26px 52px; border-radius:999px; background:${accent}; color:${btnText}; font-size:62px; font-weight:700">
    ${icon(g.icon, 64, btnText)}${esc(g.button)}
  </div>
</div>
<div class="stripe" style="left:1060px; top:0; bottom:0; width:26px; border-radius:0; transform:skewX(-9deg); transform-origin:bottom; background:${accent}"></div>
`, g.size);
}

function tile(g) {
  return page(`
<div class="photo" style="background-image:url('${checkPhoto(g.photo)}'); background-position:${g.focus || 'center'}"></div>
<div style="position:absolute; inset:0; background:linear-gradient(180deg, rgba(26,58,74,.15) 0%, rgba(26,58,74,.05) 35%, rgba(26,58,74,.75) 62%, var(--color-navy) 100%)"></div>
<div class="panel" style="--s:70px; left:-40px; right:-40px; bottom:-40px; height:470px; border-radius:0; clip-path: polygon(0 70px, 100% 0, 100% 100%, 0 100%); background:var(--color-navy)"></div>
<div class="stripe" style="left:0; right:0; bottom:426px; height:18px; border-radius:0; transform:skewY(-3.7deg); transform-origin:left; background:var(--color-gold)"></div>
<div style="position:absolute; left:70px; top:66px; width:170px; height:170px; border-radius:50%; background:var(--color-gold); display:flex; align-items:center; justify-content:center; box-shadow:0 10px 30px rgba(0,0,0,.3)">${icon(g.icon, 104, 'var(--color-navy)')}</div>
<div style="position:absolute; left:70px; right:60px; bottom:70px">
  <div class="title" style="font-size:${g.title.length > 8 ? 150 : 170}px">${esc(g.title)}</div>
  <div class="script" style="font-size:96px; margin-top:22px">${esc(g.script)}</div>
</div>
`, g.size);
}

const KINDS = { header, banner, tile };

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ executablePath: chromePath(), args: ['--allow-file-access-from-files'] });
  const only = process.env.ONLY;
  for (const g of graphics) {
    if (only && g.file !== only) continue;
    const [w, h] = g.size;
    const p = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    const file = path.join(OUT, g.file.replace(/\.jpg$/, '.html'));
    fs.writeFileSync(file, KINDS[g.kind](g));
    await p.goto('file://' + file, { waitUntil: 'networkidle' });
    await p.evaluate(() => document.fonts.ready);
    await p.screenshot({ path: path.join(OUT, g.file), type: 'jpeg', quality: 90 });
    fs.unlinkSync(file);
    await p.close();
    console.log(`✓ ${g.file} (${w}×${h})`);
  }
  // Mockups of the proposed pages, built from the images above
  if (!only && fs.existsSync(path.join(__dirname, 'mockup.html'))) {
    for (const [name, width, dark] of [['desktop-light', 1280, false], ['phone-light', 390, false], ['phone-dark', 390, true]]) {
      const p = await browser.newPage({ viewport: { width, height: 900 }, deviceScaleFactor: width < 500 ? 2 : 1, colorScheme: dark ? 'dark' : 'light' });
      await p.goto('file://' + path.join(__dirname, 'mockup.html'), { waitUntil: 'networkidle' });
      await p.evaluate(() => document.fonts.ready);
      await p.screenshot({ path: path.join(OUT, `mockup-${name}.jpg`), fullPage: true, type: 'jpeg', quality: 85 });
      await p.close();
      console.log(`✓ mockup-${name}.jpg`);
    }
  }
  await browser.close();
})();
