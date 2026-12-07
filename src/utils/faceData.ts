/**
 * Face data for the website's photos (build time). Every photo component asks
 * here so the people in a photo stay in frame at every screen size:
 *
 *   faceAttrs('/hero/fb_….jpg')         → { 'data-face': '[1920,1080,[[x,y,w,h],…]]',
 *                                           style: 'object-position: 46% 31%' }
 *   faceAttrs(src, { background: true }) → same, with background-position
 *   faceAttrs('/building.jpg')          → {}   (no face data: nothing changes)
 *
 * - data-face is read in the browser by components/ui/FaceFrame.astro, which
 *   moves the photo inside its box (object-position / background-position in
 *   px) so every main face, with headroom, is inside the visible part, clear of
 *   the box's --face-safe-top/right/bottom/left insets (slants, captions, the
 *   fixed header). It recomputes whenever the box changes size.
 * - style is the no-JavaScript fallback (and the first paint): the faces'
 *   center as a percentage, which keeps that point in the same spot of any box.
 *
 * Face boxes come from src/data/photo_faces.json (Apple Vision,
 * design/church-center/faces.swift; re-run it when photos are added, see
 * docs/recipes.md). The math is in utils/faceFraming.mjs (coverFrame).
 */
import photoFaces from '../data/photo_faces.json';
import { mainFaces, withHeadroom } from './faceFraming.mjs';

type FaceData = { w: number; h: number; faces: number[][] };
const DATA = photoFaces as Record<string, FaceData>;

/** '/hero/a.jpg?v=3' or 'https://dev.rol.church/hero/a.jpg' → '/hero/a.jpg' */
export function faceKey(src: string): string {
  try { return new URL(src, 'https://x.invalid').pathname; } catch { return src.split('?')[0]; }
}

/** Face data for a photo, or null (no data, or no main faces). */
export function faceInfo(src: string | null | undefined): FaceData | null {
  if (!src) return null;
  const d = DATA[faceKey(src)];
  if (!d) return null;
  const faces = mainFaces(d.faces);
  return faces.length ? { w: d.w, h: d.h, faces } : null;
}

/** Attributes to spread on the <img> (or the element with the background photo). */
export function faceAttrs(src: string | null | undefined, { background = false } = {}): Record<string, string> {
  const d = faceInfo(src);
  if (!d) return {};
  const boxes = d.faces.map(f => withHeadroom(f, d));
  const cx = (Math.min(...boxes.map(b => b[0])) + Math.max(...boxes.map(b => b[2]))) / 2 / d.w;
  const cy = (Math.min(...boxes.map(b => b[1])) + Math.max(...boxes.map(b => b[3]))) / 2 / d.h;
  const pos = `${Math.round(cx * 100)}% ${Math.round(cy * 100)}%`;
  return {
    'data-face': JSON.stringify([d.w, d.h, d.faces]),
    style: `${background ? 'background-position' : 'object-position'}: ${pos}`,
  };
}
