/**
 * Breakpoint check (runs in `npm run build`).
 *
 * The site has exactly five breakpoints, listed in src/config/breakpoints.json
 * (xs 375, sm 480, md 768, lg 1024, xl 1280). Every `@media` width in src/
 * (.astro, .css) must be one of them, so the whole site changes layout at the
 * same widths and every width we test (tools/visual-diff) is meaningful.
 *
 *   node scripts/check-breakpoints.mjs
 *
 * Fails with the file:line of any other width. To change layout at a new
 * width, use the nearest existing breakpoint; adding a breakpoint means adding
 * it to breakpoints.json (and its docs) first.
 */
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const config = JSON.parse(fs.readFileSync(path.join(root, 'src/config/breakpoints.json'), 'utf8'));
const allowed = new Set(config.breakpoints.map(b => b.max));
// min-width queries are allowed at "one above" a breakpoint (e.g. 769px = above md)
for (const b of config.breakpoints) allowed.add(b.max + 1);

const bad = [];
(function walk(dir) {
  for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, f.name);
    if (f.isDirectory()) { walk(p); continue; }
    if (!/\.(astro|css)$/.test(f.name)) continue;
    fs.readFileSync(p, 'utf8').split('\n').forEach((line, i) => {
      if (!line.includes('@media')) return;
      for (const m of line.matchAll(/(min|max)-width:\s*(\d+)px/g)) {
        if (!allowed.has(Number(m[2]))) bad.push(`${path.relative(root, p)}:${i + 1}  ${m[0]}`);
      }
    });
  }
})(path.join(root, 'src'));

if (bad.length) {
  console.error(`✗ Breakpoint check failed: use one of ${config.breakpoints.map(b => `${b.name} ${b.max}px`).join(', ')} (src/config/breakpoints.json)`);
  for (const b of bad) console.error('  ' + b);
  process.exit(1);
}
console.log(`✓ Breakpoint check passed (${config.breakpoints.map(b => b.max).join(' / ')}px).`);
