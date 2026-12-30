/**
 * Church Center graphics renderer.
 *
 *   node design/church-center/render.cjs            (every graphic → out/*.jpg, plus the mockups)
 *   ONLY=tile-give.jpg,tile-events.jpg node design/church-center/render.cjs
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
 *   - framing: every photo is placed on its PEOPLE (faces.json from
 *     faces.swift, Apple Vision): all faces centered in the visible area
 *
 * Three kinds (all text sized for phones, where a 1920px image is shown ~390px
 * wide, i.e. at about 1/5):
 *   header  1920×1080 (16:9)  navy slanted panel (logo, script line, title, info lines) + photo
 *   banner  1920×720          photo + navy slanted panel: script line, title, pill button
 *   tile    1080×1080         photo + bottom slanted band: icon, title, script line
 *   cover   any (+ safe)      Facebook page/group cover, YouTube banner: text panel inside the
 *                             platform's safe area, people framed beside it
 *   choice  1920×480          option card (no photo): gold icon circle, title, script line, arrow
 *
 * Then mockup.html (the proposed Church Center home + Next Steps pages, built
 * from these images) is screenshotted to out/mockup-*.jpg at desktop and phone
 * widths, light and dark mode.
 *
 * STYLE (env) picks a look, for comparing options (2026-12-09, "clear background?"):
 *   (unset)  option 1: navy panels (the real graphics)        → out/*.jpg
 *   photo    option 2 (David's pick, 2026-12-09): a plain rectangular photo whose edges
 *            fade to transparent (no hard edge on light or dark pages), words on a
 *            navy card with the site's slant + rounded corners  → out/style-photo/*.png
 *   clear    option 3: no navy at all (transparent), white
 *            words with a dark outline                        → out/style-clear/*.png
 *   STYLE=photo ONLY=tile-give.jpg node design/church-center/render.cjs
 * Then shape.py --style photo|clear cuts them to the slant shape.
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
const STYLE = process.env.STYLE || ''; // '' | 'photo' | 'clear' (see the top of this file)
if (!['', 'photo', 'clear'].includes(STYLE)) throw new Error(`Unknown STYLE "${STYLE}" (photo | clear)`);
const PHOTO = STYLE === 'photo', CLEAR = STYLE === 'clear';
const { graphics, shape: SHAPE } = JSON.parse(fs.readFileSync(path.join(__dirname, 'graphics.json'), 'utf8'));

/**
 * Clear space inside the slant shape (David, 2026-12-09: "ensure we have padding after the
 * slant": the header logo sat tight and Find us' "Come see us" lost its C). shape.py cuts the
 * top edge from (0, S) up to (W, 0) and the bottom edge from (0, H) up to (W, H - S), S = slant × W.
 * Top-of-content y at a given x, and bottom-of-content y, with `pad` × W of clear space:
 */
const safeTop = (W, x) => SHAPE.slant * W * (1 - x / W) + SHAPE.pad * W;
const safeBottom = (W, H, x) => H - SHAPE.slant * W * (x / W) - SHAPE.pad * W;
/** How far below the graphic's middle the clear band's middle sits at x (the band rises to the right) */
const lift = (W, x) => SHAPE.slant * W * (0.5 - x / W);

/**
 * Runs in the page: every word (its glyph box, which is taller than the line for Dancing
 * Script), image, and .keep element (icon circles, pill buttons, arrows) must sit inside the
 * shape with SHAPE.pad clear space. Returns the ones that don't.
 */
function auditClearSpace({ W, H, slant, pad }) {
  const S = slant * W, P = pad * W, bad = [];
  const ok = (x, y) => x >= P && x <= W - P && y >= S * (1 - x / W) + P && y <= H - S * x / W - P;
  const boxes = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n; (n = walker.nextNode());) {
    if (!n.textContent.trim()) continue;
    const r = document.createRange(); r.selectNodeContents(n);
    for (const b of r.getClientRects()) boxes.push([n.textContent.trim(), b, false]);
  }
  for (const el of document.querySelectorAll('img, .keep')) {
    boxes.push([el.tagName === 'IMG' ? 'logo' : (el.textContent.trim() || el.className), el.getBoundingClientRect(), getComputedStyle(el).borderRadius === '50%']);
  }
  for (const [what, b, round] of boxes) {
    const pts = round
      ? Array.from({ length: 24 }, (_, i) => [b.x + b.width / 2 * (1 + Math.cos(i * Math.PI / 12)), b.y + b.height / 2 * (1 + Math.sin(i * Math.PI / 12))])
      : [[b.left, b.top], [b.right, b.top], [b.left, b.bottom], [b.right, b.bottom]];
    const miss = pts.filter(([x, y]) => !ok(x, y));
    if (miss.length) bad.push(`"${what.slice(0, 30)}" at (${Math.round(miss[0][0])}, ${Math.round(miss[0][1])})`);
  }
  return bad;
}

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

/** A graphic's photo file: "/hero/…" is under public/, anything else is relative to this folder. */
function photoFile(photo) {
  return photo.startsWith('/') ? path.join(PUBLIC, photo) : path.join(__dirname, photo);
}

/** The 3-year photo rule (same as scripts/check-photos.mjs): the date is in the name (_YYYYMMDD_). */
function checkPhoto(photo) {
  const file = photoFile(photo);
  if (!fs.existsSync(file)) throw new Error(`Photo not found: ${photo}`);
  const m = path.basename(photo).match(/_(\d{4})(\d{2})(\d{2})_/);
  if (!m) throw new Error(`Photo name has no _YYYYMMDD_ date (3-year rule): ${photo}`);
  const taken = new Date(`${m[1]}-${m[2]}-${m[3]}T12:00:00Z`);
  const limit = new Date(); limit.setFullYear(limit.getFullYear() - 3);
  if (taken < limit) throw new Error(`Photo older than 3 years: ${photo}`);
  return file;
}

/** Face boxes from faces.json (made by faces.swift), keyed by repo-relative path. */
const FACES = (() => {
  const f = path.join(__dirname, 'faces.json');
  const raw = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : {};
  const out = {};
  for (const [k, v] of Object.entries(raw)) out[path.resolve(ROOT, k)] = v;
  return out;
})();

/**
 * Frame a photo on its people. Returns a positioned <div> that fills `win`
 * (the visible window {x, y, w, h} in the graphic) with the photo scaled and
 * shifted so the box around ALL detected faces is centered at (cx, cy):
 *   - never smaller than "cover" (no empty edges)
 *   - zooms in (up to 2.6×) when the people are small, so the faces group
 *     fills about `fill` of the window width
 *   - clamped so the photo always covers the window
 *   - `zoom` (× cover, from graphics.json) overrides the automatic zoom
 * Without face data it falls back to a centered crop, 1/3 from the top.
 */
/** Where a graphic's faces should land: its `focus` [x, y] (graphic px), else the kind's default */
const aim = (g, x, y) => [g.focus?.[0] ?? x, g.focus?.[1] ?? y];

function framedPhoto(photo, win, cx, cy, fill = 0.6, zoom = null) {
  const file = checkPhoto(photo);
  const data = FACES[path.resolve(file)];
  if (!data) console.warn(`  ! no faces.json entry for ${photo}: run faces.swift (centered crop used)`);
  // Shared with the website's share cards: src/utils/faceFraming.mjs
  const f = frameOnFaces(data ?? { w: 1920, h: 1080, faces: [] }, { w: win.w, h: win.h }, { cx: cx - win.x, cy: cy - win.y }, { fill, zoom });
  return `<div style="position:absolute; left:${win.x}px; top:${win.y}px; width:${win.w}px; height:${win.h}px; background:url('file://${file}') ${f.left}px ${f.top}px / ${f.width}px ${f.height}px no-repeat"></div>`;
}

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

/** Shared page: fonts, brand tokens, and the slant shapes. */
function page(body, [w, h]) {
  return `<!DOCTYPE html><html><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Dancing+Script:wght@600;700&family=Montserrat:wght@500;600;700;800&display=block" rel="stylesheet">
<style>
${tokens()}
* { margin: 0; padding: 0; box-sizing: border-box; }
html, body { width: ${w}px; height: ${h}px; overflow: hidden; background: ${CLEAR || PHOTO ? 'transparent' : 'var(--color-navy)'}; }
body { font-family: var(--font-sans); color: white; position: relative; }
.photo { position: absolute; inset: 0; background-size: cover; }
.script { font-family: var(--font-script); color: var(--color-gold); font-weight: 700; line-height: 1; }
.title { font-weight: 800; line-height: 1.02; letter-spacing: -0.01em; }
/* Slanted panel with rounded corners (like .slant-box on the site): top and
   bottom edges rise left to right */
.panel { position: absolute; border-radius: 36px; clip-path: polygon(0 var(--s), 100% 0, 100% calc(100% - var(--s)), 0 100%); }
.stripe { position: absolute; background: var(--color-gold); border-radius: 12px; }
/* option 2: the photo's edges fade out over --f (feather) on all four sides */
.feather { position: absolute; inset: 0;
  --fade-x: linear-gradient(to right, transparent, #000 var(--f), #000 calc(100% - var(--f)), transparent);
  --fade-y: linear-gradient(to bottom, transparent, #000 var(--f), #000 calc(100% - var(--f)), transparent);
  -webkit-mask-image: var(--fade-x), var(--fade-y); -webkit-mask-composite: source-in;
  mask-image: var(--fade-x), var(--fade-y); mask-composite: intersect; }
/* option 2: the navy card the words sit on, shaped like the site's .slant-box (top and bottom
   edges rising left to right, the two corners the slant leaves square rounded) */
.card { position: absolute; background: var(--color-navy); border-radius: 40px; --s: 44px; padding: 64px 70px; clip-path: polygon(0 var(--s), 100% 0, 100% calc(100% - var(--s)), 0 100%); }
/* option 3: no panel, so every word gets a dark outline + shadow to read on light AND dark pages */
${CLEAR ? `.script, .title, .line { paint-order: stroke fill; -webkit-text-stroke: 0.09em #0d1f28; text-shadow: 0 0 0.12em rgba(0,0,0,.85), 0 0.05em 0.1em rgba(0,0,0,.7); }
.arrow svg { filter: drop-shadow(0 0 6px #0d1f28) drop-shadow(0 0 2px #0d1f28); }` : ''}
</style></head><body>${body}</body></html>`;
}


/**
 * A panel whose right edge is one straight slanted line, and the accent slash
 * drawn ON that line (the slash always lines up with the navy→photo edge).
 * Points are in graphic pixels: the edge runs from (topX, y0) to (botX, y1).
 * The slash is `w` wide, centered on the edge.
 */
function slantPanel({ left = 0, y0, y1, topX, botX, color = 'var(--color-navy)', topLeftY = y0, botLeftY = y1, W, H }) {
  if (CLEAR && color === 'var(--color-navy)') return ''; // option 3: no navy
  return `<div style="position:absolute; inset:0; width:${W}px; height:${H}px; background:${color}; clip-path:polygon(${left}px ${topLeftY}px, ${topX}px ${y0}px, ${botX}px ${y1}px, ${left}px ${botLeftY}px)"></div>`;
}
function edgeSlash({ y0, y1, topX, botX, w, color, W, H }) {
  const h = w / 2;
  return `<div style="position:absolute; inset:0; width:${W}px; height:${H}px; background:${color}; clip-path:polygon(${topX - h}px ${y0}px, ${topX + h}px ${y0}px, ${botX + h}px ${y1}px, ${botX - h}px ${y1}px)"></div>`;
}

/** Option 2: how far the photo's edges fade (px): headers and banners, home tiles */
const FEATHER = { wide: 90, tile: 56 };

/** An empty string in `lines` is a gap (e.g. between the times and the address) */
const GAP = '<div style="height:34px"></div>';

/** Option 2 (STYLE=photo): the photo fills the graphic (people in the top part); the words sit on a
 *  navy band along the bottom: logo + script + title on the left, the info lines on the right */
function headerPhoto(g) {
  return page(`
<div class="feather" style="--f:${FEATHER.wide}px">${framedPhoto(g.photo, { x: 0, y: 0, w: 1920, h: 1080 }, 960, 380, 0.34, g.zoom)}</div>
<div class="card" style="left:84px; right:84px; bottom:74px; padding:40px 64px 46px; display:flex; align-items:center; justify-content:space-between; gap:40px">
  <div style="display:flex; align-items:center; gap:36px">
    <img src="file://${PUBLIC}/favicon.png" style="width:130px; height:130px; border-radius:50%">
    <div>
      <div class="script" style="font-size:88px; white-space:nowrap">${esc(g.script)}</div>
      <div class="title" style="font-size:104px; white-space:nowrap">${esc(g.title)}</div>
    </div>
  </div>
  <div style="text-align:right">${(g.lines || []).filter(l => l !== '').map(l => `<div class="line" style="font-size:46px; font-weight:600; line-height:1.36; white-space:nowrap">${esc(l)}</div>`).join('')}</div>
</div>
`, g.size);
}

function header(g) {
  if (PHOTO) return headerPhoto(g);
  return page(`
${framedPhoto(g.photo, { x: 960, y: 0, w: 960, h: 1080 }, ...aim(g, 1470, 470), g.fill ?? 0.7, g.zoom)}
${slantPanel({ y0: 0, y1: 1080, topX: 1240, botX: 1066, W: 1920, H: 1080 })}
${edgeSlash({ y0: 0, y1: 1080, topX: 1240, botX: 1066, w: 30, color: 'var(--color-gold)', W: 1920, H: 1080 })}
<img src="file://${PUBLIC}/favicon.png" style="position:absolute; left:110px; top:${Math.ceil(safeTop(1920, 110)) + 6}px; width:150px; height:150px; border-radius:50%">
<div style="position:absolute; left:110px; top:${Math.ceil(safeTop(1920, 110)) + 186}px; width:1000px"><div class="fit">
  <div class="script" style="font-size:${g.scriptSize || 120}px; margin-bottom:18px; white-space:nowrap">${esc(g.script)}</div>
  <div class="title" style="font-size:${g.title.length > 12 ? 118 : 136}px; margin-bottom:40px; white-space:nowrap">${esc(g.title)}</div>
  ${(g.lines || []).map(l => l === '' ? GAP : `<div class="line" style="font-size:52px; font-weight:600; line-height:1.34; white-space:nowrap">${esc(l)}</div>`).join('')}
</div></div>
`, g.size);
}

/**
 * services: 1920×1080, the header look without the logo: script line, title, then each day in gold with
 * its services under it (g.services: [day, [[time, name], …]]). Made for the Events page
 * (David, 2026-12-19). No button: it isn't a link. Option 1 look only.
 */
function services(g) {
  // A narrower navy panel than header(): the photo starts right behind the slash, so a raised hand stays in
  const topX = 1120, botX = 946, x = botX + 15;
  return page(`
${framedPhoto(g.photo, { x, y: 0, w: 1920 - x, h: 1080 }, ...aim(g, 1490, 470), g.fill ?? 0.7, g.zoom)}
${slantPanel({ y0: 0, y1: 1080, topX, botX, W: 1920, H: 1080 })}
${edgeSlash({ y0: 0, y1: 1080, topX, botX, w: 30, color: 'var(--color-gold)', W: 1920, H: 1080 })}
<div style="position:absolute; left:110px; top:${Math.ceil(safeTop(1920, 110))}px; bottom:${Math.ceil(1080 - safeBottom(1920, 1080, 900))}px; display:flex; flex-direction:column; justify-content:center; width:1000px"><div class="fit">
  <div class="script" style="font-size:${g.scriptSize || 108}px; margin-bottom:14px; white-space:nowrap">${esc(g.script)}</div>
  <div class="title" style="font-size:${g.title.length > 13 ? 108 : 124}px; margin-bottom:38px; white-space:nowrap">${esc(g.title)}</div>
  ${g.services.map(([day, lines]) => `<div style="margin-bottom:30px; white-space:nowrap">
    <div class="line" style="font-size:68px; font-weight:800; line-height:1.2; color:var(--color-gold)">${esc(day)}</div>
    ${lines.map(([time, name]) => `<div class="line" style="font-size:56px; font-weight:600; line-height:1.34"><b style="display:inline-block; width:200px; font-weight:800">${esc(time)}</b>${esc(name)}</div>`).join('')}
  </div>`).join('')}
</div></div>
`, g.size);
}

// One button size on every banner (David, 2026-12-11: "font size the same in all yellow btns"). The
// button sits outside .fit, so it never shrinks with the words above it.
const BTN = { font: 56, icon: 58, gap: 20, padY: 18, padX: 48 };

function banner(g) {
  const accent = g.accent === 'gold' ? 'var(--color-gold)' : 'var(--color-teal)';
  const btnText = g.accent === 'gold' ? 'var(--color-navy)' : 'white';
  if (PHOTO) return page(`
<div class="feather" style="--f:${FEATHER.wide}px">${framedPhoto(g.photo, { x: 0, y: 0, w: 1920, h: 720 }, ...aim(g, 1450, 330), (g.fill ?? 0.75) / 2, g.zoom)}</div>
<div class="card" style="left:96px; top:50%; transform:translateY(-50%); padding:50px 64px">
  <div class="script" style="font-size:${g.scriptSize || 96}px; margin-bottom:12px; white-space:nowrap">${esc(g.script)}</div>
  <div class="title" style="font-size:${g.title.length > 18 ? 92 : 112}px; margin-bottom:${g.lines ? 14 : 36}px; white-space:nowrap">${esc(g.title)}</div>
  ${(g.lines || []).map((l, i, all) => l === '' ? GAP : `<div class="line" style="font-size:50px; font-weight:600; line-height:1.3; white-space:nowrap; margin-bottom:${i === all.length - 1 ? 34 : 0}px">${esc(l)}</div>`).join('')}
  ${g.button ? `<div style="display:inline-flex; align-items:center; gap:20px; padding:22px 46px; border-radius:999px; background:${accent}; color:${btnText}; font-size:56px; font-weight:700">
    ${icon(g.icon, 58, btnText)}${esc(g.button)}
  </div>` : ''}
</div>
`, g.size);
  return page(`
${framedPhoto(g.photo, { x: 1000, y: 0, w: 920, h: 720 }, ...aim(g, 1500, 330), g.fill ?? 0.75, g.zoom)}
${slantPanel({ y0: 0, y1: 720, topX: 1200, botX: 1056, W: 1920, H: 720 })}
${edgeSlash({ y0: 0, y1: 720, topX: 1200, botX: 1056, w: 26, color: accent, W: 1920, H: 720 })}
<div style="position:absolute; left:110px; top:${Math.ceil(safeTop(1920, 110))}px; bottom:${Math.ceil(720 - safeBottom(1920, 720, 1000))}px; display:flex; flex-direction:column; justify-content:center; width:1000px"><div class="fit" style="display:flex; flex-direction:column">
  <div class="script" style="font-size:${g.scriptSize || 110}px; margin-bottom:18px; white-space:nowrap">${esc(g.script)}</div>
  <div class="title" style="font-size:${g.title.length > 18 ? 104 : 128}px; margin-bottom:${g.lines ? 20 : 48}px">${esc(g.title)}</div>
  ${(g.lines || []).map((l, i, all) => l === '' ? GAP : `<div class="line" style="font-size:56px; font-weight:600; line-height:1.3; white-space:nowrap; margin-bottom:${i === all.length - 1 ? 44 : 0}px">${esc(l)}</div>`).join('')}
</div>
  ${g.button ? `<div class="keep btn" style="flex:none; align-self:flex-start; display:inline-flex; align-items:center; gap:${BTN.gap}px; padding:${BTN.padY}px ${BTN.padX}px; border-radius:999px; background:${accent}; color:${btnText}; font-size:${BTN.font}px; line-height:1.22; font-weight:700; white-space:nowrap">
    ${icon(g.icon, BTN.icon, btnText)}${esc(g.button)}
  </div>` : ''}
</div>
`, g.size);
}

// One title size for every square tile (David, 2026-12-09: "the white text for the 6 squares the
// same font size"): sized for the longest title ("Watch Live", "Next Steps").
const TILE_TITLE = 150;

function tile(g) {
  const circle = `<div class="keep" style="position:absolute; left:80px; top:${Math.ceil(safeTop(1080, 100)) + 10}px; width:170px; height:170px; border-radius:50%; background:var(--color-gold); display:flex; align-items:center; justify-content:center; box-shadow:0 10px 30px rgba(0,0,0,.3)">${icon(g.icon, 104, 'var(--color-navy)')}</div>`;
  // Option 2: the whole photo, words on a small navy band at the bottom
  if (PHOTO) return page(`
<div class="feather" style="--f:${FEATHER.tile}px">${framedPhoto(g.photo, { x: 0, y: 0, w: 1080, h: 1080 }, ...aim(g, 540, 420), g.fill ?? 0.62, g.zoom)}</div>
${circle}
<div class="card" style="left:60px; right:60px; bottom:60px; padding:44px 56px 50px">
  <div class="title" style="font-size:${g.title.length > 8 ? 120 : 136}px; white-space:nowrap">${esc(g.title)}</div>
  <div class="script" style="font-size:80px; margin-top:12px; white-space:nowrap">${esc(g.script)}</div>
</div>
`, g.size);
  return page(`
${framedPhoto(g.photo, { x: 0, y: 0, w: 1080, h: 1080 }, ...aim(g, 560, 300), g.fill ?? 0.62, g.zoom)}
${CLEAR ? '' : `<div style="position:absolute; inset:0; background:linear-gradient(180deg, rgba(26,58,74,.15) 0%, rgba(26,58,74,.05) 35%, rgba(26,58,74,.75) 62%, var(--color-navy) 100%)"></div>`}
${(() => {
  // The navy band's top edge is ONE line, from (0, 720) up to (1080, 650);
  // the gold line is drawn on that same line, so it always meets the band
  const [W, H, yL, yR, h] = [1080, 1080, 720, 650, 9];
  // Option 3 (clear): no navy band, only the gold line; the words sit on the photo
  return (CLEAR ? '' : `<div style="position:absolute; inset:0; background:var(--color-navy); clip-path:polygon(0 ${yL}px, ${W}px ${yR}px, ${W}px ${H}px, 0 ${H}px)"></div>`)
    + `<div style="position:absolute; inset:0; background:var(--color-gold); clip-path:polygon(0 ${yL - h}px, ${W}px ${yR - h}px, ${W}px ${yR + h}px, 0 ${yL + h}px)"></div>`;
})()}
${circle}
<div style="position:absolute; left:70px; right:60px; bottom:${Math.ceil(1080 - safeBottom(1080, 1080, 960))}px"><div class="fit">
  <div class="title" style="font-size:${TILE_TITLE}px">${esc(g.title)}</div>
  <div class="script" style="font-size:${g.script.length > 16 ? 78 : 96}px; margin-top:22px">${esc(g.script)}</div>
</div></div>
`, g.size);
}


/**
 * cover: a social header (Facebook page / group cover, YouTube banner) in the
 * Church Center header look (David, 2026-12-09: "match our church center styling"):
 * a solid navy panel on the left with the logo, gold script line, bold white
 * title and info lines; one straight slanted edge (same 9° lean as the Church
 * Center headers) with the gold slash on it; the people on the right.
 *
 * Every platform crops these differently, so each cover lists its `views`
 * (graphics.json): the part of the image a device shows (`crop` [x, y, w, h]),
 * how wide that shows in CSS px (`css`), and what the platform draws on top
 * (`overlays`: the profile picture circle [cx, cy, r]). The words go inside
 * `safe` (where every view overlaps), sized from the phone view so they read
 * on a phone (`phone`: the phone view's crop width, shown ~390 CSS px wide).
 * After rendering, auditCover checks every word, the logo and every face
 * against every view (inside it, clear of overlays, words at least
 * MIN_CSS px on that device) and fails the render otherwise.
 */
const MIN_CSS = 10; // smallest a word may show, in CSS px, on any device view
const LEAN = 0.161;  // the slant: x shift per px of height (174 / 1080, as on the Church Center headers)
const coverFaces = {}; // file → face boxes as placed in the graphic (for auditCover)

function cover(g) {
  const [W, H] = g.size, [sw, sh] = g.safe;
  const sx = (W - sw) / 2, sy = (H - sh) / 2;
  const u = (g.phone ?? sw) / 390; // image px per phone CSS px
  const split = g.split ?? 0.6;
  // The slanted edge: through (sx + sw*split, middle of the safe area), leaning LEAN
  const midX = sx + sw * split, cy = sy + sh / 2;
  const edgeAt = y => midX + (cy - y) * LEAN; // rises left→right like every slant on the site
  const topX = Math.round(edgeAt(0)), botX = Math.round(edgeAt(H));
  // Photo window: from the edge's leftmost point to the right side; people centered in the
  // part of the safe area right of the edge
  const winX = Math.floor(Math.min(topX, botX)) - 4;
  // Optional second slant on the right (`rightEdge`: its x at the safe area's middle): the photo
  // is framed between two slants, so it can sit where a narrow phone crop needs its people
  const edgeR = y => g.rightEdge + (cy - y) * LEAN;
  const rTop = g.rightEdge ? Math.round(edgeR(0)) : W, rBot = g.rightEdge ? Math.round(edgeR(H)) : W;
  const win = { x: winX, y: 0, w: Math.ceil(Math.max(rTop, rBot)) + 4 - winX, h: H };
  const [fx, fy] = aim(g, (edgeAt(cy) + Math.min(sx + sw, g.rightEdge ?? W)) / 2, cy);
  const file = checkPhoto(g.photo);
  const data = FACES[path.resolve(file)] ?? { w: 1920, h: 1080, faces: [] };
  // `place` { scale, left, top }: put the photo exactly there instead (canvas px). For a group photo too
  // tall to fill the cover and still keep everyone in the strip phones and desktops show
  const f = g.place
    ? { scale: g.place.scale, left: g.place.left - win.x, top: g.place.top - win.y, width: data.w * g.place.scale, height: data.h * g.place.scale }
    : frameOnFaces(data, { w: win.w, h: win.h }, { cx: fx - win.x, cy: fy - win.y }, { fill: g.fill ?? 0.5, zoom: g.zoom });
  // A placed photo doesn't reach the top and bottom: frame it as a slant box on a brand
  // gradient that fills the whole cover (what a TV shows). The gold slashes are cut to the same box.
  const tilt = 7, up = g.place?.extendTop ?? 0, bT = win.y + f.top + 6 - up, bB = win.y + f.top + f.height - 1;
  const boxL = botX - 40, boxR = (g.rightEdge ? rTop : W) + 40;
  const box = g.place ? `clip-path:polygon(${boxL}px ${bT + tilt}px, ${boxR}px ${bT}px, ${boxR}px ${bB - tilt}px, ${boxL}px ${bB}px)` : '';
  const between = g.place ? `; clip-path:polygon(${topX - win.x}px 0, ${rTop - win.x}px 0, ${rBot - win.x}px ${H}px, ${botX - win.x}px ${H}px)` : '';
  // `extendTop` px: mirror the photo's (blurred) background upward, for headroom the photo doesn't have
  const above = up ? `<div style="position:absolute; left:${win.x}px; top:0; width:${win.w}px; height:${H}px${between}"><div style="position:absolute; left:${f.left}px; top:${f.top - up}px; width:${f.width}px; height:${up + 1}px; background:url('file://${file}') 0 0 / ${f.width}px ${f.height}px no-repeat; transform:scaleY(-1)"></div></div>` : '';
  const boxed = html => (box ? `<div style="position:absolute; inset:0; width:${W}px; height:${H}px; ${box}">${html}</div>` : html);
  coverFaces[g.file] = (data.faces || []).map(([x, y, w, h]) => [win.x + f.left + x * f.scale, win.y + f.top + y * f.scale, w * f.scale, h * f.scale]);
  const slash = Math.round(6 * u);
  // Words: left of the edge with a gap, inside the safe area, above `textBottom` if set (overlays)
  const padX = Math.round(18 * u), gap = Math.round(22 * u);
  const top = sy + Math.round(14 * u), bottom = g.textBottom ?? sy + sh - Math.round(14 * u);
  const textW = Math.round(Math.min(edgeAt(top), edgeAt(bottom)) - gap - (sx + padX));
  return page(`
${box ? `<div style="position:absolute; inset:0; background:
  radial-gradient(ellipse 60% 75% at 100% 100%, color-mix(in srgb, var(--color-teal-light) 50%, transparent), transparent 70%),
  radial-gradient(ellipse 75% 95% at 78% 0%, color-mix(in srgb, var(--color-teal) 85%, transparent), transparent 72%),
  linear-gradient(115deg, var(--color-navy) 35%, var(--color-teal-dark) 100%)"></div>` : ''}
${boxed(`${above}<div style="position:absolute; left:${win.x}px; top:0; width:${win.w}px; height:${H}px; background:url('file://${file}') ${f.left}px ${f.top}px / ${f.width}px ${f.height}px no-repeat${between}"></div>`)}
${box ? '' : slantPanel({ y0: 0, y1: H, topX, botX, topLeftY: 0, botLeftY: H, W, H })}
${boxed(edgeSlash({ y0: 0, y1: H, topX, botX, w: slash, color: 'var(--color-gold)', W, H }))}
${g.rightEdge ? `<div style="position:absolute; inset:0; ${box ? 'display:none; ' : ''}background:var(--color-navy); clip-path:polygon(${rTop}px 0, ${W}px 0, ${W}px ${H}px, ${rBot}px ${H}px)"></div>
${boxed(edgeSlash({ y0: 0, y1: H, topX: rTop, botX: rBot, w: slash, color: 'var(--color-gold)', W, H }))}` : ''}
<div id="words" style="position:absolute; left:${sx + padX}px; top:${top}px; height:${bottom - top}px; width:${textW}px; display:flex; flex-direction:column; justify-content:center"><div class="fit">
  <div style="display:flex; align-items:center; gap:${Math.round(9 * u)}px; margin-bottom:${Math.round(2 * u)}px">
    <img src="file://${PUBLIC}/favicon.png" style="width:${Math.round(30 * u)}px; height:${Math.round(30 * u)}px; border-radius:50%">
    <div class="script" style="font-size:${Math.round(21 * u)}px; white-space:nowrap">${esc(g.script)}</div>
  </div>
  <div class="title" style="font-size:${Math.round(29 * u)}px; white-space:nowrap; margin-bottom:${Math.round(6 * u)}px">${esc(g.title)}</div>
  ${(g.lines || []).map(l => `<div class="line" style="font-size:${Math.round(12.5 * u)}px; font-weight:${/\.church/.test(l) ? 700 : 600}; color:${/\.church/.test(l) ? 'var(--color-gold)' : 'white'}; line-height:1.38; white-space:nowrap">${esc(l)}</div>`).join('')}
</div></div>
`, g.size);
}

/**
 * Runs in the page: every word and the logo must sit inside every view's crop (with `margin`
 * px to spare), clear of its overlays, left of the slanted edge, and read at MIN_CSS px or more
 * on that view. Faces (placed by cover()) must be inside every view and clear of the overlays.
 */
function auditCover({ views, faces, margin, minCss, edge, edgeR }) {
  const bad = [];
  const boxes = [];
  const walker = document.createTreeWalker(document.getElementById('words'), NodeFilter.SHOW_TEXT);
  for (let n; (n = walker.nextNode());) {
    if (!n.textContent.trim()) continue;
    const r = document.createRange(); r.selectNodeContents(n);
    const el = n.parentElement, z = parseFloat(el.closest('.fit').style.zoom || 1);
    const px = parseFloat(getComputedStyle(el).fontSize) * z;
    for (const b of r.getClientRects()) boxes.push({ what: n.textContent.trim().slice(0, 24), b, px });
  }
  for (const el of document.querySelectorAll('#words img')) boxes.push({ what: 'logo', b: el.getBoundingClientRect() });
  const hitsCircle = ([x, y, w, h], [cx, cy, r]) => {
    const nx = Math.max(x, Math.min(cx, x + w)), ny = Math.max(y, Math.min(cy, y + h));
    return (nx - cx) ** 2 + (ny - cy) ** 2 < (r + margin) ** 2;
  };
  for (const v of views) {
    const [vx, vy, vw, vh] = v.crop, k = v.css / vw;
    const inside = ([x, y, w, h], m) => x >= vx + m && y >= vy + m && x + w <= vx + vw - m && y + h <= vy + vh - m;
    for (const { what, b, px } of boxes) {
      const r = [b.left, b.top, b.width, b.height];
      if (!inside(r, margin)) bad.push(`${v.name}: "${what}" outside the view`);
      for (const o of v.overlays || []) if (hitsCircle(r, o)) bad.push(`${v.name}: "${what}" under the ${o[3] || 'overlay'}`);
      if (px && px * k < minCss) bad.push(`${v.name}: "${what}" shows ${(px * k).toFixed(1)}px (min ${minCss})`);
    }
    faces.forEach((r, i) => {
      if (!inside(r, 0)) bad.push(`${v.name}: face ${i + 1} cut off`);
      for (const o of v.overlays || []) if (hitsCircle(r, o)) bad.push(`${v.name}: face ${i + 1} under the ${o[3] || 'overlay'}`);
    });
  }
  for (const { what, b } of boxes) {
    const ex = Math.min(edge(b.top), edge(b.bottom));
    if (b.right > ex - margin) bad.push(`"${what}" runs into the slanted edge`);
  }
  faces.forEach((r, i) => {
    if (r[0] < Math.max(edge(r[1]), edge(r[1] + r[3]))) bad.push(`face ${i + 1} behind the navy panel`);
    if (edgeR && r[0] + r[2] > Math.min(edgeR(r[1]), edgeR(r[1] + r[3]))) bad.push(`face ${i + 1} behind the right navy edge`);
  });
  return [...new Set(bad)];
}

/**
 * choice: a tappable option card (1920×480), for lists of choices on a page
 * (calendar apps, "See all events"): gold icon circle, title, script line,
 * and a gold arrow on a slanted gold edge. No photo: it sits under a header
 * graphic that has the people.
 */
function choice(g) {
  const [W, H] = g.size;
  return page(`
${CLEAR ? '' : `<div style="position:absolute; inset:0; background:${g.chain ? 'linear-gradient(100deg, var(--color-navy) 0%, var(--color-teal-dark) 140%)' : 'var(--color-navy)'}"></div>
<div style="position:absolute; inset:0; width:${W}px; height:${H}px; background:var(--color-teal-dark); clip-path:polygon(${W - 250}px 0, ${W}px 0, ${W}px ${H}px, ${W - 330}px ${H}px)"></div>`}
${edgeSlash({ y0: 0, y1: H, topX: W - 250, botX: W - 330, w: 22, color: 'var(--color-gold)', W, H })}
<div class="arrow" style="position:absolute; right:70px; top:0; bottom:0; display:flex; align-items:center; transform:translateY(${lift(W, W - 135)}px)"><span class="keep" style="display:flex">${icon('arrowRight', 130, 'white')}</span></div>
${g.chain ? (() => {
  // Connected set (David, 2026-12-18): one gold line runs through the circles of stacked cards,
  // first → down, middle → through, last → up, so the three read as one path.
  const cx = 205, cy = H / 2 + lift(W, 205), w = 16;
  const top = g.chain === 'first' ? cy : -40, bottom = g.chain === 'last' ? cy : H + 40;
  return `<div style="position:absolute; left:${cx - w / 2}px; top:${top}px; width:${w}px; height:${bottom - top}px; background:var(--color-gold); border-radius:${w}px"></div>`;
})() : ''}
<div style="position:absolute; left:90px; top:0; bottom:0; display:flex; align-items:center; gap:64px; width:${W - 520}px">
  <div class="keep" style="flex:none; width:230px; height:230px; border-radius:50%; background:var(--color-gold);${g.chain ? ' box-shadow:0 0 0 14px var(--color-navy), 0 0 0 26px var(--color-gold);' : ''} display:flex; align-items:center; justify-content:center; transform:translateY(${lift(W, 205)}px)">${g.number ? `<span style="font-family:Montserrat, sans-serif; font-weight:800; font-size:150px; line-height:1; color:var(--color-navy)">${esc(String(g.number))}</span>` : icon(g.icon, 140, 'var(--color-navy)')}</div>
  <div class="fit" style="transform:translateY(${lift(W, 900)}px)">
    <div class="title" style="font-size:${g.title.length > 16 ? 104 : 120}px; white-space:nowrap">${esc(g.title)}</div>
    ${g.script ? `<div class="script" style="font-size:84px; margin-top:16px; white-space:nowrap">${esc(g.script)}</div>` : ''}
  </div>
</div>
`, g.size);
}

/**
 * group: the header image of a Planning Center group (1920×1080 JPG, uploaded in Groups → the
 * group → Settings → Image). NO PEOPLE (David, 2026-12-11: "I do not want faces in the group
 * headers"): brand artwork with the group's icon (or its own `mark` image), name and script line.
 * Planning Center makes two copies of it:
 *   medium     720×405, the whole 16:9 picture: group cards (272-366px wide) and group pages (320-434px)
 *   thumbnail  200×200, the CENTER SQUARE, shown as a 64px CIRCLE on the Groups page
 * so the icon, name and script line all sit inside the centered circle, the same size on every group.
 */
const GROUP = { title: 130, script: 84, band: 600, slant: 86, r: 540, margin: 26, badge: 380 };
const groupBand = x => GROUP.band + GROUP.slant * (0.5 - x / 1920);

function group(g) {
  const [W, H] = g.size, yL = groupBand(0), yR = groupBand(W), t = 11, B = GROUP.badge;
  const poly = (pts, color) => `<div style="position:absolute; inset:0; background:${color}; clip-path:polygon(${pts.map(([x, y]) => `${x}px ${y}px`).join(', ')})"></div>`;
  const badge = g.mark
    ? `<img src="file://${path.join(__dirname, g.mark)}" style="max-width:${B * 0.68}px; max-height:${B * 0.68}px">`
    : icon(g.icon, B * 0.6, 'var(--color-navy)');
  return page(`
<div style="position:absolute; inset:0; background:linear-gradient(115deg, var(--color-teal-dark), var(--color-teal) 55%, var(--color-teal-dark))"></div>
${poly([[0, 250], [W, -120], [W, 60], [0, 430]], 'rgba(255,255,255,.07)')}
${poly([[0, 520], [W, 150], [W, 235], [0, 605]], 'rgba(255,255,255,.05)')}
${poly([[0, yL], [W, yR], [W, H], [0, H]], 'var(--color-navy)')}
${poly([[0, yL - t], [W, yR - t], [W, yR + t], [0, yL + t]], 'var(--color-gold)')}
<div class="badge" style="position:absolute; left:${(W - B) / 2}px; top:${GROUP.band - B * 1.13}px; width:${B}px; height:${B}px; border-radius:50%; background:${g.mark ? 'white' : 'var(--color-gold)'}; border:14px solid var(--color-navy); box-shadow:0 14px 40px rgba(0,0,0,.28); display:flex; align-items:center; justify-content:center">${badge}</div>
<div id="words" style="position:absolute; left:0; right:0; top:${GROUP.band + 62}px; text-align:center">
  <div class="title" style="font-size:${g.titleSize || GROUP.title}px; white-space:nowrap">${esc(g.title)}</div>
  <div class="script" style="font-size:${GROUP.script}px; margin-top:20px; white-space:nowrap">${esc(g.script)}</div>
</div>
`, g.size);
}

/** In the page: the icon, name and script line must sit inside the centered circle. */
function auditGroup({ r, margin }) {
  const bad = [], out = (x, y) => Math.hypot(x - 960, y - 540) > r - margin;
  for (const el of document.querySelectorAll('#words > div')) {
    const range = document.createRange(); range.selectNodeContents(el);
    const b = range.getBoundingClientRect(), px = parseFloat(getComputedStyle(el).fontSize);
    const base = b.bottom - px * 0.24; // the baseline, not the empty space under it
    if (out(b.left, base) || out(b.right, base)) bad.push(`"${el.textContent}" outside the circle (${Math.round(b.width)}px wide)`);
  }
  const c = document.querySelector('.badge').getBoundingClientRect();
  if (Math.hypot(c.x + c.width / 2 - 960, c.y + c.height / 2 - 540) + c.width / 2 > r - margin) bad.push('icon outside the circle');
  return bad;
}

const KINDS = { header, banner, tile, cover, choice, group, services };

let frameOnFaces;

(async () => {
  ({ frameOnFaces } = await import('../../src/utils/faceFraming.mjs'));
  const dir = STYLE ? path.join(OUT, `style-${STYLE}`) : OUT;
  fs.mkdirSync(dir, { recursive: true });
  const browser = await chromium.launch({ executablePath: chromePath(), args: ['--allow-file-access-from-files'] });
  const only = process.env.ONLY && process.env.ONLY.split(','); // one or more files, comma-separated
  const failed = [];
  for (const g of graphics) {
    if (only && !only.includes(g.file)) continue;
    const [w, h] = g.size;
    const p = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    if (STYLE && (g.kind === 'cover' || g.kind === 'group' || g.kind === 'services')) continue; // these have one look
    const file = path.join(dir, g.file.replace(/\.jpg$/, '.html'));
    fs.writeFileSync(file, KINDS[g.kind](g));
    await p.goto('file://' + file, { waitUntil: 'networkidle' });
    await p.evaluate(() => document.fonts.ready);
    // Option 1 graphics are cut to the slant shape (shape.py): nothing may sit near its edges
    if (g.kind === 'group') {
      const bad = await p.evaluate(auditGroup, { r: GROUP.r, margin: GROUP.margin });
      if (bad.length) failed.push(`${g.file}: ${bad.join('; ')}`);
      else console.log(`  ${g.file}: icon, name and script inside the circle`);
    } else if (!PHOTO && g.kind !== 'cover') {
      // Too close? Shrink the words (.fit) a step at a time, down to 76%, until they clear it
      const audit = () => p.evaluate(auditClearSpace, { W: w, H: h, slant: SHAPE.slant, pad: SHAPE.pad });
      let bad = await audit(), z = 1;
      while (bad.length && z > 0.77 && await p.$('.fit')) {
        z = Math.round((z - 0.02) * 100) / 100;
        await p.evaluate(z => document.querySelectorAll('.fit').forEach(e => { e.style.zoom = z; }), z);
        bad = await audit();
      }
      if (z < 1 && !bad.length) console.log(`  ${g.file}: words at ${Math.round(z * 100)}% to clear the slant`);
      if (bad.length) failed.push(`${g.file}: ${bad.join(', ')}`);
    }
    if (g.kind === 'cover') {
      const [sw, sh] = g.safe, cy = (h - sh) / 2 + sh / 2, midX = (w - sw) / 2 + sw * (g.split ?? 0.6);
      const run = () => p.evaluate(`(${auditCover.toString()})(Object.assign(${JSON.stringify({ views: g.views, faces: coverFaces[g.file], margin: Math.round(g.margin ?? 12), minCss: MIN_CSS })}, { edge: y => ${midX} + (${cy} - y) * ${LEAN}, edgeR: ${g.rightEdge ? `y => ${g.rightEdge} + (${cy} - y) * ${LEAN}` : 'null'} }))`);
      let bad = await run(), z = 1;
      while (bad.length && z > 0.85) {
        z = Math.round((z - 0.02) * 100) / 100;
        await p.evaluate(z => document.querySelectorAll('.fit').forEach(e => { e.style.zoom = z; }), z);
        bad = await run();
      }
      if (z < 1 && !bad.length) console.log(`  ${g.file}: words at ${Math.round(z * 100)}% to fit every view`);
      if (bad.length) failed.push(`${g.file}: ${bad.join('; ')}`);
      else console.log(`  ${g.file}: words, logo and ${coverFaces[g.file].length} face(s) clear in ${g.views.map(v => v.name).join(', ')}`);
    }
    // Styles are PNG (option 3 needs the transparency)
    if (STYLE) await p.screenshot({ path: path.join(dir, g.file.replace(/\.jpg$/, '.png')), type: 'png', omitBackground: true });
    else await p.screenshot({ path: path.join(OUT, g.file), type: 'jpeg', quality: 90 });
    fs.unlinkSync(file);
    await p.close();
    console.log(`✓ ${g.file} (${w}×${h})`);
  }
  // Mockups of the proposed pages, built from the images above
  if (!only && !STYLE && fs.existsSync(path.join(__dirname, 'mockup.html'))) {
    for (const [name, width, query] of [['desktop-dark', 1280, ''], ['phone-dark', 390, ''], ['desktop-light', 1280, '?theme=light'], ['phone-light', 390, '?theme=light']]) {
      const p = await browser.newPage({ viewport: { width, height: 900 }, deviceScaleFactor: width < 500 ? 2 : 1 });
      await p.goto('file://' + path.join(__dirname, 'mockup.html') + query, { waitUntil: 'networkidle' });
      await p.evaluate(() => document.fonts.ready);
      await p.screenshot({ path: path.join(OUT, `mockup-${name}.jpg`), fullPage: true, type: 'jpeg', quality: 85 });
      await p.close();
      console.log(`✓ mockup-${name}.jpg`);
    }
  }
  await browser.close();
  if (failed.length) {
    console.error(`\n✗ Failed the clear-space / device-view checks (graphics.json "shape" and each cover's "views"):\n  ${failed.join('\n  ')}`);
    process.exit(1);
  }
  console.log(`✓ Clear space: every word, logo and button is inside the slant with room to spare`);
})();
