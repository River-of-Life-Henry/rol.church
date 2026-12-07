/**
 * Group header images: tell a real photo from Planning Center's stock pattern.
 *
 * A group with no header image of its own still gets one from Planning Center
 * Groups: a pastel low-poly (triangles) pattern. The sync downloads it like a
 * real photo (groups.json says hasHeaderImage: true), so the site would show
 * it on the group page and fade it into that group's event cards. These are
 * flagged instead with the red "fill this in" helper (MissingContent, spot
 * "groupImage") and listed on /content-check/.
 *
 *   isStockGroupHeader('/groups/kids_header.jpg')   → true  (stock pattern)
 *   groupImageProblem(group)                        → null | 'missing' | STOCK_PROBLEM
 *
 * How: the MD5 of the downloaded file (public/groups/<slug>_header.jpg) is
 * compared with the stock patterns seen so far. Each was checked by eye
 * (Dec 2026); add a new hash here if Planning Center hands out another one.
 * Build-time only (reads files); never import it in client scripts.
 */
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import type { Problem } from './contentCheck';

/** MD5 of each Planning Center stock header pattern (low-poly triangles). */
const PCO_STOCK_HEADER_MD5 = new Set([
  '0321754873452f88dbaeef0b913105fa', // yellow → blue   (All Church Events, Dec 2026)
  '7c0bbd1f4b5f25749bf49e374fe1d311', // coral → red     (Hyphen)
  'ea4ea05a5b1698a6cdc42e4317904791', // peach → gray    (Kids, Maintenance)
  '3fb3344b8d5d773943ec32ae944d5f03', // blue → purple   (Leadership)
  '415aba66bc29440bd0351c1938080574', // lilac → green   (Men)
  '5eadb51e21e7e1e4aa923866d0192ad5', // yellow → orange (Sages, an old group)
]);

/** The problem text shown for a stock pattern. */
export const STOCK_PROBLEM = 'stock Planning Center pattern, not a real photo' satisfies Problem;

const cache = new Map<string, boolean>();

/** Whether a header image path ('/groups/kids_header.jpg', query ignored) is a stock pattern. */
export function isStockGroupHeader(src: string | null | undefined): boolean {
  if (!src) return false;
  const file = src.split('?')[0];
  if (!cache.has(file)) {
    let stock = false;
    try {
      const md5 = createHash('md5').update(readFileSync(path.join(process.cwd(), 'public', file))).digest('hex');
      stock = PCO_STOCK_HEADER_MD5.has(md5);
    } catch {
      stock = false; // not a local file: can't tell, so don't flag it
    }
    cache.set(file, stock);
  }
  return cache.get(file)!;
}

/** The header image problem for a group (groups.json entry), or null when it has a real photo. */
export function groupImageProblem(group: { hasHeaderImage?: boolean; headerImage?: string | null }): Problem | null {
  if (!group.hasHeaderImage || !group.headerImage) return 'missing';
  return isStockGroupHeader(group.headerImage) ? STOCK_PROBLEM : null;
}
