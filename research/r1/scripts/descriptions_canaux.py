#!/usr/bin/env python3
"""R1 — Récupération best-effort de la description d'un canal YouTube.

Entrée : research/r1/raw/channels_todo.json — liste [{handle, name}]
Sortie : research/r1/raw/channel_descriptions.json — {handle: {description,
subscriber_count?, video_count?, joined?, country?, status}}
Méthode : GET https://www.youtube.com/<handle>/about, extraction de
ytInitialData puis de aboutChannelViewModel (description, stats).
"""
import json, re, time, random, urllib.request, urllib.error, os, sys

BASE = os.path.dirname(os.path.abspath(__file__))
TODO = os.path.join(BASE, "research", "r1", "raw", "channels_todo.json")
OUT = os.path.join(BASE, "research", "r1", "raw", "channel_descriptions.json")

UA = ("Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/126.0 Safari/537.36")

todo = json.load(open(TODO))
out = json.load(open(OUT)) if os.path.exists(OUT) else {}

def extract_about(html):
    """Extrait description + stats depuis ytInitialData de la page /about."""
    res = {}
    m = re.search(r"var ytInitialData = (\{.*?\});</script>", html, re.S)
    if not m:
        m = re.search(r'ytInitialData"?\s*[:=]\s*(\{.*?\});\s*</script>', html, re.S)
    if not m:
        return res
    try:
        data = json.loads(m.group(1))
    except json.JSONDecodeError:
        return res
    def walk(o):
        if isinstance(o, dict):
            if "aboutChannelViewModel" in o:
                yield o["aboutChannelViewModel"]
            for v in o.values():
                yield from walk(v)
        elif isinstance(o, list):
            for v in o:
                yield from walk(v)
    for avm in walk(data):
        desc = avm.get("description")
        if desc:
            res["description"] = desc
        for key, label in (("subscriberCountText", "subscriber_count"),
                           ("videoCountText", "video_count"),
                           ("joinedDateText", "joined"),
                           ("country", "country"),
                           ("viewCountText", "view_count"),
                           ("canonicalChannelUrl", "canonical_url")):
            v = avm.get(key)
            if isinstance(v, str) and v:
                res[label] = v
            elif isinstance(v, dict) and v.get("content"):
                res[label] = v["content"]
            elif isinstance(v, dict) and v.get("runs"):
                res[label] = "".join(r.get("text", "") for r in v["runs"])
        if res:
            break
    return res

for i, ch in enumerate(todo):
    handle = ch["handle"]
    if handle in out and out[handle].get("status") == "ok":
        continue
    url = f"https://www.youtube.com/{handle}/about"
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    rec = {"status": None}
    for attempt in range(3):
        try:
            with urllib.request.urlopen(req, timeout=25) as r:
                html = r.read().decode("utf-8", "replace")
                info = extract_about(html)
                rec = {"status": "ok" if info.get("description") else "no_description",
                       **info}
                break
        except urllib.error.HTTPError as e:
            rec = {"status": f"http_{e.code}"}
            if e.code == 429:
                time.sleep(30 * (attempt + 1))
                continue
            break
        except Exception as ex:
            print(f"  erreur {handle}: {ex!r}", flush=True)
            time.sleep(5 * (attempt + 1))
    else:
        rec = {"status": "error"}
    out[handle] = rec
    tmp = OUT + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, indent=1)
    os.replace(tmp, OUT)
    d = (rec.get("description") or "")[:60].replace("\n", " ")
    print(f"[{i+1}/{len(todo)}] {handle}: {rec['status']} — {d}", flush=True)
    time.sleep(1.0 + random.uniform(0.0, 0.8))

print("TERMINÉ descriptions", flush=True)