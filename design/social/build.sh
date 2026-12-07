#!/bin/sh
# Copy the social/Church Center showcase into the website at /preview/social/
# (noindex, robots-disallowed via INTERNAL_PATHS, not in the sitemap), with
# web-size copies of the graphics and a few current share cards.
#   sh design/social/build.sh        (after render.cjs and npm run build)
set -e
cd "$(dirname "$0")/../.."
OUT=public/preview/social
rm -rf "$OUT" && mkdir -p "$OUT/img"
cp design/social/index.html "$OUT/index.html"
cp public/favicon.png public/building.jpg brand/church-center/logo-*.png "$OUT/img/"
# The live Church Center demo, with its image paths pointed at img/
sed -e 's#"out/#"img/#g' -e 's#"\.\./\.\./brand/church-center/#"img/#g' -e 's#"\.\./\.\./public/#"img/#g' design/church-center/mockup.html > "$OUT/church-center.html"
python3 - "$OUT/img" <<'PY'
import sys, glob, os
from PIL import Image
out = sys.argv[1]
for f in glob.glob('design/church-center/out/*.jpg'):
    im = Image.open(f).convert('RGB'); n = os.path.basename(f)
    im.thumbnail((780, 99999) if n.startswith('mockup-phone') else (1280, 99999) if n.startswith('mockup-desktop') else (1600, 1600))
    im.save(os.path.join(out, n), quality=82, optimize=True)
cards = {'home': 'card-home', 'events-christmas-program': 'card-christmas', 'next-steps-visit': 'card-visit',
         'live': 'card-live', 'groups-kids': 'card-kids', 'about-pastor': 'card-pastor'}
for key, name in cards.items():
    hits = sorted(glob.glob(f'dist/og/{key}-????????.jpg'))
    if hits: Image.open(hits[0]).save(os.path.join(out, name + '.jpg'), quality=85)
PY
echo "✓ showcase → $OUT"
