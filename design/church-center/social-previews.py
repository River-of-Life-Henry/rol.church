#!/usr/bin/env python3
"""
Social header previews: how each cover (graphics.json, kind "cover") looks on every
device it lists in `views`: TV, desktop, tablet and phone crops, at that device's
CSS width (×2 for sharpness), with the platform's own overlays (the Facebook
profile picture) drawn where the platform puts them.

    python3 design/church-center/social-previews.py

Writes design/church-center/out/social/:
    <name>.jpg                  the file to upload (copy of out/<name>.jpg)
    <name>--<view>.png          one preview per device view
    social-headers-preview.png  everything on one sheet

render.cjs already checks every view (words, logo and faces inside it, clear of
overlays, words at least 10 CSS px); this is for people to look at.
"""
import json, os, shutil
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
OUT = os.path.join(HERE, 'out', 'social')
LOGO = os.path.join(ROOT, 'public', 'favicon.png')
NAVY, GOLD, BG, INK = (26, 58, 74), (240, 192, 64), (242, 244, 246), (40, 48, 56)


def font(size, bold=False):
    for f in (['/System/Library/Fonts/Supplemental/Arial Bold.ttf'] if bold else []) + ['/System/Library/Fonts/Supplemental/Arial.ttf', '/Library/Fonts/Arial.ttf']:
        if os.path.exists(f):
            return ImageFont.truetype(f, size)
    return ImageFont.load_default()


def rounded(im, r):
    mask = Image.new('L', im.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, im.size[0] - 1, im.size[1] - 1], r, fill=255)
    out = Image.new('RGBA', im.size, (0, 0, 0, 0))
    out.paste(im, (0, 0), mask)
    return out


def view_image(src, v, scale=2):
    x, y, w, h = v['crop']
    crop = src.crop((x, y, x + w, y + h)).convert('RGBA')
    k = v['css'] * scale / w
    crop = crop.resize((round(w * k), round(h * k)), Image.LANCZOS)
    # Overlays (profile picture): the round logo with a white ring, where the platform draws it.
    # Drawn on a bigger canvas so the part hanging below the cover shows too.
    over = v.get('overlays') or []
    below = max([round((cy + r - (y + h)) * k) + 8 for cx, cy, r, *_ in over] + [0])
    canvas = Image.new('RGBA', (crop.width, crop.height + below), (0, 0, 0, 0))
    canvas.paste(rounded(crop, round(8 * scale)), (0, 0))
    logo = Image.open(LOGO).convert('RGBA')
    for cx, cy, r, *_ in over:
        R = round(r * k)
        ring = round(4 * scale)
        px, py = round((cx - x) * k), round((cy - y) * k)
        d = ImageDraw.Draw(canvas)
        d.ellipse([px - R - ring, py - R - ring, px + R + ring, py + R + ring], fill=(255, 255, 255, 255))
        l = logo.resize((2 * R, 2 * R), Image.LANCZOS)
        m = Image.new('L', l.size, 0)
        ImageDraw.Draw(m).ellipse([0, 0, 2 * R - 1, 2 * R - 1], fill=255)
        canvas.paste(l, (px - R, py - R), m)
    return canvas


def main():
    g = json.load(open(os.path.join(HERE, 'graphics.json')))['graphics']
    covers = [c for c in g if c['kind'] == 'cover' and c.get('views')]
    os.makedirs(OUT, exist_ok=True)
    rows = []
    for c in covers:
        name = c['file'].rsplit('.', 1)[0]
        src_path = os.path.join(HERE, 'out', c['file'])
        shutil.copy(src_path, os.path.join(OUT, c['file']))
        src = Image.open(src_path).convert('RGB')
        tiles = []
        for v in c['views']:
            im = view_image(src, v)
            im.save(os.path.join(OUT, f"{name}--{v['name'].lower()}.png"))
            tiles.append((v, im))
            print(f"✓ {name}--{v['name'].lower()}.png ({v['crop'][2]}×{v['crop'][3]} of {c['size'][0]}×{c['size'][1]}, shown {v['css']} CSS px wide)")
        rows.append((c, tiles))

    # One sheet: a row per platform, its views side by side at a common height
    H = 300
    pad, label = 40, 70
    lines = []
    for c, tiles in rows:
        scaled = []
        for v, im in tiles:
            k = H / im.height if not v.get('overlays') else H / (im.height)
            scaled.append((v, im.resize((max(1, round(im.width * k)), H), Image.LANCZOS)))
        lines.append((c, scaled))
    width = max(sum(im.width for _, im in s) + pad * (len(s) + 1) for _, s in lines)
    sheet = Image.new('RGB', (width, 120 + sum(H + label + pad for _ in lines) + pad), BG)
    d = ImageDraw.Draw(sheet)
    d.text((pad, 34), 'River of Life social headers: every device view', font=font(40, True), fill=NAVY)
    y = 120
    for c, s in lines:
        d.text((pad, y), f"{c['file']}  ({c['size'][0]}×{c['size'][1]})", font=font(28, True), fill=INK)
        x = pad
        for v, im in s:
            d.text((x, y + 36), v['name'] + (' · profile picture shown' if v.get('overlays') else ''), font=font(22), fill=INK)
            sheet.paste(im, (x, y + label), im)
            x += im.width + pad
        y += H + label + pad
    sheet.save(os.path.join(OUT, 'social-headers-preview.png'))
    print(f"✓ social-headers-preview.png → {OUT}")


if __name__ == '__main__':
    main()
