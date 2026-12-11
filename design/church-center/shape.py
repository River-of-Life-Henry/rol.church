#!/usr/bin/env python3
"""Shape the Church Center graphics like the website's boxes (.slant-box).

The pastor didn't like square "blocks" on Church Center. Church Center can't
take CSS, but it keeps transparency in uploaded PNG/WebP images (tested
2026-12-09 in Image blocks and Collection tiles, light and dark mode), so the
shape goes into the image itself: the same shape as the site's .slant-box
(src/styles/slant.css): top and bottom edges rising left to right, rounded on
the two corners the slant leaves square (border-radius + clip-path).

Reads design/church-center/out/<name>.jpg and writes
design/church-center/out/shaped/<name>.webp (transparent outside the shape).
Social covers (kind "cover": Facebook, YouTube) stay rectangular.

  python3 design/church-center/shape.py                  # every Church Center graphic
  python3 design/church-center/shape.py home-header.jpg  # some
  python3 design/church-center/shape.py --labeled DIR    # also shape size-labeled copies in DIR
  python3 design/church-center/shape.py --style photo    # out/style-photo/*.png → out/shaped/style-photo/
                                                         # (render.cjs STYLE=photo|clear, the option mockups)

Sizes: the site's box slant is 16px and radius 14px on cards ~500-1000px wide.
Church Center shows a 1920px graphic ~960px wide on desktop and ~390px on a
phone, so both are set as a share of the width (SLANT, RADIUS below) to read
like the site at either size.
"""
import json, os, sys
from PIL import Image, ImageChops, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'out')
SHAPED = os.path.join(OUT, 'shaped')

# Shape sizes live in graphics.json "shape" (render.cjs keeps the words clear of the same edges):
#   slant  rise of the top/bottom edges, share of the width (0.045: 1920 → 86px; was 0.03 until
#          2026-12-09, David: "increase the slant some")
#   radius corner radius, share of the width (0.024: 1920 → 46px)
_SHAPE = json.load(open(os.path.join(HERE, 'graphics.json')))['shape']
SLANT, RADIUS = _SHAPE['slant'], _SHAPE['radius']
SUPERSAMPLE = 4  # smooth edges
ROUND_TIPS = True  # round all four corners (False: only the two the slant leaves square, as before 2026-12-09)


def mask(w, h):
    """The slant shape with ALL FOUR corners rounded (David, 2026-12-09: round the two sharp slant
    tips too, top-left and bottom-right). Made as the Minkowski sum of the slant quad shrunk by
    RADIUS and a disc of RADIUS: the shrunk quad, its edges drawn 2*RADIUS wide, and a disc on
    each of its corners. Before that change: ROUND_TIPS = False (rounded rect x slant polygon)."""
    s = SUPERSAMPLE
    W, H, S, R = w * s, h * s, round(SLANT * w) * s, round(RADIUS * w) * s
    if not ROUND_TIPS:
        rounded = Image.new('L', (W, H), 0)
        ImageDraw.Draw(rounded).rounded_rectangle((0, 0, W - 1, H - 1), radius=R, fill=255)
        slant = Image.new('L', (W, H), 0)
        ImageDraw.Draw(slant).polygon([(0, S), (W, 0), (W, H - S), (0, H)], fill=255)
        return ImageChops.multiply(rounded, slant).resize((w, h), Image.LANCZOS)
    quad = [(0, S), (W, 0), (W, H - S), (0, H)]  # clockwise on screen (y down)
    inner = inset(quad, R)
    m = Image.new('L', (W, H), 0)
    d = ImageDraw.Draw(m)
    d.polygon(inner, fill=255)
    for i in range(4):
        d.line([inner[i], inner[(i + 1) % 4]], fill=255, width=2 * R)
        x, y = inner[i]
        d.ellipse((x - R, y - R, x + R, y + R), fill=255)
    return m.resize((w, h), Image.LANCZOS)


def inset(poly, r):
    """Move each edge of a convex polygon (clockwise on screen) inward by r; return the new corners."""
    lines = []
    for i in range(len(poly)):
        (x1, y1), (x2, y2) = poly[i], poly[(i + 1) % len(poly)]
        dx, dy = x2 - x1, y2 - y1
        n = (dx * dx + dy * dy) ** 0.5
        nx, ny = -dy / n, dx / n  # inward normal for a clockwise polygon in y-down coordinates
        lines.append(((x1 + nx * r, y1 + ny * r), (dx, dy)))
    out = []
    for i in range(len(lines)):
        (p1, d1), (p2, d2) = lines[i - 1], lines[i]
        den = d1[0] * d2[1] - d1[1] * d2[0]
        t = ((p2[0] - p1[0]) * d2[1] - (p2[1] - p1[1]) * d2[0]) / den
        out.append((p1[0] + t * d1[0], p1[1] + t * d1[1]))
    return out


def shape(src, dest):
    im = Image.open(src).convert('RGBA')  # keeps any transparency already there (STYLE=clear)
    im.putalpha(ImageChops.multiply(im.getchannel('A'), mask(*im.size)))
    os.makedirs(os.path.dirname(dest), exist_ok=True)
    im.save(dest, quality=88, method=6)


def main(args):
    labeled = style = None
    if args[:1] == ['--labeled']:
        labeled, args = args[1], args[2:]
    if args[:1] == ['--style']:
        style, args = args[1], args[2:]
    src_dir = os.path.join(OUT, f'style-{style}') if style else OUT
    dest_dir = os.path.join(SHAPED, f'style-{style}') if style else SHAPED
    graphics = json.load(open(os.path.join(HERE, 'graphics.json')))['graphics']
    kind = {g['file']: g['kind'] for g in graphics}
    os.makedirs(dest_dir, exist_ok=True)
    names = [g['file'] for g in graphics if g['kind'] not in ('cover', 'group') and (not args or g['file'] in args)]
    for name in names:
        webp = name.rsplit('.', 1)[0] + '.webp'
        src = os.path.join(src_dir, name if not style else name.rsplit('.', 1)[0] + '.png')
        if style and not os.path.exists(src):
            continue  # styles are rendered for a few graphics only
        if style == 'photo' and kind[name] != 'choice':
            # option 2: the photo is a plain rectangle with faded edges (made in render.cjs) and
            # only the navy card is slanted, so no outer slant here; just WebP with the alpha
            Image.open(src).convert('RGBA').save(os.path.join(dest_dir, webp), quality=88, method=6)
        else:
            shape(src, os.path.join(dest_dir, webp))
        if labeled and os.path.exists(os.path.join(labeled, name)):
            shape(os.path.join(labeled, name), os.path.join(SHAPED, 'labeled', webp))
    print(f'✓ shaped → {os.path.relpath(dest_dir)}')


if __name__ == '__main__':
    main(sys.argv[1:])
