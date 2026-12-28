#!/usr/bin/env python3
"""R1 — Résolution des chaînes YouTube via oEmbed public (issue #24).

Pour chaque id vidéo unique du référentiel : appelle l'oEmbed YouTube,
note le code HTTP (200 ok / 401 privée / 404 supprimée), extraction
title / author_name / author_url. Appels polis (pause + backoff 429).
Sortie : research/r1/raw/oembed_results.json (écrit après chaque vidéo).
"""
import json, re, time, random, urllib.request, urllib.error, sys, os

BASE = os.path.dirname(os.path.abspath(__file__))
REF = os.path.join(BASE, "data", "referentiel.json")
OUT = os.path.join(BASE, "research", "r1", "raw", "oembed_results.json")
os.makedirs(os.path.dirname(OUT), exist_ok=True)

pat = re.compile(r"(?:watch\?v=|youtu\.be/)([A-Za-z0-9_-]{11})")
ids = []
seen = set()
for m in json.load(open(REF))["mouvements"]:
    for v in m.get("videos", []):
        mt = pat.search(v.get("url", ""))
        if mt and mt.group(1) not in seen:
            seen.add(mt.group(1))
            ids.append(mt.group(1))
print(f"{len(ids)} ids uniques", flush=True)

# Reprend si déjà fait (robustesse)
results = {}
if os.path.exists(OUT):
    results = json.load(open(OUT))

UA = ("Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/126.0 Safari/537.36")

def save():
    tmp = OUT + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(results, f, ensure_ascii=False, indent=1)
    os.replace(tmp, OUT)

for i, vid in enumerate(ids):
    if vid in results and results[vid].get("status") in (200, 401, 404):
        continue
    url = (f"https://www.youtube.com/oembed"
           f"?url=https://www.youtube.com/watch?v={vid}&format=json")
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    rec = {"status": None}
    for attempt in range(5):
        try:
            with urllib.request.urlopen(req, timeout=20) as r:
                data = json.load(r)
                rec = {"status": 200,
                       "title": data.get("title"),
                       "author_name": data.get("author_name"),
                       "author_url": data.get("author_url")}
                break
        except urllib.error.HTTPError as e:
            if e.code == 429:
                wait = 30 * (attempt + 1) + random.uniform(0, 5)
                print(f"  429 sur {vid}, attente {wait:.0f}s", flush=True)
                time.sleep(wait)
                continue
            rec = {"status": e.code}
            break
        except Exception as ex:  # réseau : retry
            print(f"  erreur réseau sur {vid}: {ex!r}", flush=True)
            time.sleep(5 * (attempt + 1))
    else:
        rec = {"status": "error", "error": "trop de tentatives"}
    results[vid] = rec
    save()
    s = rec["status"]
    if s == 200:
        print(f"[{i+1}/{len(ids)}] {vid} -> {rec['author_name']}", flush=True)
    else:
        print(f"[{i+1}/{len(ids)}] {vid} -> HTTP {s}", flush=True)
    time.sleep(0.7 + random.uniform(0.0, 0.5))

ok = sum(1 for r in results.values() if r.get("status") == 200)
bad = {k: v for k, v in results.items() if v.get("status") != 200}
print(f"TERMINÉ: {ok} résolues, {len(bad)} irrécupérables", flush=True)
for k, v in bad.items():
    print(f"  {k}: {v.get('status')}", flush=True)