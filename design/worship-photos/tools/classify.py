# Label every exported Facebook photo with AWS Rekognition DetectLabels (cached).
# usage: python3 classify.py <export_dir>   (export_dir holds index.json + photos/ from the fb-photo-export workflow)
# writes <export_dir>/labels.json. Needs boto3 and the `rol` AWS profile. ~$1 per 1,000 photos.
import json, os, sys, boto3
from concurrent.futures import ThreadPoolExecutor
d = sys.argv[1]
idx = json.load(open(f"{d}/index.json"))
cache_path = f"{d}/labels.json"
cache = json.load(open(cache_path)) if os.path.exists(cache_path) else {}
rk = boto3.Session(profile_name="rol", region_name="us-east-1").client("rekognition")

def run(p):
    if p["id"] in cache: return
    try:
        b = open(f"{d}/photos/{p['file']}", "rb").read()
        r = rk.detect_labels(Image={"Bytes": b}, MaxLabels=60, MinConfidence=55)
        cache[p["id"]] = {
            "labels": {l["Name"]: round(l["Confidence"]) for l in r["Labels"]},
            "people": max([len(l.get("Instances", [])) for l in r["Labels"] if l["Name"] == "Person"] or [0]),
        }
    except Exception as e:
        print("WARN", p["file"], e)

with ThreadPoolExecutor(8) as ex: list(ex.map(run, idx))
json.dump(cache, open(cache_path, "w"))
print("labeled", len(cache), "of", len(idx))
