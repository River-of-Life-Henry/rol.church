#!/usr/bin/env python3
"""Stamp each Church Center graphic with its file name and pixel size (review copies).

For reviewing how the Church Center pages are built: every graphic gets a small
dark label in its top-right corner, e.g. "1920 × 1080 px · 16:9" over "home-header.jpg".
Reads design/church-center/out/<name>.jpg (only the ones the pages use, from
pco/pages.js IMAGES) and writes the labeled copies to the folder given (default
/tmp/rol-cc-labeled). The originals are untouched. Upload the copies with
ROLCC.uploadFiles() and save drafts with ROLCC.useImages(...) — see API.md
"Size-labeled review drafts". Never publish a labeled draft.

  python3 design/church-center/label-sizes.py [out_dir]
"""
import os, re, sys
from math import gcd
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
dest = sys.argv[1] if len(sys.argv) > 1 else '/tmp/rol-cc-labeled'
os.makedirs(dest, exist_ok=True)
names = re.findall(r"'([\w-]+\.jpg)':\s*\d+", open(os.path.join(HERE, 'pco/pages.js')).read())
font_path = '/System/Library/Fonts/SFNS.ttf'

for name in dict.fromkeys(names):
    im = Image.open(os.path.join(HERE, 'out', name)).convert('RGB')
    w, h = im.size
    g = gcd(w, h)
    label = f'{w} × {h} px · {w // g}:{h // g}\n{name}'
    size = 46 if w == h else 38          # tiles show ~1/3 as wide, so bigger text
    font = ImageFont.truetype(font_path, size)
    d = ImageDraw.Draw(im, 'RGBA')
    l, t, r, b = d.multiline_textbbox((0, 0), label, font=font, spacing=size // 4, align='right')
    pad, m = size // 2, size // 2
    box = (w - m - (r - l) - 2 * pad, m, w - m, m + (b - t) + 2 * pad)
    d.rounded_rectangle(box, radius=size // 2, fill=(0, 0, 0, 190))
    d.multiline_text((box[0] + pad - l, box[1] + pad - t), label, font=font, fill=(255, 255, 255, 255), spacing=size // 4, align='right')
    im.save(os.path.join(dest, name), quality=88)
    print(label.replace('\n', '  '))
