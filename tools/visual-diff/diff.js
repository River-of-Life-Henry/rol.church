/**
 * Pixel-diff two screenshot folders from shoot.js.
 *
 *   node diff.js <before> <after> <diffdir>
 *
 * Prints every page that changed (pixel count, or a size change when the page
 * got taller/shorter) and writes a red-highlight diff image for each to diffdir.
 */
const fs = require('fs');
const { PNG } = require('pngjs');
const pixelmatch = require('pixelmatch');

const [a, b, d] = process.argv.slice(2);
if (!d) { console.error('usage: node diff.js <before> <after> <diffdir>'); process.exit(1); }
fs.mkdirSync(d, { recursive: true });
let changed = 0;
for (const f of fs.readdirSync(a).filter(f => f.endsWith('.png'))) {
  if (!fs.existsSync(`${b}/${f}`)) { console.log('MISSING', f); changed++; continue; }
  const A = PNG.sync.read(fs.readFileSync(`${a}/${f}`));
  const B = PNG.sync.read(fs.readFileSync(`${b}/${f}`));
  if (A.width !== B.width || A.height !== B.height) {
    console.log('SIZE', f, `${A.width}x${A.height} -> ${B.width}x${B.height}`); changed++; continue;
  }
  const D = new PNG({ width: A.width, height: A.height });
  const n = pixelmatch(A.data, B.data, D.data, A.width, A.height, { threshold: 0.1 });
  if (n > 0) { console.log('DIFF', f, n); fs.writeFileSync(`${d}/${f}`, PNG.sync.write(D)); changed++; }
}
console.log(changed ? `${changed} changed` : 'ALL IDENTICAL');
process.exitCode = changed ? 1 : 0;
