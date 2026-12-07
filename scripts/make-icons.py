"""
Make the site's icon set from the round River of Life mark inside public/logo.png
(the sharpest copy we have: ~247px; public/favicon.png is only 180px).

    python3 scripts/make-icons.py

Writes public/: favicon.ico (16/32/48), apple-touch-icon.png (180, opaque),
icon-192.png, icon-512.png, icon-mask.png (512, maskable: mark inside the
central safe zone on navy) and site.webmanifest. Base.astro links them.
Replace with exports from a high-resolution logo when one is available.
"""
import json
from PIL import Image

logo = Image.open('public/logo.png').convert('RGBA')
alpha = logo.split()[3]
cols = [sum(1 for y in range(logo.height) if alpha.getpixel((x, y)) > 20) for x in range(logo.width)]
end = next(x for x in range(100, logo.width) if cols[x] == 0)          # first empty column after the circle
mark = logo.crop((0, 0, end, logo.height))
mark = mark.crop(mark.getbbox())
side = max(mark.size)
square = Image.new('RGBA', (side, side), (0, 0, 0, 0))
square.paste(mark, ((side - mark.width) // 2, (side - mark.height) // 2))

def icon(size, bg=None, inner=1.0):
    canvas = Image.new('RGBA', (size, size), bg or (0, 0, 0, 0))
    s = int(size * inner)
    canvas.alpha_composite(square.resize((s, s), Image.LANCZOS), ((size - s) // 2, (size - s) // 2))
    return canvas

icon(192).save('public/icon-192.png')
icon(512).save('public/icon-512.png')
icon(512, (26, 58, 74, 255), 0.78).save('public/icon-mask.png')
icon(180, (255, 255, 255, 255), 0.9).convert('RGB').save('public/apple-touch-icon.png')
icon(48).save('public/favicon.ico', sizes=[(16, 16), (32, 32), (48, 48)])
json.dump({
    "name": "River of Life",
    "short_name": "River of Life",
    "description": "Pentecostal church in Henry, IL. Sundays 10 & 11 AM, Wednesdays 7 PM.",
    "start_url": "/",
    "display": "browser",
    "background_color": "#ffffff",
    "theme_color": "#1a3a4a",
    "icons": [
        {"src": "/icon-192.png", "sizes": "192x192", "type": "image/png"},
        {"src": "/icon-512.png", "sizes": "512x512", "type": "image/png"},
        {"src": "/icon-mask.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable"},
    ],
}, open('public/site.webmanifest', 'w'), indent=2)
print(f'mark {mark.size} → icons written')
