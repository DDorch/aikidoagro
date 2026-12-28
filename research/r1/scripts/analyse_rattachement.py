#!/usr/bin/env python3
"""R1 — Analyse : regroupe les vidéos par canal et les rattache aux 9 sources.

Entrées : research/r1/raw/oembed_results.json + data/referentiel.json
Sorties : research/r1/raw/channels.json (canaux + vidéos),
          research/r1/raw/channels_todo.json (canaux nouveaux pour /about),
          research/r1/videos_channels.csv + .json (table vidéo → canal).
"""
import json, re, os, unicodedata, csv

pat = re.compile(r"(?:watch\?v=|youtu\.be/)([A-Za-z0-9_-]{11})")

BASE = os.path.dirname(os.path.abspath(__file__))
REF = os.path.join(BASE, "data", "referentiel.json")
RAW = os.path.join(BASE, "research", "r1", "raw")

def norm(s):
    if not s:
        return ""
    s = unicodedata.normalize("NFKD", s)
    s = "".join(c for c in s if not unicodedata.combining(c))
    s = s.lower()
    s = re.sub(r"[^a-z0-9]+", " ", s)
    return re.sub(r"\s+", " ", s).strip()

# aliases manuels pour comparaisons nom/url (à compléter après vue des canaux)
ALIASES = {
    "londres": "london",
    "aiko": "aikido",
}

def norm_alias(s):
    toks = [ALIASES.get(t, t) for t in norm(s).split()]
    return " ".join(toks)

sources = json.load(open(REF))["sources"]
src_info = []
for s in sources:
    urls = [s.get("url", "")]
    handles = set()
    for u in urls:
        m = re.search(r"@([A-Za-z0-9_.-]+)", u or "")
        if m:
            handles.add(m.group(1).lower())
    src_info.append({
        "id": s["id"], "nom": s["nom"], "url": s.get("url", ""),
        "handles": handles,
        "name_norm": norm_alias(s["nom"]),
        "url_tokens": norm_alias(re.sub(r"https?://", "", s.get("url", ""))),
    })

def handle_of(author_url):
    m = re.search(r"@([A-Za-z0-9_.-]+)", author_url or "")
    return m.group(1).lower() if m else None

# Overrides explicites vérifiés à la main (nom/url du canal ↔ source) :
# @thelondonaikidoclub est la chaîne YouTube du London Aikido Club
# (source aikido-club-de-londres, http://www.thelondonaikidoclub.co.uk/).
HANDLE_OVERRIDES = {
    "thelondonaikidoclub": ("aikido-club-de-londres",
                            "chaîne YouTube du London Aikido Club "
                            "(source aikido-club-de-londres, "
                            "thelondonaikidoclub.co.uk)", "url"),
    # La description du canal (page À propos) cite explicitement « le club
    # La Vaudoise Aikido Budo à Héricourt, BEeançon et Offemont » : c'est la
    # chaîne du club de la source existante la-vaudoise-aikido-budo (sans
    # url dans le référentiel). Rattachement par preuve, à confirmer (D1).
    "abh70dotcom": ("la-vaudoise-aikido-budo",
                    "description du canal = club « La Vaudoise Aikido Budo » "
                    "(Héricourt/Offemont) ; rattachement par preuve, à confirmer",
                    "preuve-description"),
}

def match_source(ch_name, ch_url, ch_handle):
    """Retourne (source_id, raison, type) ou (None, None, None)."""
    if ch_handle and ch_handle in HANDLE_OVERRIDES:
        return HANDLE_OVERRIDES[ch_handle]
    if ch_handle and ch_handle in HANDLE_OVERRIDES:
        return HANDLE_OVERRIDES[ch_handle]
    hn = norm_alias(ch_name or "")
    hu = norm_alias(ch_url or "")
    hh = (ch_handle or "").lower()
    for s in src_info:
        # 1. handle exact issu d'une url source
        if hh and hh in s["handles"]:
            return s["id"], f"handle @{hh} = url source {s['url']}", "handle"
        # 2. url source contient le handle ou inversement
        if s["url"] and (s["url"].rstrip("/").lower() in hu or hu.rstrip("/") in s["url"].lower()):
            return s["id"], "url identique/quote", "url"
        # 3. nom : contenu bidirectionnel (mots entiers)
        if hn and s["name_norm"]:
            a, b = set(hn.split()), set(s["name_norm"].split())
            if s["name_norm"] in hn or hn in s["name_norm"]:
                return s["id"], f"nom « {ch_name} » ≈ source « {s['nom']} »", "nom"
        # 4. domaine source (ex. thelondonaikidoclub) présent dans le nom/url canal
        dom = re.sub(r"\.(com|fr|uk|co|net|org|jimdo).*", "", s["url_tokens"])
        if dom and len(dom) > 8 and dom.replace(" ", "") in hu.replace(" ", ""):
            return s["id"], f"domaine source « {dom} » dans l'url du canal", "url"
    return None, None, None

res = json.load(open(os.path.join(RAW, "oembed_results.json")))

# vidéo → mouvements du référentiel qui l'utilisent
vid_mouv = {}
for m in json.load(open(REF))["mouvements"]:
    for v in m.get("videos", []):
        mt = pat.search(v.get("url", ""))
        if mt:
            vid_mouv.setdefault(mt.group(1), []).append(m["id"])

# table vidéo → canal
videos = []
by_channel = {}
for vid, r in sorted(res.items()):
    row = {"video_id": vid, "status": r.get("status"),
           "mouvements": ",".join(str(x) for x in vid_mouv.get(vid, []))}
    if r.get("status") == 200:
        row["title"] = r.get("title")
        row["author_name"] = r.get("author_name")
        row["author_url"] = r.get("author_url")
        ch_key = (r.get("author_url") or "").lower()
        by_channel.setdefault(ch_key, {
            "author_name": r.get("author_name"),
            "author_url": r.get("author_url"),
            "handle": handle_of(r.get("author_url")),
            "videos": [],
        })[  "videos"].append(vid)
    else:
        row["title"] = row["author_name"] = row["author_url"] = None
    videos.append(row)

# rattachement
for ch in by_channel.values():
    sid, raison, mtype = match_source(ch["author_name"], ch["author_url"],
                                      ch["handle"])
    ch["matched_source"] = sid
    ch["match_raison"] = raison
    ch["match_type"] = mtype
    ch["n_videos"] = len(ch["videos"])

os.makedirs(RAW, exist_ok=True)
with open(os.path.join(RAW, "channels.json"), "w", encoding="utf-8") as f:
    json.dump(sorted(by_channel.values(), key=lambda c: -c["n_videos"]),
              f, ensure_ascii=False, indent=1)
with open(os.path.join(RAW, "videos_channels.json"), "w", encoding="utf-8") as f:
    json.dump(videos, f, ensure_ascii=False, indent=1)
with open(os.path.join(RAW, "videos_channels.csv"), "w", encoding="utf-8", newline="") as f:
    w = csv.DictWriter(f, fieldnames=["video_id", "status", "title",
                                      "author_name", "author_url",
                                      "mouvements"])
    w.writeheader()
    w.writerows(videos)

todo = [{"handle": c["handle"], "name": c["author_name"],
         "url": c["author_url"], "n_videos": c["n_videos"]}
        for c in by_channel.values() if not c["matched_source"] and c["handle"]]
with open(os.path.join(RAW, "channels_todo.json"), "w", encoding="utf-8") as f:
    json.dump(todo, f, ensure_ascii=False, indent=1)

print(f"vidéos: {len(videos)} | 200: {sum(1 for v in videos if v['status']==200)} | "
      f"échecs: {sum(1 for v in videos if v['status']!=200)}")
print(f"canaux uniques: {len(by_channel)}")
for c in sorted(by_channel.values(), key=lambda c: -c["n_videos"]):
    tag = f"→ source {c['matched_source']}" if c["matched_source"] else "NOUVEAU"
    print(f"  {c['n_videos']:3d} vidéo(s)  {c['author_name']!r} "
          f"{c['author_url']}  [{tag}]  {c['match_raison'] or ''}")
print(f"todo about: {len(todo)} canaux")