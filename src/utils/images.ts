/**
 * Image helpers. Every local photo (.jpg/.jpeg) is published with a .webp twin
 * by the sync scripts; components serve the webp in a <picture> with the jpg
 * as fallback.
 */

/** The .webp twin of a local .jpg/.jpeg path. */
export function webp(path: string): string {
  return path.replace(/\.jpe?g$/i, '.webp');
}

/** True for site-hosted photos (which have a .webp twin); false for remote URLs. */
export function isLocal(path: string): boolean {
  return path.startsWith('/');
}

/**
 * Standing rule: no photo of people older than 3 years anywhere on the site
 * (logos and branding are exempt). Synced Facebook photos carry their date in
 * the filename (/hero/fb_YYYYMMDD_…); scripts/check-photos.mjs fails the build
 * if a page uses one older than this, and /content-check/ lists photos about
 * to age out.
 */
export const PHOTO_MAX_AGE_YEARS = 3;

/** The date in a synced photo's filename (/hero/fb_YYYYMMDD_…), or null. */
export function photoDate(path: string): Date | null {
  const m = path.match(/\/fb_(\d{4})(\d{2})(\d{2})_/);
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : null;
}

/** False for a dated photo older than PHOTO_MAX_AGE_YEARS; undated images pass. */
export function isCurrentPhoto(path: string, now: Date = new Date()): boolean {
  const date = photoDate(path);
  if (!date) return true;
  const cutoff = new Date(now);
  cutoff.setFullYear(cutoff.getFullYear() - PHOTO_MAX_AGE_YEARS);
  return date >= cutoff;
}
