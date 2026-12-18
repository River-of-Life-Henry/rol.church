/**
 * EDDM postcard, VERSION 4 (2026-12-18): a new direction from Pastor Andrew Coffield (iMessage):
 *   "I'd like to move away from the winter idea." / "one side focus on introducing our family to
 *   the community" / "the back side focus on how we are community focused, or a growing church" /
 *   "Just using the raw branding".
 * So: no winter, no illustration. The website's own look: navy / teal / gold tokens, Montserrat with
 * one Dancing Script accent per side, slants rising left to right, some rounded corners, soft
 * shadows, real River of Life photos (oversized, bleeding off the edges; faces never cut or covered).
 *   FRONT = "Meet the Coffields" (the one family portrait, big) + a short hello + signatures.
 *   BACK  = community / a growing church (1-3 other recent church photos) + groups + the facts:
 *           logo, River of Life - Henry, address, service times, "Text or call" the church phone.
 *
 *   node eddm/2027-02-winter-blues/v4/render.cjs          (ONLY=1,3 for some)
 *
 * Output (same as v3):
 *   review/V4-Option-N-<name>.pdf   for Pastor (iMessage): page 1 front, page 2 back
 *   review/V4-All-5-Options.pdf
 *   out/v4-option-N-front.pdf / -back.pdf   print files 9.25 x 6.5 in (bleed), Excel EDDM spec
 *   out/contact-sheet.png            with trim / safe / USPS-corner guides
 * Versions 1-3 are kept untouched in ../v1, ../v2, ../v3.
 */
const fs = require('fs');
const path = require('path');
const { chromium } = require(require.resolve('playwright-core', { paths: [path.join(__dirname, '../../../tools/visual-diff')] }));
const { chromePath } = require('../../../tools/visual-diff/common');

const ROOT = path.resolve(__dirname, '../../..');
const OUT = path.join(__dirname, 'out');
const REVIEW = path.join(__dirname, 'review');
const V = 'v4', VN = 4;
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(REVIEW, { recursive: true });

// ---- brand + facts from the source of truth ----------------------------------------------
const tokens = fs.readFileSync(path.join(ROOT, 'src/styles/tokens.css'), 'utf8');
const tok = n => (tokens.match(new RegExp(`--color-${n}:\\s*(#[0-9a-fA-F]{6})`)) || [])[1];
const C = { teal: tok('teal'), tealDark: tok('teal-dark'), tealLight: tok('teal-light'), gold: tok('gold'), navy: tok('navy'), navyLight: tok('navy-light'), textLight: tok('text-light'), bgAlt: tok('bg-alt') };
for (const [k, v] of Object.entries(C)) if (!v) throw new Error(`token ${k} missing`);

const church = fs.readFileSync(path.join(ROOT, 'src/config/church.ts'), 'utf8');
const PHONE = church.match(/phone:\s*'([^']+)'/)[1];
// SERVICE_TIMES → [{ day: 'Sunday', services: [{ time, name }] }]
const TIMES = [...church.matchAll(/day:\s*'(\w+)',\s*services:\s*\[([\s\S]*?)\]\s*,\s*\n?\s*ends/g)].map(m => ({
  day: m[1] + 's',
  services: [...m[2].matchAll(/time:\s*'([^']+)',\s*name:\s*'([^']+)'/g)].map(s => ({ time: s[1], name: s[2].replace(/ Service$/, '') })),
}));
if (TIMES.length < 2) throw new Error('could not read SERVICE_TIMES from church.ts');
const locs = fs.readFileSync(path.join(ROOT, 'src/utils/locations.ts'), 'utf8');
const LOC = { label: locs.match(/label:\s*'([^']+)'/)[1], street: locs.match(/street:\s*'([^']+)'/)[1], city: locs.match(/city:\s*'([^']+)'/)[1], state: locs.match(/state:\s*'([^']+)'/)[1], zip: locs.match(/zip:\s*'([^']+)'/)[1] };
const COPY = JSON.parse(fs.readFileSync(path.join(__dirname, 'copy.json'), 'utf8'));
const S = COPY.shared;

const url = p => 'file://' + path.join(ROOT, p);
// Photos (all River of Life, Facebook page, < 3 years old, faces in src/data/photo_faces.json)
const P = {
  family: '/hero/fb_20261029_147553505345372_1398537739107818.jpg',                      // the Coffields, Oct 2026 (Pastor in the red shirt)
  picnic: '/hero/fb_20260525_147553505345372_1264905272471066_p1264904715804455.jpg',      // families on the lawn, church picnic May 2026
  basketballs: '/hero/fb_20260315_147553505345372_1208179184810342_p1208178558143738.jpg', // kids grinning in basketballs, Mar 2026
  meal: '/hero/fb_20251012_147553505345372_1090114143283514_p1090114119950183.jpg',        // serving food at the fall get-together, Oct 2025
  hayride: '/hero/fb_20241013_147553505345372_828078592820405_p828076752820589.jpg',       // moms and kids on the hayride, Oct 2024
  party: '/hero/fb_20250623_147553505345372_1003430335285229_p1003427705285492.jpg',       // kids' party, Jun 2025
  youngAdults: '/hero/fb_20261108_147553505345372_1409048868056705_p1409046671390258.jpg', // young adults at the River of Life sign, Nov 2026
  familyGroup: '/hero/fb_20251012_147553505345372_1090757146552547.jpg',                     // a big smiling church family group outdoors, Oct 2025
};
const ALL_FACES = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/photo_faces.json'), 'utf8'));
const IMG = { logo: url('public/logo.png'), mark: url('brand/church-center/logo-light.png') };

// ---- geometry (inches; 1in = 96 CSS px) ---------------------------------------------------
const W = 9.25, H = 6.5, BLEED = 0.125, SAFE = BLEED + 0.375; // text 3/8 in inside trim
const INDICIA = { w: 3.25, h: 1.375 };                       // USPS block corner on the back (from trim)
const IND_LEFT = BLEED + 9 - INDICIA.w;                      // 5.875in
const IND_BOTTOM = BLEED + INDICIA.h;                        // 1.5in

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const rich = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>').replace(/River of Life - Henry/g, '<span style="white-space:nowrap">River of Life - Henry</span>');

const css = `
@font-face { font-family: 'Montserrat'; src: url('${url('public/fonts/montserrat-latin.woff2')}') format('woff2'); font-weight: 100 900; }
@font-face { font-family: 'Dancing Script'; src: url('${url('public/fonts/dancing-script-latin.woff2')}') format('woff2'); font-weight: 400 700; }
@page { size: ${W}in ${H}in; margin: 0; }
* { box-sizing: border-box; margin: 0; padding: 0; }
body { font-family: 'Montserrat', sans-serif; color: ${C.navy}; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
.card { position: relative; width: ${W}in; height: ${H}in; overflow: hidden; background: #fff; }
.abs { position: absolute; }
.photo { position: absolute; background-size: cover; }
.script { font-family: 'Dancing Script', cursive; font-weight: 700; line-height: 1.1; }
h1 { font-weight: 800; line-height: 1.1; letter-spacing: -.01em; }
p { line-height: 1.5; }
.center { text-align: center; }
.indicia { position: absolute; top: 0; right: 0; width: ${INDICIA.w + BLEED}in; height: ${INDICIA.h + BLEED}in; z-index: 50; } /* no white box: the printer prints the postage block over our background (David) */
.guide .indicia { outline: 1px dashed #c33; outline-offset: -1px; }
.guide .indicia::after { content: 'USPS postage block + POSTAL CUSTOMER (printer adds; keep clear)'; position: absolute; inset: auto .1in .08in .1in; font: 600 6.5pt Montserrat; color: #c33; }
.guide::before { content: ''; position: absolute; inset: ${BLEED}in; outline: 1px solid rgba(200,40,40,.7); z-index: 99; }
.guide::after { content: ''; position: absolute; inset: ${SAFE}in; outline: 1px dashed rgba(40,120,200,.7); z-index: 99; }
.eyebrow { font-size: 10pt; font-weight: 700; letter-spacing: .14em; text-transform: uppercase; }
`;

// ---- shapes: slants rising left to right, some rounded corners ------------------------------
/** clip-path: path() for a polygon (points in inches, relative to its box) with rounded corners.
 *  r = one radius or one per point (0 = sharp). */
function shape(pts, r = 0) {
  const px = v => (v * 96).toFixed(1), rs = Array.isArray(r) ? r : pts.map(() => r);
  let d = '';
  pts.forEach((p, i) => {
    const a = pts[(i - 1 + pts.length) % pts.length], b = pts[(i + 1) % pts.length], ri = rs[i];
    if (!ri) { d += `${d ? 'L' : 'M'}${px(p[0])},${px(p[1])} `; return; }
    const toward = (q, len) => { const dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy), k = Math.min(len, L / 2) / L; return [p[0] + dx * k, p[1] + dy * k]; };
    const p1 = toward(a, ri), p2 = toward(b, ri);
    d += `${d ? 'L' : 'M'}${px(p1[0])},${px(p1[1])} Q${px(p[0])},${px(p[1])} ${px(p2[0])},${px(p2[1])} `;
  });
  return `path('${d}Z')`;
}

// ---- oversized photos with face protection ------------------------------------------------
let FACE_RECTS = [], PHOTO_BOXES = [];
/** A photo box (inches) cropped like CSS cover at `pos` %. `safe` = [l, t, r, b] inches the faces
 *  must stay inside the box edges (slanted / faded edges); fails the render if a face would be cut.
 *  `clip` = clip-path value; `shadow` adds a soft drop shadow (wrapper, since clip-path cuts box-shadow). */
function bigPhoto({ src, left, top, w, h, clip = '', pos = [50, 40], z = 1, safe = [0.08, 0.08, 0.08, 0.08], fade = '', shadow = false }) {
  const F = ALL_FACES[src];
  if (!F) throw new Error(`no face data for ${src}`);
  const fb = { x0: Math.min(...F.faces.map(f => f[0])), y0: Math.min(...F.faces.map(f => f[1])), x1: Math.max(...F.faces.map(f => f[0] + f[2])), y1: Math.max(...F.faces.map(f => f[1] + f[3])) };
  const sc = Math.max(w / F.w, h / F.h), dw = F.w * sc, dh = F.h * sc;
  const ox = (w - dw) * pos[0] / 100, oy = (h - dh) * pos[1] / 100;
  const f = [ox + fb.x0 * sc, oy + fb.y0 * sc, ox + fb.x1 * sc, oy + fb.y1 * sc]; // relative to the box
  const bad = [f[0] < safe[0] && 'left', f[1] < safe[1] && 'top', f[2] > w - safe[2] && 'right', f[3] > h - safe[3] && 'bottom'].filter(Boolean);
  if (bad.length) throw new Error(`${path.basename(src)}: faces too close to the ${bad.join('/')} edge (faces ${f.map(v => v.toFixed(2))} in box ${w}x${h}, pos ${pos})`);
  // each face, absolute card inches (for the text-over-face check)
  for (const [x, y, fw, fh] of F.faces) FACE_RECTS.push([left + ox + x * sc, top + oy + y * sc, left + ox + (x + fw) * sc, top + oy + (y + fh) * sc]);
  PHOTO_BOXES.push([left, top, left + w, top + h, path.basename(src)]);
  const fadeDir = { left: 'to right', right: 'to left', bottom: 'to top', top: 'to bottom' }[fade];
  const mask = fadeDir ? `-webkit-mask-image:linear-gradient(${fadeDir}, transparent 0, #000 1in);mask-image:linear-gradient(${fadeDir}, transparent 0, #000 1in);` : '';
  const img = `<div class="photo" style="background-image:url('${url('public' + src)}');left:${shadow ? 0 : left}in;top:${shadow ? 0 : top}in;width:${w}in;height:${h}in;background-position:${pos[0]}% ${pos[1]}%;z-index:${z};${clip ? `clip-path:${clip};` : ''}${mask}"></div>`;
  if (!shadow) return img;
  return `<div class="abs" style="left:${left}in;top:${top}in;width:${w}in;height:${h}in;z-index:${z};filter:drop-shadow(0 .06in .14in rgba(10,30,40,.35))">${img}</div>`;
}
/** A filled shape (inches, absolute), e.g. a gold stripe or a slanted band. */
const fill = (left, top, w, h, bg, clip, z = 1, extra = '') => `<div class="abs" style="left:${left}in;top:${top}in;width:${w}in;height:${h}in;background:${bg};clip-path:${clip};z-index:${z};${extra}"></div>`;

// ---- shared blocks -----------------------------------------------------------------------
/** Signatures (David): "Andrew" (Bradley Hand bold) + "Chelsea" (Savoye LET), side by side, flush left, printed name under. */
const sign = (color = C.navy, nameColor = color) => `<div style="text-align:left">
    <div style="display:flex;align-items:baseline;gap:.4in;color:${color};line-height:1">
      <span style="font-family:'Bradley Hand';font-weight:700;font-size:23pt;transform:rotate(-3deg);display:inline-block">Andrew</span>
      <span style="font-family:'Savoye LET';font-size:34pt;transform:rotate(-3deg);display:inline-block">Chelsea</span>
    </div>
    <div style="font-size:11.5pt;font-weight:600;color:${nameColor};margin-top:.14in;white-space:nowrap">Pastor Andrew &amp; Chelsea Coffield</div>
  </div>`;
/** "Text or call" + the church phone, with who answers. */
const phoneBlock = ({ size = 22, color = C.navy, label = C.teal, sub = color, align = 'left', subs = true } = {}) => `<div style="text-align:${align}">
    <div class="eyebrow" style="color:${label}">${esc(S.textCall)}</div>
    <div style="font-weight:800;font-size:${size}pt;line-height:1.15;white-space:nowrap;color:${color}">${esc(PHONE)}</div>
    ${subs ? `<div style="font-size:10pt;font-weight:500;line-height:1.45;margin-top:.04in;color:${sub}">${esc(S.real)}<br>${esc(S.voicemail)}</div>` : ''}
  </div>`;
/** Logo mark + River of Life - Henry + street address. */
const placeBlock = ({ color = C.navy, sub = color, mark = 0.62 } = {}) => `<div style="display:flex;align-items:center;gap:.14in">
    <img src="${IMG.mark}" style="height:${mark}in;width:${mark}in;display:block;flex:none">
    <div style="line-height:1.4;color:${color}">
      <div style="font-size:12pt;font-weight:800">${esc(LOC.label)}</div>
      <div style="font-size:11pt;font-weight:500;color:${sub}">${esc(LOC.street)}<br>${esc(LOC.city)}, ${LOC.state} ${LOC.zip}</div>
    </div>
  </div>`;
/** Service times from config: "Sundays" / "10 AM Christian Education" ... */
const timesBlock = ({ color = C.navy, day = C.teal, size = 11, align = 'left' } = {}) => `<div style="font-size:${size}pt;line-height:1.45;color:${color};text-align:${align}">
    ${TIMES.map(d => `<div style="margin-bottom:.04in"><b style="color:${day}">${d.day}</b><br>${d.services.map(s => `${s.time} ${esc(s.name)}`).join('<br>')}</div>`).join('')}
  </div>`;
/** A full-width bottom band with a top edge rising left to right: place | times | phone. */
function visitBand({ top = 4.75, slant = 0.35, bg = C.navy, theme = 'dark' } = {}) {
  const dark = theme === 'dark';
  const txt = dark ? '#fff' : C.navy, accent = dark ? C.gold : C.teal, day = dark ? C.tealLight : C.teal;
  return `${fill(0, top - slant, W, H - top + slant, bg, `polygon(0 ${slant}in, 100% 0, 100% 100%, 0 100%)`, 8)}
  <div class="abs" style="left:${SAFE}in;right:${SAFE}in;top:${top + 0.12}in;bottom:${SAFE - 0.05}in;z-index:9;display:flex;align-items:center;justify-content:space-between;gap:.25in">
    ${placeBlock({ color: txt, sub: dark ? 'rgba(255,255,255,.88)' : C.textLight })}
    ${timesBlock({ color: txt, day, size: 10.5 })}
    ${phoneBlock({ size: 21, color: txt, label: accent, sub: dark ? 'rgba(255,255,255,.88)' : C.textLight })}
  </div>`;
}
/** The groups, as a short list: name bold + detail. */
const groupList = ({ color = C.navy, name = C.teal, size = 12, gap = 0.07, dot = C.gold } = {}) => `<div style="font-size:${size}pt;line-height:1.35;color:${color}">
    ${S.groups.map(([g, d]) => `<div style="display:flex;align-items:baseline;gap:.1in;margin-bottom:${gap}in"><span style="flex:none;width:.11in;height:.11in;border-radius:2px;background:${dot};transform:skewY(-12deg);display:inline-block"></span><span><b style="color:${name}">${esc(g)}</b>&nbsp; ${esc(d)}</span></div>`).join('')}
  </div>`;
/** Group names as chips (slanted pills, rising left to right). */
const groupChips = ({ bg = C.teal, color = '#fff', size = 12 } = {}) => `<div style="display:flex;flex-wrap:wrap;gap:.1in .1in">
    ${S.groups.map(([g]) => `<span style="background:${bg};color:${color};font-weight:700;font-size:${size}pt;padding:.07in .17in;border-radius:.09in;clip-path:polygon(0 .04in,100% 0,100% calc(100% - .04in),0 100%)">${esc(g)}</span>`).join('')}
  </div>`;

// ---- the five version-4 cards -------------------------------------------------------------
const O = COPY.options;
const OPTIONS = {
  // 1. Hi Henry: navy panel left, the family full height off the right edge with a gold sliver on its slanted edge.
  //    Back: picnic photo off the top-left corner, "A growing church family", group chips, navy visit band.
  1: o => ({
    get front() { return `
      <div class="abs" style="inset:0;background:linear-gradient(160deg, ${C.navyLight} 0%, ${C.navy} 60%)"></div>
      ${fill(3.55, 0, 5.7, H, C.gold, 'polygon(.75in 0,100% 0,100% 100%,0 100%)', 1)}
      ${bigPhoto({ src: P.family, left: 3.75, top: 0, w: 5.5, h: H, pos: [52, 50], clip: 'polygon(.75in 0,100% 0,100% 100%,0 100%)', safe: [0.85, 0, 0.15, 0], z: 2 })}
      <div class="abs center" style="left:${SAFE}in;top:${SAFE}in;bottom:${SAFE}in;width:3.2in;color:#fff;z-index:6;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:.26in">
        <div class="script" style="font-size:32pt;color:${C.gold}">${esc(o.kicker)}</div>
        <h1 style="font-size:34pt">${rich(o.headline)}</h1>
        <p style="font-size:13pt;font-weight:500">${rich(o.body)}</p>
        <div style="align-self:flex-start;margin-left:.1in">${sign('#fff', 'rgba(255,255,255,.9)')}</div>
      </div>`; },
    get back() { return `
      <div class="abs" style="inset:0;background:linear-gradient(180deg, #fff 0%, ${C.bgAlt} 100%)"></div>
      ${bigPhoto({ src: P.picnic, left: 0, top: 0, w: 5.6, h: 3.45, pos: [40, 45], clip: shape([[0, 0], [5.6, 0], [5.05, 3.1], [0, 3.45]], [0, 0, 0.18, 0]), safe: [0.1, 0, 0.45, 0.45], shadow: true })}
      <div class="abs center" style="left:5.75in;right:${SAFE}in;top:${IND_BOTTOM + 0.15}in;bottom:2.0in;z-index:6;display:flex;flex-direction:column;justify-content:center;gap:.16in">
        <div class="script" style="font-size:22pt;color:${C.teal}">${esc(o.backKicker)}</div>
        <h1 style="font-size:24pt">${rich(o.backHead)}</h1>
        <p style="font-size:12pt;font-weight:500">${rich(o.backBody)}</p>
      </div>
      <div class="abs" style="left:${SAFE}in;width:5.3in;top:3.62in;z-index:6">
        <div class="eyebrow" style="color:${C.teal};margin-bottom:.1in">${esc(o.backList)}</div>
        ${groupChips()}
      </div>
      ${visitBand({ top: 4.85 })}`; },
  }),

  // 2. Meet Your Neighbors: the family oversized off the top-left, words in a white column on the right,
  //    a teal band along the bottom holding the signatures. Back: kids photo right, group list left, teal band.
  2: o => ({
    get front() { return `
      <div class="abs" style="inset:0;background:#fff"></div>
      ${bigPhoto({ src: P.family, left: 0, top: 0, w: 5.95, h: 5.8, pos: [62, 30], clip: shape([[0, 0], [5.95, 0], [5.35, 5.8], [0, 5.8]], 0), safe: [0.1, 0, 0.65, 0.15] })}
      ${fill(0, 5.08, W, H - 5.08, `linear-gradient(90deg, ${C.tealDark}, ${C.teal})`, 'polygon(0 .5in,100% 0,100% 100%,0 100%)', 3)}
      <div class="abs center" style="left:6.05in;right:${SAFE}in;top:${SAFE}in;bottom:2.0in;z-index:6;display:flex;flex-direction:column;justify-content:center;gap:.22in">
        <div class="script" style="font-size:26pt;color:${C.teal}">${esc(o.kicker)}</div>
        <h1 style="font-size:30pt;margin-top:-.08in">${rich(o.headline)}</h1>
        <p style="font-size:12pt;font-weight:500">${rich(o.body)}</p>
      </div>
      <div class="abs" style="left:5.35in;right:${SAFE}in;bottom:${SAFE - 0.05}in;z-index:6;display:flex;justify-content:center">${sign('#fff', '#fff')}</div>`; },
    get back() { return `
      <div class="abs" style="inset:0;background:#fff"></div>
      ${bigPhoto({ src: P.basketballs, left: 4.6, top: IND_BOTTOM + 0.12, w: 4.65, h: 3.3, pos: [25, 40], clip: shape([[0.55, 0.2], [4.65, 0], [4.65, 3.3], [0, 3.3]], [0.18, 0, 0, 0]), safe: [0.6, 0.2, 0.15, 0.1] })}
      <div class="abs" style="left:${SAFE}in;width:4.25in;top:${SAFE}in;bottom:2.05in;z-index:6;display:flex;flex-direction:column;justify-content:space-between">
        <div>
          <div class="script" style="font-size:24pt;color:${C.teal}">${esc(o.backKicker)}</div>
          <h1 style="font-size:26pt;margin-top:.08in">${rich(o.backHead)}</h1>
        </div>
        <p style="font-size:12pt;font-weight:500;width:3.9in">${rich(o.backBody)}</p>
        ${groupList({ size: 12 })}
      </div>
      ${visitBand({ top: 4.85, bg: `linear-gradient(90deg, ${C.tealDark}, ${C.teal})` })}`; },
  }),

  // 3. A Family Serving Our Town: teal card, headline across the top, the family oversized off the
  //    bottom-right corner, hello + signatures on the left. Back: three photos in one slanted strip.
  3: o => ({
    get front() { return `
      <div class="abs" style="inset:0;background:linear-gradient(150deg, ${C.teal} 0%, ${C.tealDark} 70%)"></div>
      ${fill(3.3, 1.65, 5.95, 4.85, C.gold, 'polygon(.6in .35in, 100% 0, 100% 100%, 0 100%)', 1)}
      ${bigPhoto({ src: P.family, left: 3.5, top: 1.8, w: 5.75, h: 4.7, pos: [50, 30], clip: shape([[0.6, 0.35], [5.75, 0], [5.75, 4.7], [0, 4.7]], [0.2, 0, 0, 0]), safe: [0.75, 0.4, 0.15, 0.05], z: 2 })}
      <div class="abs" style="left:${SAFE}in;right:${SAFE}in;top:${SAFE}in;z-index:6;color:#fff">
        <div class="script" style="font-size:26pt;color:${C.gold}">${esc(o.kicker)}</div>
        <h1 style="font-size:31pt;margin-top:.06in">${rich(o.headline)}</h1>
      </div>
      <div class="abs" style="left:${SAFE}in;width:2.7in;top:1.95in;bottom:${SAFE}in;z-index:6;color:#fff;display:flex;flex-direction:column;justify-content:space-evenly">
        <p style="font-size:12pt;font-weight:500;line-height:1.55">${rich(o.body)}</p>
        ${sign('#fff', '#fff')}
      </div>`; },
    get back() { return `
      <div class="abs" style="inset:0;background:linear-gradient(180deg, ${C.bgAlt} 0%, #fff 100%)"></div>
      <div class="abs" style="left:${SAFE}in;width:5.2in;top:${SAFE}in;z-index:6">
        <div class="script" style="font-size:24pt;color:${C.teal}">${esc(o.backKicker)}</div>
        <h1 style="font-size:27pt;margin-top:.06in">${rich(o.backHead)}</h1>
      </div>
      ${strip3([P.hayride, P.party, P.meal], { top: 1.62, h: 2.35, slant: 0.3, pos: [[50, 30], [50, 30], [50, 40]] })}
      <p class="abs center" style="left:.9in;right:.9in;top:4.12in;z-index:6;font-size:12pt;font-weight:500">${rich(o.backBody)}</p>
      ${visitBand({ top: 4.95, slant: 0.3 })}`; },
  }),

  // 4. We'd Love to Meet You: light card, the family in a big rounded slanted frame with a soft shadow,
  //    bleeding off the right and bottom. Back: navy card, young adults photo off the bottom-left.
  4: o => ({
    get front() { return `
      <div class="abs" style="inset:0;background:linear-gradient(160deg, #fff 0%, ${C.bgAlt} 100%)"></div>
      ${bigPhoto({ src: P.family, left: 3.55, top: 0.5, w: 5.7, h: 6.0, pos: [52, 30], clip: shape([[0.55, 0.32], [5.7, 0], [5.7, 6.0], [0, 6.0]], [0.22, 0, 0, 0]), safe: [0.7, 0.4, 0.15, 0.12], shadow: true })}
      <div class="abs center" style="left:${SAFE}in;width:3.15in;top:${SAFE}in;bottom:${SAFE}in;z-index:6;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:.24in">
        <div class="script" style="font-size:26pt;color:${C.teal}">${esc(o.kicker)}</div>
        <div><h1 style="font-size:31pt">${rich(o.headline)}</h1>
        <div style="width:1.5in;height:.12in;margin:.16in auto 0;background:${C.gold};clip-path:polygon(0 .05in,100% 0,100% calc(100% - .05in),0 100%);border-radius:.03in"></div></div>
        <p style="font-size:12.5pt;font-weight:500">${rich(o.body)}</p>
        <div style="align-self:flex-start;margin-left:.05in">${sign()}</div>
      </div>`; },
    get back() { return `
      <div class="abs" style="inset:0;background:linear-gradient(160deg, ${C.navyLight} 0%, ${C.navy} 55%)"></div>
      ${fill(0, 1.85, 5.25, H - 1.85, C.gold, 'polygon(0 .42in, 100% 0, calc(100% - .5in) 100%, 0 100%)', 1)}
      ${bigPhoto({ src: P.youngAdults, left: 0, top: 2.0, w: 5.05, h: 4.5, pos: [56, 20], clip: 'polygon(0 .42in, 100% 0, calc(100% - .5in) 100%, 0 100%)', safe: [0.1, 0.3, 0.55, 0.15], z: 2 })}
      <div class="abs" style="left:${SAFE}in;width:5.0in;top:${SAFE}in;z-index:6;color:#fff">
        <div class="script" style="font-size:24pt;color:${C.gold}">${esc(o.backKicker)}</div>
        <h1 style="font-size:30pt;margin-top:.06in">${rich(o.backHead)}</h1>
      </div>
      <div class="abs" style="left:5.55in;right:${SAFE}in;top:${IND_BOTTOM + 0.15}in;bottom:${SAFE - 0.05}in;z-index:6;color:#fff;display:flex;flex-direction:column;justify-content:space-between">
        <p style="font-size:12pt;font-weight:500">${rich(o.backBody)}</p>
        ${placeBlock({ color: '#fff', sub: 'rgba(255,255,255,.88)', mark: 0.58 })}
        ${timesBlock({ color: '#fff', day: C.tealLight, size: 10.5 })}
        ${phoneBlock({ size: 21, color: C.gold, label: C.tealLight, sub: 'rgba(255,255,255,.88)' })}
      </div>`; },
  }),

  // 5. From Our Family to Yours: a gold card, the family off the left edge full height,
  //    a letter-style hello on the right. Back: white, the church family photo off the bottom-right.
  5: o => ({
    get front() { return `
      <div class="abs" style="inset:0;background:linear-gradient(160deg, #ffd65e 0%, ${C.gold} 55%)"></div>
      ${fill(0, 0, 5.8, H, C.navy, 'polygon(0 0,100% 0,calc(100% - .75in) 100%,0 100%)', 1)}
      ${bigPhoto({ src: P.family, left: 0, top: 0, w: 5.65, h: H, pos: [60, 50], clip: 'polygon(0 0,100% 0,calc(100% - .75in) 100%,0 100%)', safe: [0.2, 0, 0.5, 0], z: 2 })}
      <div class="abs" style="left:5.75in;right:${SAFE}in;top:${SAFE}in;bottom:${SAFE}in;z-index:6;display:flex;flex-direction:column;justify-content:center;gap:.24in">
        <div class="script" style="font-size:28pt;color:${C.navy}">${esc(o.kicker)}</div>
        <h1 style="font-size:28pt">${rich(o.headline)}</h1>
        <p style="font-size:12.5pt;font-weight:500">${rich(o.body)}</p>
        ${sign()}
      </div>`; },
    get back() { return `
      <div class="abs" style="inset:0;background:#fff"></div>
      ${fill(3.6, 2.5, W - 3.6, H - 2.5, C.bgAlt, 'polygon(.55in .5in, 100% 0, 100% 100%, 0 100%)', 0)}
      ${bigPhoto({ src: P.familyGroup, left: 3.85, top: 2.75, w: 5.4, h: 3.75, pos: [30, 35], clip: shape([[0.55, 0.42], [5.4, 0], [5.4, 3.75], [0, 3.75]], [0.2, 0, 0, 0]), safe: [0.45, 0.45, 0.1, 0.12], shadow: true })}
      <div class="abs" style="left:${SAFE}in;width:3.45in;top:${SAFE}in;bottom:${SAFE + 0.02}in;z-index:6;display:flex;flex-direction:column;justify-content:space-between">
        <div>
          <div class="script" style="font-size:24pt;color:${C.teal}">${esc(o.backKicker)}</div>
          <h1 style="font-size:30pt;margin-top:.06in">${rich(o.backHead)}</h1>
        </div>
        <p style="font-size:12pt;font-weight:500">${rich(o.backBody)}</p>
        ${placeBlock({ mark: 0.58 })}
        ${timesBlock({ size: 10.5 })}
      </div>
      <div class="abs" style="left:4.6in;right:${SAFE}in;top:${IND_BOTTOM + 0.1}in;z-index:6">${phoneBlock({ size: 22, align: 'right', sub: C.textLight })}</div>`; },
  }),
};

/** Three photos side by side in one band whose edges rise left to right, split by white "/" gaps. */
function strip3(srcs, { top, h, slant, pos = [] }) {
  const gap = 0.12, lean = 0.45, n = srcs.length;
  const yAt = x => top + slant * (1 - x / W);          // band top edge at card x (rises to the right)
  const bAt = x => yAt(x) + h - slant;                 // bottom edge, parallel
  const div = k => W * k / n + lean / 2;               // divider k: x at the top; at the bottom it is `lean` further left ("/")
  const out = [fill(0, top - 0.1, W, h + 0.2, C.gold, `polygon(0 ${slant + 0.1}in, 100% 0, 100% calc(100% - ${slant + 0.1}in), 0 100%)`, 1)];
  srcs.forEach((src, i) => {
    const first = i === 0, last = i === n - 1;
    const tl = first ? 0 : div(i) + gap / 2, bl = first ? 0 : div(i) - lean + gap / 2;
    const tr = last ? W : div(i + 1) - gap / 2, br = last ? W : div(i + 1) - lean - gap / 2;
    const ptsAbs = [[tl, yAt(tl)], [tr, yAt(tr)], [br, bAt(br)], [bl, bAt(bl)]];
    const x0 = Math.min(tl, bl), x1 = Math.max(tr, br);
    const bt = Math.min(...ptsAbs.map(p => p[1])), bb = Math.max(...ptsAbs.map(p => p[1]));
    const rel = ptsAbs.map(([x, y]) => [x - x0, y - bt]);
    out.push(bigPhoto({ src, left: x0, top: bt, w: x1 - x0, h: bb - bt, pos: pos[i] || [50, 40], clip: shape(rel, 0), safe: [first ? 0.3 : lean + 0.08, 0.12, last ? 0.3 : lean + 0.08, 0.12], z: 2 }));
  });
  return out.join('');
}

// ---- render ------------------------------------------------------------------------------
const TMP = path.join(OUT, '.page.html');
async function load(p, html) {
  fs.writeFileSync(TMP, html); await p.goto('file://' + TMP, { waitUntil: 'networkidle' }); await p.evaluate(() => document.fonts.ready);
}
const page = (body, guide) => `<!doctype html><html><head><meta charset="utf-8"><style>${css}</style></head><body><div class="card${guide ? ' guide' : ''}">${body}</div></body></html>`;
const slug = s => s.replace(/&/g, 'and').replace(/'/g, '').replace(/[^A-Za-z]+/g, '-').replace(/-$/, '');

/** Checks: text inside the safe area, never over a face, never in the USPS corner; photos out of the corner. */
async function check(p, n, side) {
  const res = await p.evaluate(({ SAFE, W, H, faces, ind }) => {
    const px = 96, out = [];
    const leaves = [...document.querySelectorAll('.card *')].filter(el => [...el.childNodes].some(c => c.nodeType === 3 && c.textContent.trim()));
    for (const el of leaves) {
      for (const r of el.getClientRects()) {
        const t = el.textContent.trim().slice(0, 28), m = (SAFE - 0.12) * px;
        if (!el.closest('[style*="rotate"]') && (r.left < m || r.top < m || r.right > W * px - m || r.bottom > H * px - m)) out.push(`near edge: ${t}`);
        if (faces.some(([a, b, c, d]) => r.right > a * px && r.left < c * px && r.bottom > b * px && r.top < d * px)) out.push(`OVER A FACE: ${t}`);
        if (ind && r.right > ind[0] * px && r.top < ind[1] * px) out.push(`IN USPS CORNER: ${t}`);
      }
    }
    return out;
  }, { SAFE, W, H, faces: FACE_RECTS, ind: side === 'back' ? [IND_LEFT, IND_BOTTOM] : null });
  if (side === 'back') for (const [l, t, r, b, name] of PHOTO_BOXES) if (r > IND_LEFT + 0.01 && t < IND_BOTTOM - 0.01) res.push(`PHOTO IN USPS CORNER: ${name}`);
  for (const f of FACE_RECTS) if (f[0] < BLEED + 0.05 || f[1] < BLEED + 0.05 || f[2] > W - BLEED - 0.05 || f[3] > H - BLEED - 0.05) res.push(`FACE AT TRIM ${f.map(v => v.toFixed(2))}`);
  [...new Set(res)].forEach(r => console.warn(`  option ${n} ${side}: ${r}`));
}

(async () => {
  const only = process.env.ONLY ? process.env.ONLY.split(',') : Object.keys(OPTIONS);
  const browser = await chromium.launch({ executablePath: chromePath(), args: ['--allow-file-access-from-files'] });
  const ctx = await browser.newContext({ viewport: { width: Math.round(W * 96), height: Math.round(H * 96) }, deviceScaleFactor: 300 / 96 });
  const p = await ctx.newPage();
  const guides = [];
  for (const n of only) {
    for (const side of ['front', 'back']) {
      FACE_RECTS = []; PHOTO_BOXES = [];
      const body = OPTIONS[n](O[n])[side] /* getter: only this side's photos are registered */ + (side === 'back' ? '<div class="indicia"></div>' : '');
      await load(p, page(body, false));
      await p.pdf({ path: path.join(OUT, `${V}-option-${n}-${side}.pdf`), width: `${W}in`, height: `${H}in`, printBackground: true, pageRanges: '1' });
      await p.screenshot({ path: path.join(OUT, `${V}-option-${n}-${side}.png`) });
      await check(p, n, side);
      await load(p, page(body, true));
      const g = path.join(OUT, `${V}-option-${n}-${side}-guides.png`);
      await p.screenshot({ path: g });
      guides.push(g);
      console.log('✓', `${V} option ${n} ${side}`);
    }
  }
  // Review PDFs (iMessage to Pastor): "Option N of 5 · Version 4", front then back
  const total = Object.keys(OPTIONS).length;
  const reviewPage = (n, side) => `<section style="width:11in;height:8.5in;page-break-after:always;background:#eef4f7;display:flex;flex-direction:column;align-items:center;font-family:Montserrat">
      <div style="width:100%;background:${C.navy};color:#fff;padding:.28in .5in;display:flex;justify-content:space-between;align-items:baseline">
        <div style="font-weight:800;font-size:30pt">Option ${n} <span style="font-weight:500;font-size:16pt;opacity:.8">of ${total} · Version ${VN}</span></div>
        <div style="font-weight:700;font-size:18pt;color:${C.gold}">${side.toUpperCase()} · ${esc(O[n].name)}</div>
      </div>
      <div style="margin-top:.35in;width:9in;height:6.25in;overflow:hidden;border-radius:.06in;box-shadow:0 .08in .3in rgba(0,0,0,.25)"><img src="file://${path.join(OUT, `${V}-option-${n}-${side}.png`)}" style="width:9.25in;height:6.5in;margin:-.125in"></div>
      <div style="margin-top:.2in;font-size:10pt;color:${C.textLight}">River of Life postcard · draft v${VN} ${new Date().toISOString().slice(0, 10)} · 6.25 x 9 in, shown at trim${side === 'back' ? ' · top right corner: printer prints the postage block here' : ''}</div>
    </section>`;
  const reviewHtml = ns => `<!doctype html><html><head><meta charset="utf-8"><style>${css.replace(/@page[^}]+}/, '@page { size: 11in 8.5in; margin: 0; }')} body{margin:0}</style></head><body>${ns.map(n => reviewPage(n, 'front') + reviewPage(n, 'back')).join('')}</body></html>`;
  for (const n of only) {
    await load(p, reviewHtml([n]));
    await p.pdf({ path: path.join(REVIEW, `V${VN}-Option-${n}-${slug(O[n].name)}.pdf`), width: '11in', height: '8.5in', printBackground: true });
  }
  if (only.length === total) {
    await load(p, reviewHtml(only));
    await p.pdf({ path: path.join(REVIEW, `V${VN}-All-5-Options.pdf`), width: '11in', height: '8.5in', printBackground: true });
  }
  // contact sheet with guides
  await p.setViewportSize({ width: 1800, height: 300 });
  const rows = only.map((n, i) => [n, guides[i * 2], guides[i * 2 + 1]]);
  await load(p, `<body style="margin:0;background:#ccd;font:600 22px Montserrat,sans-serif">${rows.map(([n, f, b]) => `<div style="display:flex;gap:20px;padding:16px 20px;align-items:center"><div style="width:60px">#${n}</div><img src="file://${f}" style="width:840px"><img src="file://${b}" style="width:840px"></div>`).join('')}</body>`);
  await p.screenshot({ path: path.join(OUT, 'contact-sheet.png'), fullPage: true });
  await browser.close();
  fs.rmSync(TMP, { force: true });
  console.log('→', path.relative(ROOT, __dirname));
})();
