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

// ─────────────────────────────────────────────────────────────────────────────
// Website photos: keep every face in frame in an object-fit / background-size
// "cover" box of ANY size (used at runtime by src/scripts/faceFrame.ts, at build
// time by utils/faceData.ts for the no-JS fallback, and by the face audit
// tools/visual-diff/face-audit.js). Docs: docs/components.md → Photo.
// ─────────────────────────────────────────────────────────────────────────────

/** Faces smaller than this share of the biggest face are background people (ignored). */
export const MAIN_FACE_SHARE = 0.4;

/** Space kept around a face, as a share of its height/width (hair, chin, ears). */
export const HEADROOM = { top: 0.6, bottom: 0.15, side: 0.2 };

/**
 * The faces that matter: Vision boxes [x, y, w, h] (px, top-left) of the main
 * people, dropping small background faces.
 * @param {number[][]} faces
 * @returns {number[][]}
 */
export function mainFaces(faces = []) {
  if (!faces.length) return [];
  const biggest = Math.max(...faces.map(f => f[3]));
  return faces.filter(f => f[3] >= biggest * MAIN_FACE_SHARE);
}

/**
 * A face box grown by `room` (default HEADROOM), clamped to the image.
 * @param {number[]} f [x, y, w, h]
 * @param {{w:number,h:number}} img
 * @param {{top:number,bottom:number,side:number}} [room]
 * @returns {number[]} [x0, y0, x1, y1]
 */
export function withHeadroom(f, img, room = HEADROOM) {
  const [x, y, w, h] = f;
  return [
    Math.max(0, x - w * room.side), Math.max(0, y - h * room.top),
    Math.min(img.w, x + w + w * room.side), Math.min(img.h, y + h + h * room.bottom),
  ];
}

/**
 * Best offset on one axis. The image (rendered length `len`) slides inside the
 * box (length `box`): offset t ∈ [box − len, 0]. Item [a, b] is fully visible
 * when a + t ≥ s0 and b + t ≤ box − s1 (s0/s1 = safe insets: slant, caption,
 * header). Picks the t that shows the most items; on a tie, the one that keeps
 * the first item (top-most face: a cut-off head looks worse than a cut-off
 * chin); then the one closest to `pref`. Same rule as crop_window in
 * scripts/sync_facebook_photos.rb (which crops the files).
 */
function bestOffset(len, box, items, s0, s1, pref) {
  const lo = Math.min(0, box - len), hi = 0;
  const clamp = t => Math.min(hi, Math.max(lo, t));
  const inside = (t, [a, b]) => a + t >= s0 - 0.5 && b + t <= box - s1 + 0.5;
  const fit = t => items.filter(it => inside(t, it)).length;
  if (hi - lo < 0.5) return { t: 0, fit: fit(0) };
  const first = items.reduce((m, it) => (it[0] < m[0] ? it : m), items[0]);
  const candidates = [clamp(pref), lo, hi];
  for (const [a, b] of items) candidates.push(clamp(s0 - a), clamp(box - s1 - b));
  let best = null;
  for (const t of candidates) {
    const r = [fit(t), inside(t, first) ? 1 : 0, -Math.abs(t - pref)];
    if (!best || r[0] > best.r[0] || (r[0] === best.r[0] && (r[1] > best.r[1] || (r[1] === best.r[1] && r[2] > best.r[2])))) best = { t, r };
  }
  return { t: best.t, fit: best.r[0] };
}

/**
 * Where to put a photo in a "cover" box so its people are in frame.
 *
 *   coverFrame({ w: 1920, h: 1080, faces }, { w: 600, h: 320 }, { top: 16, bottom: 40 })
 *   → { x: -212, y: 0, width: 600, height: 338, cx: 300, cy: 130, fit: 4, total: 4 }
 *   → object-position: `${x}px ${y}px`; (cx, cy) = the faces' center in the box
 *
 * @param {{w:number,h:number,faces?:number[][]}} photo
 * @param {{w:number,h:number}} box rendered box (px)
 * @param {{top?:number,right?:number,bottom?:number,left?:number}} [safe] insets kept clear
 * @param {{y?:number, maxZoom?:number}} [opts] y = where the faces' center should
 *   sit in the safe area (0 top … 1 bottom); maxZoom = how far past "cover" it may
 *   zoom in when that keeps more faces whole (1 = never). Zooming moves faces
 *   away from the edge the photo is pinned to, e.g. below a fixed header when
 *   a 16:9 photo fills a tall phone hero. `zoom` in the result (1 = cover).
 */
export function coverFrame(photo, box, safe = {}, { y: prefY = 0.42, maxZoom = 1 } = {}) {
  let best = null;
  // Full headroom first; if someone doesn't fit, a tighter frame (less hair
  // and chin room) that keeps more people whole wins
  for (const room of [HEADROOM, TIGHT_ROOM]) {
    for (let z = 1; z <= maxZoom + 1e-9; z += 0.05) {
      const f = coverFrameAt(photo, box, safe, prefY, z, room);
      if (!best || f.fit > best.fit) best = f;
      if (best.fit === best.total) return best;
    }
  }
  return best;
}

/** The least room kept around a face when not everyone fits with HEADROOM. */
export const TIGHT_ROOM = { top: 0.3, bottom: 0.05, side: 0.08 };

function coverFrameAt(photo, box, safe, prefY, zoom, room = HEADROOM) {
  const s = { top: 0, right: 0, bottom: 0, left: 0, ...safe };
  const scale = Math.max(box.w / photo.w, box.h / photo.h) * zoom;
  const width = photo.w * scale, height = photo.h * scale;
  const faces = mainFaces(photo.faces).map(f => withHeadroom(f, photo, room).map(v => v * scale));
  if (!faces.length) {
    // No faces: centered, a third from the top (the old default)
    const x = (box.w - width) / 2, y = (box.h - height) * 0.33;
    return { x: Math.round(x), y: Math.round(y), width, height, zoom, cx: box.w / 2, cy: box.h / 2, fit: 0, total: 0 };
  }
  const gx0 = Math.min(...faces.map(f => f[0])), gx1 = Math.max(...faces.map(f => f[2]));
  const gy0 = Math.min(...faces.map(f => f[1])), gy1 = Math.max(...faces.map(f => f[3]));
  // Preferred: faces centered across, and at prefY of the safe height
  const prefX = s.left + (box.w - s.left - s.right) / 2 - (gx0 + gx1) / 2;
  const prefYt = s.top + (box.h - s.top - s.bottom) * prefY - (gy0 + gy1) / 2;
  const X = bestOffset(width, box.w, faces.map(f => [f[0], f[2]]), s.left, s.right, prefX);
  const Y = bestOffset(height, box.h, faces.map(f => [f[1], f[3]]), s.top, s.bottom, prefYt);
  const visible = faces.filter(f =>
    f[0] + X.t >= s.left - 0.5 && f[2] + X.t <= box.w - s.right + 0.5 &&
    f[1] + Y.t >= s.top - 0.5 && f[3] + Y.t <= box.h - s.bottom + 0.5).length;
  return {
    x: Math.round(X.t), y: Math.round(Y.t), width, height, zoom,
    cx: Math.round((gx0 + gx1) / 2 + X.t), cy: Math.round((gy0 + gy1) / 2 + Y.t),
    fit: visible, total: faces.length,
  };
}
