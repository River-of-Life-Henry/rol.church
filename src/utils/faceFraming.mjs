/**
 * Face framing: place a photo in a window so its PEOPLE are centered in the
 * part of the window that's actually visible (not behind a text panel).
 * Shared by the website's share cards (src/utils/shareCardImage.ts) and the
 * Church Center / social graphics (design/church-center/render.cjs).
 *
 * Face boxes come from Apple Vision via design/church-center/faces.swift:
 *   src/data/photo_faces.json   every public/ photo, keyed '/hero/….jpg'
 *   design/church-center/faces.json   the design photos
 * Re-run faces.swift when photos are added (see docs/recipes.md → Add a photo).
 *
 *   const { scale, left, top, width, height } = frameOnFaces(
 *     { w: 1920, h: 1080, faces: [[x, y, w, h], …] },   // photo + face boxes (px, top-left)
 *     { w: 680, h: 630 },                               // the window the photo fills
 *     { cx: 375, cy: 265 },                             // where the faces' center should land (window px)
 *     { fill: 0.6, maxZoom: 2.6 },
 *   );
 *   → draw the photo scaled to width×height, offset by (left, top) (both ≤ 0)
 *
 * Rules:
 *   - never smaller than "cover" (the window is always full)
 *   - zoom in when the people are small, so the group of faces is about
 *     `fill` of the window width (at most `maxZoom` × cover)
 *   - `zoom` forces a zoom (× cover)
 *   - offsets clamped so the photo still covers the window
 *   - no face data: centered, a third from the top
 *
 * @param {{w:number,h:number,faces?:number[][]}} photo
 * @param {{w:number,h:number}} win
 * @param {{cx:number,cy:number}} target
 * @param {{fill?:number,maxZoom?:number,zoom?:number|null}} [opts]
 */
export function frameOnFaces(photo, win, target, { fill = 0.6, maxZoom = 2.6, zoom = null } = {}) {
  const iw = photo.w, ih = photo.h;
  const cover = Math.max(win.w / iw, win.h / ih);
  let scale = cover, fx = iw / 2, fy = ih / 3;
  const faces = photo.faces || [];
  if (faces.length) {
    const x0 = Math.min(...faces.map(f => f[0])), x1 = Math.max(...faces.map(f => f[0] + f[2]));
    const y0 = Math.min(...faces.map(f => f[1])), y1 = Math.max(...faces.map(f => f[1] + f[3]));
    fx = (x0 + x1) / 2;
    fy = (y0 + y1) / 2;
    const groupW = Math.max(x1 - x0, (y1 - y0) * 1.5, 1);
    scale = Math.min(Math.max(cover, (win.w * fill) / groupW), cover * maxZoom);
  }
  if (zoom) scale = cover * zoom;
  const width = iw * scale, height = ih * scale;
  let left = target.cx - fx * scale, top = target.cy - fy * scale;
  left = Math.min(0, Math.max(win.w - width, left));
  top = Math.min(0, Math.max(win.h - height, top));
  return { scale, left: Math.round(left), top: Math.round(top), width: Math.round(width), height: Math.round(height) };
}
