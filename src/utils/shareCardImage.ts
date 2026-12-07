/**
 * Renders a ShareCard (utils/shareCards.ts) to a 1200×630 JPEG at build time.
 * Used only by src/pages/og/[card].jpg.ts. Node-only (reads files).
 *
 * Design (matches the Church Center and social graphics in design/church-center):
 *   - photo on the right, cropped by sharp's "attention" strategy (it keeps the
 *     busiest, most skin-toned part: the people)
 *   - navy panel on the left whose right edge is one slanted line, with the
 *     gold slash drawn exactly on that line
 *   - gold Dancing Script kicker, white Montserrat title (shrinks for long
 *     titles, max 2 lines), up to 3 info lines, round logo + rol.church
 *   - everything important inside the left 560px and the middle 540px of
 *     height, which survives X's 2:1 crop and phones' square crops
 *
 * Pipeline: satori (layout → SVG, fonts from @fontsource .woff) → resvg (PNG)
 * → sharp (JPEG q80, mozjpeg; ~60–150 KB, under WhatsApp's 300 KB).
 */
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import satori from 'satori';
import { Resvg } from '@resvg/resvg-js';
import sharp from 'sharp';
import type { ShareCard } from './shareCards';
import { SHARE_CARD_SIZE } from './shareCards';

const require = createRequire(import.meta.url);
const ROOT = process.cwd();
const W = SHARE_CARD_SIZE.width, H = SHARE_CARD_SIZE.height;

// Brand colors (src/styles/tokens.css)
const NAVY = '#1a3a4a', GOLD = '#f5c542';

// The panel's right edge runs from (TOP_X, 0) to (BOT_X, H); the photo fills the rest.
const TOP_X = 640, BOT_X = 540, SLASH = 14;

let fontsPromise: Promise<{ name: string; data: Buffer; weight: 600 | 700 | 800; style: 'normal' }[]> | null = null;
function fonts() {
  const font = (pkg: string, file: string) => readFile(path.join(path.dirname(require.resolve(`${pkg}/package.json`)), 'files', file));
  fontsPromise ??= Promise.all([
    font('@fontsource/montserrat', 'montserrat-latin-600-normal.woff').then(data => ({ name: 'Montserrat', data, weight: 600 as const, style: 'normal' as const })),
    font('@fontsource/montserrat', 'montserrat-latin-800-normal.woff').then(data => ({ name: 'Montserrat', data, weight: 800 as const, style: 'normal' as const })),
    font('@fontsource/dancing-script', 'dancing-script-latin-700-normal.woff').then(data => ({ name: 'Dancing Script', data, weight: 700 as const, style: 'normal' as const })),
  ]);
  return fontsPromise;
}

const dataUri = (buf: Buffer, type: string) => `data:${type};base64,${buf.toString('base64')}`;

/** Tiny element helper for satori (no JSX here). */
const el = (type: string, style: Record<string, unknown>, children?: unknown, extra: Record<string, unknown> = {}) =>
  ({ type, props: { style, children, ...extra } });

export async function renderShareCard(card: ShareCard): Promise<Buffer> {
  const photoW = W - BOT_X + 20;
  const photo = await sharp(path.join(ROOT, 'public', card.photo))
    .resize(photoW, H, { fit: 'cover', position: sharp.strategy.attention })
    .jpeg({ quality: 82 })
    .toBuffer();
  const logo = await readFile(path.join(ROOT, 'public', 'favicon.png'));

  const titleSize = card.title.length > 34 ? 46 : card.title.length > 22 ? 54 : 64;
  const panel = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><polygon points="0,0 ${TOP_X},0 ${BOT_X},${H} 0,${H}" fill="${NAVY}"/><polygon points="${TOP_X - SLASH / 2},0 ${TOP_X + SLASH / 2},0 ${BOT_X + SLASH / 2},${H} ${BOT_X - SLASH / 2},${H}" fill="${GOLD}"/></svg>`;

  const tree = el('div', { width: W, height: H, display: 'flex', position: 'relative', backgroundColor: NAVY, fontFamily: 'Montserrat' }, [
    el('img', { position: 'absolute', left: BOT_X - 20, top: 0, width: photoW, height: H }, undefined, { src: dataUri(photo, 'image/jpeg'), width: photoW, height: H }),
    el('img', { position: 'absolute', left: 0, top: 0, width: W, height: H }, undefined, { src: dataUri(Buffer.from(panel), 'image/svg+xml'), width: W, height: H }),
    el('div', { position: 'absolute', left: 60, top: 45, width: 500, height: H - 90, display: 'flex', flexDirection: 'column', justifyContent: 'center' }, [
      el('div', { fontFamily: 'Dancing Script', fontWeight: 700, fontSize: 40, color: GOLD, marginBottom: 6 }, card.kicker),
      el('div', { fontWeight: 800, fontSize: titleSize, lineHeight: 1.05, color: 'white', marginBottom: 18, display: 'flex' }, card.title),
      ...card.lines.slice(0, 3).map(l => el('div', { fontWeight: 600, fontSize: 24, lineHeight: 1.4, color: '#e6eff3' }, l)),
      el('div', { display: 'flex', alignItems: 'center', marginTop: 26 }, [
        el('img', { width: 52, height: 52, borderRadius: 26, marginRight: 14 }, undefined, { src: dataUri(logo, 'image/png'), width: 52, height: 52 }),
        el('div', { fontWeight: 800, fontSize: 24, color: GOLD }, 'rol.church'),
      ]),
    ]),
  ]);

  const svg = await satori(tree as any, { width: W, height: H, fonts: await fonts() });
  const png = new Resvg(svg, { fitTo: { mode: 'width', value: W } }).render().asPng();
  return sharp(png).jpeg({ quality: 80, mozjpeg: true }).toBuffer();
}
