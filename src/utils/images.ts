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
