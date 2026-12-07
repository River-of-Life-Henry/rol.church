#!/usr/bin/env python3
"""Build the branded "Find us" map photo for the Church Center find-us.jpg banner.

OpenStreetMap tiles (zoom 16) around the church, colors muted toward the brand
teal (#1A7BA8), a gold map pin holding the round logo (brand/church-center/
logo-dark.png) on the church, and the required "© OpenStreetMap contributors"
credit in the bottom-right corner. Output is a 1840×1440 photo that render.cjs
uses as the `photo` of the find-us banner (graphics.json).

  python3 design/church-center/make-map.py [YYYYMMDD]
  → design/church-center/photos/map_<YYYYMMDD>_henry.jpg (default: today)

Then: point graphics.json find-us.photo at it, add it to faces.json as
{"faces": [], "w": 1840, "h": 1440} (a map has no faces; without w/h the
renderer squashes it), render, upload (API.md → "Rebuild from scratch").

Run from the repo root. Rebuild only if the church moves: OSM's tile policy
allows light one-off use like this (~70 tiles, cached in /tmp), not bulk downloads.
"""
import math, os, sys, time, urllib.request, datetime
from PIL import Image, ImageDraw, ImageEnhance, ImageFont

LAT, LON = 41.1059831, -89.3740874     # 425 University Ave, Henry (Planning Center's Location block)
Z, T = 16, 256                          # zoom, tile size
W, H = 1840, 1440                       # output size
PX, PY = 1120, 800                      # where the pin's tip lands (right of center: the banner's navy panel covers the left)
TEAL, GOLD = (26, 123, 168), (245, 197, 66)
CACHE = '/tmp/rol-osm-tiles'

date = sys.argv[1] if len(sys.argv) > 1 else datetime.date.today().strftime('%Y%m%d')
out = f'design/church-center/photos/map_{date}_henry.jpg'
os.makedirs(CACHE, exist_ok=True)

n = 2 ** Z
px = (LON + 180) / 360 * n * T
py = (1 - math.log(math.tan(math.radians(LAT)) + 1 / math.cos(math.radians(LAT))) / math.pi) / 2 * n * T
x0, y0 = px - PX, py - PY
tx0, ty0 = int(x0 // T), int(y0 // T)
tx1, ty1 = int((x0 + W) // T), int((y0 + H) // T)
big = Image.new('RGB', ((tx1 - tx0 + 1) * T, (ty1 - ty0 + 1) * T))
for tx in range(tx0, tx1 + 1):
    for ty in range(ty0, ty1 + 1):
        f = f'{CACHE}/{Z}_{tx}_{ty}.png'
        if not os.path.exists(f):
            req = urllib.request.Request(f'https://tile.openstreetmap.org/{Z}/{tx}/{ty}.png',
                                         headers={'User-Agent': 'church-graphics/1.0 (one-off static map)'})
            open(f, 'wb').write(urllib.request.urlopen(req).read())
            time.sleep(0.1)
        big.paste(Image.open(f).convert('RGB'), ((tx - tx0) * T, (ty - ty0) * T))

ox, oy = int(x0 - tx0 * T), int(y0 - ty0 * T)
m = big.crop((ox, oy, ox + W, oy + H))
m = ImageEnhance.Color(m).enhance(0.6)                          # mute OSM colors
m = Image.blend(m, Image.new('RGB', m.size, TEAL), 0.08).convert('RGBA')  # tint toward brand teal

# Gold pin with the logo, drawn 4× and downsampled for smooth edges
S, SS = 2, 4
r = 70 * S
h = int(r * 2.75)
pin = Image.new('RGBA', ((2 * r + 40) * SS, (h + 40) * SS), (0, 0, 0, 0))
dr = ImageDraw.Draw(pin)
cx = cy = (r + 20) * SS
R = r * SS
dr.polygon([(cx - R * 0.72, cy + R * 0.69), (cx + R * 0.72, cy + R * 0.69), (cx, cy + h * SS - R)], fill=GOLD + (255,))
dr.ellipse((cx - R, cy - R, cx + R, cy + R), fill=GOLD + (255,))
logo = Image.open('brand/church-center/logo-dark.png').convert('RGBA').resize((int(R * 1.62),) * 2, Image.LANCZOS)
pin.alpha_composite(logo, (cx - logo.width // 2, cy - logo.height // 2))
pin = pin.resize((pin.width // SS, pin.height // SS), Image.LANCZOS)

shadow = Image.new('RGBA', m.size, (0, 0, 0, 0))
ImageDraw.Draw(shadow).ellipse((PX - 40, PY - 12, PX + 40, PY + 12), fill=(0, 0, 0, 80))
m.alpha_composite(shadow)
m.alpha_composite(pin, (PX - pin.width // 2, PY - (h + 20)))

# Required attribution
font = ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial.ttf', 24)
credit = '© OpenStreetMap contributors'
d = ImageDraw.Draw(m)
tw = d.textlength(credit, font=font)
d.rectangle((W - tw - 26, H - 42, W, H), fill=(255, 255, 255, 210))
d.text((W - tw - 13, H - 36), credit, fill=(60, 60, 60, 255), font=font)

m.convert('RGB').save(out, quality=92)
print(out)
