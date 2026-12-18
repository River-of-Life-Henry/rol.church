/**
 * Winter Blues EDDM, VERSION 3 (2026-12-18): version 2 + David: "I like the over large, bleed,
 * not equal perfectly square layouts": #2-#5 get an oversized family photo bleeding off the
 * card's edges with slanted edges (#1 unchanged, David's favorite). Version 2 notes:
 *   winter imagery on every card (snowfall, snow drifts, winter sky), lighter branding,
 *   just "Text (309) 364-3165" (no keyword), no crisis line, signature + name together on the
 *   left, more space around text, text centered and aligned; #2 shows a real phone with a
 *   story as the first text; #1 keeps the big photo; #3's snowy night, roomier.
 *
 *   node eddm/2027-02-winter-blues/v3/render.cjs          (ONLY=1,3 for some)
 *
 * Output:
 *   review/V3-Option-N-<name>.pdf   for Pastor (iMessage): page 1 front, page 2 back
 *   review/V3-All-5-Options.pdf
 *   out/v3-option-N-front.pdf / -back.pdf   print files 9.25 x 6.5 in (bleed), Excel EDDM spec
 *   out/contact-sheet.png            with trim / safe / USPS-corner guides
 * Version 1 is kept untouched in ../v1/.
 */
const fs = require('fs');
const path = require('path');
const { chromium } = require(require.resolve('playwright-core', { paths: [path.join(__dirname, '../../../tools/visual-diff')] }));
const { chromePath } = require('../../../tools/visual-diff/common');

const ROOT = path.resolve(__dirname, '../../..');
const OUT = path.join(__dirname, 'out');
const REVIEW = path.join(__dirname, 'review');
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(REVIEW, { recursive: true });

// ---- brand + facts from the source of truth ----------------------------------------------
const tokens = fs.readFileSync(path.join(ROOT, 'src/styles/tokens.css'), 'utf8');
const tok = n => (tokens.match(new RegExp(`--color-${n}:\\s*(#[0-9a-fA-F]{6})`)) || [])[1];
const C = { teal: tok('teal'), tealDark: tok('teal-dark'), tealLight: tok('teal-light'), gold: tok('gold'), navy: tok('navy'), navyLight: tok('navy-light'), textLight: tok('text-light'), bgAlt: tok('bg-alt') };
for (const [k, v] of Object.entries(C)) if (!v) throw new Error(`token ${k} missing`);
// Winter tints (derived from the brand navy/teal, only for illustration, never text)
const W_ = { night0: '#0e2430', ice: '#dcebf3', ice2: '#eaf3f8', frost: '#c4dde9', pine: '#15303d' };

const church = fs.readFileSync(path.join(ROOT, 'src/config/church.ts'), 'utf8');
const PHONE = church.match(/phone:\s*'([^']+)'/)[1];
const COPY = JSON.parse(fs.readFileSync(path.join(__dirname, 'copy.json'), 'utf8'));

const url = p => 'file://' + path.join(ROOT, p);
const PHOTO = '/hero/fb_20261029_147553505345372_1398537739107818.jpg'; // Coffield family, Oct 2026 (Pastor in the red shirt)
const IMG = { photo: url('public' + PHOTO), logo: url('public/logo.png'), mark: url('brand/church-center/logo-light.png'), sig: url('public/pastor-signature-org.png') };

// ---- geometry (inches; 1in = 96 CSS px) ---------------------------------------------------
const W = 9.25, H = 6.5, BLEED = 0.125, SAFE = BLEED + 0.375; // roomier: text 3/8 in inside trim
const INDICIA = { w: 3.25, h: 1.375 };                       // USPS block corner on the back (from trim)
const IND_LEFT = BLEED + 9 - INDICIA.w;                      // 5.875in
const IND_BOTTOM = BLEED + INDICIA.h;                        // 1.5in

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const rich = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>');

const css = `
@font-face { font-family: 'Montserrat'; src: url('${url('public/fonts/montserrat-latin.woff2')}') format('woff2'); font-weight: 100 900; }
@font-face { font-family: 'Dancing Script'; src: url('${url('public/fonts/dancing-script-latin.woff2')}') format('woff2'); font-weight: 400 700; }
@page { size: ${W}in ${H}in; margin: 0; }
* { box-sizing: border-box; margin: 0; padding: 0; }
body { font-family: 'Montserrat', sans-serif; color: ${C.navy}; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
.card { position: relative; width: ${W}in; height: ${H}in; overflow: hidden; background: #fff; }
.abs { position: absolute; }
.photo { position: absolute; background-image: url('${IMG.photo}'); background-size: cover; background-position: 52% 45%; }
.script { font-family: 'Dancing Script', cursive; font-weight: 700; }
h1 { font-weight: 800; line-height: 1.12; letter-spacing: -.005em; }
p { line-height: 1.5; }
.center { text-align: center; }
.indicia { position: absolute; top: 0; right: 0; width: ${INDICIA.w + BLEED}in; height: ${INDICIA.h + BLEED}in; z-index: 5; } /* no white box: the printer prints the postage block over our background (David) */
.guide .indicia { outline: 1px dashed #c33; outline-offset: -1px; }
.guide .indicia::after { content: 'USPS postage block + POSTAL CUSTOMER (printer adds; keep clear)'; position: absolute; inset: auto .1in .08in .1in; font: 600 6.5pt Montserrat; color: #c33; }
.guide::before { content: ''; position: absolute; inset: ${BLEED}in; outline: 1px solid rgba(200,40,40,.7); z-index: 99; }
.guide::after { content: ''; position: absolute; inset: ${SAFE}in; outline: 1px dashed rgba(40,120,200,.7); z-index: 99; }
.snapshot { position: absolute; background: #fff; padding: .1in .1in .1in; border-radius: .08in; box-shadow: 0 .06in .22in rgba(10,30,40,.35); }
.snapshot .photo { position: relative; width: 100%; height: 100%; border-radius: .04in; }
`;

// ---- winter pieces -----------------------------------------------------------------------
function rng(seed) { let s = seed; return () => ((s = (s * 9301 + 49297) % 233280) / 233280); }
const flakeSvg = (size, color, op, rot) => `<svg viewBox="-50 -50 100 100" style="width:${size}in;height:${size}in;opacity:${op};transform:rotate(${rot}deg);display:block"><g stroke="${color}" stroke-width="5" stroke-linecap="round" fill="none">${[0, 60, 120, 180, 240, 300].map(a => `<g transform="rotate(${a})"><line x1="0" y1="0" x2="0" y2="-44"/><line x1="0" y1="-18" x2="-11" y2="-29"/><line x1="0" y1="-18" x2="11" y2="-29"/><line x1="0" y1="-31" x2="-7" y2="-39"/><line x1="0" y1="-31" x2="7" y2="-39"/></g>`).join('')}</g></svg>`;
/** Layered snowfall: far dots (soft), mid dots, near crystal flakes. `color` for light backgrounds. */
function snowfall({ seed = 3, dots = 160, flakes = 14, color = '#fff', area = [0, 0, W, H], opacity = 1, z = 2, avoid = [] } = {}) {
  const r = rng(seed), [x0, y0, x1, y1] = area, out = [];
  const clear = (x, y) => !avoid.some(([a, b, c, d]) => x > a && x < c && y > b && y < d);
  for (let i = 0; i < dots; i++) {
    const far = r() < 0.55, d = far ? 0.02 + r() * 0.03 : 0.045 + r() * 0.05, x = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0);
    if (!clear(x, y)) continue;
    out.push(`<div class="abs" style="left:${x.toFixed(3)}in;top:${y.toFixed(3)}in;width:${d.toFixed(3)}in;height:${d.toFixed(3)}in;border-radius:50%;background:${color};opacity:${((far ? 0.35 : 0.7) + r() * 0.3) * opacity};${far ? 'filter:blur(.4px)' : ''}"></div>`);
  }
  for (let i = 0; i < flakes; i++) {
    const s = 0.14 + r() * 0.26, x = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0);
    if (!clear(x, y)) continue;
    out.push(`<div class="abs" style="left:${x.toFixed(3)}in;top:${y.toFixed(3)}in">${flakeSvg(s, color, (0.45 + r() * 0.45) * opacity, Math.round(r() * 60))}</div>`);
  }
  return `<div class="abs snow" style="inset:0;z-index:${z};pointer-events:none">${out.join('')}</div>`;
}
/** Snow drifts along the bottom: an icy back hill and a white front hill (optionally pines). */
function drifts({ h = 1.5, pines = false, back = W_.ice, front = '#fff', seed = 5, z = 3 } = {}) {
  const r = rng(seed), vbW = 925, vbH = 150;
  const trees = pines ? Array.from({ length: 9 }, (_, i) => {
    const x = 40 + i * 105 + r() * 50, s = 0.55 + r() * 0.6, base = 52 + r() * 18;
    return `<g transform="translate(${x.toFixed(0)},${base.toFixed(0)}) scale(${s.toFixed(2)})" fill="${W_.pine}" opacity=".85"><polygon points="0,-62 -18,-20 18,-20"/><polygon points="0,-44 -24,0 24,0"/><polygon points="0,-24 -30,22 30,22"/><rect x="-4" y="22" width="8" height="10"/></g>`;
  }).join('') : '';
  return `<svg class="abs" viewBox="0 0 ${vbW} ${vbH}" preserveAspectRatio="none" style="left:0;bottom:0;width:${W}in;height:${h}in;z-index:${z}">
    ${trees}
    <path d="M0,62 C120,30 230,70 360,48 C500,24 610,66 740,42 C830,28 890,40 925,36 L925,150 L0,150 Z" fill="${back}"/>
    <path d="M0,92 C140,64 260,104 420,82 C560,62 690,100 820,78 C870,70 905,74 925,72 L925,150 L0,150 Z" fill="${front}"/>
  </svg>`;
}
const nightSky = (glow = false) => `<div class="abs" style="inset:0;background:${glow
  ? `radial-gradient(ellipse 70% 45% at 70% 88%, rgba(245,197,66,.42) 0%, rgba(245,197,66,0) 70%), linear-gradient(180deg, ${W_.night0} 0%, ${C.navy} 45%, ${C.tealDark} 100%)`
  : `radial-gradient(ellipse at 75% -10%, ${C.navyLight} 0%, rgba(26,58,74,0) 60%), linear-gradient(180deg, ${W_.night0} 0%, ${C.navy} 70%, ${C.navyLight} 100%)`}"></div>`;
const icyBack = () => `<div class="abs" style="inset:0;background:linear-gradient(180deg, ${W_.ice2} 0%, #ffffff 45%, ${W_.ice} 100%)"></div>`;
const frostCorners = () => `<div class="abs" style="inset:0;z-index:4;pointer-events:none;background:
  radial-gradient(circle at 0 0, rgba(255,255,255,.95) 0, rgba(255,255,255,0) 1.6in),
  radial-gradient(circle at 100% 0, rgba(255,255,255,.9) 0, rgba(255,255,255,0) 1.3in),
  radial-gradient(circle at 0 100%, rgba(255,255,255,.9) 0, rgba(255,255,255,0) 1.4in)"></div>`;

// ---- oversized bleed photo -------------------------------------------------------------
const FACES = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/photo_faces.json'), 'utf8'))[PHOTO];
const FB = { x0: Math.min(...FACES.faces.map(f => f[0])), y0: Math.min(...FACES.faces.map(f => f[1])), x1: Math.max(...FACES.faces.map(f => f[0] + f[2])), y1: Math.max(...FACES.faces.map(f => f[1] + f[3])) };
/** A photo box (inches) cropped like CSS cover at `pos` %, clipped by `clip`; marks where the faces
 *  land (data-face) so no snowflake is drawn on a face, and fails if a face would be cut off. */
function bigPhoto({ left, top, w, h, clip = '', pos = [52, 45], z = 1, extra = '', fade = '', shadow = false }) {
  const sc = Math.max(w / FACES.w, h / FACES.h), dw = FACES.w * sc, dh = FACES.h * sc;
  const ox = (w - dw) * pos[0] / 100, oy = (h - dh) * pos[1] / 100;
  const f = [left + ox + FB.x0 * sc, top + oy + FB.y0 * sc, left + ox + FB.x1 * sc, top + oy + FB.y1 * sc];
  if (f[0] < left - 0.01 || f[2] > left + w + 0.01 || f[1] < top - 0.01 || f[3] > top + h + 0.01) throw new Error(`faces cut off in photo box ${JSON.stringify({ left, top, w, h })}`);
  // fade: 'left' | 'right' | 'bottom' edge melts into the background over 0.8in (never over a face)
  const fadeDir = { left: 'to right', right: 'to left', bottom: 'to top' }[fade];
  if (fade === 'left' && f[0] < left + 0.85) throw new Error('fade would touch a face');
  if (fade === 'right' && f[2] > left + w - 0.85) throw new Error('fade would touch a face');
  if (fade === 'bottom' && f[3] > top + h - 0.6) throw new Error('fade would touch a face');
  const mask = fadeDir ? `-webkit-mask-image:linear-gradient(${fadeDir}, transparent 0, #000 .8in);mask-image:linear-gradient(${fadeDir}, transparent 0, #000 .8in);` : '';
  const img = `<div class="photo" data-face="${f.map(v => v.toFixed(3)).join(',')}" style="left:${shadow ? 0 : left}in;top:${shadow ? 0 : top}in;width:${w}in;height:${h}in;background-position:${pos[0]}% ${pos[1]}%;z-index:${z};${clip ? `clip-path:${clip};` : ''}${mask}${extra}"></div>`;
  if (!shadow) return img;
  // soft shadow: clip-path cuts box-shadow, so the shadow comes from a wrapper's drop-shadow
  return `<div class="abs" style="left:${left}in;top:${top}in;width:${w}in;height:${h}in;z-index:${z};filter:drop-shadow(0 .05in .12in rgba(10,30,40,.38))">${img.replace('data-face="', `data-face-off="${left},${top}" data-face="`)}</div>`;
}

// ---- shared blocks -----------------------------------------------------------------------
/** Signatures (David, 2026-12-18): "Andrew" in a masculine hand, "Chelsea" in a feminine script,
 *  side by side and flush left, with the printed names under them. Fonts are macOS system fonts
 *  (Bradley Hand Bold, Savoye LET); Chrome embeds them in the print PDF. */
const sign = (color = C.navy) => `<div style="margin-top:.2in;text-align:left">
    <div style="display:flex;align-items:baseline;gap:.4in;color:${color};line-height:1">
      <span style="font-family:'Bradley Hand';font-weight:700;font-size:23pt;transform:rotate(-3deg);display:inline-block">Andrew</span>
      <span style="font-family:'Savoye LET';font-size:34pt;transform:rotate(-3deg);display:inline-block">Chelsea</span>
    </div>
    <div style="font-size:11.5pt;font-weight:600;color:${color};margin-top:.16in">Pastor Andrew &amp; Chelsea Coffield</div>
  </div>`;
/** "Text (309) 364-3165": the only call to action. */
const textNumber = (size = 30, color = C.navy, label = 'Text') => `<div style="font-weight:800;font-size:${size}pt;line-height:1.1;white-space:nowrap;color:${color}"><span style="font-size:${Math.round(size * 0.5)}pt;letter-spacing:.06em;margin-right:.1in;vertical-align:${(size * 0.0035).toFixed(3)}in;text-transform:uppercase">${label}</span>${PHONE}</div>`;
/** The number in a rounded white pill with a soft shadow, sitting on the snow */
const numberPill = (size = 30) => `<div style="display:inline-block;background:rgba(255,255,255,.92);border-radius:.6in;padding:.08in .34in .1in;box-shadow:0 .04in .16in rgba(10,30,40,.28)">${textNumber(size)}</div>`;
/** Back-side bottom: the ask + number on the snow, services in small type. Centered. */
const backCta = (left = SAFE, right = SAFE) => `
  <div class="abs center" style="left:${left}in;right:${right}in;bottom:${SAFE - 0.05}in;z-index:6">
    <div style="font-size:13.5pt;font-weight:700">${esc(COPY.shared.ask)}</div>
    <div style="margin-top:.08in">${textNumber(32)}</div>
    <div style="font-size:10.5pt;font-weight:600;font-style:italic;margin-top:.05in;white-space:nowrap">${esc(COPY.shared.real)}&nbsp;&nbsp;${esc(COPY.shared.call)}</div>
    <div style="display:flex;align-items:center;justify-content:center;gap:.1in;margin-top:.08in;font-size:10pt;font-weight:500;color:${C.navy}">
      <img src="${IMG.mark}" style="height:.3in;display:block">
      <span><b>River of Life - Henry</b>&nbsp;&nbsp;·&nbsp;&nbsp;${esc(COPY.shared.services)}</span>
    </div>
  </div>`;
/** Left column of every back: kicker, headline, note, signature. Headings centered, note left in a centered column. */
const letter = (o, { width = 5.0, top = SAFE, head = 19, note = 12.5 } = {}) => `
  <div class="abs" style="left:${SAFE}in;top:${top}in;bottom:2.05in;width:${width}in;z-index:6;display:flex;flex-direction:column;justify-content:space-evenly">
    <div>
      <div class="script center" style="font-size:26pt;color:${C.teal}">${esc(o.backKicker)}</div>
      ${o.backHead ? `<h1 class="center" style="font-size:${head}pt;line-height:1.3;margin-top:.2in">${rich(o.backHead)}</h1>` : ''}
    </div>
    <p style="font-size:${note}pt;line-height:1.75">${rich(o.note)}</p>
    ${sign().replace('margin-top:.2in;', '')}
  </div>`;
const smallLogo = (style) => `<img src="${IMG.logo}" style="position:absolute;height:.42in;z-index:6;${style}">`;

// ---- the five version-2 cards -------------------------------------------------------------
const O = COPY.options;
const OPTIONS = {
  // 1. Big Picture in the Snow: the big family photo, snow falling over the whole card, drift along the bottom.
  1: o => ({
    front: `
      ${nightSky()}
      <div class="photo" style="left:3.85in;top:0;right:0;height:5.75in;clip-path:polygon(.55in 0,100% 0,100% 100%,0 100%)"></div>
      ${snowfall({ seed: 11, dots: 220, flakes: 18, avoid: [[4.75, 0.55, 8.95, 5.6]] })}
      ${drifts({ h: 1.55 })}
      <div class="abs center" style="left:${SAFE}in;top:${SAFE}in;bottom:1.65in;width:3.35in;color:#fff;z-index:6;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:.3in;">
        <div class="script" style="font-size:30pt;color:${C.gold}">${esc(o.kicker)}</div>
        <h1 style="font-size:38pt;margin-top:0">${rich(o.headline)}</h1>
        <div style="font-size:17pt;font-weight:600;line-height:1.35;margin-top:0">${rich(o.sub)}</div>
        <div style="font-size:13pt;font-weight:500;line-height:1.45;margin-top:0;opacity:.95">${esc(COPY.shared.ask)}</div>
      </div>
      <div class="abs center" style="left:0;right:0;bottom:${SAFE - 0.08}in;z-index:6">${textNumber(32)}</div>`,
    back: `
      ${icyBack()}
      ${snowfall({ seed: 21, dots: 90, flakes: 12, color: W_.frost })}
      ${drifts({ h: 1.75, back: W_.frost })}
      ${letter(o)}
      <div class="abs center" style="left:${IND_LEFT + 0.1}in;right:${SAFE}in;top:${IND_BOTTOM + 0.35}in;z-index:6">
        <img src="${IMG.mark}" style="height:.6in;display:block;margin:0 auto .2in">
        <div style="font-size:12pt;font-weight:700">River of Life - Henry</div>
        <div style="font-size:11pt;line-height:1.85;margin-top:.14in">Sundays 10 AM Christian Education<br>11 AM Worship<br>Wednesdays 7 PM Bible Study</div>
      </div>
      ${backCta()}`,
  }),

  // 2. Text Conversation: the phone on the front (Chelsea replies); the family oversized off the back's top-left corner.
  2: o => ({
    front: `
      ${nightSky()}
      ${snowfall({ seed: 31, dots: 170, flakes: 14 })}
      ${phone(o.thread, { left: 5.25, top: 0.42, w: 3.05, h: 5.9 })}
      ${drifts({ h: 1.35, seed: 8, z: 5 })}
      <div class="abs center" style="left:${SAFE}in;top:${SAFE}in;bottom:1.45in;width:4.25in;color:#fff;z-index:6;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:.3in;">
        <div class="script" style="font-size:28pt;color:${C.gold}">${esc(o.kicker)}</div>
        <h1 style="font-size:31pt;margin-top:0">${rich(o.headline)}</h1>
        <div style="font-size:16pt;font-weight:600;line-height:1.45;margin-top:0">${rich(o.sub)}</div>
      </div>
      <div class="abs center" style="left:${SAFE}in;width:4.25in;bottom:${SAFE - 0.06}in;z-index:6">${textNumber(27)}</div>`,
    back: `
      ${icyBack()}
      ${snowfall({ seed: 41, dots: 80, flakes: 10, color: W_.frost })}
      ${bigPhoto({ left: 0, top: 0, w: 5.35, h: 3.75, clip: 'polygon(0 0,100% 0,calc(100% - .55in) 100%,0 100%)', shadow: true })}
      ${drifts({ h: 1.75, back: W_.frost, seed: 9 })}
      <div class="abs" style="left:5.3in;right:${SAFE}in;top:${IND_BOTTOM + 0.05}in;bottom:2.05in;z-index:6;display:flex;flex-direction:column;justify-content:space-evenly">
        <div><div class="script center" style="font-size:22pt;color:${C.teal}">${esc(o.backKicker)}</div>
        <h1 class="center" style="font-size:15pt;line-height:1.3;margin-top:.14in">${rich(o.backHead)}</h1></div>
        <p style="font-size:11pt;line-height:1.6">${rich(o.note)}</p>
        ${sign().replace('margin-top:.2in;', '')}
      </div>
      ${backCta()}`,
  }),

  // 3. Light for the Gray Days: the snowy night, words on the left, the family oversized off the top-right.
  3: o => ({
    front: `
      ${nightSky()}
      ${bigPhoto({ left: 4.25, top: 0, w: 5.0, h: 4.95, clip: 'polygon(.65in 0,100% 0,100% calc(100% - .4in),0 100%)', fade: 'left' })}
      ${snowfall({ seed: 51, dots: 260, flakes: 22 })}
      ${drifts({ h: 1.7, pines: true, seed: 12 })}
      <div class="abs center" style="left:${SAFE}in;width:3.85in;top:${SAFE}in;bottom:1.8in;color:#fff;z-index:6;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:.28in;">
        <div class="script" style="font-size:28pt;color:${C.gold}">${esc(o.kicker)}</div>
        <div><h1 style="font-size:34pt">${rich(o.headline)}</h1>
        <h1 style="font-size:34pt;color:${C.gold};margin-top:.06in">${rich(o.headline2)}</h1></div>
        <div style="font-size:14pt;font-weight:500;line-height:1.5;margin-top:0">${rich(o.sub)}</div>
      </div>
      <div class="abs center" style="left:0;right:0;bottom:${SAFE - 0.12}in;z-index:6">${numberPill(30)}</div>`,
    back: `
      ${icyBack()}
      ${snowfall({ seed: 61, dots: 90, flakes: 12, color: W_.frost })}
      ${drifts({ h: 1.75, back: W_.frost, seed: 13 })}
      ${letter(o)}
      <div class="abs center" style="left:${IND_LEFT + 0.05}in;right:${SAFE}in;top:${IND_BOTTOM + 0.3}in;z-index:6">
        <div style="background:linear-gradient(160deg, #fff 0%, ${W_.ice2} 100%);border-radius:.16in;padding:.2in .22in;box-shadow:0 .04in .16in rgba(10,30,40,.16);font-size:11pt;font-style:italic;line-height:1.6;color:${C.tealDark}">${rich(o.verse)}</div>
        <div style="font-size:11pt;font-weight:700;margin-top:.24in">River of Life - Henry</div>
        <div style="font-size:10.5pt;line-height:1.8;margin-top:.08in">Sundays 10 AM &amp; 11 AM<br>Wednesdays 7 PM</div>
      </div>
      ${backCta()}`,
  }),

  // 4. Snowy Evening: the family oversized off the top-left corner over a dusk sky, snowy hills and pines.
  4: o => ({
    front: `
      ${nightSky(true)}
      ${bigPhoto({ left: 0, top: 0, w: 5.45, h: 3.95, clip: 'polygon(0 0,100% 0,calc(100% - .6in) 100%,0 calc(100% - .25in))', shadow: true })}
      ${snowfall({ seed: 71, dots: 200, flakes: 16 })}
      ${drifts({ h: 2.1, pines: true, seed: 17 })}
      <div class="abs center" style="left:5.15in;right:${SAFE}in;top:${SAFE}in;bottom:2.25in;color:#fff;z-index:6;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:.26in;">
        <div style="font-size:11pt;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:${C.tealLight}">${esc(o.kicker)}</div>
        <h1 style="font-size:30pt;margin-top:0">${rich(o.headline)}</h1>
        <div style="font-size:15pt;font-weight:600;margin-top:0;line-height:1.45">${rich(o.sub)}</div>
      </div>
      <div class="abs center" style="left:0;right:0;bottom:${SAFE - 0.12}in;z-index:6">${numberPill(32)}</div>`,
    back: `
      ${icyBack()}
      ${snowfall({ seed: 81, dots: 90, flakes: 12, color: W_.frost })}
      ${drifts({ h: 1.75, back: W_.frost, seed: 18 })}
      ${letter(o, { head: 18 })}
      <div class="abs center" style="left:${IND_LEFT + 0.1}in;right:${SAFE}in;top:${IND_BOTTOM + 0.35}in;z-index:6">
        <img src="${IMG.mark}" style="height:.6in;display:block;margin:0 auto .2in;filter:drop-shadow(0 .03in .06in rgba(10,30,40,.25))">
        <div style="font-size:12pt;font-weight:700">River of Life - Henry</div>
        <div style="font-size:11pt;line-height:1.85;margin-top:.14in">Sundays 10 AM Christian Education<br>11 AM Worship<br>Wednesdays 7 PM Bible Study</div>
      </div>
      ${backCta()}`,
  }),

  // 5. Frosted Window: icy light card, the family oversized off the left edge, frost on the outer corners.
  5: o => ({
    front: `
      <div class="abs" style="inset:0;background:linear-gradient(160deg, #ffffff 0%, ${W_.ice2} 40%, ${W_.ice} 100%)"></div>
      ${bigPhoto({ left: 0, top: 0, w: 5.2, h: 5.1, clip: 'polygon(0 0,100% 0,calc(100% - .7in) 100%,0 100%)', shadow: true })}
      ${snowfall({ seed: 91, dots: 150, flakes: 18, color: W_.frost })}
      ${frostCorners()}
      ${drifts({ h: 1.45, back: W_.frost, seed: 19 })}
      <div class="abs center" style="left:5.0in;right:${SAFE}in;top:${SAFE}in;bottom:1.55in;z-index:6;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:.3in;">
        <div class="script" style="font-size:32pt;color:${C.teal}">${esc(o.kicker)}</div>
        <h1 style="font-size:30pt;margin-top:0">${rich(o.headline)}</h1>
        <div style="font-size:14pt;font-weight:500;line-height:1.5;margin-top:0">${rich(o.sub)}</div>
      </div>
      <div class="abs center" style="left:0;right:0;bottom:${SAFE - 0.08}in;z-index:6">${textNumber(32)}</div>`,
    back: `
      ${icyBack()}
      ${snowfall({ seed: 101, dots: 90, flakes: 12, color: W_.frost })}
      ${drifts({ h: 1.75, back: W_.frost, seed: 20 })}
      ${letter(o, { note: 12.5, width: 5.05 })}
      <div class="abs center" style="left:${IND_LEFT + 0.1}in;right:${SAFE}in;top:${IND_BOTTOM + 0.3}in;z-index:6">
        <div style="font-size:12pt;font-weight:700;line-height:1.5">Rather talk in person?<br>Come as you are.</div>
        <div style="font-size:11pt;line-height:1.85;margin-top:.2in"><b style="color:${C.teal}">Sundays</b><br>10 AM Christian Education<br>11 AM Worship<br><b style="color:${C.teal}">Wednesdays</b><br>7 PM Bible Study</div>
      </div>
      ${backCta()}`,
  }),
};

/** A phone (the reader's own): their messages blue on the right, River of Life's gray on the left. */
function phone(thread, { left, top, w, h }) {
  return `<div class="abs" style="left:${left}in;top:${top}in;width:${w}in;height:${h}in;z-index:4;border-radius:.42in;background:#0b1820;padding:.11in;box-shadow:0 .1in .35in rgba(0,0,0,.45)">
    <div style="position:relative;width:100%;height:100%;border-radius:.33in;background:#fff;overflow:hidden;font-family:Montserrat">
      <div style="position:absolute;left:50%;top:.08in;width:.95in;height:.2in;margin-left:-.475in;border-radius:.1in;background:#0b1820"></div>
      <div style="padding:.42in .16in .1in;text-align:center;border-bottom:1px solid #e6e9ec;background:#f7f8fa">
        <img src="${IMG.mark}" style="height:.42in;display:block;margin:0 auto .03in">
        <div style="font-size:9pt;font-weight:600;color:#333">${esc(O[2].threadFrom || 'River of Life')}</div>
      </div>
      <div style="padding:.14in .12in;display:flex;flex-direction:column;gap:.09in">
        ${thread.map(([who, t]) => `<div style="display:flex;justify-content:${who === 'me' ? 'flex-end' : 'flex-start'}"><div style="max-width:2.2in;font-size:9.5pt;line-height:1.35;padding:.07in .11in;border-radius:.16in;${who === 'me' ? 'background:#1f8bff;color:#fff;border-bottom-right-radius:.04in' : 'background:#e9e9eb;color:#111;border-bottom-left-radius:.04in'}">${esc(t)}</div></div>`).join('')}
      </div>
    </div>
  </div>`;
}

// ---- render ------------------------------------------------------------------------------
const TMP = path.join(OUT, '.page.html');
async function load(p, html) {
  fs.writeFileSync(TMP, html); await p.goto('file://' + TMP, { waitUntil: 'networkidle' }); await p.evaluate(() => document.fonts.ready);
  // No snowflake on top of words: drop any flake that touches a line of text (padded 0.04in)
  await p.evaluate(() => {
    const pad = 4, boxes = [];
    for (const el of document.querySelectorAll('h1, p, div, span')) {
      if (el.closest('.snow') || !el.textContent.trim()) continue;
      if ([...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) for (const r of el.getClientRects()) boxes.push(r);
    }
    for (const f of [...document.querySelectorAll('.snow > *')]) {
      const r = f.getBoundingClientRect();
      const faces = [...document.querySelectorAll('[data-face]')].map(e => e.dataset.face.split(',').map(v => parseFloat(v) * 96));
      if (faces.some(([a, b, c, d]) => r.right > a - 6 && r.left < c + 6 && r.bottom > b - 6 && r.top < d + 6)) { f.remove(); continue; }
      const ind = document.querySelector('.indicia')?.getBoundingClientRect();
      if (ind && r.right > ind.left && r.top < ind.bottom) f.remove(); // keep the postage corner calm
      if (boxes.some(b => r.right > b.left - pad && r.left < b.right + pad && r.bottom > b.top - pad && r.top < b.bottom + pad)) f.remove();
    }
  });
}
const page = (body, guide) => `<!doctype html><html><head><meta charset="utf-8"><style>${css}</style></head><body><div class="card${guide ? ' guide' : ''}">${body}</div></body></html>`;
const slug = s => s.replace(/&/g, 'and').replace(/[^A-Za-z]+/g, '-').replace(/-$/, '');

(async () => {
  const only = process.env.ONLY ? process.env.ONLY.split(',') : Object.keys(OPTIONS);
  const browser = await chromium.launch({ executablePath: chromePath(), args: ['--allow-file-access-from-files'] });
  const ctx = await browser.newContext({ viewport: { width: Math.round(W * 96), height: Math.round(H * 96) }, deviceScaleFactor: 300 / 96 });
  const p = await ctx.newPage();
  const guides = [];
  for (const n of only) {
    const sides = OPTIONS[n](O[n]);
    for (const side of ['front', 'back']) {
      const body = sides[side] + (side === 'back' ? '<div class="indicia"></div>' : '');
      await load(p, page(body, false));
      await p.pdf({ path: path.join(OUT, `v3-option-${n}-${side}.pdf`), width: `${W}in`, height: `${H}in`, printBackground: true, pageRanges: '1' });
      await p.screenshot({ path: path.join(OUT, `v3-option-${n}-${side}.png`) });
      // safe-area check on text
      const bad = await p.evaluate(({ SAFE, W, H }) => [...document.querySelectorAll('h1,p,.script,div[style*="font-size"]')].filter(el => el.children.length === 0 && el.textContent.trim()).filter(el => {
        if (el.closest('[style*="rotate"]') || el.closest('[style*="#0b1820"]')) return false;
        const r = el.getBoundingClientRect(), px = 96, m = (SAFE - .12) * px;
        return r.left < m || r.top < m || r.right > W * px - m || r.bottom > H * px - m;
      }).map(el => el.textContent.trim().slice(0, 30)), { SAFE, W, H });
      if (bad.length) console.warn(`option ${n} ${side}: near the edge: ${bad.join(' | ')}`);
      await load(p, page(body, true));
      const g = path.join(OUT, `v3-option-${n}-${side}-guides.png`);
      await p.screenshot({ path: g });
      guides.push(g);
      console.log('✓', `v2 option ${n} ${side}`);
    }
  }
  // Review PDFs (iMessage to Pastor): "Version 3 · Option N of 5", front then back
  const total = Object.keys(OPTIONS).length;
  const reviewPage = (n, side) => `<section style="width:11in;height:8.5in;page-break-after:always;background:#eef4f7;display:flex;flex-direction:column;align-items:center;font-family:Montserrat">
      <div style="width:100%;background:${C.navy};color:#fff;padding:.28in .5in;display:flex;justify-content:space-between;align-items:baseline">
        <div style="font-weight:800;font-size:30pt">Option ${n} <span style="font-weight:500;font-size:16pt;opacity:.8">of ${total} · Version 3</span></div>
        <div style="font-weight:700;font-size:18pt;color:${C.gold}">${side.toUpperCase()} · ${esc(O[n].name)}</div>
      </div>
      <div style="margin-top:.35in;width:9in;height:6.25in;overflow:hidden;border-radius:.06in;box-shadow:0 .08in .3in rgba(0,0,0,.25)"><img src="file://${path.join(OUT, `v3-option-${n}-${side}.png`)}" style="width:9.25in;height:6.5in;margin:-.125in"></div>
      <div style="margin-top:.2in;font-size:10pt;color:${C.textLight}">River of Life winter postcard · draft v3 ${new Date().toISOString().slice(0, 10)} · 6.25 x 9 in, shown at trim${side === 'back' ? " · top right corner: printer prints the postage block here" : ''}</div>
    </section>`;
  const reviewHtml = ns => `<!doctype html><html><head><meta charset="utf-8"><style>${css.replace(/@page[^}]+}/, '@page { size: 11in 8.5in; margin: 0; }')} body{margin:0}</style></head><body>${ns.map(n => reviewPage(n, 'front') + reviewPage(n, 'back')).join('')}</body></html>`;
  for (const n of only) {
    await load(p, reviewHtml([n]));
    await p.pdf({ path: path.join(REVIEW, `V3-Option-${n}-${slug(O[n].name)}.pdf`), width: '11in', height: '8.5in', printBackground: true });
  }
  if (only.length === total) {
    await load(p, reviewHtml(only));
    await p.pdf({ path: path.join(REVIEW, 'V3-All-5-Options.pdf'), width: '11in', height: '8.5in', printBackground: true });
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
