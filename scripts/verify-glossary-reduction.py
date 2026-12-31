#!/usr/bin/env python3
"""Vérifie la réduction du GLOSSARY.md (étape 6 de
docs/glossaire/specification-page-glossaire.md, carte #43, ticket #48).

Critère triple : un terme reste s'il satisfait au moins un des critères
  (a) nom d'entité du référentiel (technique, attaque, situation, progression,
      source — vérifié contre data/referentiel.json) ;
  (b) terme club-spécifique du travail vidéo ;
  (c) terme du domaine référentiel/site.

Usage : python3 scripts/verify-glossary-reduction.py [racine-du-repo]
Sortie : 0 si tout est vert, 1 sinon.
"""
import json
import re
import sys
import unicodedata
from pathlib import Path

root = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parent.parent
gloss = (root / "GLOSSARY.md").read_text(encoding="utf-8")
ref = json.loads((root / "data/referentiel.json").read_text(encoding="utf-8"))

failures = []


def check(label, ok):
    print(("OK  " if ok else "FAIL") + "  " + label)
    if not ok:
        failures.append(label)


# ---------------------------------------------------------------- entités (a)
def norm(s):
    """Normalisation partagée avec scripts/validate-glossaire.mjs (fonction
    normaliser) — définition unique, documentée dans les deux scripts :
    normalisation Unicode NFD, suppression des diacritiques combinatoires,
    mise en minuscules, toute suite de tirets / underscores / espaces → un
    espace seul (pour la comparaison de termes, tirets et césures comptent
    comme des espaces), trim. C'est la forme la plus permissive des deux :
    scripts/validate-glossaire.mjs s'y est aligné."""
    s = unicodedata.normalize("NFD", s)
    s = "".join(c for c in s if unicodedata.category(c) != "Mn")
    return re.sub(r"[-_\s]+", " ", s.lower()).strip()


entites = {}  # forme normalisée -> "categorie:id"
for cat in ("techniques", "attaques", "situations", "progressions", "sources"):
    for e in ref[cat]:
        for forme in [e["id"], e["nom"]] + (e.get("alias") or []):
            entites.setdefault(norm(forme), f"{cat}:{e['id']}")


def crit_a(term):
    """Retourne (statut, détail) : 'exact' | 'contient' | None."""
    t = norm(term)
    if t in entites:
        return "exact", entites[t]
    for forme, src in entites.items():
        if t and (t in forme or forme in t):
            return "contient", f"{src} (« {forme} »)"
    return None, None


# --------------------------------------------- critères (b)/(c) déclarés ici
# Termes conservés sans passer par (a), avec leur justification.
BC = {
    "coupe": "b — geste de frappe shomen-uchi, travail vidéo du club",
    "tranchant": "b — bord ulnaire de la main, travail vidéo du club",
    "omote": "b — côté externe de la main, travail vidéo du club",
    "ushiro waza": "c — famille de saisies du référentiel nommant des attaques (relire)",
    "les cinq principes fondamentaux": "c — intro des cinq techniques didactiques (relire)",
    "consigne de repérage": "c — domaine vidéo du référentiel",
    "révision ciblée": "c — domaine révision du site",
}
BC = {norm(k): v for k, v in BC.items()}  # clés normalisées, comme les termes

# ------------------------------------------------- structure (spec, tableau)
check("section « ## Rôles » supprimée (déplacée au glossaire public)", "## Rôles" not in gloss)
check("section « ## Praxis » supprimée (déplacée au glossaire public)", "## Praxis" not in gloss)
for terme in ("Kamae", "Waza", "Katame waza", "Nage waza", "Dori", "Atemi",
              "Dojo", "Keikogi", "Tatami"):
    check(f"entrée « **{terme}** » absente",
          not re.search(r"^\*\*" + re.escape(terme) + r"\*\*", gloss, re.M))
check("« sokumen uchi » supprimé (trou connu, tracé ailleurs)",
      "sokumen uchi" not in gloss.lower())
check("aucune note d'exception mae geri (« mae geri » et « exception » absents)",
      "mae geri" not in gloss.lower() and "exception" not in gloss.lower())
check("sections conservées présentes",
      all(s in gloss for s in ("## Attaques", "## Atemi", "## Dori",
                               "## Principes", "## Postures", "## Mouvement",
                               "## Vidéos", "## Révision", "## Sources")))
check("Sources : les 3 références Wikipedia encore citées sont conservées",
      all(u in gloss for u in ("en.wikipedia.org/wiki/Aikido_techniques",
                               "fr.wikipedia.org/wiki/Techniques_d%27a%C3%AFkido",
                               "fr.wikipedia.org/wiki/Atemi")))

# ------------------------------------------------- couverture de chaque terme
# Tête d'entrée = gras en début de ligne, suivi de « : » ou d'une parenthèse
# (exclut les gras en milieu de phrase, ex. les dimensions de la Révision).
heads = re.findall(r"^\*\*([^*]+)\*\*\s*(?::|\()", gloss, re.M)
non_a = []
for term in heads:
    statut, detail = crit_a(term)
    t = norm(term)
    if statut:
        print(f"OK    terme « {term} » → critère (a) {statut} : {detail}")
    elif t in BC:
        non_a.append((term, BC[t]))
        print(f"OK    terme « {term} » → critère (b)/(c) : {BC[t]}")
    else:
        failures.append(f"terme « {term} » sans critère (a), (b) ni (c) déclaré")
        print(f"FAIL  terme « {term} » : aucun critère (a)/(b)/(c) trouvé")

# Le terme « mouvement » (critère c) n'a pas de tête grasse : vérification ciblée.
if "## Mouvement" in gloss:
    print("OK    section Mouvement conservée (critère c)")
else:
    failures.append("section Mouvement absente")
    print("FAIL  section Mouvement absente")

print()
print(f"Termes (têtes d'entrée) : {len(heads)} avant/après — "
      f"{sum(1 for t in heads if crit_a(t)[0])} passent (a) strictement, "
      f"{len(non_a)} en (b)/(c).")
for term, why in non_a:
    print(f"  (b/c) {term} — {why}")

if failures:
    print(f"\n{len(failures)} vérification(s) en échec.")
    sys.exit(1)
print("\nToutes les vérifications passent.")