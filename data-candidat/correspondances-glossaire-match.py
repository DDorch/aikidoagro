#!/usr/bin/env python3
"""Correspondances termes de l'inventaire (244) <-> pages du site (referentiel + src/pages).

Normalisation : minuscules, sans accents, sans ponctuation/espace (norm) ;
tokens = mots alpha-numeriques normalises.

Regles de correspondance (par variante du terme, y compris les variantes
« X / Y » scindees et les variantes « X undo » ramenees a « X », ces unes
plafonnees a « plausible ») :
  exact     : egalite chaine normalisee avec nom/alias du referentiel, ou
              egalite des ensembles de tokens (ordre libre) ;
  plausible : inclusion de tokens (terme plus specifique que la page, ou page
              plus specifique que le terme — compose/undoka), proximite
              difflib >= 0,90 (avec garde anti-sous-chaîne ikkyo/nikkyo),
              terme compose (<= 2 tokens) contenant un nom d'entite, titre de
              mouvement contenant le terme, ou appariage curé motive par les
              définitions ;
  aucun     : rien de tout ca.
Les suffixes de famille generiques (waza, nage, dori, geri, tsuki, otoshi,
gaeshi, ukemi, undo, kyu, dan, shime) et les mots de direction/partie du corps
(ushiro, mae, yoko, soto, uchi, ura, omote, kote, kubi, mune, ude, hiji, hiza,
ashi, aiki) en tant que tokens isoles sont exclus du fuzzy : ce sont des
marqueurs de famille, pas des entités.
"""
import json, re, unicodedata, difflib, collections, os

# Chemins relatifs a la racine du depot (le script vit dans data-candidat/).
# L'inventaire vient de la branche research/glossaire-inventaire :
#   git show origin/research/glossaire-inventaire:data-candidat/inventaire-glossaire.json
_RACINE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
INV = os.environ.get('INVENTAIRE', os.path.join(_RACINE, 'data-candidat', 'inventaire-glossaire.json'))
REF = os.path.join(_RACINE, 'data', 'referentiel.json')
OUT = os.path.join(_RACINE, 'data-candidat', 'correspondances-glossaire.json')

def norm(s):
    s = unicodedata.normalize('NFD', s.lower())
    s = ''.join(c for c in s if not unicodedata.combining(c))
    return re.sub(r'[^a-z0-9]+', '', s)

def tokens(s):
    s = unicodedata.normalize('NFD', s.lower())
    s = ''.join(c for c in s if not unicodedata.combining(c))
    return [t for t in re.split(r'[^a-z0-9]+', s) if t]

GENERIC_TOKENS = {
    'waza', 'nage', 'dori', 'geri', 'tsuki', 'otoshi', 'gaeshi', 'ukemi',
    'undo', 'kyu', 'dan', 'shime',
    'ushiro', 'mae', 'yoko', 'soto', 'uchi', 'ura', 'omote',
    'kote', 'kubi', 'mune', 'ude', 'hiji', 'hiza', 'ashi', 'aiki',
    # homonymes / mots hors périmètre pages : « kata » = forme (type) ET
    # épaule (kata-dori) ; « kiri » = coupe ; « dojo » = lieu (la page
    # hombu-dojo-5eme-kyu est un programme, pas une page « dojo ») ;
    # « ai » = timing (ma-ai), pas la saisie ai-hanmi.
    'kata', 'kiri', 'dojo', 'ai',
}
GENERIC_PHRASES = {'nagewaza'}

# Appariages curés (la machine ne les voit pas ; la définition les justifie)
CURES = {
    # Définition inventaire : « Saisie des deux coudes par derrière » ;
    # description referentiel ushiro-ryo-hiji-dori : « Saisie des deux coudes
    # par derrière. » — formulation identique.
    ('ushiro hijitori', 'ushiro-ryo-hiji-dori'):
        'définition identique côté inventaire et côté référentiel (saisie des deux coudes par derrière)',
    # Inventaire : « Travail avec deux uke aux attaques nommées » ;
    # référentiel niningake : « Randori contre deux adversaires. »
    ('ninnin dori', 'niningake'):
        'travail avec deux uke (inventaire) ≈ randori contre deux adversaires (référentiel)',
}

inv = json.load(open(INV))
ref = json.load(open(REF))
FAMILLES = ['techniques', 'attaques', 'situations', 'progressions']
URL_BASE = '/aikidoagro'  # base de déploiement (ddorch.github.io/aikidoagro)

entites = []
for fam in FAMILLES:
    for e in ref[fam]:
        cles = {norm(e['nom']): 'nom'}
        for a in e.get('alias') or []:
            cles.setdefault(norm(a), 'alias')
        entites.append({'famille': fam, 'id': e['id'], 'nom': e['nom'],
                        'url': '/' + fam + '/' + e['id'] + '/', 'cles': cles,
                        'tokens': set(tokens(e['nom']))})
entite_par_id = {(e['famille'], e['id']): e for e in entites}

mouvements = []
for m in ref['mouvements']:
    segs = []
    for cle, champ in [('situations', 'situationId'), ('attaques', 'attaqueId'), ('techniques', 'techniqueId')]:
        if m.get(champ):
            segs.append(next(e for e in ref[cle] if e['id'] == m[champ])['nom'])
    if m['nature'] == 'jyuwaza':
        segs.append('Jyuwaza')
    titre = ', '.join(segs) if segs else m.get('legacyTitle', m['slug'])
    mouvements.append({'id': m['id'], 'url': '/mouvements/' + m['id'] + '-' + m['slug'] + '/',
                       'norm': norm(titre)})

def variantes_pleines(t):
    out = [t['terme']] + list(t.get('variantes') or [])
    res = []
    for c in out:
        res.append(c)
        for part in re.split(r'\s*/\s*', c):
            if part.strip() and part != c:
                res.append(part.strip())
    seen, ded = set(), []
    for c in res:
        k = norm(c)
        if k and k not in seen:
            seen.add(k); ded.append(c)
    return ded

def variantes_undo(t):
    out = []
    for c in [t['terme']] + list(t.get('variantes') or []):
        s = re.sub(r'\s+undo$', '', c, flags=re.I).strip()
        if s and s != c:
            out.append(s)
    seen, ded = set(), []
    for c in out:
        k = norm(c)
        if k and k not in seen:
            seen.add(k); ded.append(c)
    return ded

def matche(c, plafond=None):
    """Renvoie la liste des correspondances (entites + mouvements) pour une variante."""
    nc, tc = norm(c), set(tokens(c))
    if not nc:
        return []
    if nc in GENERIC_PHRASES or (len(tc) == 1 and nc in GENERIC_TOKENS):
        return []
    res = []
    for e in entites:
        if nc in e['cles']:
            res.append({'famille': e['famille'], 'id': e['id'], 'url': e['url'],
                        'confiance': 'exact', 'via': e['cles'][nc]})
            continue
        if len(tc) >= 2 and tc == e['tokens']:
            res.append({'famille': e['famille'], 'id': e['id'], 'url': e['url'],
                        'confiance': 'exact', 'via': 'tokens (ordre libre)'})
    for e in entites:
        et = e['tokens']
        # inclusion de tokens, dans les deux sens (au moins 2 tokens d'un côté,
        # ou 1 token « porteur » de l'autre — les tokens génériques sont exclus)
        if tc and et and (tc <= et or et <= tc) and (len(tc) >= 2 or len(et) >= 2 or len(tc & et) >= 1):
            if tc <= et and len(tc) >= 1 and tc != et and not (len(tc) == 1 and len(et) == 1):
                res.append({'famille': e['famille'], 'id': e['id'], 'url': e['url'],
                            'confiance': 'plausible', 'via': 'terme plus spécifique que la page'})
            elif et <= tc and et != tc and len(et) >= 2:
                res.append({'famille': e['famille'], 'id': e['id'], 'url': e['url'],
                            'confiance': 'plausible', 'via': 'terme composé / plus large que la page'})
    for e in entites:
        for k in e['cles']:
            # garde : l'une dans l'autre = famille de noms (ikkyo/nikkyo),
            # pas une variante orthographique.
            if len(nc) < len(k) and nc in k:
                continue
            if len(k) < len(nc) and k in nc:
                continue
            r = difflib.SequenceMatcher(None, nc, k).ratio()
            if 0.90 <= r < 1.0:
                res.append({'famille': e['famille'], 'id': e['id'], 'url': e['url'],
                            'confiance': 'plausible', 'via': 'proximité orthographique (%.2f)' % r})
    # terme composé : un token == nom/alias normalisé d'une entité.
    # Restreint aux candidats courts (<= 2 tokens) : au-delà, les variantes
    # orthographiques de l'inventaire (« ushiro katadori kubi shime »)
    # produiraient des liens parasites.
    if len(tc) <= 2:
        for tok in tc:
            if len(tok) >= 6:
                for e in entites:
                    if tok in e['cles']:
                        res.append({'famille': e['famille'], 'id': e['id'], 'url': e['url'],
                                    'confiance': 'plausible', 'via': 'terme composé (« %s »)' % tok})
    if plafond is None:
        if len(nc) >= 6:
            for mv in mouvements:
                ratio = min(len(nc), len(mv['norm'])) / max(len(nc), len(mv['norm']))
                if (nc in mv['norm'] or mv['norm'] in nc) and ratio >= 0.5:
                    res.append({'famille': 'mouvements', 'id': mv['id'], 'url': mv['url'],
                                'confiance': 'plausible', 'via': 'titre de mouvement'})
    return res

corresp = []
for t in inv['termes']:
    pages = {}  # url -> meilleure correspondance
    def ajouter(p, terme_matche, cap=None):
        if cap == 'plausible' and p['confiance'] == 'exact':
            p = dict(p, confiance='plausible', via=p['via'] + ' (undoka, variante ramenée)')
        cur = pages.get(p['url'])
        rang = {'exact': 0, 'plausible': 1}
        if cur is None or rang[p['confiance']] < rang[cur['confiance']]:
            pages[p['url']] = dict(p, terme_matche=terme_matche)
    for c in variantes_pleines(t):
        for p in matche(c):
            ajouter(p, c)
    a_ex = any(p['confiance'] == 'exact' for p in pages.values())
    if not a_ex:
        for c in variantes_undo(t):
            for p in matche(c, plafond='plausible'):
                if p['famille'] != 'mouvements':
                    ajouter(p, c + ' (undo retiré)', cap='plausible')
        # liens mouvements pour les variantes « X undo » ramenées (undoka) ;
        # les variantes pleines les ont déjà produites via matche()
        for c in variantes_undo(t):
            nc = norm(c)
            if len(nc) >= 6:
                for mv in mouvements:
                    ratio = min(len(nc), len(mv['norm'])) / max(len(nc), len(mv['norm']))
                    if (nc in mv['norm'] or mv['norm'] in nc) and ratio >= 0.5:
                        if pages.get(mv['url']) is None:
                            pages[mv['url']] = {'famille': 'mouvements', 'id': mv['id'], 'url': mv['url'],
                                                'confiance': 'plausible', 'via': 'titre de mouvement',
                                                'terme_matche': c}
    # appariages curés
    for (terme, entite_id), raison in CURES.items():
        if t['terme'] == terme:
            for (fam, e), info in entite_par_id.items():
                if e == entite_id:
                    if pages.get(info['url']) is None or pages[info['url']]['confiance'] == 'plausible':
                        pages[info['url']] = {'famille': fam, 'id': e, 'url': info['url'],
                                              'confiance': 'plausible', 'via': 'curé : ' + raison,
                                              'terme_matche': terme}
    plist = sorted(pages.values(), key=lambda p: ({'exact': 0, 'plausible': 1}[p['confiance']], p['famille'], p['id']))
    statut = 'exact' if any(p['confiance'] == 'exact' for p in plist) else ('plausible' if plist else 'aucun')
    corresp.append({'terme': t['terme'], 'categorie': t['categorie'],
                    'variantes': t.get('variantes') or [], 'statut': statut,
                    'pages': [{'famille': p['famille'], 'id': p['id'], 'url': URL_BASE + p['url'],
                               'confiance': p['confiance'], 'via': p['via'],
                               'terme_matche': p['terme_matche']} for p in plist]})

couverts = {(p['famille'], p['id']) for c in corresp for p in c['pages'] if p['famille'] != 'mouvements'}
sans_terme = [{'famille': fam, 'id': e['id'], 'nom': e['nom'],
               'url': URL_BASE + '/' + fam + '/' + e['id'] + '/'}
              for fam in FAMILLES for e in ref[fam] if (fam, e['id']) not in couverts]

nb = collections.Counter(c['statut'] for c in corresp)
par_categorie = collections.defaultdict(collections.Counter)
for c in corresp:
    par_categorie[c['categorie']][c['statut']] += 1

out = {
    'meta': {
        'ticket': 'https://github.com/DDorch/aikidoagro/issues/45',
        'carte_wayfinder': 'https://github.com/DDorch/aikidoagro/issues/43',
        'date': '2026-12-31',
        'entree': 'data-candidat/inventaire-glossaire.json (branche research/glossaire-inventaire, 244 termes)',
        'sources_site': ['data/referentiel.json', 'src/pages/', 'src/lib/ref.js'],
        'base_url_deployment': 'https://ddorch.github.io' + URL_BASE,
        'note_urls': 'Urls relatives a la base de deploiement Astro (BASE_URL).',
                'method': 'Voir la note data-candidat/correspondances-glossaire-note.md '
                  '(méthode, seuils, stoplist, cas curés) et le script reproductible '
                  'data-candidat/correspondances-glossaire-match.py.',
    },
    'denombrement': {
        'termes_inventaire': len(corresp),
        'apparies_exact': nb['exact'],
        'apparies_plausible': nb['plausible'],
        'sans_equivalent': nb['aucun'],
        'entites_referentiel': sum(len(ref[f]) for f in FAMILLES),
        'entites_referentiel_sans_terme': len(sans_terme),
        'par_categorie': {k: dict(v) for k, v in sorted(par_categorie.items())},
    },
    'correspondances': corresp,
    'referentiel_sans_terme_inventaire': sans_terme,
}
json.dump(out, open(OUT, 'w'), ensure_ascii=False, indent=2)

print('exact:', nb['exact'], '| plausible:', nb['plausible'], '| aucun:', nb['aucun'])
print('\n--- PLAUSIBLES ---')
for c in corresp:
    if c['statut'] == 'plausible':
        for p in c['pages']:
            print(f"{c['terme']!r} -> {p['url']} ({p['via']} via {p['terme_matche']!r})")
print('\n--- EXACTS (rappel) ---')
for c in corresp:
    if c['statut'] == 'exact':
        for p in c['pages']:
            if p['confiance'] == 'exact':
                print(f"{c['terme']!r} -> {p['url']} ({p['via']})")
print('\n--- REFERENTIEL SANS TERME ---')
for e in sans_terme:
    print(e['famille'], e['id'], '-', e['nom'])
print('\n--- SANS EQUIVALENT par categorie ---')
for cat in sorted(par_categorie):
    sans = [c['terme'] for c in corresp if c['categorie'] == cat and c['statut'] == 'aucun']
    print(f"{cat} ({len(sans)}): " + ', '.join(sans))