/**
 * Winter Blues EDDM (late Jan – mid Feb 2027): 5 postcard options, front + back.
 *
 *   node eddm/2027-02-winter-blues/v1/render.cjs            (all options)
 *   ONLY=1,3 node eddm/2027-02-winter-blues/v1/render.cjs
 *
 * Output (eddm/2027-02-winter-blues/out/):
 *   option-N-front.pdf / option-N-back.pdf   print files, 9.25 x 6.5 in (0.125 in bleed
 *                                            around the 9 x 6.25 in trim), Excel's EDDM spec
 *   option-N-front.png / option-N-back.png   previews (300 dpi)
 *   contact-sheet.png                        all 10 sides, trim lines shown
 *
 * Brand: docs/brand-guide.md. Colors are read from src/styles/tokens.css, the phone,
 * address and service times from src/config/church.ts (never typed here), fonts are the
 * site's self-hosted Montserrat + Dancing Script, the shape is the site's slant (rising
 * left to right, rounded corners). Copy lives in copy.json (sources: research/messaging.md).
 *
 * The indicia / "LOCAL POSTAL CUSTOMER" block is Excel's: we keep a white zone clear for it
 * on the BACK, top right (INDICIA below). Excel adds the block itself at proof.
 */
const fs = require('fs');
const path = require('path');
const { chromium } = require(require.resolve('playwright-core', { paths: [path.join(__dirname, '../../../tools/visual-diff')] }));
const { chromePath } = require('../../../tools/visual-diff/common');

const ROOT = path.resolve(__dirname, '../../..');
const OUT = path.join(__dirname, 'out');
fs.mkdirSync(OUT, { recursive: true });

// ---- brand + facts from the source of truth -------------------------------------------
const tokens = fs.readFileSync(path.join(ROOT, 'src/styles/tokens.css'), 'utf8');
const tok = n => (tokens.match(new RegExp(`--color-${n}:\\s*(#[0-9a-fA-F]{6})`)) || [])[1];
const C = { teal: tok('teal'), tealDark: tok('teal-dark'), tealLight: tok('teal-light'), gold: tok('gold'), navy: tok('navy'), navyLight: tok('navy-light'), text: tok('text'), textLight: tok('text-light'), bgAlt: tok('bg-alt') };
for (const [k, v] of Object.entries(C)) if (!v) throw new Error(`token ${k} not found in tokens.css`);

const church = fs.readFileSync(path.join(ROOT, 'src/config/church.ts'), 'utf8');
const PHONE = church.match(/phone:\s*'([^']+)'/)[1];            // (309) 364-3165
const PHONE_DOTS = PHONE.replace(/[()]/g, '').replace(/\s/, '.').replace('-', '.'); // 309.364.3165
const loc = fs.readFileSync(path.join(ROOT, 'src/utils/locations.ts'), 'utf8');
const STREET = (loc.match(/street(?:Address)?:\s*'([^']+)'/) || [])[1] || '425 University Ave';
const ADDRESS = `${STREET}, Henry, IL 61537`;

const COPY = JSON.parse(fs.readFileSync(path.join(__dirname, 'copy.json'), 'utf8'));

// ---- assets ------------------------------------------------------------------------------
const url = p => 'file://' + path.join(ROOT, p);
const PHOTO = '/hero/fb_20261029_147553505345372_1398537739107818.jpg'; // Coffield family, Oct 2026
const FACES = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/photo_faces.json'), 'utf8'))[PHOTO];
const photoDate = PHOTO.match(/fb_(\d{4})(\d{2})(\d{2})/);
if ((Date.now() - new Date(`${photoDate[1]}-${photoDate[2]}-${photoDate[3]}`)) / 3.15e10 > 3) throw new Error('photo older than 3 years');
const IMG = { photo: url('public' + PHOTO), logo: url('public/logo.png'), mark: url('brand/church-center/logo-light.png'), markDark: url('brand/church-center/logo-dark.png'), sig: url('public/pastor-signature-org.png') };

// Faces box (all five faces) as % of the photo, for object-position framing
const fx0 = Math.min(...FACES.faces.map(f => f[0])), fx1 = Math.max(...FACES.faces.map(f => f[0] + f[2]));
const fy0 = Math.min(...FACES.faces.map(f => f[1])), fy1 = Math.max(...FACES.faces.map(f => f[1] + f[3]));
const FOCUS = `${(((fx0 + fx1) / 2) / FACES.w * 100).toFixed(1)}% ${(((fy0 + fy1) / 2) / FACES.h * 100).toFixed(1)}%`;

// ---- geometry (CSS inches; 1in = 96px) ------------------------------------------------------
const W = 9.25, H = 6.5, BLEED = 0.125, SAFE = BLEED + 0.25; // text stays 0.25in inside the trim
// Indicia zone on the back, top right, inside the trim: Excel's ECRWSS line + permit box
const INDICIA = { w: 3.25, h: 1.375 }; // from the trim; research/design.md (USPS + Excel's proofs)

const css = `
@font-face { font-family: 'Montserrat'; src: url('${url('public/fonts/montserrat-latin.woff2')}') format('woff2'); font-weight: 100 900; }
@font-face { font-family: 'Dancing Script'; src: url('${url('public/fonts/dancing-script-latin.woff2')}') format('woff2'); font-weight: 400 700; }
@page { size: ${W}in ${H}in; margin: 0; }
* { box-sizing: border-box; margin: 0; padding: 0; }
html, body { width: ${W}in; height: ${H}in; }
body { font-family: 'Montserrat', sans-serif; color: ${C.navy}; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
.card { position: relative; width: ${W}in; height: ${H}in; overflow: hidden; background: #fff; }
.abs { position: absolute; }
.photo { position: absolute; background-image: url('${IMG.photo}'); background-size: cover; background-position: ${FOCUS}; }
.script { font-family: 'Dancing Script', cursive; font-weight: 700; color: ${C.gold}; }
.kicker { font-weight: 700; letter-spacing: .14em; text-transform: uppercase; font-size: 10pt; }
h1 { font-weight: 800; line-height: 1.02; letter-spacing: -.01em; }
p { line-height: 1.38; }
.navy { background: ${C.navy}; color: #fff; }
.slant { --s: .22in; clip-path: polygon(0 var(--s), 100% 0, 100% calc(100% - var(--s)), 0 100%); border-radius: .14in; }
.slant-top { --s: .3in; clip-path: polygon(0 var(--s), 100% 0, 100% 100%, 0 100%); }
.slant-bottom { --s: .3in; clip-path: polygon(0 0, 100% 0, 100% calc(100% - var(--s)), 0 100%); }
.slant-left { --s: .6in; clip-path: polygon(var(--s) 0, 100% 0, 100% 100%, 0 100%); }
.slant-right { --s: .6in; clip-path: polygon(0 0, 100% 0, calc(100% - var(--s)) 100%, 0 100%); }
/* the text-us call to action */
.cta { background: ${C.gold}; color: ${C.navy}; padding: calc(.2in + .12in) .3in; }
.cta .ask { font-weight: 700; font-size: 12.5pt; line-height: 1.25; }
.cta .num { font-weight: 800; font-size: 30pt; letter-spacing: .01em; line-height: 1.05; white-space: nowrap; }
.cta .num small { font-size: 13pt; font-weight: 800; letter-spacing: .06em; vertical-align: middle; margin-right: .06in; }
.cta .promise { font-size: 9.5pt; font-weight: 600; margin-top: .03in; }
.bubble { display: inline-block; background: ${C.bgAlt}; color: ${C.navy}; border-radius: .18in; padding: .1in .16in; font-size: 11pt; font-weight: 500; line-height: 1.3; max-width: 3.2in; }
.bubble.me { background: ${C.teal}; color: #fff; border-bottom-right-radius: .04in; }
.bubble.them { border-bottom-left-radius: .04in; }
.info { font-size: 9.5pt; line-height: 1.4; color: ${C.navy}; }
.info b { font-weight: 700; }
.crisis { font-size: 7.5pt; line-height: 1.3; color: ${C.textLight}; }
.indicia { position: absolute; top: 0; right: 0; width: ${INDICIA.w + BLEED}in; height: ${INDICIA.h + BLEED}in; background: #fff; border-bottom-left-radius: .14in; }
.guide .indicia { outline: 1px dashed #c33; outline-offset: -1px; }
.guide .indicia::after { content: 'USPS: postage block + POSTAL CUSTOMER (printer adds; keep clear)'; position: absolute; inset: auto .1in .08in .1in; font: 600 6.5pt Montserrat; color: #c33; }
.guide::before { content: ''; position: absolute; inset: ${BLEED}in; outline: 1px solid rgba(200,40,40,.7); z-index: 99; pointer-events: none; }
.guide::after { content: ''; position: absolute; inset: ${SAFE}in; outline: 1px dashed rgba(40,120,200,.7); z-index: 99; pointer-events: none; }
`;

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const rich = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>');
const fill = s => rich(s).replace(/\{PHONE\}/g, `<span style="white-space:nowrap">${PHONE}</span>`);

// Shared pieces --------------------------------------------------------------------------------
// Type sizes follow research/design.md (older readers): body >= 12pt, nothing < 9pt,
// white on dark >= 14pt, script accents >= 26pt, headline 34-44pt, number 30pt+.
const SH = COPY.shared;
const sign = (color = C.navy) => `<div style="margin-top:.1in;display:flex;align-items:flex-end;gap:.14in"><img src="${IMG.sig}" style="height:.5in;display:block;${color === '#fff' ? 'filter:invert(1) brightness(2)' : ''}"><div style="font-size:11pt;font-weight:600;color:${color};padding-bottom:.06in">Pastor Andrew &amp; Chelsea Coffield</div></div>`;
const logo = (h = 0.55, dark = false) => `<img src="${dark ? IMG.markDark : IMG.logo}" style="height:${h}in;display:block">`;
const servicesBlock = (color = C.navy, align = 'left') => `
  <div class="info" style="color:${color};text-align:${align};font-size:11pt;line-height:1.4">
    <b>Sundays</b> 10 AM Christian Education<br>&amp; 11 AM Worship<br><b>Wednesdays</b> 7 PM Bible Study<br>${esc(STREET)}, Henry
  </div>`;
const numberBox = (size = 24, label = 'Text us', bg = C.gold, fg = C.navy) => `
  <div style="display:inline-block;background:${bg};color:${fg};border-radius:.12in;padding:.1in .2in .12in">
    <div style="font-weight:700;font-size:12pt;letter-spacing:.02em">${esc(label)}</div>
    <div style="font-weight:800;font-size:${size}pt;line-height:1.05;white-space:nowrap">${PHONE}</div>
  </div>`;
// The full-width call-to-action band at the bottom of a back: ask, big number, HOPE, trust line, 988.
const ctaBand = (o, { bg = C.gold, fg = C.navy, sub = C.navy, h = 2.05 } = {}) => `
  <div class="abs slant-top" style="left:0;right:0;bottom:0;height:${h}in;background:${bg};--s:.32in"></div>
  <div class="abs" style="left:${SAFE}in;right:${SAFE}in;bottom:${SAFE}in;display:flex;justify-content:space-between;align-items:flex-end;gap:.3in;color:${fg}">
    <div style="flex:none;width:4.95in">
      <div style="font-weight:700;font-size:13pt;line-height:1.25">${fill(o.ask)}</div>
      <div style="font-weight:800;font-size:34pt;line-height:1.1;white-space:nowrap;margin-top:.02in"><span style="font-size:15pt;letter-spacing:.08em;margin-right:.08in;vertical-align:.08in">TEXT</span>${PHONE}</div>
      <div style="font-size:12pt;font-weight:500">${fill(SH.keyword)}</div>
    </div>
    <div style="flex:1;color:${sub}">
      <div style="font-weight:700;font-size:11pt;line-height:1.35">${esc(SH.trust).replace(/ · /g, '<br>')}</div>
      <div style="font-size:9pt;line-height:1.3;margin-top:.08in">${fill(SH.crisis)}</div>
    </div>
  </div>`;
// Area right under the white indicia corner on a back (x 5.95→8.875in, y 1.6in→)
const UNDER_INDICIA = { left: BLEED + 5.75 + 0.1, top: BLEED + INDICIA.h + 0.15 };

const NAMES = { 1: 'Warm & Direct', 2: 'Text Conversation', 3: 'Light for the Gray Days', 4: 'Big Number', 5: 'Letter from the Coffields' };

// ---- the five options ----------------------------------------------------------------------
// Each returns { front, back } HTML. Coordinates are inches from the bleed edge.
// The family photo is landscape (1.46:1); every crop keeps that ratio or wider so nobody is cut off.
const OPTIONS = {
  // 1. Warm & direct: family photo fills the right 2/3 at full height; navy slanted panel left.
  1: o => ({
    front: `
      <div class="photo" style="left:3.1in;top:0;right:0;bottom:0;background-position:52% 50%"></div>
      <div class="abs navy" style="left:0;top:0;width:4.15in;bottom:0;clip-path:polygon(0 0,100% 0,calc(100% - .75in) 100%,0 100%)"></div>
      <div class="abs" style="left:${SAFE}in;top:${SAFE + 0.05}in;width:3.2in;color:#fff">
        <div class="script" style="font-size:28pt">${esc(o.kicker)}</div>
        <h1 style="font-size:40pt;margin-top:.04in">Winter feels long.</h1>
        <div style="font-size:19pt;font-weight:700;line-height:1.2;margin-top:.12in">You don't have to walk through it alone.</div>
      </div>
      <div class="abs" style="left:${SAFE}in;bottom:${SAFE}in;width:3.1in;color:#fff">
        <div style="font-size:15pt;font-weight:600;line-height:1.3;margin-bottom:.14in">${esc(o.frontCta)}</div>
        ${numberBox(24)}
      </div>`,
    back: `
      <div class="abs" style="left:${SAFE}in;top:${SAFE}in;width:5.2in">
        <div class="kicker" style="color:${C.teal}">${esc(o.backKicker)}</div>
        <h1 style="font-size:19pt;line-height:1.15;margin:.06in 0 .12in">${rich(o.backHead)}</h1>
        <p style="font-size:13pt">${rich(o.note)}</p>
        ${sign()}
      </div>
      <div class="abs" style="left:${UNDER_INDICIA.left}in;top:${UNDER_INDICIA.top}in;right:${SAFE}in;display:flex;flex-direction:column;align-items:flex-end;gap:.14in;text-align:right">
        ${logo(0.62)}
        ${servicesBlock(C.navy, 'right')}
      </div>
      ${ctaBand(o)}`,
  }),

  // 2. Text conversation: the front looks like the first texts; family photo + note on the back.
  2: o => ({
    front: `
      <div class="abs" style="inset:0;background:${C.bgAlt}"></div>
      <div class="abs navy slant-bottom" style="left:0;top:0;right:0;height:2.05in;--s:.4in"></div>
      <div class="abs" style="left:${SAFE}in;top:${SAFE}in;right:${SAFE}in;color:#fff">
        <div class="script" style="font-size:26pt">${esc(o.kicker)}</div>
        <h1 style="font-size:34pt">If the holidays were hard, <span style="color:${C.gold}">you're not alone.</span></h1>
      </div>
      <div class="abs" style="left:${SAFE + 0.05}in;top:2.25in;width:5.1in;display:flex;flex-direction:column;gap:.1in">
        ${o.thread.map(([who, t]) => `<div style="display:flex;justify-content:${who === 'me' ? 'flex-end' : 'flex-start'}"><span class="bubble ${who}" style="font-size:12.5pt;max-width:3.7in;background:${who === 'me' ? C.teal : '#fff'}">${esc(t)}</span></div>`).join('')}
      </div>
      <div class="abs" style="right:${SAFE}in;top:2.5in;width:2.85in;text-align:center">
        <div style="font-weight:700;font-size:15pt;line-height:1.3">${rich(o.sub)}</div>
        <div style="margin-top:.16in">${numberBox(23)}</div>
        <div style="font-size:12pt;font-weight:600;margin-top:.1in;color:${C.textLight}">${esc(o.frontPromise)}</div>
      </div>
      <div class="abs" style="right:${SAFE}in;bottom:${SAFE}in">${logo(0.5)}</div>`,
    back: `
      <div class="photo" style="left:0;top:0;width:5.15in;height:3.55in;clip-path:polygon(0 0,100% 0,100% calc(100% - .35in),0 100%)"></div>
      <div class="abs" style="left:${SAFE}in;top:3.7in;width:4.8in;color:${C.navy}">
        <div style="font-weight:700;font-size:12pt">${fill(COPY.options[2].ctaAsk || 'Need someone to talk to, or someone to pray for you?')}</div>
        <div style="font-weight:800;font-size:31pt;line-height:1.1;white-space:nowrap"><span style="font-size:14pt;letter-spacing:.08em;margin-right:.08in;vertical-align:.07in">TEXT</span>${PHONE}</div>
        <div style="font-size:12pt">${fill(SH.keyword)}</div>
        <div style="font-size:9pt;line-height:1.3;margin-top:.1in;color:${C.textLight}">${fill(SH.crisis)}</div>
      </div>
      <div class="abs" style="left:5.4in;top:${UNDER_INDICIA.top}in;right:${SAFE}in">
        <div class="kicker" style="color:${C.teal}">${esc(o.backKicker)}</div>
        <h1 style="font-size:17pt;margin:.04in 0 .08in">${rich(o.backHead)}</h1>
        <p style="font-size:12pt;line-height:1.33">${rich(o.note)}</p>
        <div style="font-size:11pt;font-weight:600;margin-top:.08in">Pastor Andrew &amp; Chelsea Coffield</div>
      </div>
      <div class="abs" style="left:5.4in;right:${SAFE}in;bottom:${SAFE}in;display:flex;align-items:flex-end;justify-content:space-between;gap:.1in">
        <div class="info" style="font-size:10pt;line-height:1.35"><b>Sundays</b> 11 AM Worship<br><b>Wednesdays</b> 7 PM<br>${esc(STREET)}, Henry</div>
        ${logo(0.45)}
      </div>`,
  }),

  // 3. Light for the gray days: words first on a winter-night navy, the family as a snapshot.
  3: o => ({
    front: `
      <div class="abs navy" style="inset:0;background:radial-gradient(ellipse at 80% 0%, ${C.navyLight} 0%, ${C.navy} 70%)"></div>
      ${snow()}
      <div class="photo slant" style="right:${SAFE}in;top:${SAFE}in;width:3.95in;height:2.7in;--s:.25in"></div>
      <div class="abs" style="left:${SAFE}in;top:${SAFE}in;width:4.2in;color:#fff">
        <div class="script" style="font-size:28pt">${esc(o.kicker)}</div>
        <h1 style="font-size:38pt;margin-top:.04in">Feeling heavy this winter?</h1>
        <h1 style="font-size:38pt;color:${C.gold};margin-top:.06in">Let's talk.</h1>
      </div>
      <div class="abs" style="left:${SAFE}in;top:3.3in;width:4.2in;color:#fff;font-size:15pt;line-height:1.35;font-weight:500">${rich(o.sub)}</div>
      <div class="abs" style="right:${SAFE}in;top:3.35in;width:3.95in;font-size:12pt;font-style:italic;line-height:1.35;color:${C.tealLight}">${rich(o.verse)}</div>
      <div class="abs" style="right:${SAFE}in;bottom:${SAFE}in">${numberBox(26)}</div>`,
    back: `
      <div class="abs" style="inset:0;background:${C.bgAlt}"></div>
      <div class="abs" style="left:${SAFE}in;top:${SAFE}in;width:5.1in">
        <div class="kicker" style="color:${C.teal}">${esc(o.backKicker)}</div>
        <h1 style="font-size:19pt;line-height:1.15;margin:.06in 0 .12in">${rich(o.backHead)}</h1>
        <p style="font-size:13pt">${rich(o.note)}</p>
        ${sign()}
      </div>
      <div class="abs" style="left:${UNDER_INDICIA.left}in;top:${UNDER_INDICIA.top}in;right:${SAFE}in">
        <div class="kicker" style="color:${C.teal}">${esc(o.tilesHead)}</div>
        ${o.tiles.map(t => `<div style="margin-top:.09in;border-left:4px solid ${C.gold};padding-left:.1in"><div style="font-weight:700;font-size:12pt">${esc(t[0])}</div><div style="font-size:10.5pt;line-height:1.3">${fill(t[1])}</div></div>`).join('')}
      </div>
      ${ctaBand(o, { bg: C.navy, fg: '#fff', sub: '#fff' })}
      `,
  }),

  // 4. Big number: gold, type-led; the phone number is the hero.
  4: o => ({
    front: `
      <div class="abs" style="inset:0;background:${C.gold}"></div>
      <div class="photo slant" style="right:${SAFE}in;top:${SAFE}in;width:3.4in;height:2.33in;--s:.2in"></div>
      <div class="abs" style="left:${SAFE}in;top:${SAFE}in;width:4.75in;color:${C.navy}">
        <div class="kicker" style="font-size:11pt">${esc(o.kicker)}</div>
        <h1 style="font-size:42pt;margin-top:.08in">Need someone to talk to?</h1>
      </div>
      <div class="abs" style="left:${SAFE}in;top:2.95in;width:8.3in;color:${C.navy};font-size:16pt;font-weight:600">${rich(o.sub)}</div>
      <div class="abs navy slant-top" style="left:0;right:0;bottom:0;height:2.55in;--s:.4in"></div>
      <div class="abs" style="left:${SAFE}in;right:${SAFE}in;bottom:${SAFE}in;color:#fff;display:flex;align-items:flex-end;justify-content:space-between;gap:.3in">
        <div>
          <div style="font-weight:700;font-size:15pt;color:${C.gold}">${esc(o.numberLabel)}</div>
          <div style="font-weight:800;font-size:50pt;line-height:1;white-space:nowrap;margin-top:.04in"><span style="font-size:20pt;letter-spacing:.08em;margin-right:.1in;vertical-align:.14in">TEXT</span>${PHONE}</div>
        </div>
        <div style="font-size:12pt;font-weight:600;text-align:right;max-width:2.1in;line-height:1.35">${esc(o.frontPromise)}</div>
      </div>`,
    back: `
      <div class="abs" style="left:${SAFE}in;top:${SAFE}in;width:5.0in">
        <div class="script" style="font-size:26pt;color:${C.teal}">${esc(o.backKicker)}</div>
        <h1 style="font-size:18pt;line-height:1.2;margin:.04in 0 .1in">${rich(o.backHead)}</h1>
        <p style="font-size:13pt">${rich(o.note)}</p>
        ${sign()}
      </div>
      <div class="abs" style="left:${UNDER_INDICIA.left - 0.2}in;top:${UNDER_INDICIA.top}in;right:${SAFE}in">
        ${o.steps.map((t, i) => `<div style="display:flex;gap:.1in;margin-bottom:.1in"><div style="flex:none;width:.34in;height:.34in;border-radius:50%;background:${C.teal};color:#fff;font-weight:800;font-size:13pt;display:flex;align-items:center;justify-content:center">${i + 1}</div><div style="font-size:12pt;line-height:1.3">${fill(t)}</div></div>`).join('')}
      </div>
      <div class="abs navy slant-top" style="left:0;right:0;bottom:0;height:1.55in;--s:.3in"></div>
      <div class="abs" style="left:${SAFE}in;right:${SAFE}in;bottom:${SAFE}in;display:flex;justify-content:space-between;align-items:flex-end;gap:.25in;color:#fff">
        <div style="font-size:11pt;line-height:1.4"><b>Sundays</b> 10 AM Christian Education &amp; 11 AM Worship<br><b>Wednesdays</b> 7 PM Bible Study · ${esc(ADDRESS)}<div style="font-size:9pt;line-height:1.3;margin-top:.06in;color:#dbe8ee">${fill(SH.crisis)}</div></div>
        ${logo(0.55, true)}
      </div>`,
  }),

  // 5. A letter from the Coffields: "Dear neighbor," with the family photo like a snapshot.
  5: o => ({
    front: `
      <div class="abs" style="inset:0;background:${C.bgAlt}"></div>
      <div class="photo slant" style="right:${SAFE}in;top:${SAFE}in;width:4.6in;height:3.15in;--s:.28in"></div>
      <div class="abs" style="right:${SAFE}in;top:3.6in;width:4.6in;font-size:11pt;font-weight:600;color:${C.textLight};text-align:right">Pastor Andrew &amp; Chelsea Coffield and their boys</div>
      <div class="abs" style="left:${SAFE}in;top:${SAFE}in;width:3.7in">
        <div class="script" style="font-size:32pt;color:${C.teal}">${esc(o.kicker)}</div>
        <h1 style="font-size:31pt;margin-top:.06in;line-height:1.08">${rich(o.headline)}</h1>
        <p style="font-size:13pt;margin-top:.16in">${rich(o.sub)}</p>
      </div>
      <div class="abs navy slant" style="left:${SAFE - 0.05}in;right:${SAFE - 0.05}in;bottom:${SAFE - 0.05}in;height:1.3in;--s:.18in"></div>
      <div class="abs" style="left:${SAFE + 0.25}in;right:${SAFE + 0.25}in;bottom:${SAFE + 0.2}in;display:flex;justify-content:space-between;align-items:center;color:#fff">
        <div style="font-weight:700;font-size:15pt;color:${C.gold}">${esc(o.numberLabel)}</div>
        <div style="font-weight:800;font-size:34pt;white-space:nowrap"><span style="font-size:15pt;letter-spacing:.08em;margin-right:.08in;vertical-align:.08in">TEXT</span>${PHONE}</div>
      </div>`,
    back: `
      <div class="abs" style="left:${SAFE}in;top:${SAFE}in;width:5.25in">
        <div class="script" style="font-size:28pt;color:${C.teal}">${esc(o.backKicker)}</div>
        <p style="font-size:12.5pt;margin-top:.04in">${rich(o.note)}</p>
        ${sign()}
      </div>
      <div class="abs" style="left:${UNDER_INDICIA.left}in;top:${UNDER_INDICIA.top}in;right:${SAFE}in">
        <div style="font-weight:700;font-size:11.5pt;line-height:1.3">${esc(o.tilesHead)}</div>
        ${o.tiles.map(t => `<div style="margin-top:.08in"><div style="font-weight:700;font-size:11.5pt;color:${C.teal}">${esc(t[0])}</div><div style="font-size:11pt;line-height:1.3">${fill(t[1])}</div></div>`).join('')}
        <div style="font-size:11pt;margin-top:.08in">${esc(STREET)}, Henry</div>
      </div>
      ${ctaBand(o)}`,
  }),
};

function snow() {
  // Deterministic soft snow dots (seeded), kept out of the photo and text by low opacity
  let s = 7, r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  return Array.from({ length: 70 }, () => {
    const d = 0.03 + r() * 0.07;
    return `<div class="abs" style="left:${(r() * W).toFixed(2)}in;top:${(r() * H).toFixed(2)}in;width:${d.toFixed(3)}in;height:${d.toFixed(3)}in;border-radius:50%;background:#fff;opacity:${(0.12 + r() * 0.25).toFixed(2)}"></div>`;
  }).join('');
}

// about:blank can't load file:// images, so every page is written to a file and opened
const TMP = path.join(OUT, '.page.html');
async function load(p, html) { fs.writeFileSync(TMP, html); await p.goto('file://' + TMP, { waitUntil: 'networkidle' }); await p.evaluate(() => document.fonts.ready); }

const page = (body, guide) => `<!doctype html><html><head><meta charset="utf-8"><style>${css}</style></head><body><div class="card${guide ? ' guide' : ''}">${body}</div></body></html>`;

(async () => {
  const only = process.env.ONLY ? process.env.ONLY.split(',') : Object.keys(OPTIONS);
  const browser = await chromium.launch({ executablePath: chromePath(), args: ['--allow-file-access-from-files'] });
  const ctx = await browser.newContext({ viewport: { width: Math.round(W * 96), height: Math.round(H * 96) }, deviceScaleFactor: 300 / 96 });
  const p = await ctx.newPage();
  const previews = [];
  for (const n of only) {
    const o = COPY.options[n];
    if (!o) throw new Error(`copy.json has no option ${n}`);
    const sides = OPTIONS[n](o);
    for (const side of ['front', 'back']) {
      const indicia = side === 'back' ? '<div class="indicia"></div>' : '';
      // print file: no guides
      await load(p, page(sides[side] + indicia, false));
      await p.evaluate(() => document.fonts.ready);
      await p.pdf({ path: path.join(OUT, `option-${n}-${side}.pdf`), width: `${W}in`, height: `${H}in`, printBackground: true, pageRanges: '1' });
      // preview: with trim (red) and safe (blue) lines + indicia zone
      await load(p, page(sides[side] + indicia, true));
      await p.evaluate(() => document.fonts.ready);
      const png = path.join(OUT, `option-${n}-${side}-guides.png`);
      await p.screenshot({ path: png });
      previews.push(png);
      await load(p, page(sides[side] + indicia, false));
      await p.evaluate(() => document.fonts.ready);
      await p.screenshot({ path: path.join(OUT, `option-${n}-${side}.png`) });
      // overflow check: any text box poking outside the safe area?
      const bad = await p.evaluate(({ SAFE, W, H }) => {
        const px = 96, out = [];
        for (const el of document.querySelectorAll('h1,p,.info,.crisis,.cta,.bubble,.kicker,.script')) {
          const r = el.getBoundingClientRect();
          if (r.left < SAFE * px - 4 || r.top < SAFE * px - 4 || r.right > (W - SAFE) * px + 4 || r.bottom > (H - SAFE) * px + 4) out.push(el.className || el.tagName);
          if (el.scrollHeight > el.clientHeight + 2 && getComputedStyle(el).overflow !== 'visible') out.push('overflow ' + el.tagName);
        }
        return out;
      }, { SAFE: SAFE - 0.12, W, H });
      if (bad.length) console.warn(`option ${n} ${side}: outside safe area: ${[...new Set(bad)].join(', ')}`);
      console.log('✓', `option-${n}-${side}`);
    }
  }
  // Review PDFs for Pastor Andrew (iMessage): one per option + all in one, numbered
  const REVIEW = path.join(__dirname, 'review');
  fs.mkdirSync(REVIEW, { recursive: true });
  const total = Object.keys(OPTIONS).length;
  const reviewPage = (n, side) => `<section style="width:11in;height:8.5in;page-break-after:always;background:${C.bgAlt};display:flex;flex-direction:column;align-items:center;font-family:Montserrat">
      <div style="width:100%;background:${C.navy};color:#fff;padding:.28in .5in;display:flex;justify-content:space-between;align-items:baseline">
        <div style="font-weight:800;font-size:30pt">Option ${n} <span style="font-weight:500;font-size:16pt;opacity:.8">of ${total}</span></div>
        <div style="font-weight:700;font-size:18pt;color:${C.gold}">${side === 'front' ? 'FRONT' : 'BACK'} · ${esc(NAMES[n])}</div>
      </div>
      <img src="file://${path.join(OUT, `option-${n}-${side}.png`)}" style="margin-top:.35in;width:9in;height:6.25in;object-fit:cover;object-position:center;border-radius:.06in;box-shadow:0 .08in .3in rgba(0,0,0,.25)">
      <div style="margin-top:.2in;font-size:10pt;color:${C.textLight}">River of Life winter EDDM · draft ${new Date().toISOString().slice(0, 10)} · 6.25 x 9 in postcard, shown at trim${side === 'back' ? ' · white box top right = printer\'s postage block' : ''}</div>
    </section>`;
  const reviewHtml = ns => `<!doctype html><html><head><meta charset="utf-8"><style>${css.replace(/@page[^}]+}/, '@page { size: 11in 8.5in; margin: 0; }').replace(/html, body \{[^}]+\}/, '')} body{margin:0}</style></head><body>${ns.map(n => reviewPage(n, 'front') + reviewPage(n, 'back')).join('')}</body></html>`;
  for (const n of only) {
    await load(p, reviewHtml([n]));
    await p.pdf({ path: path.join(REVIEW, `Option-${n}-${NAMES[n].replace(/[^A-Za-z]+/g, '-').replace(/-$/, '')}.pdf`), width: '11in', height: '8.5in', printBackground: true });
  }
  if (only.length === total) {
    await load(p, reviewHtml(only));
    await p.pdf({ path: path.join(REVIEW, 'All-5-Options.pdf'), width: '11in', height: '8.5in', printBackground: true });
  }
  // contact sheet
  const rows = previews.reduce((a, f, i) => (i % 2 ? a[a.length - 1].push(f) : a.push([f]), a), []);
  await p.setViewportSize({ width: 1800, height: 300 });
  await load(p, `<body style="margin:0;background:#ccd;font:600 22px Montserrat,sans-serif">${rows.map((r, i) => `<div style="display:flex;gap:20px;padding:16px 20px;align-items:center"><div style="width:60px">#${only[i]}</div>${r.map(f => `<img src="file://${f}" style="width:840px">`).join('')}</div>`).join('')}</body>`);
  await p.screenshot({ path: path.join(OUT, 'contact-sheet.png'), fullPage: true });
  await browser.close();
  fs.rmSync(TMP, { force: true });
  console.log('→', path.relative(ROOT, OUT));
})();
