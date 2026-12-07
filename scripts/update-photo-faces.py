#!/usr/bin/env python3
"""
Update src/data/photo_faces.json: face boxes for every photo under public/
(macOS only: Apple Vision via design/church-center/faces.swift, no installs).

    python3 scripts/update-photo-faces.py          # photos not in the file yet
    python3 scripts/update-photo-faces.py --all    # every photo again (after re-crops)

The website keeps these faces in frame (utils/faceData.ts → FaceFrame.astro),
share cards and social graphics frame on them, and the build's face audit
(tools/visual-diff/face-audit.js) checks them. One photo per line, keyed by
its served path ('/hero/fb_….jpg').
"""
import glob, json, os, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, 'src/data/photo_faces.json')
SKIP = ('/preview/', '/og/')

def key(path):
    return '/' + os.path.relpath(path, os.path.join(ROOT, 'public'))

def main():
    data = json.load(open(DATA)) if os.path.exists(DATA) else {}
    photos = sorted(p for p in glob.glob(os.path.join(ROOT, 'public/**/*.jpg'), recursive=True) if not key(p).startswith(SKIP))
    todo = photos if '--all' in sys.argv else [p for p in photos if key(p) not in data]
    # Gone from public/: drop
    live = {key(p) for p in photos}
    data = {k: v for k, v in data.items() if k in live}
    for i in range(0, len(todo), 100):
        out = subprocess.run(['swift', os.path.join(ROOT, 'design/church-center/faces.swift'), *todo[i:i + 100]],
                             capture_output=True, text=True, check=True).stdout
        for p, v in json.loads(out).items():
            data[key(p)] = {'w': v['w'], 'h': v['h'], 'faces': v['faces']}
    lines = [f'  {json.dumps(k)}: {json.dumps(v, separators=(",", ":"))}' for k, v in sorted(data.items())]
    open(DATA, 'w').write('{\n' + ',\n'.join(lines) + '\n}\n')
    print(f'{len(todo)} photos scanned, {len(data)} in {os.path.relpath(DATA, ROOT)}')

if __name__ == '__main__':
    main()
