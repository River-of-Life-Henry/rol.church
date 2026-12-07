# Keeping faces in frame (research, Dec 2026)

Problem: photos are shown in "cover" boxes whose shape changes with the screen
(16:9 files in 3:2 cards, 2:1 heroes, tall phone heroes, circles), with parts
of the box hidden (slanted corners, captions, the fixed header). A fixed
`object-position: center 30%` cut heads off (Plan Your Visit: "Bring the whole
family", "Kids are welcome here").

## How others do it

- **Image CDNs crop on faces server-side**: Cloudinary `c_fill,g_faces` /
  `g_auto` (https://cloudinary.com/documentation/face_detection_based_transformations),
  imgix `fit=crop&crop=faces` and focal points `fp-x`/`fp-y`
  (https://docs.imgix.com/apis/rendering/size/crop). One crop per requested
  size: needs a paid image service and a different URL per breakpoint.
- **Focal point + CSS**: CMSs (WordPress focal point plugins, Sanity hotspot,
  Contentful focus) store a point and render `object-position: X% Y%`
  (https://developer.mozilla.org/docs/Web/CSS/object-position;
  Next.js documents `objectPosition` with `fill` images,
  https://nextjs.org/docs/app/api-reference/components/image). A percentage
  keeps that point in the same place of any box, but it is still one point:
  a wide group can lose the people at the edges, and nothing knows about
  slants or captions.
- **Face boxes + geometry**: with every face's box and the rendered box size,
  the best offset can be computed exactly (the visible window is a slice of
  the scaled image; choose the slice that holds the most whole faces). That is
  what Cloudinary's `g_faces` does on the server; we do it in the browser,
  where the real box size (and the clipped parts) are known at every width.

## What we built

- **Face data** for every site photo: Apple Vision (`design/church-center/faces.swift`,
  free, local, no installs), saved by `scripts/update-photo-faces.py` to
  `src/data/photo_faces.json`.
- **Framing** (`utils/faceFraming.mjs` `coverFrame`): main faces only (≥ 40%
  of the biggest face: background people are ignored), grown for hair/chin,
  kept inside the box minus its safe insets; the most faces whole, then the
  top-most head (a cut head looks worse than a cut chin), then the natural
  spot (faces centered, a bit above the middle).
- **In the page** (`components/ui/FaceFrame.astro`): sets object-position /
  background-position in px from that, on load and whenever the box changes
  size (ResizeObserver), so it is right at every width, not only at the 5
  breakpoints. Safe insets are CSS custom properties registered with
  `@property` (https://developer.mozilla.org/docs/Web/CSS/@property) so
  `var(--box-slant)`, rem and clamp() arrive as px. No-JS fallback: the faces'
  center as a percentage (the focal-point method).
- **At the source**: CSS can't show what the file doesn't have. The sync's
  16:9 crop put the *average* face center a third from the top, which cut the
  tallest heads off in standing groups. It now keeps every main face whole
  (same rule), and re-crop mode re-downloads the files that cut someone off.
- **Checks**: `scripts/check-faces.mjs` (build: every photo has face data and
  is wired) and `tools/visual-diff/face-audit.js` (browser: every face visible
  at all 13 test sizes, using elementsFromPoint so slants, rounded corners,
  captions and the header count).

## Considered, not used

- Pure CSS with container query units (cqw/cqh) and clamp(): possible for one
  face, but max-of-many and safe insets made it unreadable, and it needs
  `container-type: size` on a wrapper with a definite size, which several
  layouts don't have.
- Per-breakpoint positions computed at build time: boxes are fluid between
  breakpoints (a 600px and a 760px phone differ), so a build-time position is
  only right at the widths it was computed for.
- Changing `object-fit` to `contain` when faces don't fit: letterboxing looks
  broken in this design.
