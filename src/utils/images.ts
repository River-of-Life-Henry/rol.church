/**
 * Image helpers. Every local photo (.jpg/.jpeg) is published with a .webp twin
 * by the sync scripts; components serve the webp in a <picture> with the jpg
 * as fallback.
 */

/** The .webp twin of a local .jpg/.jpeg path (a ?query is kept). */
export function webp(path: string): string {
  return path.replace(/\.jpe?g(\?|$)/i, '.webp$1');
}

/**
 * Inline style for a photo used as a CSS background: the .webp twin where
 * the browser supports it (~40% smaller), the original otherwise. The plain
 * url() line comes first so older browsers (and scripts/check-faces.mjs)
 * still read the original path.
 *
 *   <section style={bgImage(photo)}>
 */
export function bgImage(src: string): string {
  const plain = `background-image: url('${src}');`;
  if (!isLocal(src) || webp(src) === src) return plain;
  return `${plain} background-image: image-set(url('${webp(src)}') type('image/webp'), url('${src}') type('image/jpeg'));`;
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

/** The date in a photo's filename (/hero/fb_YYYYMMDD_… synced, /hero/stream_YYYYMMDD_… service-recording frames), or null. */
export function photoDate(path: string): Date | null {
  const m = path.match(/\/(?:fb|stream)_(\d{4})(\d{2})(\d{2})_/);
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
