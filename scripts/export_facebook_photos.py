#!/usr/bin/env python3
"""Export EVERY photo on the River of Life Facebook page (not just the ones the
hero sync keeps), newest first, for hand-picking photos.

Used by .github/workflows/fb-photo-export.yml (manual). Writes:
  out/index.json   [{id, created_time, album, name, link, full_url, w, h, file}]
  out/photos/<created>_<id>.jpg   ~1280px copy of each photo for review

Env: FB_PAGE_ACCESS_TOKEN (system user token), FB_PAGE_ID.
Then classify locally (see docs/recipes.md "Find photos by subject").
"""
import json, os, sys, time, urllib.parse, urllib.request

API = "https://graph.facebook.com/v18.0"
PAGE_ID = os.environ.get("FB_PAGE_ID") or "147553505345372"
USER_TOKEN = os.environ["FB_PAGE_ACCESS_TOKEN"]
OUT = sys.argv[1] if len(sys.argv) > 1 else "out"
REVIEW_WIDTH = 1280


def get(url, params=None):
    if params:
        url += ("&" if "?" in url else "?") + urllib.parse.urlencode(params)
    for attempt in range(4):
        try:
            with urllib.request.urlopen(url, timeout=60) as r:
                return json.load(r)
        except Exception as e:  # noqa: BLE001
            print(f"WARN: {e} (attempt {attempt + 1})", flush=True)
            time.sleep(2 ** attempt)
    raise SystemExit(f"ERROR: giving up on {url.split('access_token')[0]}")


def page_token():
    data = get(f"{API}/me/accounts", {"access_token": USER_TOKEN})
    for p in data.get("data", []):
        if p["id"] == PAGE_ID:
            return p["access_token"]
    raise SystemExit("ERROR: page not in /me/accounts")


def main():
    token = page_token()
    os.makedirs(f"{OUT}/photos", exist_ok=True)
    photos, url = [], f"{API}/{PAGE_ID}/photos"
    params = {"type": "uploaded", "limit": 100, "access_token": token,
              "fields": "id,created_time,name,link,album{name},images"}
    while url:
        data = get(url, params)
        params = None  # the paging "next" URL already carries them
        if "error" in data:
            raise SystemExit(f"ERROR: {data['error'].get('message')}")
        photos += data.get("data", [])
        print(f"INFO: {len(photos)} photos listed", flush=True)
        url = data.get("paging", {}).get("next")

    photos.sort(key=lambda p: p["created_time"], reverse=True)
    index = []
    for i, p in enumerate(photos):
        imgs = sorted(p.get("images", []), key=lambda x: x["width"])
        if not imgs:
            continue
        full = imgs[-1]
        review = next((x for x in imgs if x["width"] >= REVIEW_WIDTH), full)
        fname = f"{p['created_time'][:10].replace('-', '')}_{p['id']}.jpg"
        path = f"{OUT}/photos/{fname}"
        if not os.path.exists(path):
            try:
                urllib.request.urlretrieve(review["source"], path)
            except Exception as e:  # noqa: BLE001
                print(f"WARN: download {p['id']}: {e}")
                continue
        index.append({"id": p["id"], "created_time": p["created_time"],
                      "album": (p.get("album") or {}).get("name"),
                      "name": p.get("name"), "link": p.get("link"),
                      "full_url": full["source"], "w": full["width"],
                      "h": full["height"], "file": fname})
        if i % 100 == 0:
            print(f"INFO: downloaded {i}/{len(photos)}", flush=True)

    with open(f"{OUT}/index.json", "w") as f:
        json.dump(index, f, indent=1)
    print(f"INFO: exported {len(index)} photos")


if __name__ == "__main__":
    main()
