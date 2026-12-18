/**
 * Helpers for the brand guide: color math, HTML pieces, SVG diagrams.
 * Used by build.cjs. Nothing here is copied brand data: values come from the repo files.
 */
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '../../..');
const read = p => fs.readFileSync(path.join(ROOT, p), 'utf8');

/** Every --color-* token in tokens.css (the source of truth). */
function tokenColors() {
  const css = read('src/styles/tokens.css');
  const out = {};
  for (const m of css.matchAll(/--color-([a-z-]+):\s*(#[0-9a-fA-F]{6})/g)) out[m[1]] = m[2].toLowerCase();
  return out;
}
/** Any other token value (as written). */
function token(name) {
  const m = read('src/styles/tokens.css').match(new RegExp(`--${name}:\\s*([^;]+);`));
  return m ? m[1].trim() : null;
}

// ---- color math -------------------------------------------------------------------------
const hexRgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const lin = c => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const lum = h => { const [r, g, b] = hexRgb(h).map(lin); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
function lab(h) {
  const [r, g, b] = hexRgb(h).map(c => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
  const X = (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047, Y = 0.2126 * r + 0.7152 * g + 0.0722 * b, Z = (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883;
  const f = t => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  return [116 * f(Y) - 16, 500 * (f(X) - f(Y)), 200 * (f(Y) - f(Z))];
}
const dE = (a, b) => { const [p, q] = [lab(a), lab(b)]; return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); };
/**
 * Pantone Solid Coated candidates (Pantone's published sRGB approximations). Only a short list
 * of likely neighbours: the guide shows the nearest one and its distance, as a starting point
 * for a printer's swatch match, never as an official match.
 */
const PMS = {
  '123 C': '#ffc72c', '7406 C': '#f1c400', '7408 C': '#f6be00', '141 C': '#f2c75c', '1235 C': '#ffb81c', '7409 C': '#f0b323', '124 C': '#eaaa00', '7549 C': '#ffb500',
  '7546 C': '#253746', '7477 C': '#244c5a', '3035 C': '#003e51', '7463 C': '#002b49', '303 C': '#003b49', '7545 C': '#425563', '5463 C': '#00353e', '546 C': '#0b3c49',
  '7700 C': '#165c7d', '7469 C': '#005f86', '7468 C': '#006a8e', '3015 C': '#00629b', '7462 C': '#00558c', '307 C': '#006ba6', '7698 C': '#41748d', '7697 C': '#4e87a0', '7704 C': '#00859b', '3145 C': '#00778b', '7700 C ': '#165c7d', '2195 C': '#0077c8',
  '2915 C': '#5bc2e7', '298 C': '#41b6e6', '7459 C': '#4298b5', '2995 C': '#00a9e0', '7688 C': '#4698cb', '543 C': '#9bcbeb', '7457 C': '#bbdde6', '656 C': '#dde5ed', '7541 C': '#d9e1e2', '5455 C': '#bfced6', '545 C': '#c6dae7',
  '7621 C': '#ab2328', '484 C': '#9a3324', '1805 C': '#af272f', '7626 C': '#c63527', '7417 C': '#e04e39', '7598 C': '#b9471f', '7409 C ': '#f0b323', '130 C': '#f2a900', '7555 C': '#d29f13',
  '7653 C': '#948794', '5467 C': '#18332f', '7547 C': '#131e29', '533 C': '#1f2a44', '7544 C': '#768692', '5405 C': '#4f758b', '7543 C': '#98a4ae', '5415 C': '#5b7f95',
};
function nearestPms(h) {
  let best = null;
  for (const [name, v] of Object.entries(PMS)) { const d = dE(h, v); if (!best || d < best.d) best = { name: name.trim(), hex: v, d }; }
  return best;
}

// ---- HTML pieces ------------------------------------------------------------------------
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const code = s => `<code>${esc(s)}</code>`;
/** md-ish: `code`, **bold** */
const md = s => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
function table(head, rows, opts = {}) {
  const cls = opts.cls ? ` class="${opts.cls}"` : '';
  const cols = opts.cols ? `<colgroup>${opts.cols.map(w => `<col style="width:${w}">`).join('')}</colgroup>` : '';
  return `<table${cls}>${cols}<thead><tr>${head.map(h => `<th>${md(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${typeof c === 'object' && c && c.html ? c.html : md(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
}
const H = html => ({ html });
const dodont = (dos, donts) => `<div class="dd${dos.length && donts.length ? '' : ' one'}">${dos.length ? `<div class="do"><div class="ddh">DO</div><ul>${dos.map(d => `<li>${md(d)}</li>`).join('')}</ul></div>` : ''}${donts.length ? `<div class="dont"><div class="ddh">DON'T</div><ul>${donts.map(d => `<li>${md(d)}</li>`).join('')}</ul></div>` : ''}</div>`;
const fig = (src, cap, style = '') => `<figure style="${style}"><img src="${src}">${cap ? `<figcaption>${md(cap)}</figcaption>` : ''}</figure>`;
const note = s => `<div class="note">${md(s)}</div>`;

/** Icon SVG from src/utils/icons.ts */
const ICONS_SRC = read('src/utils/icons.ts');
function iconNames() { return [...ICONS_SRC.matchAll(/^\s{2}([a-zA-Z]+): "/gm)].map(m => m[1]); }
function icon(name, size = 18, color = 'currentColor') {
  const m = ICONS_SRC.match(new RegExp(`\\b${name}: "((?:[^"\\\\]|\\\\.)*)"`));
  if (!m) throw new Error('no icon ' + name);
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="${color}" aria-hidden="true">${JSON.parse(`"${m[1]}"`)}</svg>`;
}

module.exports = { ROOT, read, tokenColors, token, hexRgb, contrast, nearestPms, dE, esc, code, md, table, H, dodont, fig, note, icon, iconNames };
