/**
 * Draws the Facebook calendar graphics (calendarGraphics.ts) at build time.
 * Node-only. Used by src/pages/social/calendar/[month]/. Docs: docs/social-calendar.md.
 *
 * Each design is one SVG on a 1080×1350 board: colors from styles/tokens.css,
 * slanted boxes with rounded corners, Montserrat + Dancing Script drawn as
 * outlines (opentype), photos framed on their faces. resvg turns it into a
 * 1632×2040 picture; sharp writes the PNG and JPEG.
 *
 * Nothing is placed by guessing how wide text is: names are measured, wrapped
 * by whole words, and every list uses the biggest size at which the entire
 * month fits its space (fitList). A month that can't fit fails the check in
 * renderCalendarGraphic instead of running off the edge.
 */
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { Resvg } from '@resvg/resvg-js';
import opentype from '@shuding/opentype.js';
import sharp from 'sharp';
import { CHURCH, dayTimes } from '../config/church';
import photoFaces from '../data/photo_faces.json';
import { GRAPHIC_SIZE, monthAgenda, type AgendaRow } from './calendarGraphics';
import { coverFrame } from './faceFraming.mjs';
import { isCurrentPhoto } from './images';
import { SOCIAL_PHOTOS } from './pagePhotos';
import { printMonth } from './printCalendar';

const require = createRequire(import.meta.url);
const ROOT = process.cwd();
const W = 1080, H = 1350, M = 60;
const SCALE = GRAPHIC_SIZE.width / W;

type FontKey = 'semi' | 'bold' | 'heavy' | 'script';
type Colors = Record<'navy' | 'navyLight' | 'teal' | 'tealLight' | 'gold' | 'muted' | 'white' | 'pale', string>;
interface Assets { fonts: Record<FontKey, any>; c: Colors; logoLight: string; logoDark: string }

let assetsPromise: Promise<Assets> | null = null;
const assets = () => (assetsPromise ??= loadAssets());
async function loadAssets(): Promise<Assets> {
  const font = async (pkg: string, file: string) => {
    const b = await readFile(path.join(path.dirname(require.resolve(`${pkg}/package.json`)), 'files', file));
    return opentype.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
  };
  const css = await readFile(path.join(ROOT, 'src/styles/tokens.css'), 'utf8');
  const token = (name: string) => {
    const hex = css.match(new RegExp(`--color-${name}:\\s*(#[0-9a-f]{6})`, 'i'))?.[1];
    if (!hex) throw new Error(`tokens.css: no --color-${name}`);
    return hex;
  };
  const logo = async (f: string) => `data:image/png;base64,${(await sharp(path.join(ROOT, 'brand/church-center', f)).resize(320).png().toBuffer()).toString('base64')}`;
  return {
    fonts: {
      semi: await font('@fontsource/montserrat', 'montserrat-latin-600-normal.woff'),
      bold: await font('@fontsource/montserrat', 'montserrat-latin-700-normal.woff'),
      heavy: await font('@fontsource/montserrat', 'montserrat-latin-800-normal.woff'),
      script: await font('@fontsource/dancing-script', 'dancing-script-latin-700-normal.woff'),
    },
    c: {
      navy: token('navy'), navyLight: token('navy-light'), teal: token('teal'), tealLight: token('teal-light'),
      gold: token('gold'), muted: token('text-light'), white: token('bg'), pale: token('bg-alt'),
    },
    logoLight: await logo('logo-light.png'), logoDark: await logo('logo-dark.png'),
  };
}

type Pt = [number, number];
interface TextOpts { font?: FontKey; color?: string; anchor?: 'start' | 'middle' | 'end'; rotate?: number }

/** An SVG board with measured text */
class Board {
  parts: string[] = [];
  defs: string[] = [];
  /** Things that didn't fit (fails the build check) */
  overflow: string[] = [];
  constructor(public a: Assets) {}
  get c() { return this.a.c; }

  width(s: string, size: number, font: FontKey = 'bold'): number { return this.a.fonts[font].getAdvanceWidth(s, size); }
  /** Largest size (≤ max) at which s is no wider than w */
  sizeFor(s: string, w: number, max: number, font: FontKey = 'heavy'): number { return Math.min(max, w / this.width(s, 1, font)); }

  /** Text with its baseline at y */
  text(s: string, x: number, y: number, size: number, { font = 'bold', color = this.c.navy, anchor = 'start', rotate = 0 }: TextOpts = {}) {
    const w = this.width(s, size, font);
    const x0 = anchor === 'middle' ? x - w / 2 : anchor === 'end' ? x - w : x;
    if (!rotate && (x0 < 0 || x0 + w > W || y > H || y - size * 0.7 < 0)) this.overflow.push(s);
    const d = this.a.fonts[font].getPath(s, x0, y, size).toPathData(2);
    this.parts.push(`<path d="${d}" fill="${color}"${rotate ? ` transform="rotate(${rotate} ${x} ${y})"` : ''}/>`);
  }

  /** Whole-word wrap (also after "/"); null when one word is wider than w */
  wrap(s: string, size: number, w: number, font: FontKey = 'bold'): string[] | null {
    const words = s.replace(/\//g, '/\u200b').split(/\s+|(?<=\u200b)/).map(t => t.trim()).filter(Boolean);
    const lines: string[] = [];
    let line = '';
    for (const word of words) {
      const clean = word.replace(/\u200b/g, '');
      if (this.width(clean, size, font) > w) return null;
      const next = line ? (line.endsWith('/') ? line + clean : `${line} ${clean}`) : clean;
      if (line && this.width(next, size, font) > w) { lines.push(line); line = clean; } else line = next;
    }
    return line ? [...lines, line] : lines;
  }

  poly(pts: Pt[], fill: string, opacity = 1) {
    this.parts.push(`<polygon points="${pts.map(p => p.join(',')).join(' ')}" fill="${fill}"${opacity < 1 ? ` opacity="${opacity}"` : ''}/>`);
  }

  /** The brand box: top and bottom rise left to right, corners rounded */
  slantPath(x: number, y: number, w: number, h: number, s: number, r: number): string {
    const p: Pt[] = [[x, y + s], [x + w, y], [x + w, y + h - s], [x, y + h]];
    const toward = (a: Pt, b: Pt): Pt => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); const t = Math.min(r, l / 2) / l; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; };
    return p.map((pt, i) => {
      const a = toward(pt, p[(i + 3) % 4]), b = toward(pt, p[(i + 1) % 4]);
      return `${i ? 'L' : 'M'}${a.map(n => n.toFixed(2))} Q${pt} ${b.map(n => n.toFixed(2))}`;
    }).join(' ') + 'Z';
  }
  slant(x: number, y: number, w: number, h: number, fill: string, { s = 10, r = 14, shadow = true } = {}) {
    if (shadow) for (const [d, o] of [[7, 0.08], [3, 0.12]]) this.parts.push(`<path d="${this.slantPath(x, y + d, w, h, s, r)}" fill="${this.c.navy}" opacity="${o}"/>`);
    this.parts.push(`<path d="${this.slantPath(x, y, w, h, s, r)}" fill="${fill}"/>`);
  }

  image(uri: string, x: number, y: number, w: number, h: number, clip?: string) {
    let attr = '';
    if (clip) { const id = `c${this.defs.length}`; this.defs.push(`<clipPath id="${id}"><path d="${clip}"/></clipPath>`); attr = ` clip-path="url(#${id})"`; }
    this.parts.push(`<g${attr}><image href="${uri}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="none"/></g>`);
  }
  /** Navy fade, clear at y0 to solid at y1 */
  fade(x: number, w: number, y0: number, y1: number) {
    const id = `g${this.defs.length}`;
    this.defs.push(`<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" y1="${y0}" x2="0" y2="${y1}"><stop offset="0" stop-color="${this.c.navy}" stop-opacity="0"/><stop offset="1" stop-color="${this.c.navy}"/></linearGradient>`);
    this.parts.push(`<rect x="${x}" y="${Math.min(y0, y1)}" width="${w}" height="${Math.abs(y1 - y0)}" fill="url(#${id})"/>`);
  }
  svg() { return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><defs>${this.defs.join('')}</defs>${this.parts.join('')}</svg>`; }
}

// ── Lists ────────────────────────────────────────────────────────────────────

interface Box { x: number; y: number; w: number; h: number }
interface ListStyle {
  cols?: 1 | 2;
  /** Room for the date */
  numW: number;
  /** Room for day and time on the right; 0 = under the name */
  metaW?: number;
  max: number;
  min?: number;
  name?: string; num?: string; meta?: string;
  /** Zebra stripes behind the rows */
  stripe?: string;
  /** Drawn before each row (timeline dots); cy = the row's middle */
  mark?: (row: AgendaRow, cy: number) => void;
}

/** "Sat · 2 PM · in Bloomington", as pieces that stay whole when wrapped */
const metaParts = (r: AgendaRow) => [[r.weekday, r.time].filter(Boolean).join(' '), ...r.notes].filter(Boolean);

/** Join pieces with " · ", starting a new line when one doesn't fit */
function metaLines(b: Board, r: AgendaRow, size: number, w: number): string[] | null {
  const lines: string[] = [];
  for (const part of metaParts(r)) {
    const last = lines[lines.length - 1];
    if (last && b.width(`${last} · ${part}`, size, 'semi') <= w) lines[lines.length - 1] = `${last} · ${part}`;
    else {
      const wrapped = b.wrap(part, size, w, 'semi');
      if (!wrapped) return null;
      lines.push(...wrapped);
    }
  }
  return lines;
}

const NAME_LH = 1.12, META_LH = 1.28;
/** Day and time: a bit smaller than the name, but never under 23px unless the name is too */
const metaSize = (size: number) => Math.max(Math.min(23, size * 0.92), size * 0.74);
/** Balanced columns, in date order down each one */
const split = (rows: AgendaRow[], cols: number) => cols === 1 ? [rows] : [rows.slice(0, Math.ceil(rows.length / 2)), rows.slice(Math.ceil(rows.length / 2))];

/** The biggest text at which every row fits the box, then the rows spread down it */
function drawList(b: Board, rows: AgendaRow[], box: Box, style: ListStyle) {
  const { cols = 1, numW, metaW = 0, max, min = 14 } = style;
  const color = { name: style.name ?? b.c.navy, num: style.num ?? b.c.teal, meta: style.meta ?? b.c.muted };
  if (!rows.length) {
    b.text('More events coming soon', box.x, box.y + 70, 40, { color: color.name });
    return;
  }
  const colGap = 40, colW = (box.w - colGap * (cols - 1)) / cols, nameW = colW - numW - metaW - (metaW ? 20 : 0);
  const layout = (size: number) => {
    const ms = metaSize(size), minGap = size * 0.42;
    const columns = split(rows, cols).filter(l => l.length).map(list => list.map(row => {
      const name = b.wrap(row.name, size, nameW), meta = metaLines(b, row, ms, metaW || nameW);
      if (!name || !meta) return null;
      const nameH = name.length * size * NAME_LH, metaH = meta.length * ms * META_LH;
      return { row, name, meta, nameH, metaH, h: metaW ? Math.max(nameH, metaH) : nameH + metaH };
    }));
    const fits = columns.every(col => col.every(Boolean) && col.reduce((t, r) => t + r!.h, 0) + minGap * (col.length - 1) <= box.h);
    return { size, ms, columns, fits };
  };
  let l = layout(max);
  for (let s = max - 0.5; !l.fits && s >= min; s -= 0.5) l = layout(s);
  if (!l.fits) { b.overflow.push(`${rows.length} events don't fit`); return; }
  const { size, ms } = l;
  const most = Math.max(...l.columns.map(c => c.length));
  l.columns.forEach((col, ci) => {
    const x = box.x + ci * (colW + colGap);
    const free = box.h - col.reduce((t, r) => t + r!.h, 0);
    // Spread to fill the box; a very quiet month stays together at the top
    const gap = Math.min(free / Math.max(most - 1, 1), size * 2.4);
    let y = box.y;
    for (const [i, r] of (col as NonNullable<(typeof col)[number]>[]).entries()) {
      const cy = y + r.h / 2;
      if (style.stripe && i % 2 === 0) b.slant(x - 24, y - gap / 2 + 1, colW + 48, r.h + gap - 2, style.stripe, { s: 8, r: 12, shadow: false });
      style.mark?.(r.row, cy);
      const ns = b.sizeFor(r.row.date, numW - 22, size * 1.55);
      b.text(r.row.date, x, cy + ns * 0.35, ns, { font: 'heavy', color: color.num });
      let ny = metaW ? cy - r.nameH / 2 : y;
      for (const line of r.name) { b.text(line, x + numW, ny + size * 0.91, size, { color: color.name }); ny += size * NAME_LH; }
      let my = metaW ? cy - r.metaH / 2 : ny;
      for (const line of r.meta) {
        b.text(line, metaW ? x + colW : x + numW, my + ms * 0.99, ms, { font: 'semi', color: color.meta, anchor: metaW ? 'end' : 'start' });
        my += ms * META_LH;
      }
      y += r.h + gap;
    }
  });
}

// ── Shared pieces ────────────────────────────────────────────────────────────

const KICKER = CHURCH.slogan;
const SERVICES = `Sundays ${dayTimes('Sunday').replace(' AM &', ' &')} · Wednesdays ${dayTimes('Wednesday')}`;
const ADDRESS = `${CHURCH.location.street}, ${CHURCH.location.city}, ${CHURCH.location.state}`;

/** Logo, name, address and service times along the bottom */
function footer(b: Board, { dark = false, x = M, w = W - 2 * M, y = H - 52 } = {}) {
  const main = dark ? b.c.white : b.c.navy, second = dark ? b.c.gold : b.c.teal;
  b.image(dark ? b.a.logoDark : b.a.logoLight, x, y - 45, 84, 84);
  const tx = x + 100, tw = w - 100;
  b.text(CHURCH.location.label, tx, y - 9, b.sizeFor(CHURCH.location.label, tw * 0.44, 27), { font: 'heavy', color: main });
  b.text('rol.church', tx, y + 25, 24, { color: second });
  b.text(ADDRESS, x + w, y - 9, b.sizeFor(ADDRESS, tw * 0.51, 23, 'semi'), { font: 'semi', color: main, anchor: 'end' });
  b.text(SERVICES, x + w, y + 25, b.sizeFor(SERVICES, tw * 0.66, 23, 'semi'), { font: 'semi', color: main, anchor: 'end' });
}

type Photo = (x: number, y: number, w: number, h: number, clip?: string, safe?: { top?: number; right?: number; bottom?: number; left?: number }) => Promise<void>;
interface Ctx { b: Board; rows: AgendaRow[]; month: string; year: string; key: string; photo: Photo }

const kindFill = (b: Board, k: AgendaRow['kind']) => (k === 'featured' ? b.c.gold : k === 'group' ? b.c.teal : b.c.navy);
const kindText = (b: Board, k: AgendaRow['kind']) => (k === 'featured' ? b.c.navy : b.c.white);

// ── The ten designs ──────────────────────────────────────────────────────────

const DESIGNS: Record<string, (x: Ctx) => Promise<void> | void> = {
  /** Pastor's sample (2026-12-31): month down the side, dates on a line */
  async '01-timeline'({ b, rows, month, year, photo }) {
    const top = 400, bot = 340, photoY = 1040;
    const edge = (y: number) => top + (bot - top) * (y / H);
    b.poly([[0, 0], [W, 0], [W, H], [0, H]], b.c.pale);
    b.poly([[0, 0], [top, 0], [bot, H], [0, H]], b.c.navy);
    await photo(0, photoY, 360, H - photoY, `M0,${photoY}L${edge(photoY)},${photoY}L${bot},${H}L0,${H}Z`, { right: 14 });
    b.fade(0, edge(photoY) - 1, photoY + 70, photoY - 1);
    b.poly([[top - 6, 0], [top + 6, 0], [bot + 6, H], [bot - 6, H]], b.c.gold);
    b.image(b.a.logoDark, 125, 50, 140, 140);
    b.text(year, 195, 240, 44, { font: 'heavy', color: b.c.gold, anchor: 'middle' });
    const ms = b.sizeFor(month, 730, 190);
    b.text(month, 185 + ms * 0.3, 650, ms, { font: 'heavy', color: b.c.white, anchor: 'middle', rotate: -90 });
    b.text(KICKER, 462, 105, 50, { font: 'script', color: b.c.teal });
    b.text('What’s', 458, 200, 98, { font: 'heavy' });
    b.text('Happening', 458, 296, 98, { font: 'heavy' });
    const x = 466, y = 350, h = 850;
    b.parts.push(`<rect x="${x - 2.5}" y="${y + 20}" width="5" height="${h - 40}" rx="2.5" fill="${b.c.navy}" opacity=".25"/>`);
    drawList(b, rows, { x: x + 34, y, w: W - 44 - x - 34, h }, {
      numW: 122, max: 46,
      mark: (r, cy) => b.slant(x - 11, cy - 13, 22, 26, kindFill(b, r.kind), { s: 4, r: 4, shadow: false }),
    });
    footer(b, { x: 420, w: W - 44 - 420 });
  },

  async '02-photo-top'({ b, rows, month, year, photo }) {
    b.poly([[0, 0], [W, 0], [W, H], [0, H]], b.c.white);
    await photo(0, 0, W, 520, undefined, { bottom: 130 });
    b.poly([[0, 452], [W, 386], [W, 536], [0, 602]], b.c.gold);
    b.poly([[0, 440], [W, 374], [W, 524], [0, 590]], b.c.navy);
    const size = b.sizeFor(`${month} ${year}`, 610, 88);
    b.text(`${month} ${year}`, M, 545, size, { font: 'heavy', color: b.c.white });
    b.text(KICKER, W - M, 480, 44, { font: 'script', color: b.c.gold, anchor: 'end' });
    drawList(b, rows, { x: M, y: 640, w: W - 2 * M, h: 585 }, { cols: 2, numW: 104, max: 40 });
    footer(b);
  },

  async '03-photo-bottom'({ b, rows, month, year, photo }) {
    b.poly([[0, 0], [W, 0], [W, H], [0, H]], b.c.white);
    b.text(KICKER, M, 92, 52, { font: 'script', color: b.c.teal });
    const size = b.sizeFor(month, 640, 130);
    b.text(month, M - 6, 98 + size * 0.86, size, { font: 'heavy' });
    b.text(year, W - M, 98 + size * 0.86, 84, { font: 'heavy', color: b.c.teal, anchor: 'end' });
    drawList(b, rows, { x: M, y: 262, w: W - 2 * M, h: 585 }, { cols: 2, numW: 104, max: 40 });
    await photo(0, 880, W, 360, `M0,946L${W},880L${W},1240L0,1240Z`, { top: 66, bottom: 40 });
    b.poly([[0, 940], [W, 874], [W, 888], [0, 954]], b.c.gold);
    b.poly([[0, 1240], [W, 1196], [W, H], [0, H]], b.c.navy);
    footer(b, { dark: true, y: H - 50 });
  },

  async '04-evening'({ b, rows, month, year, photo }) {
    b.poly([[0, 0], [W, 0], [W, H], [0, H]], b.c.navy);
    await photo(0, 0, W, 560, undefined, { bottom: 190 });
    b.fade(0, W, 330, 561);
    b.text(KICKER, W / 2, 470, 56, { font: 'script', color: b.c.gold, anchor: 'middle' });
    const title = `${month} ${year}`;
    b.text(title, W / 2, 572, b.sizeFor(title, W - 2 * M, 104), { font: 'heavy', color: b.c.white, anchor: 'middle' });
    drawList(b, rows, { x: M, y: 630, w: W - 2 * M, h: 595 }, { cols: 2, numW: 104, max: 40, name: b.c.white, num: b.c.gold, meta: b.c.pale });
    footer(b, { dark: true });
  },

  async '05-snapshots'({ b, rows, month, year, photo }) {
    b.poly([[0, 0], [W, 0], [W, H], [0, H]], b.c.pale);
    b.poly([[0, 0], [W, 0], [W, 190], [0, 256]], b.c.navy);
    const w = 312, h = 236;
    for (let i = 0; i < 3; i++) {
      const x = M + i * (w + 12), y = 72 - i * 19;
      b.slant(x - 6, y - 6, w + 12, h + 12, b.c.white, { s: 19, r: 16 });
      await photo(x, y, w, h, b.slantPath(x, y, w, h, 18, 12), { top: 14, bottom: 14 });
    }
    const title = `${month} ${year}`;
    const size = b.sizeFor(title, 620, 86);
    b.text(title, M, 420, size, { font: 'heavy' });
    b.text(KICKER, W - M, 412, 48, { font: 'script', color: b.c.teal, anchor: 'end' });
    drawList(b, rows, { x: M + 10, y: 470, w: W - 2 * M - 20, h: 740 }, { numW: 128, metaW: 300, max: 40, stripe: b.c.white });
    footer(b);
  },

  /** The printed calendar's look: navy = whole church, teal = a group, gold = featured */
  '06-blocks'({ b, rows, month, year }) {
    b.poly([[0, 0], [W, 0], [W, H], [0, H]], b.c.white);
    b.slant(M - 20, 36, W - 2 * M + 40, 200, b.c.navy, { s: 26, r: 20 });
    b.text(KICKER, M + 20, 108, 44, { font: 'script', color: b.c.gold });
    b.text(month, M + 16, 192, b.sizeFor(month, 560, 80), { font: 'heavy', color: b.c.white });
    b.text(year, W - M - 16, 168, 84, { font: 'heavy', color: b.c.gold, anchor: 'end' });
    cards(b, rows, { x: M - 20, y: 258, w: W - 2 * M + 40, h: 950 }, rows.length > 7 ? 2 : 1);
    footer(b);
  },

  '07-month-view'({ b, rows, month, year, key }) {
    b.poly([[0, 0], [W, 0], [W, H], [0, H]], b.c.white);
    b.poly([[0, 0], [W, 0], [W, 566], [0, 632]], b.c.navy);
    b.text(month, M, 126, b.sizeFor(month, 520, 88), { font: 'heavy', color: b.c.white });
    b.text(year, W - M, 126, 88, { font: 'heavy', color: b.c.gold, anchor: 'end' });
    const { weeks } = printMonth(key);
    const cw = (W - 2 * M) / 7, y0 = 206, rh = Math.min(64, 350 / weeks.length);
    ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].forEach((d, i) => b.text(d, M + cw * (i + 0.5), 184, 24, { font: 'semi', color: b.c.tealLight, anchor: 'middle' }));
    weeks.forEach((week, wi) => week.forEach((day, di) => {
      if (!day.inMonth) return;
      const cx = M + cw * (di + 0.5), cy = y0 + rh * (wi + 0.5);
      const busy = rows.length && day.events.length;
      const kind = day.events.some(e => e.kind === 'featured') ? 'featured' : 'church';
      if (busy) b.slant(cx - cw * 0.42, cy - rh * 0.44, cw * 0.84, rh * 0.88, kind === 'featured' ? b.c.gold : b.c.teal, { s: 6, r: 9, shadow: false });
      b.text(String(day.day), cx, cy + 11, 31, { font: busy ? 'heavy' : 'semi', color: busy && kind === 'featured' ? b.c.navy : b.c.white, anchor: 'middle' });
    }));
    drawList(b, rows, { x: M, y: 660, w: W - 2 * M, h: 562 }, { cols: 2, numW: 104, max: 40 });
    footer(b);
  },

  '08-big-month'({ b, rows, month, year }) {
    b.poly([[0, 0], [W, 0], [W, H], [0, H]], b.c.white);
    const size = b.sizeFor(month, W - 2 * M, 250);
    const base = 60 + Math.max(size * 0.74, 120);
    b.text(month, M - size * 0.05, base, size, { font: 'heavy', color: b.c.teal });
    const y = base + size * 0.24;
    b.slant(M, y + 12, W - 2 * M, 70, b.c.navy, { s: 12, r: 12, shadow: false });
    b.text(year, M + 28, y + 62, 40, { font: 'heavy', color: b.c.white });
    b.text(KICKER, W - M - 28, y + 58, 42, { font: 'script', color: b.c.gold, anchor: 'end' });
    drawList(b, rows, { x: M, y: y + 116, w: W - 2 * M, h: 1212 - y - 116 }, { numW: 140, metaW: 300, max: 44, num: b.c.navy });
    footer(b);
  },

  '09-week-by-week'({ b, rows, month, year, key }) {
    b.poly([[0, 0], [W, 0], [W, H], [0, H]], b.c.pale);
    b.text(KICKER, M, 96, 50, { font: 'script', color: b.c.teal });
    const title = `${month} ${year}`;
    const size = b.sizeFor(title, W - 2 * M, 112);
    b.text(title, M - 4, 200, size, { font: 'heavy' });
    weekCards(b, rows, key, { x: M - 16, y: 238, w: W - 2 * M + 32, h: 975 });
    footer(b);
  },

  '10-date-cards'({ b, rows, month, year }) {
    b.poly([[0, 0], [W, 0], [W, H], [0, H]], b.c.navy);
    b.text(KICKER, W / 2, 88, 50, { font: 'script', color: b.c.gold, anchor: 'middle' });
    const title = `${month} ${year}`;
    b.text(title, W / 2, 186, b.sizeFor(title, W - 2 * M, 100), { font: 'heavy', color: b.c.white, anchor: 'middle' });
    dateCards(b, rows, { x: 40, y: 224, w: W - 80, h: 990 });
    footer(b, { dark: true });
  },
};

/** Biggest size in max…min for which place(size) returns a layout */
function largest<T>(max: number, min: number, place: (size: number) => T | null): T | null {
  for (let s = max; s >= min; s -= 0.5) { const l = place(s); if (l) return l; }
  return null;
}

/** 06: a colored slanted block per event */
function cards(b: Board, rows: AgendaRow[], box: Box, cols: number) {
  if (!rows.length) return drawList(b, rows, box, { numW: 0, max: 40 });
  const gap = 14, per = Math.ceil(rows.length / cols);
  const cw = (box.w - 18 * (cols - 1)) / cols, ch = Math.min((box.h - gap * (per - 1)) / per, 210);
  const numW = 128, textW = cw - numW - 44;
  const l = largest(44, 14, size => {
    const ms = metaSize(size);
    const items = rows.map(r => ({ r, name: b.wrap(r.name, size, textW), meta: metaLines(b, r, ms, textW) }));
    return items.every(i => i.name && i.meta && i.name.length * size * NAME_LH + i.meta.length * ms * META_LH <= ch - 34) ? { size, ms, items } : null;
  });
  if (!l) { b.overflow.push(`${rows.length} blocks don't fit`); return; }
  l.items.forEach(({ r, name, meta }, i) => {
    const x = box.x + Math.floor(i / per) * (cw + 18), y = box.y + (i % per) * (ch + gap);
    const ink = kindText(b, r.kind);
    b.slant(x, y, cw, ch, kindFill(b, r.kind), { s: 12, r: 16 });
    const ns = b.sizeFor(r.date, numW - 34, 62), cy = y + ch / 2;
    b.text(r.date, x + 10 + numW / 2 - 6, cy + ns * 0.35, ns, { font: 'heavy', color: r.kind === 'church' ? b.c.gold : ink, anchor: 'middle' });
    let ty = cy - (name!.length * l.size * NAME_LH + meta!.length * l.ms * META_LH) / 2;
    for (const line of name!) { b.text(line, x + numW + 8, ty + l.size * 0.91, l.size, { color: ink }); ty += l.size * NAME_LH; }
    for (const line of meta!) { b.text(line, x + numW + 8, ty + l.ms * 0.99, l.ms, { font: 'semi', color: ink }); ty += l.ms * META_LH; }
  });
}

/** 09: a white card per week with its dates on a navy tab */
function weekCards(b: Board, rows: AgendaRow[], key: string, box: Box) {
  if (!rows.length) return drawList(b, rows, box, { numW: 0, max: 40 });
  const weeks = printMonth(key).weeks.map(w => w.filter(d => d.inMonth).map(d => d.day)).map(days => ({
    from: days[0], to: days[days.length - 1], rows: rows.filter(r => r.first >= days[0] && r.first <= days[days.length - 1]),
  })).filter(w => w.rows.length);
  const tab = 178, gap = 14, pad = 17, dayW = 104, metaW = 268, nameW = box.w - tab - dayW - metaW - 76;
  const l = largest(42, 14, size => {
    const ms = metaSize(size);
    const cards = weeks.map(w => ({ ...w, items: w.rows.map(r => {
      const name = b.wrap(r.name, size, nameW);
      // The day is on the left; the right side has the time and notes
      const facts = [r.time, ...r.notes].filter(Boolean);
      const meta = facts.flatMap(f => b.wrap(f, ms, metaW, 'semi') ?? ['\0']);
      return { r, name, meta, h: Math.max((name?.length ?? 0) * size * NAME_LH, meta.length * ms * META_LH, size * NAME_LH) + size * 0.3 };
    }) }));
    if (cards.some(c => c.items.some(i => !i.name || i.meta.includes('\0')))) return null;
    const total = cards.reduce((t, c) => t + Math.max(c.items.reduce((s, i) => s + i.h, 0), 60) + 2 * pad, 0) + gap * (cards.length - 1);
    return total <= box.h ? { size, ms, cards, spare: (box.h - total) / rows.length } : null;
  });
  if (!l) { b.overflow.push(`${rows.length} events don't fit the weeks`); return; }
  const extra = Math.min(l.spare, l.size * 0.9);
  let y = box.y;
  for (const c of l.cards) {
    const inner = Math.max(c.items.reduce((s, i) => s + i.h, 0), 60) + extra * c.items.length;
    const h = inner + 2 * pad;
    b.slant(box.x, y, box.w, h, b.c.white, { s: 12, r: 16 });
    // Same slant as the card, so the tab's edges sit on the card's
    const cut = 12 * (1 - tab / box.w);
    const id = `t${b.defs.length}`;
    b.defs.push(`<clipPath id="${id}"><path d="${b.slantPath(box.x, y, box.w, h, 12, 16)}"/></clipPath>`);
    b.parts.push(`<g clip-path="url(#${id})"><polygon points="${box.x},${y} ${box.x + tab},${y} ${box.x + tab},${y + h} ${box.x},${y + h}" fill="${b.c.navy}"/></g>`);
    const label = c.from === c.to ? `${c.from}` : `${c.from}–${c.to}`, cy = y + h / 2 + cut / 4;
    const mon = printMonth(key).title.slice(0, 3);
    b.text(mon, box.x + tab / 2, cy - 12, 26, { color: b.c.gold, anchor: 'middle' });
    b.text(label, box.x + tab / 2, cy + 32, b.sizeFor(label, tab - 34, 44), { font: 'heavy', color: b.c.white, anchor: 'middle' });
    let ry = y + pad;
    for (const i of c.items) {
      const rh = i.h + extra + (c.items.length === 1 ? inner - i.h - extra : 0), mid = ry + rh / 2, x = box.x + tab + 26;
      const day = i.r.first === i.r.last ? `${i.r.weekday} ${i.r.first}` : i.r.weekday;
      b.text(day, x, mid + l.ms * 0.36, b.sizeFor(day, dayW, l.ms * 1.05, 'heavy'), { font: 'heavy', color: b.c.teal });
      let ny = mid - (i.name!.length * l.size * NAME_LH) / 2;
      for (const line of i.name!) { b.text(line, x + dayW + 12, ny + l.size * 0.91, l.size); ny += l.size * NAME_LH; }
      let my = mid - (i.meta.length * l.ms * META_LH) / 2;
      for (const line of i.meta) { b.text(line, box.x + box.w - 26, my + l.ms * 0.99, l.ms, { font: 'semi', color: b.c.muted, anchor: 'end' }); my += l.ms * META_LH; }
      ry += rh;
    }
    y += h + gap;
  }
}

/** 10: white tear-off cards, two to four across: whichever gives the biggest names */
function dateCards(b: Board, rows: AgendaRow[], box: Box) {
  if (!rows.length) return drawList(b, rows, { ...box, x: M }, { numW: 0, max: 40, name: b.c.white });
  const gap = 16;
  const fit = (cols: number) => {
    const lines = Math.ceil(rows.length / cols);
    const cw = (box.w - gap * (cols - 1)) / cols, ch = Math.min((box.h - gap * (lines - 1)) / lines, 300), head = ch < 215 ? 66 : 84;
    return largest(38, 14, size => {
      const ms = metaSize(size);
      const items = rows.map(r => ({
        r, name: b.wrap(r.name, size, cw - 40),
        // The weekday is on the card's colored strip
        meta: r.time || r.notes.length ? metaLines(b, { ...r, weekday: '' }, ms, cw - 40) : [],
      }));
      return items.every(i => i.name && i.meta && i.name.length * size * NAME_LH + i.meta.length * ms * META_LH <= ch - head - 26) ? { size, ms, items, cols, lines, cw, ch, head } : null;
    });
  };
  const l = [2, 3, 4].filter(n => n > 2 || rows.length <= 6).map(fit).reduce((best, x) => (x && (!best || x.size > best.size) ? x : best), null);
  if (!l) { b.overflow.push(`${rows.length} cards don't fit`); return; }
  const { cols, lines, cw, ch, head } = l;
  const top = box.y + Math.max(0, (box.h - lines * ch - gap * (lines - 1)) / 2);
  l.items.forEach(({ r, name, meta }, i) => {
    const line = Math.floor(i / cols), inLine = Math.min(cols, rows.length - line * cols);
    const x = box.x + (box.w - inLine * cw - gap * (inLine - 1)) / 2 + (i % cols) * (cw + gap), y = top + line * (ch + gap);
    b.slant(x, y, cw, ch, b.c.white, { s: 12, r: 16, shadow: false });
    const id = `d${b.defs.length}`;
    b.defs.push(`<clipPath id="${id}"><path d="${b.slantPath(x, y, cw, ch, 12, 16)}"/></clipPath>`);
    b.parts.push(`<g clip-path="url(#${id})"><polygon points="${x},${y} ${x + cw},${y} ${x + cw},${y + head - 12} ${x},${y + head}" fill="${r.kind === 'featured' ? b.c.gold : b.c.teal}"/></g>`);
    const ink = kindText(b, r.kind === 'featured' ? 'featured' : 'group');
    b.text(r.date, x + 20, y + head - 19, b.sizeFor(r.date, cw * 0.5, head * 0.67), { font: 'heavy', color: ink });
    b.text(r.weekday, x + cw - 20, y + head - 29, b.sizeFor(r.weekday, cw * 0.28, 28, 'bold'), { color: ink, anchor: 'end' });
    let ty = y + head + (ch - head - 12 - name!.length * l.size * NAME_LH - meta!.length * l.ms * META_LH) / 2;
    for (const t of name!) { b.text(t, x + 20, ty + l.size * 0.91, l.size); ty += l.size * NAME_LH; }
    for (const t of meta!) { b.text(t, x + 20, ty + l.ms * 0.99, l.ms, { font: 'semi', color: b.c.muted }); ty += l.ms * META_LH; }
  });
}

// ── Photos ───────────────────────────────────────────────────────────────────

interface FaceData { w: number; h: number; faces: number[][] }
/** A different starting photo for each design, so one month doesn't repeat itself much */
const PHOTO_START: Record<string, number> = { '01-timeline': 0, '02-photo-top': 1, '03-photo-bottom': 2, '04-evening': 3, '05-snapshots': 4 };

/** This month's photos in the order to try them: in season first, not older than the 3-year rule */
function monthPhotos(key: string): string[] {
  const [y, m] = key.split('-').map(Number);
  const young = SOCIAL_PHOTOS.filter(p => isCurrentPhoto(p.src));
  const seasonal = young.filter(p => p.months?.includes(m)).map(p => p.src), any = young.filter(p => !p.months).map(p => p.src);
  const turn = any.length ? (y * 12 + m) % any.length : 0;
  return [...seasonal, ...any.slice(turn), ...any.slice(0, turn)];
}

function photoDrawer(b: Board, key: string, id: string): Photo {
  const list = monthPhotos(key), start = PHOTO_START[id] ?? 0;
  const order = [...list.slice(start), ...list.slice(0, start)];
  const used = new Set<string>();
  return async (x, y, w, h, clip, safe = {}) => {
    const options = order.filter(src => !used.has(src)).map(src => {
      const face = (photoFaces as unknown as Record<string, FaceData>)[src];
      return { src, face, frame: coverFrame(face ?? { w: 16, h: 9, faces: [] }, { w, h }, safe, { maxZoom: 1.6 }) as any };
    }).filter(o => o.face?.faces.length);
    // First photo whose people all fit; otherwise the one that keeps the most of them
    const pick = options.find(o => o.frame.fit === o.frame.total) ?? options.sort((p, q) => q.frame.fit / q.frame.total - p.frame.fit / p.frame.total)[0];
    if (!pick) throw new Error(`No photo for ${id} ${key}: add one to SOCIAL_PHOTOS (utils/pagePhotos.ts)`);
    used.add(pick.src);
    const { frame, face } = pick, k = frame.width / face.w;
    const file = path.join(ROOT, 'public', pick.src), meta = await sharp(file).metadata(), f = meta.width! / face.w;
    const left = Math.max(0, Math.round((-frame.x / k) * f)), top = Math.max(0, Math.round((-frame.y / k) * f));
    const buf = await sharp(file)
      .extract({ left, top, width: Math.min(meta.width! - left, Math.round((w / k) * f)), height: Math.min(meta.height! - top, Math.round((h / k) * f)) })
      .resize(Math.round(w * SCALE), Math.round(h * SCALE), { fit: 'fill', kernel: 'lanczos3' })
      .jpeg({ quality: 95, chromaSubsampling: '4:4:4' }).toBuffer();
    b.image(`data:image/jpeg;base64,${buf.toString('base64')}`, x, y, w, h, clip);
  };
}

// ── Output ───────────────────────────────────────────────────────────────────

/** The finished picture, before encoding. `rows` can be passed in to test other months' shapes. */
export async function renderCalendarGraphic(key: string, id: string, rows = monthAgenda(key)): Promise<{ png: Buffer; overflow: string[] }> {
  const b = new Board(await assets());
  const [month, year] = printMonth(key).title.split(' ');
  await DESIGNS[id]({ b, rows, month, year, key, photo: photoDrawer(b, key, id) });
  const png = new Resvg(b.svg(), { fitTo: { mode: 'width', value: GRAPHIC_SIZE.width } }).render().asPng();
  return { png, overflow: b.overflow };
}

const done = new Map<string, Promise<Buffer>>();
/** A graphic as a file: PNG (sharpest text) or JPEG (smaller, for texting and previews) */
export async function calendarGraphicFile(key: string, id: string, type: 'png' | 'jpg'): Promise<Buffer> {
  const k = `${key}/${id}`;
  if (!done.has(k)) done.set(k, renderCalendarGraphic(key, id).then(({ png, overflow }) => {
    // Content never blocks a deploy (docs/alerts.md): say so in the log and still publish the page
    if (overflow.length) console.warn(`WARN: calendar graphic ${k}: ${overflow.join('; ')}`);
    return png;
  }));
  const img = sharp(await done.get(k)!).flatten({ background: '#fff' }).withMetadata({ density: GRAPHIC_SIZE.dpi });
  return type === 'png' ? img.png({ compressionLevel: 9 }).toBuffer() : img.jpeg({ quality: 92, chromaSubsampling: '4:4:4' }).toBuffer();
}
