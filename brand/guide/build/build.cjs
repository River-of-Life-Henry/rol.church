/**
 * River of Life Brand & Theme Guide: builds brand/guide/index.html and renders
 * brand/guide/River-of-Life-Brand-Guide.pdf (US Letter, fonts embedded).
 *
 *   node brand/guide/build/measure.cjs   (optional: re-measure the live type scale → measured.json)
 *   node brand/guide/build/shoot.cjs     (optional: re-shoot site components → assets/shots/)
 *   node brand/guide/build/build.cjs     (HTML + PDF; fails if any page's content overflows)
 *
 * Values are read from the repo where they live (tokens.css, graphics.json, icons.ts, cmyk.json
 * made with the macOS "Generic CMYK" ICC profile). Every page is a fixed 8.5×11in sheet, so page
 * numbers and the contents are exact.
 */
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');
const { ROOT, read, table, H, md, dodont, fig, note, icon, esc, contrast, nearestPms, hexRgb } = L;
const GUIDE = path.resolve(__dirname, '..');
const C = L.tokenColors();
const CMYK = JSON.parse(fs.readFileSync(path.join(__dirname, 'cmyk.json'), 'utf8'));
const GRAPHICS = JSON.parse(read('design/church-center/graphics.json'));
const SHAPE = GRAPHICS.shape;
const coverOf = f => GRAPHICS.graphics.find(g => g.file === f);
const TODAY = '2026-12-18';
const PHONE = read('src/config/church.ts').match(/phone:\s*'([^']+)'/)[1];

// ======================================================================================
// Page frame
// ======================================================================================
const pages = []; // { html, section, title, toc }
let section = { n: 0, name: '' };
function opener(n, kicker, title, intro, body, tocTitle, runName) {
  section = { n, name: runName || title };
  pages.push({ section, toc: tocTitle || title, html: `
  <div class="opener"><div class="op-gold"></div><div class="op-navy">
    <div class="op-num">${String(n).padStart(2, '0')}</div>
    <div><div class="op-kick">${esc(kicker)}</div><div class="op-title">${esc(title)}</div></div>
  </div></div>
  <div class="op-body">${intro ? `<p class="lead">${md(intro)}</p>` : ''}${body}</div>` });
}
function page(title, body, opts = {}) {
  pages.push({ section, toc: opts.toc, html: `<div class="body">${title ? `<h2 class="pt">${md(title)}</h2>` : ''}${body}</div>` });
}

// ======================================================================================
// Shared bits
// ======================================================================================
const slantBox = (inner, { bg = C.navy, fg = '#fff', s = '10pt', r = '10pt', pad = '10pt 12pt', extra = '' } = {}) =>
  `<div class="sbox" style="--s:${s};background:${bg};color:${fg};border-radius:${r};padding:calc(${s} + ${pad.split(' ')[0]}) ${pad.split(' ')[1] || pad.split(' ')[0]};${extra}">${inner}</div>`;
const pct = (a, b, d = 1) => `${(a / b * 100).toFixed(d)}%`;
const deg = (rise, run, d = 1) => `${(Math.atan(rise / run) * 180 / Math.PI).toFixed(d)}°`;
const kick = s => `<div class="kick">${esc(s)}</div>`;
const pill = (t, bg, fg) => `<span class="pill" style="background:${bg};color:${fg}">${t}</span>`;

// ======================================================================================
// COVER
// ======================================================================================
pages.push({ cover: true, html: `
<div class="cover">
  <div class="cv-photo" style="background-image:url('assets/cover.jpg')"></div>
  <div class="cv-shade"></div>
  <div class="cv-gold"></div>
  <div class="cv-panel">
    <img class="cv-logo" src="assets/logo/logo-dark.png">
    <div class="cv-kick">Where life begins</div>
    <div class="cv-title">Brand &amp; Theme Guide</div>
    <div class="cv-sub">River of Life · Henry, Illinois</div>
    <div class="cv-meta">Website · Church Center · Social · Link previews · Printable calendar · EDDM postcards</div>
    <div class="cv-meta2">Version 1 · ${TODAY} · built from the code in River-of-Life-Henry/rol.church</div>
  </div>
</div>` });

// ======================================================================================
// CONTENTS (filled in after all pages exist)
// ======================================================================================
pages.push({ toc: null, contents: true, html: '' });

// ======================================================================================
// 1. WHO WE ARE
// ======================================================================================
opener(1, 'Who we are', 'Name, words & voice', 'One look and one voice everywhere: the website, Church Center, Facebook, YouTube, link previews, the printed calendar and mailed postcards. When this guide and the code disagree, **the code wins** (`src/styles/tokens.css`, `src/config/church.ts`).', `
<div class="g2">
<div>
<h3>Name usage</h3>
${table(['Write', 'When'], [
  ['**River of Life**', 'The church, in headlines, titles and body text (`CHURCH.name`)'],
  ['**River of Life - Henry**', 'Naming the place: events, footer, Directions, Visit, About, Contact. A spaced hyphen, never an en dash or "of Henry"'],
  ['River of Life Church', 'Accepted alternate name (search, directories) (`CHURCH.alternateNames`)'],
  ['ROL / ROL Henry', 'Only where space forces it: hashtags, file names, a QR caption. Never in headlines'],
], { cols: ['36%', '64%'] })}
<h3>Words we use</h3>
${table(['Say', 'Never say'], [
  ['**Pentecostal** church', '"Apostolic" (church decision; checked in SEO text)'],
  ['Member church of the United Pentecostal Church International (UPCI), in the footer only', '"UPCI", "Oneness", "altar call" in headlines'],
  ['Senior Pastor Andrew Coffield; Pastors Andrew & Chelsea Coffield', 'Pastor names typed by hand in new places (use `CHURCH.pastors`)'],
  ['Sunday 11 AM', '"Sunday at 11:00 a.m. CST"'],
], { cols: ['55%', '45%'] })}
</div>
<div>
<h3>Facts: never retyped</h3>
${table(['Fact', 'Value', 'Source'], [
  ['Slogan', '*Where life begins*', '`CHURCH.slogan`'],
  ['Address', '425 University Ave, Henry, IL 61537 (always links to /directions)', '`utils/locations.ts`'],
  ['Phone · email', `${PHONE} · info@rol.church`, '`CHURCH.phone`'],
  ['Services', 'Sun 10 AM Christian Education, 11 AM Worship; Wed 7 PM Bible Study (Central)', '`SERVICE_TIMES`'],
  ['Kids · youth', 'Kids through 11 (Sun); Youth 12–18 (Wed 7:15–8:15 PM)', '`YOUTH_TIME`'],
  ['Website', 'rol.church', '`SITE_URL`'],
  ['Church Center', 'rolhenry.churchcenter.com', '`CHURCH_CENTER_URL`'],
  ['Social', 'facebook.com/rolhenry · youtube.com/@rol-henry', '`SOCIAL`'],
], { cols: ['17%', '50%', '33%'] })}
${note('Graphics and print pull facts from config too: the Church Center renderer and the EDDM renderer read the phone number from `src/config/church.ts`, so one change updates everything.')}
</div>
</div>`);

page('Voice: a neighbor inviting a neighbor', `
<p>Warm, plain, hopeful, short. Second person ("you"), contractions, sentence case for body text, Title Case for short titles and buttons. Lead with the person's benefit, then the detail. One clear next step per screen.</p>
${table(['DO write', "DON'T write"], [
  ['"We\'d love to meet you."', '"Visitors are encouraged to complete the guest form."'],
  ['"Before you go, may we pray for you?"', '"Submit your prayer request now!"'],
  ['"Find your people"', '"Join one of our many small group opportunities"'],
  ['"Not sure? Just come. You\'re welcome."', 'Insider words in headlines'],
  ['"Plan Your Visit", "Get Directions", "Watch Live"', '"Click here", "Submit", "Open Henry in Google Maps"'],
  ['"Everyone is welcome at every event. Bring a friend!"', 'Countdown urgency outside real service times'],
], { cols: ['50%', '50%'] })}
${dodont([
  'Use **verb + object** on every button ("Share a prayer request").',
  'Keep titles to 2–5 words; put the detail in one short line under them.',
  'Pair a title with **one** Dancing Script line: *Welcome home* / **River of Life**.',
  'Proofread names and titles: "Senior Pastor Andrew Coffield" (title, then name).',
  'Show missing Planning Center content as a red helper on the dev site, never invented copy.',
], [
  'Pressure, guilt or use five buttons competing for attention.',
  'Type a phone number, address, time or link by hand into a page or a graphic.',
  'Mention the Chillicothe campus anywhere except `/chillicothe` and its own events.',
  'Use ALL CAPS for more than 2–3 words (badges like "LIVE NOW", "FEATURED EVENT" are the exception).',
  'Use "ROL" in public text except where space forces it.',
])}
<h3>Tone by place</h3>
${table(['Place', 'Tone', 'Example'], [
  ['Website headers', 'Short, welcoming, one script line', '**Events** / *Everyone is welcome at every event. Bring a friend!*'],
  ['Church Center graphics', 'Title + script kicker; readable at phone size', '*New here?* / **Plan Your Visit**'],
  ['Pop-ups', 'A question, one action, a polite way out', '*May we pray for you?* · Share a prayer request · No thanks'],
  ['Print calendar', 'Names only, big; one script slogan', '**December** 2026 · River of Life · *Where life begins*'],
  ['EDDM postcards', 'Personal, from the pastors\' family; one action', '"Text ' + PHONE + '" · signed *Andrew* & *Chelsea*'],
], { cols: ['20%', '34%', '46%'] })}
`);

// ======================================================================================
// 2. LOGO
// ======================================================================================
opener(2, 'The mark', 'Logo', 'A circle: a gold-and-blue river landscape (the Henry bridge over the Illinois River), with "RIVER of LIFE" in the logo teal beside it. The logo is artwork: it keeps its own colors, including its brighter teal `#2d9cca`.', `
<div class="g2" style="align-items:start">
<div>
<div class="logo-stage light"><img src="assets/logo/logo.png" style="width:2.6in"></div>
<div class="cap">Full logo on white · <code>public/logo.png</code> (700×246), <code>logo.webp</code></div>
<div class="logo-stage dark"><img src="assets/logo/logo.png" style="width:2.6in"></div>
<div class="cap">Full logo on navy <code>#1a3a4a</code> (the header over photos uses it the same way)</div>
<div class="g2" style="gap:.15in;margin-top:.1in">
  <div><div class="logo-stage light sq"><img src="assets/logo/logo-light.png" style="width:1.05in"></div><div class="cap">Circle mark, light · <code>brand/church-center/logo-light.png</code></div></div>
  <div><div class="logo-stage dark sq"><img src="assets/logo/logo-dark.png" style="width:1.05in"></div><div class="cap">Circle mark, dark (white rim) · <code>logo-dark.png</code></div></div>
</div>
</div>
<div>
<h3>Clear space</h3>
<svg viewBox="0 0 300 200" class="diagram" style="width:82%">
  <rect x="10" y="10" width="280" height="180" fill="${C['bg-alt']}" stroke="${C.teal}" stroke-dasharray="4 3"/>
  <rect x="55" y="55" width="90" height="90" fill="none" stroke="${C.navy}" stroke-width=".6"/>
  <image href="assets/logo/logo-light.png" x="55" y="55" width="90" height="90"/>
  <text x="160" y="92" font-size="13" font-weight="700" fill="${C.teal}" font-family="Montserrat">RIVER</text>
  <text x="160" y="112" font-size="13" font-weight="700" fill="${C.teal}" font-family="Montserrat">of LIFE</text>
  <line x1="55" y1="10" x2="55" y2="55" stroke="${C.gold}" stroke-width="2"/><text x="60" y="36" font-size="9" fill="${C.navy}" font-family="Montserrat" font-weight="700">¼ H</text>
  <line x1="10" y1="100" x2="55" y2="100" stroke="${C.gold}" stroke-width="2"/><text x="16" y="94" font-size="9" fill="${C.navy}" font-family="Montserrat" font-weight="700">¼ H</text>
  <line x1="150" y1="145" x2="150" y2="190" stroke="${C.gold}" stroke-width="2"/><text x="155" y="172" font-size="9" fill="${C.navy}" font-family="Montserrat" font-weight="700">¼ H</text>
  <line x1="268" y1="55" x2="268" y2="145" stroke="${C.navy}" stroke-width="1"/><text x="248" y="103" font-size="9" fill="${C.navy}" font-family="Montserrat" font-weight="700">H</text>
</svg>
<p class="small">Keep clear space of at least <b>¼ of the logo's height</b> on every side (no text, edges or busy photo inside it).</p>
<h3>Minimum sizes</h3>
${table(['Use', 'Full logo', 'Circle mark'], [
  ['Screen (in use today)', '199×70 px desktop header; 102×36 px phone header (measured)', '16–32 px favicon, 180 apple-touch, 192/512 app icons'],
  ['Screen minimum (recommended)', '100 px wide', '24 px (16 px favicon only)'],
  ['Print minimum (recommended)', '1.25 in wide', '0.375 in (calendar uses 0.7 in)'],
], { cols: ['30%', '40%', '30%'] })}
<p class="small">Sizes in use were measured on dev.rol.church; the "recommended" minimums are not enforced in code.</p>
<h3>Files</h3>
${table(['File', 'Use'], [
  ['`public/logo.png` / `.webp`', 'Website header, print, documents'],
  ['`favicon.ico/png`, `apple-touch-icon.png`, `icon-192/512.png`, `icon-mask.png`', 'Browser tabs, home-screen icons (`scripts/make-icons.py`)'],
  ['`brand/church-center/logo-light.png` / `logo-dark.png`', 'Church Center (1024×1024, transparent corners)'],
  ['`public/icon-512.png`', 'Facebook / YouTube profile picture'],
], { cols: ['55%', '45%'] })}
</div></div>`);

const dontTile = (inner, label, bg = '#fff') => `<div class="dt"><div class="dt-stage" style="background:${bg}">${inner}</div><div class="dt-x">✕</div><div class="dt-cap">${label}</div></div>`;
page('Logo: what not to do', `
<p>Every example below is a real mistake to avoid. The fix is always the same: use the original file at its original proportions, on white, light blue or navy.</p>
<div class="dts">
${dontTile('<img src="assets/logo/logo.png" style="width:1.6in;height:.42in">', "Don't stretch or squash")}
${dontTile('<img src="assets/logo/logo.png" style="width:1.5in;filter:hue-rotate(150deg) saturate(1.6)">', "Don't recolor (the logo keeps #2d9cca and its gold)")}
${dontTile('<img src="assets/logo/logo.png" style="width:1.5in;filter:drop-shadow(0 0 1.5px #e11) drop-shadow(0 0 1px #e11)">', "Don't outline it")}
${dontTile('<img src="assets/logo/logo.png" style="width:1.5in;filter:drop-shadow(4px 6px 4px rgba(0,0,0,.6))">', "Don't add drop shadows or glows")}
${dontTile('<img src="assets/logo/logo.png" style="width:1.4in;transform:rotate(-14deg)">', "Don't rotate it (only boxes slant, never the logo)")}
${dontTile('<div style="background:#fff;padding:6px"><img src="assets/logo/logo-light.png" style="width:.8in;display:block"></div>', "Don't put a white square behind the circle", C.navy)}
${dontTile('<img src="assets/logo/logo.png" style="width:1.5in">', "Don't put it on a busy photo without a navy panel", "url('assets/photo-picnic.jpg') center/cover")}
${dontTile(`<div style="font-family:'Dancing Script';font-size:22pt;color:${C.teal};font-weight:700">River of Life</div>`, "Don't redraw the wordmark in another font")}
${dontTile('<img src="assets/logo/logo.png" style="width:1.5in">', "Don't use it on teal or gold (it disappears)", C.teal)}
</div>
<h3>Do</h3>
<div class="g3">
${['light', 'bgalt', 'dark'].map((k, i) => `<div><div class="logo-stage ${k === 'bgalt' ? '' : k}" style="height:1.05in;${k === 'bgalt' ? `background:${C['bg-alt']}` : ''}"><img src="assets/logo/logo.png" style="width:1.6in"></div><div class="cap">${['White `#ffffff`', 'Light blue `#f0f7fa`', 'Navy `#1a3a4a` (or the dark-mode circle)'][i]}</div></div>`).join('')}
</div>
`);

// ======================================================================================
// 3. COLOR
// ======================================================================================
const PALETTE = [
  ['teal', 'Teal', 'Primary', 'Buttons, links, icons, countdown bar, spinner'],
  ['teal-dark', 'Teal dark', 'Primary, pressed', 'Button hover, link text, gradients\' dark end, subscribe button'],
  ['teal-light', 'Teal light', 'Primary on dark', 'Teal text on navy (footer links, dark panels)'],
  ['gold', 'Gold', 'Accent', 'Hello bar, "Plan a Visit", featured events, script lines on photos'],
  ['navy', 'Navy', 'Ink / dark', 'Headings, body text, footer, dark panels, close buttons'],
  ['navy-light', 'Navy light', 'Dark, second', 'Mobile menu gradient, secondary dark panels'],
  ['text-light', 'Text light', 'Muted text', 'Lead paragraphs, captions, "No thanks"'],
  ['bg', 'White', 'Page', 'Page background'],
  ['bg-alt', 'Light blue', 'Light panel', 'Alternate sections, cards, toolbars, spinner track'],
];
const swatch = ([k, name, role]) => {
  const hex = C[k], fg = contrast(hex, '#ffffff') >= 4.5 ? '#fff' : C.navy;
  return `<div class="sw"><div class="sw-c" style="background:${hex};color:${fg};${k === 'bg' ? `box-shadow:inset 0 0 0 .6pt #c9d9e1` : ''}"><div class="sw-n">${name}</div><div class="sw-h">${hex.toUpperCase()}</div></div><div class="sw-m"><b>--color-${k}</b><br>${role}</div></div>`;
};
opener(3, 'Color', 'Color', 'Mostly white and light blue, navy for words, teal for the thing to tap, a touch of gold for "new / featured / start here". Use the CSS variable in code, never the hex.', `
<div class="sws">${PALETTE.map(swatch).join('')}</div>
<h3>Proportion</h3>
<div class="prop"><div style="flex:60;background:linear-gradient(90deg,#fff,${C['bg-alt']});color:${C.navy}">60% white / light blue</div><div style="flex:25;background:${C.navy}">25% navy</div><div style="flex:10;background:${C.teal}">10% teal</div><div style="flex:5;background:${C.gold};color:${C.navy}">5%</div></div>
<p class="small">Roughly 60 white/light · 25 navy · 10 teal · 5 gold. Gold is for one thing per screen. The logo's own teal <code>#2d9cca</code> is artwork only, never a UI color.</p>
`);

const colorRows = [
  ...PALETTE.map(([k, name, role, use]) => [k, `--color-${k}`, name, role + ': ' + use]),
  ['gold-hover', '(not a token)', 'Gold hover', 'Hover on gold buttons'],
  ['missing', '--color-missing', 'Missing red', 'Dev-only "fill this in" helpers + the calendar check copy. Never in public design'],
  ['logo-teal', '(logo only)', 'Logo teal', 'The logo artwork. Not for UI'],
  ['cc-theme', '(Church Center)', 'CC theme now', 'Church Center theme color today; recommended: #22779A'],
  ['live-red', '(LivePopup)', 'Live red', 'LIVE text on navy (#ff0000 fails)'],
];
page('Every color, for screen and print', `
${table(['', 'Token', 'HEX', 'RGB', 'CMYK*', 'Nearest Pantone†', 'Role / use'], colorRows.map(([k, tok, name, use]) => {
  const c = CMYK[k], p = nearestPms(c.hex);
  return [H(`<span class="chip" style="background:${c.hex}"></span>`), H(`<b>${name}</b><br><code>${tok}</code>`), c.hex.toUpperCase(), c.rgb.join(' · '), c.cmyk.join(' · '), H(`${p.name} <span class="muted">(ΔE ${p.d.toFixed(0)})</span>`), use];
}), { cls: 'tight', cols: ['4%', '17%', '9%', '12%', '13%', '13%', '32%'] })}
<p class="small">* CMYK: converted from sRGB with the macOS <i>Generic CMYK</i> ICC profile, relative colorimetric (<code>brand/guide/build/cmyk.json</code>). It is a starting point: for a print job, send RGB/sRGB artwork (as the EDDM PDFs are) and let the printer convert with their press profile (e.g. GRACoL 2013 / SWOP), or ask for a hard proof.<br>
† Pantone: not part of the brand. The nearest of a short candidate list by ΔE (CIE76; under ~5 is close, over 10 is only a family). Use it to start a swatch match with the printer, never as the official spot color.</p>
<h3>Hover, pressed and tints</h3>
${table(['Thing', 'Rest', 'Hover / pressed', 'Notes'], [
  ['Teal button', '`#22779a`', '`#1b5d79` + lift 1px (2px on CTA)', 'transition .2s on background and transform'],
  ['Gold button', '`#f5c542`', '`#e0a420`', 'Text stays navy'],
  ['Ghost button', 'transparent, 2px inset white @ 60%', 'white @ 10% fill', 'On dark photos/panels'],
  ['Link', '`#1b5d79`', '`#22779a`', 'Underlined inside paragraphs (offset .15em)'],
  ['Photo overlay', 'navy → transparent gradients', '', 'Home hero cards: teal @ 65% (`rgba(34,119,154,.65)`)'],
  ['Shadows', '`rgba(26,58,74,.15–.28)`', '', 'Navy-tinted, never pure black (except pop-up backdrop)'],
], { cols: ['18%', '27%', '27%', '28%'] })}
`);

const PAIRS = [
  ['#ffffff', C.teal], ['#ffffff', C['teal-dark']], [C.teal, '#ffffff'], [C.teal, C['bg-alt']], [C['teal-dark'], '#ffffff'], [C['teal-light'], C.navy],
  ['#ffffff', C.navy], [C.navy, C.gold], [C.gold, C.navy], [C['text-light'], '#ffffff'], [C['text-light'], C['bg-alt']], [C.navy, '#ffffff'],
  ['#ff7a7a', C.navy], ['#ffffff', C.missing], ['#ffffff', '#1a7ba8'], ['#ffffff', '#2d9cca'], ['#ffffff', C.gold], [C.teal, C.navy],
];
const pf = (r, t) => r >= t ? '<span class="pass">PASS</span>' : '<span class="fail">FAIL</span>';
page('Contrast: which text goes on which color', `
<div class="g2" style="grid-template-columns:1.35fr 1fr">
<div>
${table(['Sample', 'Text on background', 'Ratio', 'AA text 4.5', 'Large/UI 3.0'], PAIRS.map(([fg, bg]) => {
  const r = contrast(fg, bg);
  return [H(`<span class="cs" style="background:${bg};color:${fg};${bg === '#ffffff' ? 'box-shadow:inset 0 0 0 .5pt #c9d9e1' : ''}">Aa</span>`), `${fg.toUpperCase()} on ${bg.toUpperCase()}`, r.toFixed(2) + ':1', H(pf(r, 4.5)), H(pf(r, 3))];
}), { cls: 'tight', cols: ['11%', '43%', '14%', '16%', '16%'] })}
<p class="small">WCAG 2.x relative luminance, computed by this guide's build from <code>tokens.css</code>. Normal text needs ≥ 4.5:1; large text (≥ 24px, or ≥ 18.66px bold) and UI parts ≥ 3:1.</p>
</div>
<div>
<h3 style="margin-top:0">Rules</h3>
${dodont(['Navy text on gold (gold buttons, hello bar).', 'Teal-light `#54b2d9` for teal text on navy.', 'White on teal `#22779a` or teal-dark.', 'Underline links inside paragraphs.'], ['White text on gold (1.62:1).', 'White on the logo teal `#2d9cca` (3.13:1).', 'Teal text on navy (2.39:1).', 'Pure red `#ff0000` on navy; live text uses `#ff7a7a`.', 'Add new colors without a token + contrast proof.'])}
<h3>Missing-content red (dev only)</h3>
<div class="miss">${icon('feedback', 14, '#fff')} Missing: no time set · Planning Center → Calendar → Event → Times</div>
<p class="small"><code>--color-missing #b3261e</code> marks Planning Center content that needs filling in. It shows on dev.rol.church and the calendar's check copy only (<code>SHOW_CONTENT_HELPERS</code>); the live site and the public calendar never show it. <b>Never use it in a design.</b></p>
<h3>EDDM winter tints (illustration only)</h3>
<div class="wt">${[['w-night', 'Night'], ['w-pine', 'Pine'], ['w-frost', 'Frost'], ['w-ice', 'Ice'], ['w-ice2', 'Ice 2']].map(([k, n]) => `<div><div style="background:${CMYK[k].hex}"></div><b>${n}</b><br>${CMYK[k].hex.toUpperCase()}<br><span class="muted">CMYK ${CMYK[k].cmyk.join(' ')}</span></div>`).join('')}</div>
<p class="small">Derived from navy/teal for the 2027 winter postcard's sky, snow and drifts (<code>eddm/2027-02-winter-blues/v3/render.cjs</code>). Seasonal, for backgrounds and illustration only, never text or UI.</p>
</div></div>`);

// ======================================================================================
// 4. TYPE
// ======================================================================================
const W = 'abcdefghijklmnopqrstuvwxyz ABCDEFGHIJKLMNOPQRSTUVWXYZ 0123456789 & — “”';
opener(4, 'Typography', 'Type', 'Two families, both self-hosted variable fonts (SIL Open Font License): **Montserrat** for everything, **Dancing Script** for one warm accent line. Files: `public/fonts/montserrat-latin(-ext).woff2`, `dancing-script-latin(-ext).woff2`, declared in `src/styles/fonts.css`. Never load Google Fonts or another font.', `
<div class="g2" style="grid-template-columns:1.4fr 1fr">
<div class="spec">
  <div class="spec-name">Montserrat</div>
  ${[[400, 'Regular · body text'], [500, 'Medium · nav links (phone), EDDM body'], [600, 'SemiBold · headings, buttons, h2/h3'], [700, 'Bold · page titles, strong'], [800, 'ExtraBold · graphics titles, calendar, share cards']].map(([w, l]) => `<div class="spec-row"><span style="font-weight:${w}">River of Life</span><span class="muted">${w} · ${l}</span></div>`).join('')}
  <div class="spec-glyphs">${W}</div>
</div>
<div class="spec">
  <div class="spec-name" style="font-family:'Dancing Script';font-weight:700;font-size:30pt;letter-spacing:0">Dancing Script</div>
  ${[[400, 'site: page subtitles, kickers'], [500, 'site: big script h2'], [700, 'graphics + print: kickers, slogan']].map(([w, l]) => `<div class="spec-row"><span style="font-family:'Dancing Script';font-size:15pt;font-weight:${w}">Where life begins</span><span class="muted">${w}</span></div><div class="muted" style="font-size:6.4pt">${l}</div>`).join('')}
  <div class="spec-glyphs" style="font-family:'Dancing Script';font-size:12pt">${W}</div>
</div>
</div>
<div class="g2" style="margin-top:.12in">
${dodont(['One Dancing Script line per block, as a kicker above or under a Montserrat title.', 'Body ≥ 16px on the web; 12px absolute minimum.', '`tabular-nums` for numbers that tick (the /live countdown).', 'Title Case for short titles and buttons; sentence case for body.'], [])}
${dodont([], ['Set paragraphs, buttons, numbers, times, addresses or form labels in Dancing Script.', 'ALL CAPS for more than 2–3 words (badges and kickers excepted).', 'Synthetic bold/italic: use the real weights listed here.'])}
</div>
<div class="pair"><div class="pair-k">Welcome home</div><div class="pair-t">River of Life</div><div class="pair-l">Sundays 10 &amp; 11 AM · Wednesdays 7 PM</div></div>
<p class="cap" style="text-align:center">The pattern everywhere: gold Dancing Script kicker → big Montserrat title → one or two info lines.</p>
`);

page('Web type scale (measured)', `
<p>Measured with <code>getComputedStyle</code> on dev.rol.church pages at 1440px (desktop) and 390px (iPhone) wide, ${TODAY}. Root size 16px, so 1rem = 16px. Base: <code>html { line-height: 1.6 }</code>, body 400, headings 600.</p>
${table(['Role', 'Font · weight', 'Desktop size / line-height', 'Phone', 'Letter-spacing', 'Color', 'CSS'], [
  ['Page header title (h1)', 'Montserrat 700', '48px (3rem) / 76.8 (1.6)', '32px / 51.2', '.02em (0.96px)', 'White on photo', '`.page-hero h1`'],
  ['Page header subtitle', 'Dancing Script 400', '24px / 38.4', '24px', 'normal', 'White', '`.page-hero p`'],
  ['Section title (h2)', 'Montserrat 600', '32px (2rem) / 51.2', '32px (24px on some)', 'normal', 'Navy', '`.intro h2`'],
  ['Sub-section h2', 'Montserrat 600', '24px / 38.4', '24px', 'normal', 'Navy', 'About, Visit'],
  ['Script h2', 'Dancing Script 500', '40–48px / 1.6', '28–32px', 'normal', 'Navy', 'Home, Visit'],
  ['Card title (h3)', 'Montserrat 600', '17.6px (1.1rem) / 28.2', '17.6px', 'normal', 'Navy', 'steps, cards'],
  ['Event name', 'Montserrat 600', '32px / 41.6 (1.3)', '24px / 31.2', 'normal', 'Navy / white', '`.event-name`'],
  ['Lead paragraph', 'Montserrat 400', '17.6px (1.1rem) / 31.7 (1.8)', '17.6px', 'normal', 'Text light', '`.intro p`'],
  ['Body text', 'Montserrat 400', '16px / 28.8 (1.8) or 25.6 (1.6)', '16px', 'normal', 'Navy', '`main p`'],
  ['Small text / captions', 'Montserrat 400', '15.2px (.95rem) / 1.6', '14.4–15.2px', 'normal', 'Text light', 'card bodies'],
  ['Kicker (script)', 'Dancing Script 400', '28px / 44.8', '28px', 'normal', 'Teal', '`.kicker`'],
  ['Kicker (caps)', 'Montserrat 600', '14.4px (.9rem) / 23', '14.4px', '.12em (1.73px)', 'Gold / teal-dark', 'day names, "EVENTS FOR"'],
  ['Hero card title', 'Montserrat 700', '24px', '14.4px', '.1em (2.4px), caps', 'White', '`.hero-card h2`'],
  ['Button `.btn`', 'Montserrat 600', '16px / 25.6', '16px, ≥44px tall', '.02em (0.32px)', 'White / navy', 'buttons.css'],
  ['Button `.btn-cta`', 'Montserrat 700', '17.6px / 28.2', '17.6px', '.02em', 'White / navy', 'buttons.css'],
  ['Header nav', 'Montserrat 600', '15.2px', '17.6px 500 (menu)', '.02em', 'White / navy', 'Header.astro'],
  ['Badges / flags', 'Montserrat 700', '12px / 18, CAPS', '12px', '.05em (0.6px)', 'Navy on gold', '`.flag-featured`'],
  ['Date badge number', 'Montserrat 700', '33.6px / 1', '25.6px', 'normal', 'Navy on gold', '`.event-day-num`'],
  ['Footer invite (script)', 'Dancing Script 400', '32px', '28px', 'normal', 'White / gold', 'VisitInvite'],
], { cls: 'tight', cols: ['17%', '15%', '19%', '13%', '13%', '11%', '12%'] })}
<h3>Text spacing rules</h3>
${table(['Property', 'Value', 'Where'], [
  ['Line-height: body', '1.6 (base) · 1.8 for long body and lead paragraphs', '`html`, `.intro p`, `.lead-text`'],
  ['Line-height: titles', '1.3 (event names), 1.02–1.12 (graphics/print titles), 1 (big numbers, script kickers)', 'EventCard, render.cjs, PrintCalendar'],
  ['Letter-spacing: caps kickers', '.08em – .16em (12–14px caps: .1–.12em; EDDM caps kicker .16em)', 'ServiceSchedule .12em, HeroCards .1em, calendar weekdays .1em'],
  ['Letter-spacing: buttons', '.02em (caps buttons .05em)', '`.btn`, `.card-btn`'],
  ['Letter-spacing: big titles', '−.01em (graphics, calendar month) · +.02em (page h1)', 'render.cjs `.title`, PrintCalendar h1'],
  ['Paragraph spacing', '1rem (16px) after a title; 2rem before a button group; 3rem after an intro block', '`.intro h2`, `.signup-section`, `.intro`'],
  ['Measure', '≤ 900px content column (`--content-width`), about 70–90 characters', '`.page-content > .container`'],
], { cols: ['22%', '48%', '30%'] })}
`);

const cc = k => GRAPHICS.graphics.find(g => g.kind === k);
page('Type for graphics and print', `
<div class="g2">
<div>
<h3 style="margin-top:0">Church Center graphics (px on a 1920-wide image)</h3>
<p class="small">A 1920px image shows about 390px wide on a phone (÷5), so 60px ≈ 12px on screen. Titles weight 800, line-height 1.02, −.01em; script 700, line-height 1, gold.</p>
${table(['Kind', 'Script kicker', 'Title', 'Info lines', 'Other'], [
  ['Header 1920×1080', '120', '136 (118 if > 12 chars)', '52 / 600 / 1.34', 'Logo 150 circle'],
  ['Banner 1920×720', '110', '128 (104 if > 18)', '56 / 600 / 1.3', 'Pill 56 / 700, icon 58'],
  ['Tile 1080×1080', '96 (78 if > 16)', '150 (all six tiles)', '—', 'Icon 104 in 170 gold circle'],
  ['Choice 1920×480', '84', '120 (104 if > 16)', '—', 'Icon 140 in 230 circle, arrow 130'],
  ['Group 1920×1080', '84', '130 centered', '—', 'Badge 380 circle'],
  ['Covers (FB/YouTube)', '21 × u', '29 × u', '12.5 × u', 'u = phone crop width / 390; ≥ 10 CSS px on every device'],
], { cls: 'tight', cols: ['22%', '16%', '22%', '18%', '22%'] })}
<h3>Link-preview share card (1200×630)</h3>
${table(['Part', 'Spec'], [
  ['Kicker', 'Dancing Script 700, 40px, gold, 6px below'],
  ['Title', 'Montserrat 800, 64px (54 if > 22 chars, 46 if > 34), line-height 1.05, white'],
  ['Lines (≤ 3)', 'Montserrat 600, 24px / 1.4, `#e6eff3`'],
  ['Footer', '52px logo + "rol.church" 800 24px gold'],
], { cols: ['25%', '75%'] })}
<h3>Printable calendar (US Letter landscape)</h3>
${table(['Part', 'Spec'], [
  ['Month · year', 'Month: Montserrat 800, 46px (34 in 6-week months), line-height 1, −.01em, white. Year · River of Life: 700, 20px, gold'],
  ['Slogan', 'Dancing Script 700, 38px (30), gold'],
  ['Weekdays', '700, 13px, CAPS, .1em, white on navy bar'],
  ['Day number', '700, 19px (16), text-light; busy days 800 navy'],
  ['Event names', '800, line-height 1.15, **one size per page**: 24px stepping down 0.5px until the month fits; never a broken word'],
  ['"Don\'t miss"', 'Dancing Script 700, 18px, navy, above gold blocks'],
  ['Footer', '600, 12.5px navy, teal separators; QR caption 10.5–11.5px'],
], { cols: ['25%', '75%'] })}
</div>
<div>
<h3 style="margin-top:0">EDDM postcard (points, 6.25 × 9 in)</h3>
${table(['Element', 'Used in v3', 'Rule'], [
  ['Front headline', 'Montserrat 800, 30–38 pt, line-height 1.12, −.005em', 'Research: 3–8 words; 40 pt+ ideal at arm\'s length'],
  ['Script kicker', 'Dancing Script 700, 22–32 pt (gold on dark, teal on light)', 'One line, ≥ 28 pt on the front'],
  ['Caps kicker (opt. 4)', '700, 11 pt, CAPS, .16em, teal-light', 'Alternative to the script kicker'],
  ['Sub-headline', '600, 14–17 pt, line-height 1.35–1.5', ''],
  ['Phone number', '800, 30–34 pt; "TEXT" label 50% size, CAPS, .06em', 'Both sides; 30–44 pt; never script'],
  ['Number pill', 'white 92%, radius .6 in (full), pad .08/.34 in, shadow 0 .04in .16in navy 28%', 'Sits on the snow'],
  ['Letter / note', '500, 11 pt, line-height 1.6–1.65', 'Research: 12 pt min, 13–14 preferred for 50+'],
  ['Reversed text', 'white on navy ≥ 13 pt, semibold+', 'Research: ≥ 16 pt, 600+'],
  ['Fine print', '9–10.5 pt', '9 pt absolute minimum (printer indicia excepted)'],
  ['Signatures', '"Andrew" Bradley Hand Bold 23 pt · "Chelsea" Savoye LET 34 pt, both rotated −3°; printed names 600 11.5 pt', 'macOS system fonts, embedded in the PDF'],
], { cls: 'tight', cols: ['22%', '45%', '33%'] })}
<div class="sig"><span style="font-family:'Bradley Hand';font-weight:700;font-size:20pt">Andrew</span><span style="font-family:'Savoye LET';font-size:30pt">Chelsea</span><div>Pastor Andrew &amp; Chelsea Coffield</div></div>
<p class="small">The signature style: a masculine hand and a feminine script side by side, flush left, tilted −3°, printed names below. Postcards only (personal letters from the pastors' family); not on the website.</p>
<p class="small"><b>Smallest text anywhere:</b> web 12px (body 16px) · graphics ≥ 60px at 1920 wide (≈ 12px on a phone; covers ≥ 10 CSS px) · calendar 9px tags · postcard 9 pt (body 11–14 pt).</p>
</div></div>`);

// ======================================================================================
// 5. SHAPE
// ======================================================================================
const slantSvg = `<svg viewBox="0 0 520 230" class="diagram">
  <defs><marker id="ar" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="${C.navy}"/></marker></defs>
  <rect x="40" y="30" width="400" height="170" fill="none" stroke="#b9cdd7" stroke-dasharray="4 3"/>
  <path d="M40 62 L440 30 L440 168 L40 200 Z" fill="${C.teal}" opacity=".92"/>
  <circle cx="40" cy="62" r="4" fill="${C.gold}"/><circle cx="440" cy="30" r="4" fill="${C.gold}"/><circle cx="440" cy="168" r="4" fill="${C.gold}"/><circle cx="40" cy="200" r="4" fill="${C.gold}"/>
  <text x="46" y="80" font-size="11" fill="#fff" font-family="Menlo">0 S</text>
  <text x="380" y="48" font-size="11" fill="#fff" font-family="Menlo">100% 0</text>
  <text x="318" y="160" font-size="11" fill="#fff" font-family="Menlo">100% (100% − S)</text>
  <text x="46" y="192" font-size="11" fill="#fff" font-family="Menlo">0 100%</text>
  <line x1="25" y1="30" x2="25" y2="62" stroke="${C.navy}" marker-start="url(#ar)" marker-end="url(#ar)"/><text x="6" y="50" font-size="12" font-weight="700" fill="${C.navy}" font-family="Montserrat">S</text>
  <line x1="455" y1="168" x2="455" y2="200" stroke="${C.navy}" marker-start="url(#ar)" marker-end="url(#ar)"/><text x="462" y="188" font-size="12" font-weight="700" fill="${C.navy}" font-family="Montserrat">S</text>
  <path d="M120 120 L360 101" stroke="${C.gold}" stroke-width="3" marker-end="url(#ar)"/>
  <text x="170" y="138" font-size="11" font-weight="700" fill="#fff" font-family="Montserrat">rises left → right</text>
  <text x="40" y="222" font-size="11" fill="${C.navy}" font-family="Menlo">clip-path: polygon(0 S, 100% 0, 100% calc(100% − S), 0 100%)</text>
</svg>`;
opener(5, 'Shape', 'Nothing is square: the slant', 'The pastor doesn\'t like square edges. **Everything slants, rising from left to right**, parallel to the page headers\' bottom edge, and keeps **rounded corners** on the two corners the slant leaves square (top-right and bottom-left). Top and bottom edges are parallel; the left and right sides stay vertical.', `
<div class="g2" style="grid-template-columns:1.15fr 1fr;align-items:start">
<div>${slantSvg}
<p class="small">The box drops by S on the left of its top edge and rises by S on the right of its bottom edge. Angle = atan(S ÷ width). Because S is a fixed length (not a %), a narrow box looks steeper than a wide one; that is intended.</p></div>
<div>
<h3 style="margin-top:0">Four slant sizes (tokens.css)</h3>
${table(['Token', 'Value', 'Use'], [
  ['`--hero-slant`', '`clamp(28px, 5vw, 72px)`', 'Page headers\' bottom edge, home service bar, footer top (`.slant-bottom` / `.slant-top`)'],
  ['`--section-slant`', '`clamp(20px, 3vw, 44px)`', 'Full-width colored sections (`.slant-section`, top and bottom)'],
  ['`--box-slant`', '`16px` (8px `.slant-box-sm`)', 'Cards, boxes, pop-ups, toolbars, menus'],
  ['`--hello-slant`', '`10px` (6px ≤ 768)', 'Hello bar\'s bottom edge'],
], { cols: ['27%', '33%', '40%'] })}
</div></div>
<h3>The same slant as a percentage and an angle</h3>
${table(['Element', 'Slant S', 'Size', 'S as % of width', 'S as % of height', 'Angle'], [
  ['Page header @ 1440', '72px (max)', '1440 wide', pct(72, 1440), '—', deg(72, 1440)],
  ['Page header @ 1024', '51.2px (5vw)', '1024 wide', '5.0%', '—', deg(51.2, 1024)],
  ['Page header @ 390', '28px (min)', '390 wide', pct(28, 390), '—', deg(28, 390)],
  ['Page header @ 1920', '72px (max)', '1920 wide', pct(72, 1920), '—', deg(72, 1920)],
  ['Section @ 1440', '43.2px (3vw)', '1440 wide', '3.0%', '—', deg(43.2, 1440)],
  ['Section @ 390', '20px (min)', '390 wide', pct(20, 390), '—', deg(20, 390)],
  ['Event card', '16px', '900 × 301', pct(16, 900), pct(16, 301), deg(16, 900)],
  ['Group card / small card', '16px', '379 × 321', pct(16, 379), pct(16, 321), deg(16, 379)],
  ['Home hero card', '28px (own)', '402 × 350', pct(28, 402), pct(28, 350), deg(28, 402)],
  ['Hello bar', '10px', '1440 × 54', pct(10, 1440), pct(10, 54), deg(10, 1440)],
  ['Form pop-up', '18px (own)', '540 wide', pct(18, 540), '—', deg(18, 540)],
  ['Print calendar event block', '8px (6 compact)', '≈ 1.4 in (134px) wide', pct(8, 134), '≈ 15–25%', deg(8, 134)],
], { cls: 'tight', cols: ['24%', '15%', '17%', '15%', '15%', '14%'] })}
<p class="small">Rule of thumb for new work: <b>page-wide bands ≈ 5% of the width (≈ 2–3°)</b>, sections ≈ 3%, boxes a fixed 16px at screen size (≈ 1–4°). In print, 0.12–0.2 in on a full-width band and 8px (0.08 in) on small blocks.</p>`);

const ccHeaderSvg = (() => {
  const s = 0.25, Wd = 1920 * s, Hd = 1080 * s, S = SHAPE.slant * 1920 * s, P = SHAPE.pad * 1920 * s;
  return `<svg viewBox="-10 -10 ${Wd + 20} ${Hd + 40}" class="diagram">
  <rect x="${960 * s}" y="0" width="${960 * s}" height="${Hd}" fill="#9db7c4"/><text x="${1450 * s}" y="${540 * s}" font-size="11" text-anchor="middle" fill="#fff" font-family="Montserrat" font-weight="700">photo, framed on faces</text>
  <path d="M0 0 L${1240 * s} 0 L${1066 * s} ${Hd} L0 ${Hd} Z" fill="${C.navy}"/>
  <path d="M${(1240 - 15) * s} 0 L${(1240 + 15) * s} 0 L${(1066 + 15) * s} ${Hd} L${(1066 - 15) * s} ${Hd} Z" fill="${C.gold}"/>
  <path d="M0 ${S} L${Wd} 0 L${Wd} ${Hd - S} L0 ${Hd} Z" fill="none" stroke="${C['teal-light']}" stroke-width="1.2" stroke-dasharray="5 3"/>
  <path d="M${P} ${S + P} L${Wd - P} ${P + S * P / Wd} L${Wd - P} ${Hd - S - P} L${P} ${Hd - P}" fill="none" stroke="#fff" stroke-width=".8" stroke-dasharray="2 2"/>
  <circle cx="${(110 + 75) * s}" cy="${(140 + 75) * s}" r="${75 * s}" fill="#fff" opacity=".85"/>
  <text x="${110 * s}" y="${380 * s}" font-size="${120 * s}" fill="${C.gold}" font-family="Dancing Script" font-weight="700">Find your people</text>
  <text x="${110 * s}" y="${520 * s}" font-size="${136 * s}" fill="#fff" font-family="Montserrat" font-weight="800">Groups</text>
  <rect x="${110 * s}" y="${590 * s}" width="${700 * s}" height="${52 * s}" fill="#fff" opacity=".5"/><rect x="${110 * s}" y="${660 * s}" width="${560 * s}" height="${52 * s}" fill="#fff" opacity=".5"/>
  <text x="0" y="${Hd + 16}" font-size="9" fill="${C.navy}" font-family="Montserrat">navy panel edge (${1240},0)→(${1066},1080): lean 174/1080 = 0.161 → ${deg(174, 1080)} from vertical · gold slash 30px</text>
  <text x="0" y="${Hd + 28}" font-size="9" fill="${C.navy}" font-family="Montserrat">dashed: slant-box cut (S = ${SHAPE.slant * 100}% of W = ${SHAPE.slant * 1920}px, radius ${SHAPE.radius * 100}% = ${Math.round(SHAPE.radius * 1920)}px) · dotted: clear space ${SHAPE.pad * 100}% of W = ${SHAPE.pad * 1920}px</text>
</svg>`;
})();
page('The slant beyond the website', `
<div class="g2" style="grid-template-columns:1.1fr 1fr;align-items:start">
<div>${ccHeaderSvg}</div>
<div>
<h3 style="margin-top:0">Two kinds of slant</h3>
<p class="small"><b>1. Slanted edges</b> (top/bottom of boxes and bands): rise left → right by a small amount (2–5% of width).<br><b>2. Slanted panel edges</b> (graphics, share cards, postcards): a near-vertical edge between a navy panel and the photo, leaning right at the top by about <b>9°</b>, with a gold slash drawn on the same line. Same direction: the shape "rises" to the right.</p>
${table(['Graphic', 'Panel edge', 'Lean', 'Slash'], [
  ['CC header 1920×1080', '(1240,0)→(1066,1080)', '0.161 = ' + deg(174, 1080), 'gold 30px'],
  ['CC banner 1920×720', '(1200,0)→(1056,720)', (144 / 720).toFixed(3) + ' = ' + deg(144, 720), '26px gold/teal'],
  ['FB / YouTube covers', 'through the safe area', '0.161 = ' + deg(0.161, 1), '6 × u px'],
  ['Choice 1920×480', '(W−250,0)→(W−330,480)', (80 / 480).toFixed(3) + ' = ' + deg(80, 480), 'gold 22px'],
  ['Share card 1200×630', '(640,0)→(540,630)', (100 / 630).toFixed(3) + ' = ' + deg(100, 630), 'gold 14px'],
], { cls: 'tight', cols: ['30%', '30%', '22%', '18%'] })}
</div></div>
${table(['Medium', 'Horizontal slants', '% / angle'], [
  ['Church Center tile 1080²', 'navy band top edge (0,720)→(1080,650); gold line 18px on it', pct(70, 1080) + ' of width · ' + deg(70, 1080)],
  ['Church Center group header', 'navy band, 86px over 1920; gold line 22px; faint white bands behind', pct(86, 1920) + ' · ' + deg(86, 1920)],
  ['Church Center shaped cut (all images)', `shape.py: S = ${SHAPE.slant} × W, corner radius ${SHAPE.radius} × W, clear space ${SHAPE.pad} × W`, `${SHAPE.slant * 100}% · ${deg(SHAPE.slant, 1)}`],
  ['Print calendar (11 × 8.5 in)', 'header box & weekday bar: 16px; event blocks 8px (6 compact)', '16/1008 = ' + pct(16, 1008) + ' on the header'],
  ['EDDM postcard v3 (9.25 × 6.5 in)', 'photo edges lean .55–.7 in over 3.75–5.75 in of height; bottom edges .25–.4 in over 5–5.45 in', 'see below'],
], { cls: 'tight', cols: ['26%', '50%', '24%'] })}
<h3>EDDM v3 photo slants</h3>
${table(['Option', 'Clip (inches)', 'Lean / height', 'Angle', 'Lean as % of card height (6.5 in)'], [
  ['1 front', 'left edge .55 over 5.75', pct(.55, 5.75), deg(.55, 5.75), pct(.55, 6.5)],
  ['2 back', 'right edge .55 over 3.75', pct(.55, 3.75), deg(.55, 3.75), pct(.55, 6.5)],
  ['3 front', 'left edge .65 over 4.95; bottom .4 over 5.0 wide', pct(.65, 4.95) + ' · ' + pct(.4, 5), deg(.65, 4.95) + ' · ' + deg(.4, 5), pct(.65, 6.5)],
  ['4 front', 'right edge .6 over 3.95; bottom .25 over 5.45 wide', pct(.6, 3.95) + ' · ' + pct(.25, 5.45), deg(.6, 3.95) + ' · ' + deg(.25, 5.45), pct(.6, 6.5)],
  ['5 front', 'right edge .7 over 5.1', pct(.7, 5.1), deg(.7, 5.1), pct(.7, 6.5)],
], { cls: 'tight', cols: ['12%', '38%', '17%', '15%', '18%'] })}
<p class="small">Print rule of thumb: a photo's slanted edge leans <b>7.5–9°</b> (about .55–.7 in on a 6.5 in card, 8.5–11% of the height); a slanted bottom edge 3–5°.</p>
`);

const radiusSvg = `<svg viewBox="0 0 360 150" class="diagram">
  <path d="M20 40 L340 14 L340 110 L20 136 Z" fill="${C['bg-alt']}" stroke="#c9d9e1" stroke-dasharray="3 3"/>
  <rect x="20" y="14" width="320" height="122" rx="14" fill="none" stroke="#c9d9e1" stroke-width=".6"/>
  <path d="M20 40 L326 15 Q340 14 340 28 L340 110 L34 136 Q20 137 20 122 Z" fill="${C.teal}"/>
  <circle cx="340" cy="14" r="16" fill="none" stroke="${C.gold}" stroke-width="2"/><circle cx="20" cy="136" r="16" fill="none" stroke="${C.gold}" stroke-width="2"/>
  <text x="180" y="80" text-anchor="middle" font-size="12" fill="#fff" font-family="Montserrat" font-weight="700">rounded: top-right + bottom-left</text>
  <text x="180" y="96" text-anchor="middle" font-size="10" fill="#fff" font-family="Montserrat">the two slanted (sharp-angled) corners stay crisp</text>
</svg>`;
page('Corners, outlines and shadows', `
<div class="g2" style="align-items:start">
<div>${radiusSvg}
<p class="small"><code>.slant-box</code> = <code>clip-path</code> + <code>border-radius: var(--box-radius)</code>. The radius shows only on the two corners the slant leaves square: <b>top-right and bottom-left</b>. Never set <code>border-radius: 0</code> on a slanted box (checked by <code>slant-radius-audit.js</code>).</p>
</div>
<div>
${table(['Radius', 'px', '% of a typical box', 'Used on'], [
  ['`--box-radius` .875rem', '14px', '14/301 = ' + pct(14, 301) + ' of an event card\'s height; ' + pct(14, 900) + ' of its width', 'Every slanted box/widget'],
  ['`--box-radius-sm` .5rem', '8px', pct(8, 44) + ' of a 44px bar', '`.slant-box-sm`, calendar blocks, date badge'],
  ['Event / group card (own)', '12px', pct(12, 321) + ' of a group card', 'EventCard, GroupCard'],
  ['Home hero card (own)', '16px', pct(16, 350), 'HeroCards'],
  ['`.btn`', '6px (.375rem)', pct(6, 42) + ' of a 42px button', 'Standard buttons'],
  ['`.btn-large` / `.btn-cta`', '8px (.5rem)', '', 'Big actions'],
  ['Pills', '999px (fully round)', '50% of height', 'Event actions, chips, badges, header CTA, hero-card buttons (32px), prayer button (50px)'],
  ['Church Center graphics', `${SHAPE.radius * 100}% of width`, `${Math.round(SHAPE.radius * 1920)}px on 1920; panels 36px, cards 40px`, 'shape.py / render.cjs'],
  ['EDDM', '.08–.6 in', 'boxes .16 in, photo frames .08 in, number pill .6 in (full)', 'render.cjs v3'],
], { cls: 'tight', cols: ['26%', '16%', '28%', '30%'] })}
</div></div>
<div class="g2" style="margin-top:.1in">
<div>
<h3>No outlines on slanted boxes</h3>
<div class="g2" style="gap:.15in">
<div>${slantBox('<b>Fill</b> or a left stripe', { bg: C['bg-alt'], fg: C.navy, extra: `border-left:5pt solid ${C.gold}` })}<div class="cap">✓ fill + gold left stripe (6px on the web)</div></div>
<div><div class="sbox" style="--s:10pt;border:1.5pt solid ${C.teal};border-radius:10pt;padding:16pt 12pt;color:${C.navy}"><b>Full outline</b></div><div class="cap">✕ the slant cuts the border off top and bottom</div></div>
</div>
</div>
<div>
<h3>Shadows</h3>
${table(['What', 'Value'], [
  ['Slanted box (web)', '`filter: drop-shadow(...)` on the parent: clip-path cuts box-shadow'],
  ['Featured event / cards', '`0 18px 44px rgba(26,58,74,.28)`'],
  ['Photos', '`0 8px 24px rgba(26,58,74,.15)`'],
  ['Menus', '`drop-shadow(0 8px 18px rgba(0,0,0,.22))` + navy drop'],
  ['Form pop-up', '`0 20px 40px rgba(0,0,0,.35)`; backdrop `rgba(10,25,35,.6)` + 3px blur'],
  ['Graphics icon circle', '`0 10px 30px rgba(0,0,0,.3)`'],
  ['Print', 'a copy of the shape nudged 2px down, navy at 24% (never `filter`: Chrome rasterizes it)'],
  ['EDDM', '`0 .05in .12in rgba(10,30,40,.38)` photos; pill `0 .04in .16in` @ 28%'],
], { cls: 'tight', cols: ['30%', '70%'] })}
</div></div>`);

// ======================================================================================
// 6. SPACING & LAYOUT
// ======================================================================================
const scale = [[0.25, 4], [0.5, 8], [0.75, 12], [1, 16], [1.5, 24], [2, 32], [3, 48], [4, 64]];
opener(6, 'Spacing & layout', 'Spacing, grid & screens', 'The site has no spacing tokens, but its CSS uses a steady 4px-based rhythm. These are the values counted in `src/` (most used first: 1rem ×68, .5rem ×60, 2rem ×56, 1.5rem ×53, 3rem ×40, .75rem ×39).', `
<div class="g2" style="grid-template-columns:1fr 1.2fr;align-items:start">
<div>
<h3 style="margin-top:0">Spacing scale</h3>
<div class="scale">${scale.map(([r, px]) => `<div><span class="bar" style="width:${px * 1.3}pt"></span><b>${r}rem</b> ${px}px</div>`).join('')}</div>
<p class="small">Use these steps; in-betweens (.6, .4, 1.25rem) exist for fine tuning inside components.</p>
</div>
<div>
${table(['Thing', 'Value'], [
  ['Page section padding', '`4rem 2rem` (64/32px); `3rem 1.25rem` on phones (`.compact-mobile`)'],
  ['Content width', '900px default (`--content-width`); 1000–1200px for grids'],
  ['Intro block', 'centered, h2 margin-bottom 1rem, block margin-bottom 3rem'],
  ['Card padding', '`1.5rem` (+ `--box-slant` top/bottom); event cards 36px; slant boxes `calc(var(--box-slant) + 1.25rem) 1.5rem`'],
  ['Grid gaps', '1.5rem card grids; 1.25rem event lists; .5rem chips'],
  ['Header', '110px tall at top, 76px scrolled; 64px ≤ 1024 (hamburger)'],
  ['Header offset', 'everything at the top pads `var(--header-offset)`, never a pixel value'],
  ['Hello bar', '44px + 10px slant (6px ≤ 768)'],
  ['Tap target', '`--tap` 44px on phones and every touch screen (`(pointer: coarse)`)'],
], { cls: 'tight', cols: ['30%', '70%'] })}
</div></div>
<h3>Breakpoints (the only five)</h3>
<div class="bps">${[['xs', 375, 'iPhone SE / mini, small Android'], ['sm', 480, 'Most phones (390–430)'], ['md', 768, 'iPad mini portrait, phones landscape'], ['lg', 1024, 'iPads, small laptops: hamburger menu'], ['xl', 1280, 'Laptops'], ['—', '1281+', 'Desktop (1440, 1920)']].map(([n, w, d], i) => `<div style="flex:${[375, 105, 288, 256, 256, 300][i]}"><b>${n}</b><span>≤ ${w}</span><small>${d}</small></div>`).join('')}</div>
<p class="small">Media queries are <code>max-width</code> only, from <code>src/config/breakpoints.json</code>; <code>scripts/check-breakpoints.mjs</code> fails the build on any other width. Visual checks run at 13 sizes: 360, 375, 390, 430, 481, 667 (landscape), 768, 820, 1024, 1025, 1280, 1440, 1920.</p>
`);

const covers = ['facebook-page-cover.jpg', 'facebook-group-cover.jpg', 'youtube-banner.jpg'].map(coverOf);
const safeSvg = g => {
  const [w, h] = g.size, [sw, sh] = g.safe, k = 230 / w;
  return `<svg viewBox="0 0 ${w * k + 2} ${h * k + 16}" class="diagram mini"><rect x="1" y="1" width="${w * k}" height="${h * k}" fill="${C.navy}"/><rect x="${1 + (w - sw) / 2 * k}" y="${1 + (h - sh) / 2 * k}" width="${sw * k}" height="${sh * k}" fill="${C.teal}" opacity=".55" stroke="${C.gold}" stroke-dasharray="3 2"/><text x="${1 + w * k / 2}" y="${1 + h * k / 2 + 4}" text-anchor="middle" font-size="9" font-weight="700" fill="#fff" font-family="Montserrat">safe ${sw}×${sh}</text><text x="1" y="${h * k + 13}" font-size="8.5" fill="${C.navy}" font-family="Montserrat" font-weight="600">${g.file.replace('.jpg', '')} · ${w}×${h}</text></svg>`;
};
page('Safe areas and print margins', `
<h3 style="margin-top:0">Social covers: words only in the safe area</h3>
<div class="g3">${covers.map(safeSvg).join('')}</div>
<p class="small">From <code>design/church-center/graphics.json</code> (the code wins over older notes). Each cover lists the device views it must survive (desktop, phone, TV) and the profile-picture circle drawn over it; <code>render.cjs</code> fails if any word, logo or face falls outside a view or under an overlay, or shows smaller than 10 CSS px.</p>
<div class="g2" style="align-items:start">
<div>
${table(['Format', 'Size', 'Keep text inside'], [
  ['Link-preview card', '1200×630', 'left 560px, middle 540px of height (survives X 2:1 and square crops)'],
  ['Church Center header/banner', '1920×1080 / 1920×720', `the slant shape minus ${SHAPE.pad * 100}% of W (58px) clear space`],
  ['Church Center group header', '1920×1080', 'the centered 540px-radius circle (PCO shows a 64px circle thumbnail)'],
  ['Facebook page cover', '1640×624', `${coverOf('facebook-page-cover.jpg').safe.join('×')} centered (phones show the middle 1110×624)`],
  ['Facebook group cover', '1640×856', `${coverOf('facebook-group-cover.jpg').safe.join('×')}; phones cut ~220px each side`],
  ['YouTube banner', '2560×1440', '1546×423 centered (TV shows all)'],
], { cls: 'tight', cols: ['30%', '22%', '48%'] })}
</div>
<div>
${table(['Print piece', 'Margins'], [
  ['Printable calendar', 'Letter landscape 11 × 8.5 in, `@page margin: 0`; sheet padding .3 in top, .38 in sides, .26 in bottom'],
  ['EDDM postcard', '9 × 6.25 in trim + .125 in bleed (9.25 × 6.5 file); text .375 in inside trim (.5 in from file edge)'],
  ['EDDM address side', 'top-right 3.25 × 1.375 in (from trim) kept clear for the printer\'s indicia + address'],
  ['This guide', 'Letter portrait, .6 in sides'],
], { cls: 'tight', cols: ['30%', '70%'] })}
</div></div>
<h3>Layout rules</h3>
${dodont(['Pad slanted blocks by slant + padding: `calc(var(--box-slant) + 1.25rem)`; one-edge slants use `--slant-pad-top/bottom`.', 'Let colored slanted blocks that meet share one slant (no white streaks: `seam-audit.js`).', 'Reserve space for anything that appears later (no layout jump).'], ['Let anything sit in a slant\'s cut-off corner or under the fixed header.', 'Let a page scroll sideways at any size.', 'Overlap a page header with the next block.'])}
`);

// ======================================================================================
// 7. COMPONENTS
// ======================================================================================
const btnDemo = (cls, label, ic, bg = '#fff') => `<div class="bd" style="background:${bg}"><a class="btn ${cls}">${icon(ic, 18, 'currentColor')}${label}</a></div>`;
opener(7, 'Components', 'Buttons, pills & badges', 'Rendered below with the site\'s real `buttons.css` and `tokens.css`. In code always use `<Button icon="…">`: every button has an icon.', `
<div>
<div>
<div class="bdemo">
${btnDemo('', 'Get Directions', 'pin')}
${btnDemo('btn-large', 'Watch Live', 'play')}
${btnDemo('btn-cta', 'Give Online', 'heart')}
${btnDemo('btn-cta btn-gold', 'Plan Your Visit', 'calendar')}
${btnDemo('btn-large btn-ghost', 'Learn More', 'arrowRight', C.navy)}
</div>
</div>
<div>
${table(['Class', 'Padding', 'Font', 'Radius', 'Colors / hover'], [
  ['`.btn`', '.5rem 1rem (8/16px)', '16px 600, .02em', '6px', 'teal / white → teal-dark, lift 1px'],
  ['`.btn-large`', '.875rem 1.75rem', '16px', '6px', 'same; icon 1.25em'],
  ['`.btn-cta`', '1rem 2.5rem (16/40px)', '17.6px (gold: 700)', '8px', 'lift 2px on hover'],
  ['`.btn-gold`', '—', 'navy text', '—', 'gold → `#e0a420`'],
  ['`.btn-ghost`', '—', 'white', '—', 'inset 2px white 60% → 10% fill'],
], { cls: 'tight', cols: ['17%', '25%', '22%', '11%', '25%'] })}
<p class="small">Icon 1.125em (1.25em on large/CTA), gap .5rem. Phones and touch screens: <code>min-height: 44px</code>. One primary button per section; make the second a link or ghost.</p>
</div></div>
<h3>Pills, chips and badges</h3>
<div class="pills">
${pill(`${icon('arrowRight', 12)} View Details`, C.gold, C.navy)}
<span class="pill" style="background:${C.navy};color:#fff;box-shadow:inset 0 0 0 1pt rgba(255,255,255,.6)">${icon('calendar', 12, '#fff')} Add to Calendar</span>
${pill('Plan a Visit', C.gold, C.navy)}
<span class="pill" style="background:#fff;color:${C.navy};box-shadow:inset 0 0 0 .8pt #c9d9e1">Hyphen</span>
${pill(`${icon('star', 10)} FEATURED EVENT`, C.gold, C.navy).replace('class="pill"', 'class="pill badge"')}
${pill('THIS WEEK', C.navy, '#fff').replace('class="pill"', 'class="pill badge"')}
${pill('<span style="width:6pt;height:6pt;border-radius:50%;background:#ff7a7a;display:inline-block"></span> LIVE NOW', C.navy, '#ff7a7a').replace('class="pill"', 'class="pill badge"')}
<span class="pill" style="background:#fff;color:${C.teal};box-shadow:0 2pt 6pt rgba(0,0,0,.15)">PLAN NOW</span>
</div>
${table(['Piece', 'Spec (measured)'], [
  ['Event action pill', 'radius 999px, 44px tall, padding 8.8 / 17.6px, 15.2px 600; primary gold/navy, secondary 1px white-60% outline on navy'],
  ['Group chip', 'white, 1px `#c9d9e1`-like outline, 44px tall (tap), 13.6px 600, padding 4.8 / 12.8px'],
  ['Badge / flag', '12px 700 CAPS .05em, padding 2.4 / 8.8px, radius 999px: gold "FEATURED EVENT" (star icon), navy "THIS WEEK / TOMORROW"'],
  ['Header "Plan a Visit"', 'gold pill, navy 600 text, on every page and size'],
  ['Hero-card button', 'white pill (radius 32px), 14px 600 CAPS .05em, padding 14 / 32px, teal text'],
  ['Prayer button', 'white pill (50px radius), pastor photo in a teal ring, shadow `0 4px 20px rgba(0,0,0,.15)`; desktop'],
], { cls: 'tight', cols: ['24%', '76%'] })}
`);

page('Cards and event blocks', `
${fig('assets/shots/event-featured.jpg', '**Featured event** (`EventCard` featured): navy slant box, gold date badge (88×96, radius 8), gold "FEATURED EVENT" badge, title 32px 600 white, meta 16px with gold icons, gold "View Details" + outline "Add to Calendar" pills. The photo fades in on the right. Always the same navy-and-gold card, wherever a featured event appears.')}
${fig('assets/shots/event-card.jpg', '**Regular event** (`EventCard`): light-blue `#f0f7fa` slant box (16px slant, 12px radius), navy date badge, navy title, teal-dark icons, photo on the right. Group names link to their group; "Whole Church" for all-church events.')}
<div class="g3" style="align-items:start">
${fig('assets/shots/group-card.jpg', '**Group card**: photo header with the group name in white 20px 700, 12px radius, shadow `0 4px 15px rgba(0,0,0,.08)`.')}
<div style="grid-column:span 2">${fig('assets/shots/hero-cards.jpg', '**Home hero cards**: teal at 65% over the photo, 28px slant, 16px radius, caps title .1em, white pill button.')}</div>
</div>
<h3>Print event blocks (calendar)</h3>
<div class="pev">
${[['navy', C.navy, '#fff', 'Church-wide event', ''], ['teal', C.teal, '#fff', 'A group\'s event', ''], ['gold', C.gold, C.navy, 'Featured event', 'Don\'t miss']].map(([n, bg, fg, label, k]) => `<div class="pevw">${k ? `<div class="pev-k">${k}</div>` : ''}<div class="sbox" style="--s:6pt;background:${bg};color:${fg};border-radius:6pt;padding:9pt 8pt;font-weight:800;font-size:10pt;line-height:1.15;box-shadow:none">${label}</div><div class="cap">${n}: .slant-box-sm, 8px slant, 8px radius, 800 names, shadow = shape copy 2px lower @ 24% navy</div></div>`).join('')}
</div>
`);

const iconGrid = L.iconNames().map(n => `<div class="ic"><span>${icon(n, 16, C.teal)}</span><code>${n}</code></div>`).join('');
page('Site chrome, pop-ups and icons', `
${fig('assets/shots/header.jpg', '**Header + page title** on a photo: white nav 15.2px 600, gold "Plan a Visit" pill. The page header\'s bottom edge slants by `--hero-slant`.')}
<div class="g2">
${fig('assets/shots/service-info.jpg', '**Service bar** (home): navy, `.slant-bottom` 72px, gold caps labels .1em.')}
${fig('assets/shots/visit-invite.jpg', '**Visit invite** atop every footer: Dancing Script line + gold button.')}
</div>
${fig('assets/shots/footer.jpg', '**Footer**: navy, `.slant-top` (takes the section slant when a slanted section ends the page), teal-light links, UPCI fellowship line.')}
<div class="g2" style="grid-template-columns:1fr 1.25fr;align-items:start">
<div>
<h3 style="margin-top:0">Pop-ups (native &lt;dialog&gt;)</h3>
${table(['Pop-up', 'Look'], [
  ['Form pop-up', '`.slant-box`, `--box-slant: 18px`, white, width `min(540px, 100vw − 2rem)`; 200px photo (150 phones) with slanted bottom; navy 44px close circle with white rim; full-screen sheet ≤ 480px'],
  ['"Watch live?"', 'slant box, red LIVE NOW pill, teal "Watch Live", "Not now"'],
  ['"May we pray for you?"', 'slant box, pastor photo in a teal ring, navy title, teal button, "No thanks"; desktop exit-intent only'],
], { cls: 'tight', cols: ['30%', '70%'] })}
<p class="small">One action and a plain way out. Never two pop-ups at once, never on arrival, never exit-intent on phones.</p>
</div>
<div>
<h3 style="margin-top:0">Icons (<code>src/utils/icons.ts</code>)</h3>
<div class="icons">${iconGrid}</div>
<p class="small">Material-style 24×24 paths, <code>fill="currentColor"</code>, same color as their text (or navy in a gold circle on graphics). No inline SVGs, emoji or other sets.</p>
</div></div>
`);

// ======================================================================================
// 8. PHOTOGRAPHY
// ======================================================================================
opener(8, 'Photography', 'Real people, smiling', '**Real River of Life people, smiling, from the last 3 years.** That is the brand more than any color.', `
<div class="g3">
${fig('assets/cover.jpg', '✓ A big smiling family group outdoors (Oct 2025): faces visible, real moment.')}
${fig('assets/photo-picnic.jpg', '✓ Families together at a church picnic (May 2026).')}
${fig('assets/photo-christmas.jpg', '✓ Church family by the River of Life sign (Dec 2024; ages out Dec 2027).')}
</div>
<div class="g2" style="margin-top:.08in">
${dodont([
  'Use our own people: baptisms, picnics, kids\' events, worship, people at the River of Life sign.',
  'Keep faces in frame at every size: photos carry face data (`src/data/photo_faces.json`, Apple Vision) and `<Photo>` / `FaceFrame` keep every face clear of slants, captions and the header.',
  'Prefer 2023+ photos (current pastors) and the color-corrected home slides.',
  'Use the WebP twin on the web (~40% smaller); JPEG for share cards.',
  'Put text on a navy panel or a navy gradient, never straight on a busy photo.',
], [
  'Use photos of people older than **3 years** (`PHOTO_MAX_AGE_YEARS = 3`; the build fails). Logos and buildings are exempt.',
  'Use stock photos, backs of heads, slides/graphics as photos, empty rooms, blurry or dark shots.',
  'Show the same photo twice (visual fingerprints remove copies).',
  'Crop a head off, or put faces in the group header images (those are icon artwork).',
  'Use a retired photo on the website.',
])}
<div>
<h3 style="margin-top:0">The rules in code</h3>
${table(['Rule', 'Enforced by'], [
  ['≤ 3 years old (date in the file name `_YYYYMMDD_`)', '`scripts/check-photos.mjs` (build), `render.cjs` (graphics)'],
  ['Faces known for every photo', '`scripts/check-faces.mjs`; new photos: `python3 scripts/update-photo-faces.py`'],
  ['Faces visible at every size', '`tools/visual-diff/face-audit.js`'],
  ['No duplicates', '`scripts/photo_fingerprint.rb`'],
  ['Hand-picked page photos', '`src/utils/pagePhotos.ts` (`PAGE_HERO`, `HOME_SLIDES`)'],
  ['Retired photos', '`RETIRED_PHOTOS` in `src/utils/images.ts`'],
], { cls: 'tight', cols: ['50%', '50%'] })}
<h3>Retired photos</h3>
<p class="small">Taken off the website on request; kept on disk (postcards may use them). Today: the Coffield family portrait, Pastor in the red shirt (<code>…1398537739107818</code>, retired 2026-12-18). It still appears in the 2027 winter postcard drafts and in four Church Center/social graphics rendered before the retirement (home header, Contact us, Facebook page cover, YouTube banner): swap those when they are next rendered. This guide leaves them out.</p>
<h3>Sources</h3>
<p class="small">Facebook page posts → <code>sync_facebook_photos.rb</code> (face-cropped 16:9, <code>public/hero/fb_YYYYMMDD_*.jpg</code>); Planning Center team and group photos; Sunday stream frames (<code>stream_*</code>); <code>design/worship-photos/</code> (29 reviewed worship photos).</p>
</div></div>
`);

// ======================================================================================
// 9. APPLICATIONS
// ======================================================================================
opener(9, 'Applications', 'The website', 'rol.church (live since 2026-12-18; test copy dev.rol.church). Astro static site on AWS S3 + CloudFront. Every page: a slanted photo header with one title and one script line, then sections; "Plan a Visit" always one tap away.', `
<div class="g2" style="grid-template-columns:2.25fr 1fr;align-items:start">
${fig('assets/shots/events-desktop.jpg', 'Events page at 1440px: gold hello bar, slanted header photo + script line, the featured event, the toolbar (group chips | subscribe + print).')}
${fig('assets/shots/home-phone.jpg', 'Home at 390px (iPhone): hamburger header, gold hello bar, hero cards stacked.')}
</div>`, 'Applications: website', 'Applications');

page('Link previews (share cards)', `
<div class="g2" style="grid-template-columns:1.2fr 1fr;align-items:start">
<div>
${fig('assets/share-events.jpg', 'The /events/ card as shared (built at deploy by `src/utils/shareCardImage.ts`).')}
<svg viewBox="0 0 1200 660" class="diagram">
  <rect width="1200" height="630" fill="#9db7c4"/>
  <path d="M0 0 L640 0 L540 630 L0 630 Z" fill="${C.navy}"/>
  <path d="M633 0 L647 0 L547 630 L533 630 Z" fill="${C.gold}"/>
  <rect x="0" y="45" width="560" height="540" fill="none" stroke="${C.gold}" stroke-width="4" stroke-dasharray="14 8"/>
  <text x="60" y="230" font-family="Dancing Script" font-weight="700" font-size="40" fill="${C.gold}">Kicker 40</text>
  <text x="60" y="300" font-family="Montserrat" font-weight="800" font-size="64" fill="#fff">Title 64</text>
  <text x="60" y="350" font-family="Montserrat" font-weight="600" font-size="24" fill="#e6eff3">Lines 24 / 1.4 (max 3)</text>
  <circle cx="86" cy="530" r="26" fill="#fff"/><text x="126" y="538" font-family="Montserrat" font-weight="800" font-size="24" fill="${C.gold}">rol.church</text>
  <text x="880" y="320" text-anchor="middle" font-family="Montserrat" font-weight="700" font-size="30" fill="#fff">page header photo, framed on faces</text>
  <text x="0" y="656" font-family="Montserrat" font-size="22" fill="${C.navy}">1200×630 · text block left 60, width 500 · safe: left 560 px, middle 540 px · panel edge (640,0)→(540,630) · slash 14 px</text>
</svg>
</div>
<div>
${table(['Spec', 'Value'], [
  ['Size / format', '1200×630 JPEG, 60–120 KB (build fails > 300 KB; WhatsApp fails ~300). Never WebP (LinkedIn)'],
  ['Layout', 'navy panel left with one slanted edge + gold slash; photo right'],
  ['Safe area', 'all words in the left 560px and the middle 540px of height'],
  ['Kicker', 'Dancing Script 700, 40px gold'],
  ['Title', 'Montserrat 800, 64 / 54 / 46px by length, line-height 1.05'],
  ['Lines', '≤ 3, Montserrat 600 24px'],
  ['Events', 'date, time and place as the lines'],
  ['Default', '`public/og-default.jpg`'],
  ['Per page', 'add new pages to `PAGE_CARDS` in `src/utils/shareCards.ts`'],
], { cls: 'tight', cols: ['28%', '72%'] })}
${fig('assets/og-default.jpg', 'Default card (`og-default.jpg`).')}
</div></div>
`);

page('Church Center graphics', `
<p>Church Center has no custom HTML, CSS or fonts: the brand arrives through the theme color, the logos and <b>images</b> made by <code>design/church-center/render.cjs</code> from <code>graphics.json</code> (colors read from <code>tokens.css</code>, icons from <code>icons.ts</code>, photos ≤ 3 years and framed on faces). Branded graphics go in Image blocks (never cropped). Scripts save drafts; a person publishes.</p>
<div class="g2" style="align-items:start">
${fig('assets/cc/groups-header.jpg', '**header** 1920×1080: navy panel left, gold slash on its 9° edge, logo 150, script 120, title 136, info lines 52.')}
${fig('assets/cc/plan-your-visit.jpg', '**banner** 1920×720: script 110, title 128, pill button (56px 700, gold+navy or teal+white, radius full).')}
</div>
<div class="g3" style="grid-template-columns:1fr 1fr 2fr;align-items:start">
${fig('assets/cc/tile-give.jpg', '**tile** 1080×1080: gold icon circle 170, navy band with gold line, title 150.')}
${fig('assets/cc/tile-groups.jpg', 'All six tiles share one title size.')}
<div>
${fig('assets/cc/subscribe-apple.jpg', '**choice** 1920×480: no photo; gold icon circle 230, title 120, script 84, white arrow on a teal-dark slanted end with a gold slash.')}
${fig('assets/cc/header-kids.jpg', '**group** 1920×1080: no faces (icon artwork); teal gradient, navy band + gold line, gold badge 380 with 14px navy ring; everything inside the centered circle PCO crops to.')}
</div></div>
${table(['Setting', 'Now', 'Recommended'], [
  ['Theme color (light + dark, Auto off)', '`#1A7BA8` (white on it 4.73:1)', '`#22779A` to match the site teal (5.03:1)'],
  ['Logos', '`brand/church-center/logo-light.png` / `logo-dark.png`', 'same'],
  ['Navigation', 'Home · Events · Give · Groups · More', 'same'],
], { cls: 'tight', cols: ['34%', '33%', '33%'] })}
`, { toc: 'Applications: Church Center' });

page('Church Center pages and social covers', `
<div>
<div>
${fig('assets/cc/facebook-group-cover.jpg', '**Facebook group cover** 1640×856 (safe 1200×760): same look as the Church Center headers, text panel inside the safe area, people to the right.')}
<div class="g2">${fig('assets/cc/service-times.jpg', '**banner** without a button: kicker, title, info lines.')}
${fig('assets/cc/print-calendar.jpg', '**choice** card linking to the printable calendar.')}</div>
${table(['Asset', 'Size', 'Safe area', 'File'], [
  ['Facebook page cover', '1640×624', coverOf('facebook-page-cover.jpg').safe.join('×'), '`out/facebook-page-cover.jpg`'],
  ['Facebook group cover', '1640×856', coverOf('facebook-group-cover.jpg').safe.join('×'), '`out/facebook-group-cover.jpg`'],
  ['YouTube banner', '2560×1440', coverOf('youtube-banner.jpg').safe.join('×'), '`out/youtube-banner.jpg`'],
  ['Profile picture', 'circle', 'the whole circle', '`public/icon-512.png`'],
], { cls: 'tight', cols: ['28%', '17%', '17%', '38%'] })}
<p class="small">Files are in <code>design/church-center/out/</code>. The current page cover and YouTube banner use a now-retired photo (see Photography), so they are not shown here.</p>
</div></div>
`, { toc: 'Applications: Church Center pages & social' });

page('Printable calendar', `
${fig('assets/print-calendar.jpg', 'December 2026, public copy (`/print/calendar/this_month/`): built from Planning Center on every deploy, never retyped.', 'width:100%')}
<div class="g2" style="align-items:start">
${table(['Part', 'Spec'], [
  ['Sheet', 'US Letter landscape 11 × 8.5 in, `@page { margin: 0 }`, padding .3 / .38 / .26 in; light-blue screen background'],
  ['Header', 'navy slant box (16px slant, 14px radius): logo circle .7 in with white rim, month 46px 800, year · River of Life 20px gold, slogan script 38px gold'],
  ['Weekday bar', 'navy `.slant-box-sm`, 13px 700 CAPS .1em white, 7 columns, .14 in gap'],
  ['Events', 'names only (no times or places); navy = church-wide, teal = a group, gold + "Don\'t miss" = featured'],
  ['Footer', 'QR to ca.rol.church with "Always have the latest ROL events on your phone"; one line of facts, teal dots'],
  ['Check copy (dev)', 'the same page with missing items in `--color-missing` red + a fix list'],
], { cls: 'tight', cols: ['22%', '78%'] })}
<div>
${dodont(['Keep every event name the same size (largest that fits, from 24px).', 'Draw print shadows as a shape copy, never `filter` (Chrome rasterizes filtered text).', 'Use `print-color-adjust: exact` so the navy prints.'], ['Break a word mid-word to fit.', 'Add times or locations to the public copy.', 'Print the check copy for the public.'])}
<p class="small">Source: <code>src/components/print/PrintCalendar.astro</code>, <code>PrintEventBlock.astro</code>; docs: <code>docs/printable-calendar.md</code>.</p>
</div></div>
`, { toc: 'Applications: printable calendar' });

const eddmSvg = (() => {
  const k = 40, W_ = 9.25 * k, H_ = 6.5 * k, b = .125 * k, s = .5 * k;
  return `<svg viewBox="-4 -18 ${W_ + 92} ${H_ + 40}" class="diagram">
  <rect x="0" y="0" width="${W_}" height="${H_}" fill="${C['bg-alt']}" stroke="#b3c7d1"/>
  <rect x="${b}" y="${b}" width="${9 * k}" height="${6.25 * k}" fill="#fff" stroke="#c0392b" stroke-width="1.4"/>
  <rect x="${s}" y="${s}" width="${W_ - 2 * s}" height="${H_ - 2 * s}" fill="none" stroke="${C.teal}" stroke-dasharray="5 3" stroke-width="1.2"/>
  <rect x="${b + (9 - 3.25) * k}" y="${b}" width="${3.25 * k}" height="${1.375 * k}" fill="${C.gold}" opacity=".35" stroke="${C.navy}" stroke-dasharray="3 2"/>
  <text x="${b + (9 - 3.25 / 2) * k}" y="${b + .62 * k}" text-anchor="middle" font-size="10" font-weight="700" fill="${C.navy}" font-family="Montserrat">USPS indicia + address</text>
  <text x="${b + (9 - 3.25 / 2) * k}" y="${b + .9 * k}" text-anchor="middle" font-size="9" fill="${C.navy}" font-family="Montserrat">3.25 × 1.375 in, keep clear</text>
  <text x="${W_ / 2}" y="${H_ / 2 - 6}" text-anchor="middle" font-size="16" font-weight="800" fill="${C.navy}" font-family="Montserrat">address side (back)</text>
  <text x="${W_ / 2}" y="${H_ / 2 + 12}" text-anchor="middle" font-size="13" fill="${C.navy}" font-family="Montserrat">text and faces inside the dashed line</text>
  <text x="0" y="-8" font-size="13" fill="${C.navy}" font-family="Montserrat" font-weight="700">file 9.25 × 6.5 in (bleed)</text>
  <text x="${W_ + 6}" y="${b + 4}" font-size="12" fill="#c0392b" font-family="Montserrat" font-weight="700">trim</text><text x="${W_ + 6}" y="${b + 15}" font-size="12" fill="#c0392b" font-family="Montserrat">9 × 6.25</text>
  <text x="${W_ + 6}" y="${s + 30}" font-size="12" fill="${C.teal}" font-family="Montserrat" font-weight="700">safe</text><text x="${W_ + 6}" y="${s + 41}" font-size="12" fill="${C.teal}" font-family="Montserrat">.375 in</text><text x="${W_ + 6}" y="${s + 52}" font-size="12" fill="${C.teal}" font-family="Montserrat">inside trim</text>
  <text x="0" y="${H_ + 18}" font-size="13" fill="${C.navy}" font-family="Montserrat">bleed .125 in on every side · trim · safe (.5 in from the file edge)</text>
</svg>`;
})();
page('EDDM postcards: print spec', `
<div class="g2" style="grid-template-columns:1.25fr 1fr;align-items:start">
<div>${eddmSvg}</div>
<div>
${table(['Spec', 'Value'], [
  ['Size', '6.25 × 9 in postcard (smallest EDDM flat), landscape'],
  ['Stock', '100# gloss cover, full color both sides'],
  ['Artwork', 'print-ready PDF at 9.25 × 6.5 in (1/8 in bleed); fonts embedded; one PDF per side'],
  ['Safe', 'text .375 in inside trim'],
  ['Address side', 'top-right 3.25 × 1.375 in (from trim) clear; the printer prints the indicia over our background (no white box needed); keep the top 1.375 in quiet'],
  ['Indicia', 'printer\'s nonprofit permit (Homewood, IL #130), ECRWSS, "Postal Customer"; ≥ 4 pt caps'],
  ['Printer', 'Excel Printing & Mailing; template `eddm/2026-03-spring/design/…Excel_Template_6.25x9_EDDM_spec.pdf`'],
  ['Color', 'built in sRGB from the brand tokens; the printer converts. Ask for a proof'],
], { cls: 'tight', cols: ['25%', '75%'] })}
</div></div>
<div class="g2" style="margin-top:.05in">
${fig('assets/eddm/option-1-front-guides.jpg', 'v3 option 1 front with guides: trim (red), safe (blue dashed).')}
${fig('assets/eddm/option-1-back-guides.jpg', 'v3 option 1 back with the USPS block marked.')}
</div>
<p class="small">Source: <code>eddm/2027-02-winter-blues/v3/render.cjs</code> + <code>copy.json</code>; spec: <code>eddm/CLAUDE.md</code>; research: <code>research/design.md</code>. Drafts (not yet mailed); they use a family photo that is retired from the website but kept for postcards.</p>
`, { toc: 'Applications: EDDM postcards' });

page('EDDM postcards: the look', `
<div class="g2">
${fig('assets/eddm/option-2-front.jpg', 'Option 2 front.')}
${fig('assets/eddm/option-4-front.jpg', 'Option 4 front: caps kicker variant.')}
</div>
${fig('assets/eddm/option-1-back.jpg', 'Option 1 back: icy background, script kicker in teal, pastors\' note, signatures, the number in a pill on the snow.', 'width:72%;margin:0 auto')}
${dodont([
  'One call to action, on both sides: "TEXT ' + PHONE + '", 30–44 pt, Montserrat 800.',
  'Real local people; slanted photo edges leaning 7.5–9°, bleeding off the card.',
  'Seasonal art (snow, drifts, night sky) in tints derived from navy/teal.',
  'One script line (≥ 28 pt on the front) and the two-hand signature on the back.',
  'Keep brand colors around a photo whose clothing isn\'t brand-colored.',
], [
  'Script for the number, times or address.',
  'Body under 11 pt (research says 12–14 pt for readers 50+) or anything under 9 pt.',
  'Reversed (white) text under 13 pt or lighter than 600.',
  'Anything in the indicia corner, or faces/text within .375 in of trim.',
])}
`, { toc: 'Applications: EDDM look' });

// ======================================================================================
// 10. QUICK REFERENCE + APPENDIX
// ======================================================================================
opener(10, 'One page', 'Quick reference', '', `
<div class="qr">
<div class="qr-col">
<h3>Colors</h3>
${PALETTE.filter(p => p[0] !== 'bg').map(([k, n]) => `<div class="qr-c"><span style="background:${C[k]}"></span><b>${n}</b> ${C[k].toUpperCase()} <i>${CMYK[k].cmyk.join('/')}</i></div>`).join('')}
<div class="qr-c"><span style="background:#e0a420"></span><b>Gold hover</b> #E0A420</div>
<div class="qr-c"><span style="background:#2d9cca"></span><b>Logo teal</b> #2D9CCA <i>artwork only</i></div>
<p class="small">Text on: teal/teal-dark → white · navy → white, teal-light, gold · gold → navy · white → navy, text-light, teal. Never white on gold.</p>
<h3>Fonts</h3>
<p class="small"><b>Montserrat</b> 400 body · 600 headings/buttons · 700 titles · 800 graphics/print<br><b style="font-family:'Dancing Script';font-size:11pt">Dancing Script</b> one accent line: 400–500 web, 700 graphics/print</p>
<p class="small">Web: h1 48/32px · h2 32px · h3 17.6px · body 16px/1.6–1.8 · lead 17.6px/1.8 · caps kickers .1–.16em · buttons .02em</p>
</div>
<div class="qr-col">
<h3>Slant</h3>
<p class="small"><code>polygon(0 S, 100% 0, 100% calc(100% − S), 0 100%)</code>, rises left → right</p>
${table(['', 'S', '≈'], [['Page header', 'clamp(28px, 5vw, 72px)', '5% W · 2–4°'], ['Section', 'clamp(20px, 3vw, 44px)', '3% W'], ['Box', '16px (sm 8px)', '1–4°'], ['Graphics cut', `${SHAPE.slant * 100}% W`, deg(SHAPE.slant, 1)], ['Panel edges', 'lean .16', '9°'], ['EDDM photo edge', '.55–.7 in', '7.5–9°']], { cls: 'tight', cols: ['36%', '38%', '26%'] })}
<h3>Corners</h3>
<p class="small">Box 14px (.875rem) · small 8px · cards 12px · btn 6px / CTA 8px · pills 999px · graphics ${SHAPE.radius * 100}% W. Round the top-right + bottom-left of slanted boxes. No outlines on slanted boxes.</p>
<h3>Spacing</h3>
<p class="small">4 · 8 · 12 · 16 · 24 · 32 · 48 · 64 px · section 64/32 (phone 48/20) · content 900px · tap 44px · breakpoints 375 / 480 / 768 / 1024 / 1280</p>
</div>
<div class="qr-col">
<h3>Sizes</h3>
${table(['Asset', 'px / in'], [['Share card', '1200×630, text left 560'], ['CC header', '1920×1080'], ['CC banner', '1920×720'], ['CC tile', '1080×1080'], ['CC choice', '1920×480'], ['CC group', '1920×1080, circle r540'], ['FB page', '1640×624 (safe ' + coverOf('facebook-page-cover.jpg').safe.join('×') + ')'], ['FB group', '1640×856 (safe ' + coverOf('facebook-group-cover.jpg').safe.join('×') + ')'], ['YouTube', '2560×1440 (safe 1546×423)'], ['Calendar', 'Letter landscape'], ['EDDM', '9 × 6.25 + .125 bleed; safe .375']], { cls: 'tight', cols: ['38%', '62%'] })}
<h3>Words</h3>
<p class="small">River of Life · River of Life - Henry · <b>Pentecostal</b> (never Apostolic) · <i>Where life begins</i> · verb + object buttons · facts from config</p>
<h3>Photos</h3>
<p class="small">Our people, smiling, ≤ 3 years, faces in frame, no stock, no repeats, no retired photos.</p>
</div>
</div>
<div class="qr-strip"><span class="sbox" style="--s:6pt;background:${C.navy};color:#fff;border-radius:8pt;padding:11pt 14pt"><span style="font-family:'Dancing Script';color:${C.gold};font-size:14pt;font-weight:700">Welcome home</span> <b style="font-size:13pt;font-weight:800;margin-left:6pt">River of Life</b></span><a class="btn btn-cta btn-gold">${icon('calendar', 16)}Plan Your Visit</a><a class="btn">${icon('pin', 16)}Get Directions</a></div>
`);

section = { n: 0, name: 'Appendix' };
const tokensJson = {
  brand: 'River of Life', location_name: 'River of Life - Henry', slogan: 'Where life begins', say: ['Pentecostal', 'River of Life - Henry'], never_say: ['Apostolic'],
  colors: Object.fromEntries([...Object.entries(C).map(([k, v]) => [k.replace(/-/g, '_'), v]), ['gold_hover', '#e0a420'], ['logo_teal_artwork_only', '#2d9cca']]),
  cmyk_generic_profile: Object.fromEntries(Object.entries(CMYK).map(([k, v]) => [k.replace(/-/g, '_'), v.cmyk])),
  text_on: { teal: '#ffffff', teal_dark: '#ffffff', navy: ['#ffffff', C['teal-light'], C.gold], gold: C.navy, white: [C.navy, C['text-light'], C.teal, C['teal-dark']] },
  never_text_on: { gold: '#ffffff', navy: C.teal, logo_teal: '#ffffff' },
  fonts: { sans: 'Montserrat 400/500/600/700/800 (variable)', script: 'Dancing Script 400-700, one accent line max', signatures_postcards_only: ['Bradley Hand Bold', 'Savoye LET'] },
  type_web_px: { h1: [48, 32], h2: 32, h3: 17.6, body: 16, lead: 17.6, line_height: { base: 1.6, long: 1.8 }, letter_spacing_em: { button: 0.02, h1: 0.02, caps_kicker: [0.1, 0.16], graphics_title: -0.01 } },
  shape: { rule: 'everything slants rising left to right; slanted boxes keep rounded corners (top-right, bottom-left)', polygon: 'polygon(0 S, 100% 0, 100% calc(100% - S), 0 100%)', hero_slant: L.token('hero-slant'), section_slant: L.token('section-slant'), box_slant_px: 16, box_slant_sm_px: 8, hello_slant_px: 10, box_radius_rem: 0.875, box_radius_sm_rem: 0.5, graphics_cut: SHAPE, panel_edge_lean: 0.161, panel_edge_deg: 9.1 },
  spacing_px: [4, 8, 12, 16, 24, 32, 48, 64], content_width_px: 900, tap_target_px: 44, breakpoints_px: [375, 480, 768, 1024, 1280],
  church_center_theme_color: { now: '#1A7BA8', recommended: '#22779A' },
  graphic_sizes: { share_card: [1200, 630], church_center_header: [1920, 1080], church_center_banner: [1920, 720], church_center_tile: [1080, 1080], church_center_choice: [1920, 480], church_center_group: [1920, 1080], facebook_page_cover: { size: [1640, 624], safe: coverOf('facebook-page-cover.jpg').safe }, facebook_group_cover: { size: [1640, 856], safe: coverOf('facebook-group-cover.jpg').safe }, youtube_banner: { size: [2560, 1440], safe: [1546, 423] } },
  print: { calendar: 'US Letter landscape, @page margin 0', eddm: { trim_in: [9, 6.25], bleed_in: 0.125, safe_in: 0.375, usps_corner_in: [3.25, 1.375], min_pt: 9 } },
  photos: { people: 'real River of Life people, smiling, faces visible', max_age_years: 3, no: ['stock', 'backs of heads', 'slides', 'duplicates', 'retired photos'] },
};
fs.writeFileSync(path.join(GUIDE, 'tokens.json'), JSON.stringify(tokensJson, null, 2) + '\n');
const compact = JSON.stringify(tokensJson, null, 1).replace(/\[\s*([^\[\]{}]*?)\s*\]/g, (m, inner) => '[' + inner.split(/,\s*/).join(', ') + ']');
const jsonLines = compact.split('\n');
const half = Math.ceil(jsonLines.length / 2);
page('Appendix: machine-readable tokens', `
<p class="small">The same values as <code>brand/guide/tokens.json</code> (written by this build) for AI tools, Canva brand kits and other apps. Updates <code>docs/brand-guide.md</code> §13 with CMYK, spacing, type and print values.</p>
<div class="json"><pre>${esc(jsonLines.slice(0, half).join('\n'))}</pre><pre>${esc(jsonLines.slice(half).join('\n'))}</pre></div>
`, { toc: 'Appendix: tokens (JSON)' });

page('Sources and how to update this guide', `
${table(['Topic', 'Source of truth in the repo'], [
  ['Colors, fonts, slants, radii, sizes', '`src/styles/tokens.css`, `slant.css`, `buttons.css`, `layout.css`, `base.css`, `fonts.css`'],
  ['Facts (name, phone, times, links)', '`src/config/church.ts`, `src/utils/locations.ts`'],
  ['Breakpoints', '`src/config/breakpoints.json`'],
  ['Icons', '`src/utils/icons.ts`'],
  ['Photos', '`src/utils/pagePhotos.ts`, `src/utils/images.ts`, `src/data/photo_faces.json`'],
  ['Share cards', '`src/utils/shareCards.ts`, `shareCardImage.ts`, `docs/research/social-sharing.md`'],
  ['Church Center + social graphics', '`design/church-center/render.cjs`, `graphics.json`, `README.md`, `API.md`'],
  ['Printable calendar', '`src/components/print/PrintCalendar.astro`, `docs/printable-calendar.md`'],
  ['EDDM postcards', '`eddm/CLAUDE.md`, `eddm/2027-02-winter-blues/v3/render.cjs`, `research/design.md`'],
  ['Written guide', '`docs/brand-guide.md` (master text), `docs/styles.md`, `docs/conventions.md`'],
], { cols: ['32%', '68%'] })}
<h3>Rebuild this PDF</h3>
<pre class="cmd">node brand/guide/build/measure.cjs   # re-measure the live type scale (dev.rol.church)
node brand/guide/build/shoot.cjs     # re-shoot site components
node brand/guide/build/build.cjs     # index.html + River-of-Life-Brand-Guide.pdf + tokens.json</pre>
<p class="small">Needs <code>tools/visual-diff/node_modules</code> (playwright-core) and a Chrome. CMYK values come from <code>build/cmyk.json</code> (sRGB → macOS Generic CMYK, relative colorimetric, via Python Pillow ImageCms); re-run that conversion if a token changes. The build fails if any page's content overflows its sheet.</p>
<h3>What this guide could not determine from the code</h3>
<ul class="small">
<li><b>Pantone spot colors</b>: the brand has none. The nearest candidates are estimates; get a printer swatch match if a spot color is ever needed.</li>
<li><b>Press CMYK</b>: the values use a generic profile; the printer's profile decides the real numbers.</li>
<li><b>Logo minimum sizes</b>: not set in code; the sizes in use were measured and the minimums are recommendations.</li>
<li><b>Logo vector file</b>: only PNG/WebP exist in the repo (largest: 1024 px circle, 700 px full logo). Ask the church for the original artwork for large print.</li>
<li><b>Spacing tokens</b>: the site has none; the scale is counted from the CSS.</li>
</ul>
`, { toc: 'Sources & updating' });

// ======================================================================================
// Assemble
// ======================================================================================
const tocRows = [];
pages.forEach((p, i) => { if (p.toc) tocRows.push([p.toc, i + 1, p.section?.n]); });
const contentsIdx = pages.findIndex(p => p.contents);
pages[contentsIdx].html = `<div class="body">
<h2 class="pt">Contents</h2>
<div class="toc">${tocRows.map(([t, n, s]) => `<div class="toc-r${pages[n - 1].html.includes('class="opener"') ? ' main' : ''}"><span class="toc-n">${pages[n - 1].html.includes('class="opener"') ? String(s).padStart(2, '0') : ''}</span><span class="toc-t">${esc(t)}</span><span class="toc-d"></span><span class="toc-p">${n}</span></div>`).join('')}</div>
<div class="howto">
${slantBox(`<div style="font-family:'Dancing Script';font-size:15pt;color:${C.gold};font-weight:700">How to use this guide</div><div style="font-size:8.6pt;line-height:1.55;margin-top:4pt">Every value here was read or measured from the code that builds River of Life's website, Church Center graphics, printable calendar and postcards (December 2026). Give it to anyone making something for River of Life: a designer, a printer, a volunteer in Canva or an AI tool. The rules are written as <b>DO / DON'T</b>; values are in tables you can copy; the last pages are a one-page quick reference and the machine-readable tokens. When this guide and the code disagree, the code wins; rebuild the guide.</div>`, { bg: C.navy, s: '12pt', r: '14pt', pad: '10pt 16pt' })}
</div></div>`;
pages[contentsIdx].toc = null;

const fontUrl = f => `../../public/fonts/${f}`;
const css = `
${read('src/styles/tokens.css').replace(/@media[\s\S]*$/, '')}
${read('src/styles/buttons.css')}
@font-face { font-family: 'Montserrat'; font-weight: 100 900; src: url('${fontUrl('montserrat-latin.woff2')}') format('woff2'); }
@font-face { font-family: 'Dancing Script'; font-weight: 400 700; src: url('${fontUrl('dancing-script-latin.woff2')}') format('woff2'); }
@page { size: letter; margin: 0; }
* { box-sizing: border-box; margin: 0; padding: 0; }
html { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
body { font-family: 'Montserrat', sans-serif; color: var(--color-navy); font-size: 8.6pt; line-height: 1.5; background: #ddd; }
.page { width: 8.5in; height: 11in; position: relative; overflow: hidden; background: #fff; break-after: page; margin: 0 auto; }
.body { position: absolute; inset: .78in .6in .72in; }
.op-body { position: absolute; top: 2.12in; left: .6in; right: .6in; bottom: .72in; }
.content-end { height: 0; }
/* running head: a teal slanted bar */
.rh { position: absolute; top: 0; left: 0; right: 0; height: .5in; background: var(--color-navy); clip-path: polygon(0 0, 100% 0, 100% 62%, 0 100%); color: #fff; font-size: 7pt; font-weight: 700; letter-spacing: .14em; text-transform: uppercase; padding: .13in .6in 0; }
.rh b { color: var(--color-gold); margin-right: 6pt; }
.rh-gold { position: absolute; top: 0; left: 0; right: 0; height: calc(.5in + 3pt); background: var(--color-gold); clip-path: polygon(0 0, 100% 0, 100% calc(62% + 3pt), 0 100%); }
.pf { position: absolute; left: .6in; right: .6in; bottom: .3in; display: flex; justify-content: space-between; align-items: center; font-size: 6.8pt; color: var(--color-text-light); }
.pf .pn { background: var(--color-gold); color: var(--color-navy); font-weight: 800; font-size: 8pt; padding: 5pt 10pt; clip-path: polygon(0 3pt, 100% 0, 100% calc(100% - 3pt), 0 100%); border-radius: 4pt; }
/* section opener */
.opener { position: absolute; top: 0; left: 0; right: 0; height: 1.85in; }
.op-gold, .op-navy { position: absolute; inset: 0; clip-path: polygon(0 0, 100% 0, 100% calc(100% - .42in), 0 100%); }
.op-gold { background: var(--color-gold); top: 5pt; bottom: -5pt; }
.op-navy { background: radial-gradient(ellipse 60% 90% at 100% 0%, rgba(84,178,217,.35), transparent 70%), linear-gradient(115deg, var(--color-navy) 45%, var(--color-teal-dark)); display: flex; align-items: center; gap: .25in; padding: 0 .6in .3in; color: #fff; }
.op-num { font-size: 46pt; font-weight: 800; color: var(--color-gold); line-height: 1; letter-spacing: -.02em; }
.op-kick { font-family: 'Dancing Script'; font-weight: 700; font-size: 19pt; color: var(--color-gold); line-height: 1; }
.op-title { font-size: 27pt; font-weight: 800; line-height: 1.05; letter-spacing: -.01em; margin-top: 3pt; }
.lead { font-size: 9.6pt; line-height: 1.55; color: var(--color-text-light); margin-bottom: 8pt; }
h2.pt { font-size: 17pt; font-weight: 800; letter-spacing: -.01em; line-height: 1.15; margin-bottom: 8pt; }
h3 { font-size: 10pt; font-weight: 800; margin: 10pt 0 4pt; color: var(--color-navy); }
p { margin-bottom: 5pt; }
.small { font-size: 7.4pt; line-height: 1.45; color: var(--color-text-light); }
.muted { color: var(--color-text-light); }
.kick { font-size: 7pt; font-weight: 700; letter-spacing: .14em; text-transform: uppercase; color: var(--color-teal-dark); }
code { font-family: Menlo, monospace; font-size: .86em; color: var(--color-teal-dark); background: #eaf3f7; padding: 0 2pt; border-radius: 2pt; }
.g2 { display: grid; grid-template-columns: 1fr 1fr; gap: .22in; }
.g3 { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: .16in; }
table { width: 100%; border-collapse: collapse; font-size: 7.4pt; line-height: 1.38; margin: 3pt 0 6pt; table-layout: fixed; }
th { background: var(--color-navy); color: #fff; font-size: 6.4pt; text-transform: uppercase; letter-spacing: .08em; text-align: left; padding: 4pt 5pt; font-weight: 700; }
th:first-child { border-top-left-radius: 4pt; } th:last-child { border-top-right-radius: 4pt; }
td { padding: 3.2pt 5pt; border-bottom: .5pt solid #d6e4eb; vertical-align: top; overflow-wrap: anywhere; }
tr:nth-child(even) td { background: #f6fafc; }
table.tight { font-size: 6.9pt; } table.tight td { padding: 2.4pt 4pt; } table.tight th { padding: 3.5pt 4pt; }
.pass { color: #1d6b3a; font-weight: 800; } .fail { color: var(--color-missing); font-weight: 800; }
.note { background: var(--color-bg-alt); border-left: 4pt solid var(--color-gold); padding: 6pt 8pt; font-size: 7.6pt; border-radius: 0 6pt 6pt 0; margin: 6pt 0; }
figure { margin: 0 0 6pt; } figure img { width: 100%; display: block; border-radius: 6pt; box-shadow: 0 1pt 4pt rgba(26,58,74,.18); }
figcaption, .cap { font-size: 6.9pt; line-height: 1.4; color: var(--color-text-light); margin-top: 3pt; }
.dd { display: grid; grid-template-columns: 1fr 1fr; gap: .14in; margin: 4pt 0; }
.dd.one { grid-template-columns: 1fr; }
.do, .dont { padding: calc(7pt + 7pt) 9pt 12pt; clip-path: polygon(0 7pt, 100% 0, 100% calc(100% - 7pt), 0 100%); border-radius: 8pt; font-size: 7.5pt; line-height: 1.45; }
.do { background: #e6f2f7; } .dont { background: #f3f0e6; }
.ddh { font-weight: 800; font-size: 7.2pt; letter-spacing: .14em; margin-bottom: 3pt; }
.do .ddh { color: var(--color-teal-dark); } .dont .ddh { color: #8a5a00; }
.dd ul { padding-left: 10pt; } .dd li { margin-bottom: 2.2pt; }
.do li::marker { content: '✓  '; color: var(--color-teal); font-weight: 800; } .dont li::marker { content: '✕  '; color: #b07a00; font-weight: 800; }
.sbox { display: block; clip-path: polygon(0 var(--s), 100% 0, 100% calc(100% - var(--s)), 0 100%); }
/* cover */
.cover { position: absolute; inset: 0; background: var(--color-navy); }
.cv-photo { position: absolute; left: 0; right: 0; top: 0; height: 6.6in; background-size: cover; background-position: center 35%; clip-path: polygon(0 0, 100% 0, 100% calc(100% - .55in), 0 100%); }
.cv-shade { position: absolute; left: 0; right: 0; top: 0; height: 6.6in; background: linear-gradient(180deg, rgba(26,58,74,0) 55%, rgba(26,58,74,.35)); clip-path: polygon(0 0, 100% 0, 100% calc(100% - .55in), 0 100%); }
.cv-gold { position: absolute; left: 0; right: 0; top: 6.05in; height: .55in; background: var(--color-gold); clip-path: polygon(0 100%, 100% 0, 100% 12pt, 0 calc(100% + 12pt)); }
.cv-panel { position: absolute; left: .75in; right: .75in; top: 6.35in; color: #fff; }
.cv-logo { width: 1.15in; height: 1.15in; position: absolute; right: 0; top: -5.9in; }
.cv-kick { font-family: 'Dancing Script'; font-weight: 700; font-size: 30pt; color: var(--color-gold); margin-top: .35in; line-height: 1; }
.cv-title { font-size: 40pt; font-weight: 800; letter-spacing: -.015em; line-height: 1.05; margin-top: 6pt; }
.cv-sub { font-size: 14pt; font-weight: 600; color: var(--color-teal-light); margin-top: 8pt; }
.cv-meta { font-size: 9pt; margin-top: .55in; font-weight: 600; letter-spacing: .02em; }
.cv-meta2 { font-size: 7.5pt; margin-top: 5pt; color: rgba(255,255,255,.65); }
/* toc */
.toc { margin-top: 6pt; }
.toc-r { display: flex; align-items: baseline; gap: 6pt; font-size: 9pt; padding: 3pt 0; }
.toc-r.main { font-weight: 800; font-size: 11pt; padding-top: 7pt; }
.toc-n { width: .32in; color: var(--color-gold); font-weight: 800; }
.toc-r:not(.main) .toc-t { color: var(--color-text-light); }
.toc-d { flex: 1; border-bottom: .8pt dotted #b9cdd7; transform: translateY(-3pt); }
.toc-p { font-weight: 700; }
.howto { position: absolute; left: 0; right: 0; bottom: 0; }
/* logo */
.logo-stage { height: 1.0in; display: flex; align-items: center; justify-content: center; border-radius: 8pt; clip-path: polygon(0 8pt, 100% 0, 100% calc(100% - 8pt), 0 100%); }
.logo-stage.light { background: #fff; box-shadow: inset 0 0 0 .6pt #d6e4eb; } .logo-stage.dark { background: var(--color-navy); } .logo-stage.sq { height: 1.1in; }
.diagram { width: 100%; display: block; }
.diagram.mini { width: 100%; }
.dts { display: grid; grid-template-columns: repeat(3, 1fr); gap: .16in; margin: 6pt 0 4pt; }
.dt { position: relative; }
.dt-stage { height: 1.12in; border-radius: 8pt; display: flex; align-items: center; justify-content: center; box-shadow: inset 0 0 0 .6pt #d6e4eb; overflow: hidden; }
.dt-x { position: absolute; top: 4pt; right: 4pt; width: 15pt; height: 15pt; border-radius: 50%; background: var(--color-missing); color: #fff; font-weight: 800; font-size: 8pt; display: flex; align-items: center; justify-content: center; }
.dt-cap { font-size: 7.2pt; font-weight: 600; margin-top: 3pt; }
/* color */
.sws { display: grid; grid-template-columns: repeat(3, 1fr); gap: .14in; }
.sw-c { height: .82in; padding: 12pt 10pt 8pt; clip-path: polygon(0 8pt, 100% 0, 100% calc(100% - 8pt), 0 100%); border-radius: 9pt; display: flex; flex-direction: column; justify-content: flex-end; }
.sw-n { font-weight: 800; font-size: 10pt; } .sw-h { font-size: 8pt; font-weight: 600; opacity: .9; }
.sw-m { font-size: 6.9pt; color: var(--color-text-light); line-height: 1.35; margin-top: 3pt; } .sw-m b { color: var(--color-navy); font-family: Menlo, monospace; font-size: 6.6pt; }
.prop { display: flex; height: .42in; border-radius: 8pt; overflow: hidden; clip-path: polygon(0 6pt, 100% 0, 100% calc(100% - 6pt), 0 100%); font-size: 7.4pt; font-weight: 700; color: #fff; box-shadow: inset 0 0 0 .6pt #d6e4eb; }
.prop div { display: flex; align-items: center; padding-left: 7pt; white-space: nowrap; }
.chip { display: inline-block; width: 13pt; height: 13pt; border-radius: 3pt; box-shadow: inset 0 0 0 .5pt rgba(0,0,0,.2); }
.cs { display: inline-block; padding: 1pt 6pt; font-weight: 700; border-radius: 3pt; font-size: 8pt; }
.miss { background: var(--color-missing); color: #fff; padding: 6pt 8pt; border-radius: 6pt; font-size: 7.4pt; font-weight: 600; display: flex; gap: 5pt; align-items: center; }
.wt { display: grid; grid-template-columns: repeat(5, 1fr); gap: 5pt; font-size: 6.6pt; line-height: 1.3; }
.wt > div > div { height: .36in; border-radius: 4pt; margin-bottom: 2pt; box-shadow: inset 0 0 0 .5pt rgba(0,0,0,.12); }
/* type */
.spec { background: var(--color-bg-alt); padding: 14pt 12pt 10pt; clip-path: polygon(0 8pt, 100% 0, 100% calc(100% - 8pt), 0 100%); border-radius: 10pt; }
.spec-name { font-size: 24pt; font-weight: 800; letter-spacing: -.01em; margin-bottom: 4pt; }
.spec-row { display: flex; justify-content: space-between; align-items: baseline; font-size: 10.5pt; border-bottom: .5pt solid #d6e4eb; padding: 2.5pt 0; gap: 6pt; }
.spec-row .muted { font-size: 6.4pt; text-align: right; }
.spec-glyphs { font-size: 8.6pt; margin-top: 6pt; line-height: 1.45; color: var(--color-text-light); }
.pair { margin: 6pt auto 2pt; width: 3.6in; background: var(--color-navy); color: #fff; text-align: center; padding: 16pt 10pt 14pt; clip-path: polygon(0 12pt, 100% 0, 100% calc(100% - 12pt), 0 100%); border-radius: 14pt; }
.pair-k { font-family: 'Dancing Script'; font-weight: 700; color: var(--color-gold); font-size: 22pt; line-height: 1; }
.pair-t { font-size: 28pt; font-weight: 800; letter-spacing: -.01em; line-height: 1.05; }
.pair-l { font-size: 9pt; font-weight: 600; margin-top: 4pt; }
.sig { display: flex; align-items: baseline; gap: .3in; flex-wrap: wrap; padding: 4pt 10pt; background: var(--color-bg-alt); border-radius: 8pt; }
.sig span { transform: rotate(-3deg); display: inline-block; line-height: 1; }
.sig div { width: 100%; font-size: 8.4pt; font-weight: 600; margin-top: 2pt; }
/* spacing */
.scale div { display: flex; align-items: center; gap: 6pt; font-size: 7.6pt; margin-bottom: 3pt; }
.scale .bar { display: inline-block; height: 9pt; background: var(--color-teal); border-radius: 2pt; }
.scale div b { width: .45in; display: inline-block; }
.bps { display: flex; gap: 2pt; margin: 4pt 0; }
.bps > div { background: var(--color-bg-alt); padding: 5pt 5pt; font-size: 6.8pt; line-height: 1.3; border-radius: 4pt; display: flex; flex-direction: column; }
.bps > div:nth-child(odd) { background: #e1eef4; }
.bps b { font-size: 9pt; color: var(--color-teal-dark); } .bps small { color: var(--color-text-light); font-size: 6.2pt; }
/* components */
.bdemo { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6pt; margin-bottom: 6pt; }
.bd { padding: 10pt 4pt !important; }
.bd { padding: 10pt; border-radius: 8pt; display: flex; align-items: center; justify-content: center; box-shadow: inset 0 0 0 .5pt #d6e4eb; font-size: 12px; }
.bd .btn { text-decoration: none; font-size: 16px; white-space: nowrap; }
.bd .btn-large, .bd .btn-cta { font-size: 16px; }
.pills { display: flex; flex-wrap: wrap; gap: 6pt; padding: 10pt; background: var(--color-bg-alt); border-radius: 10pt; clip-path: polygon(0 7pt, 100% 0, 100% calc(100% - 7pt), 0 100%); padding-top: 16pt; padding-bottom: 16pt; margin: 4pt 0 6pt; }
.pill { display: inline-flex; align-items: center; gap: 4pt; padding: 5pt 11pt; border-radius: 999px; font-size: 8.4pt; font-weight: 600; }
.pill.badge { font-size: 6.8pt; font-weight: 700; letter-spacing: .05em; padding: 2.5pt 7pt; }
.pev { display: grid; grid-template-columns: repeat(3, 1fr); gap: .2in; margin-top: 12pt; }
.pevw { position: relative; }
.pev-k { position: absolute; right: 4pt; top: -15pt; font-family: 'Dancing Script'; font-weight: 700; font-size: 12pt; }
.icons { display: grid; grid-template-columns: repeat(5, 1fr); gap: 2pt 4pt; }
.ic { display: flex; align-items: center; gap: 3pt; font-size: 6pt; } .ic code { background: none; padding: 0; font-size: 5.8pt; }
/* quick ref */
.qr { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: .2in; }
.qr h3 { margin-top: 4pt; }
.qr-c { display: flex; align-items: center; gap: 5pt; font-size: 7.4pt; margin-bottom: 2.5pt; }
.qr-c span { width: 16pt; height: 12pt; border-radius: 3pt; box-shadow: inset 0 0 0 .5pt rgba(0,0,0,.15); flex: none; }
.qr-c i { color: var(--color-text-light); font-size: 6.4pt; }
.qr-strip { display: flex; align-items: center; gap: 12pt; margin-top: 10pt; padding: 10pt; background: var(--color-bg-alt); border-radius: 10pt; }
.qr-strip .btn { text-decoration: none; font-size: 14px; }
.json { display: grid; grid-template-columns: 1fr 1fr; gap: .15in; }
.json pre, pre.cmd { font-family: Menlo, monospace; font-size: 5.6pt; line-height: 1.32; background: #f3f8fa; padding: 7pt; border-radius: 6pt; white-space: pre-wrap; overflow-wrap: anywhere; }
pre.cmd { font-size: 7.4pt; }
ul.small { padding-left: 12pt; } ul.small li { margin-bottom: 3pt; }
@media print { body { background: none; } .page { margin: 0; } }
`;

const html = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>River of Life Brand &amp; Theme Guide</title><style>${css}</style></head><body>
${pages.map((p, i) => {
  const n = i + 1, s = p.section;
  const rh = !p.cover && !p.html.includes('class="opener"') && s && s.name ? `<div class="rh-gold"></div><div class="rh">${s.n ? `<b>${String(s.n).padStart(2, '0')}</b>` : ''}${esc(s.name)}</div>` : '';
  const pf = p.cover ? '' : `<div class="pf"><span>River of Life · Brand &amp; Theme Guide · ${TODAY}</span><span class="pn">${n}</span></div>`;
  return `<section class="page" data-n="${n}">${rh}${p.html}${pf}</section>`;
}).join('\n')}
</body></html>`;
fs.writeFileSync(path.join(GUIDE, 'index.html'), html);
console.log(`index.html: ${pages.length} pages`);

// ======================================================================================
// Render PDF + overflow check
// ======================================================================================
(async () => {
  const { chromium } = require(require.resolve('playwright-core', { paths: [path.join(ROOT, 'tools/visual-diff')] }));
  const { chromePath } = require(path.join(ROOT, 'tools/visual-diff/common'));
  const browser = await chromium.launch({ executablePath: chromePath(), args: ['--allow-file-access-from-files'] });
  const p = await browser.newPage({ viewport: { width: 816, height: 1056 } });
  await p.goto('file://' + path.join(GUIDE, 'index.html'), { waitUntil: 'networkidle' });
  await p.evaluate(() => document.fonts.ready);
  const bad = await p.evaluate(() => {
    const out = [];
    for (const pg of document.querySelectorAll('.page')) {
      const box = pg.querySelector('.body, .op-body'); if (!box) continue;
      const lim = box.getBoundingClientRect().bottom + 1;
      let max = 0;
      for (const el of box.querySelectorAll('*')) { const r = el.getBoundingClientRect(); if (r.height) max = Math.max(max, r.bottom); }
      if (max > lim) out.push(`page ${pg.dataset.n}: ${Math.round(max - lim)}px over`);
      // wide content
      for (const el of box.querySelectorAll('table, pre, figure, svg')) if (el.scrollWidth > el.clientWidth + 2 && el.tagName !== 'svg') out.push(`page ${pg.dataset.n}: ${el.tagName} too wide`);
    }
    return out;
  });
  await p.pdf({ path: path.join(GUIDE, 'River-of-Life-Brand-Guide.pdf'), preferCSSPageSize: true, printBackground: true });
  await browser.close();
  console.log('✓ River-of-Life-Brand-Guide.pdf');
  if (bad.length) { console.error('✗ Overflow:\n  ' + bad.join('\n  ')); process.exitCode = 1; }
})();
