# Spécification de la page de glossaire public

## Statut et périmètre

Spécification issue de la carte [Carte : page de glossaire public du vocabulaire de l'aïkido](https://github.com/DDorch/aikidoagro/issues/43), ticket [Rédiger le spec exécutable de la page glossaire](https://github.com/DDorch/aikidoagro/issues/46). Elle consolide les sept décisions de la carte : elle est assez précise pour qu'une session d'implémentation la suive **sans re-questionner le mainteneur**.

- Le **glossaire public** (cette page) est **distinct** du `GLOSSARY.md` des agents, qui ne conserve que les termes en lien direct avec les noms de techniques (décision du mainteneur, 2026-12-31).
- On ne traduit en caractères japonais **que les termes japonais** (décision du mainteneur).
- Pas de moteur de recherche dédié ; pas de filtres en v1.
- Détails UX non tranchés par la carte (mise en page fine, version mobile, version imprimable) : laissés à l'implémentation, sans bloquer la mise en ligne.
- Hors périmètre de la carte, tracés séparément : les trous côté référentiel (pas de page générique katate dori ; uki-otoshi et ushiro-hage-ijime attendent un terme corpus) et le réalignement de l'orthographe « tenchi nage » dans les worktrees parallèles.

## Données : `data/glossaire.json`

Deux niveaux : `meta` et `termes[]`.

```json
{
  "meta": { "version": 1, "maj": "AAAA-MM-JJ", "corpus": "16 documents (15 PDF + Hombu dojo.txt)" },
  "termes": [
    {
      "id": "shomen-uchi",
      "terme": "shomen uchi",
      "variantes": ["shōmen uchi"],
      "categories": ["attaques"],
      "definition": "définition canonique en français…",
      "ecriture_japonaise": { "texte": "正面打ち", "origine": "web", "source": "https://ja.wikipedia.org/wiki/…", "statut": "verifiee" },
      "divergences": [ { "source": "FFH p. 12", "texte": "…" } ],
      "sources": ["Techniques-Grades-Progressions/Attaques.pdf"]
    }
  ]
}
```

Règles du modèle (décisions [Modèle de données de data/glossaire.json](https://github.com/DDorch/aikidoagro/issues/47)) :

- `id` : slug ascii, unique, stable.
- `terme` : tête rom translittérée en français du document ; `variantes` : autres romans rencontrés dans le corpus.
- `definition` : définition **canonique** en français, issue du corpus ; pour les grades, la source canonique est la FFAAA (cf. plus bas).
- `divergences[]` : désaccords entre documents du corpus, affichés en note visible « Selon les sources : … » sous la définition canonique. (Le libellé d'affichage exact reste une décision d'implémentation.)
- `ecriture_japonaise` : `null` ou `{texte, origine: "corpus" | "web", source, statut: "verifiee" | "a_valider"}`. **La page n'affiche que les `verifiee`** ; toute écriture `web` porte une URL de source.
- `sources[]` : documents du corpus cités pour ce terme.
- **Les liens vers le site ne sont jamais stockés dans `glossaire.json`** : ils sont fusionnés **au build** (cf. Liens croisés).
- Les catégories multiples sont autorisées (un terme peut porter plusieurs badges).

### Migration depuis l'inventaire

Socle : branche `research/glossaire-inventaire`, fichier `data-candidat/inventaire-glossaire.json` (244 termes, sources vérifiées ; voir aussi `data-candidat/inventaire-glossaire-note.md`).

- Clé `definition_fr` de l'inventaire → champ `definition` du modèle (attention : la clé de l'inventaire est `definition_fr`, pas `definition`).
- Catégorie unique de l'inventaire → `categories[]` du modèle, après recatégorisation (cf. Catégories).
- Divergences relevées à l'inventaire → `divergences[]`.
- Les termes sans écriture japonaise dans le corpus reçoivent `ecriture_japonaise: null` — aucune écriture n'est inventée.

## Catégories

Enum fixé par [Catégories, index alphabétique et liens croisés de la page glossaire](https://github.com/DDorch/aikidoagro/issues/44) — **12 catégories + `autre` en repli**. Valeurs de schéma ascii, libellés d'affichage en français :

| Valeur schéma | Libellé affiché |
| --- | --- |
| `roles` | Rôles |
| `attaques` | Attaques |
| `ukemi` | Ukemi |
| `saisies` | Saisies |
| `techniques` | Techniques |
| `positions` | Positions |
| `deplacements` | Déplacements |
| `grades` | Grades |
| `armes` | Armes |
| `exercices` | Exercices |
| `concepts` | Concepts |
| `corps` | Corps |
| `autre` | Autre (repli) |

Recatégorisations actées :

- `autre` (85 termes à l'inventaire) est **scindé** en `armes` / `exercices` / `concepts` / `corps` ; les cas douteux restent `autre` (repli assumé, pas un fourre-tout à conserver).
- `positions` est scindé en `positions` (27 termes) et `deplacements` (8 termes).
- Les deux mots de kata sont **scindés en deux entrées** distinctes.
- `seiza` est accepté sous « suwari waza », avec la nuance « pieds non armés » relevée dans la définition.
- Le lien dur « katate dori » générique n'existe pas (pas de page générique katate dori au référentiel) : le terme n'a pas de lien dur.

Affichage : **badges de catégorie + index A–Z, pas de filtres en v1**. Tri alphabétique normalisé (insensible aux accents et à la casse).

## Écritures japonaises

Décision [Workflow de validation des écritures japonaises issues du web](https://github.com/DDorch/aikidoagro/issues/50) — le mainteneur a délégué la validation à l'agent (il n'est pas compétent pour juger l'exactitude des écritures) ; ses mots exacts sont consignés en 维护者原话 dans le ticket.

- **Référence sûre : Wikipedia** — ja.wikipedia.org d'abord, autres wikis Wikipedia en repli. Le champ `source` de chaque écriture pointe vers la page consultée.
- **Boucle AFK** : pour chaque écriture `origine: "web"`, l'agent vérifie le texte contre la source ; **confirmé → `statut: "verifiee"`** (affichable) ; **non confirmable → reste `a_valider`** (non affiché, **non purgé** — il redevient affichable dès validation). L'agent **n'invente aucune écriture absente de la référence**.
- **Trace d'audit** : une liste de relecture générée depuis `glossaire.json` (terme, écriture, source, statut) est conservée comme trace ; `glossaire.json` reste la source de vérité unique, aucun script de synchronisation.
- **Kanji du `GLOSSARY.md` conservé** (~20 écritures hors corpus : ikkyo 一教… gokyo 五教, shomen-uchi 正面打ち, katate-dori 片手取り, irimi 入り…) : même boucle, validées contre ja.wikipedia, **pas** de validation automatique « parce que c'était dans le dépôt ».
- Corpus : les seules écritures japonaises littérales du corpus sont aikido (合氣道 / 合気道) et tenkan (転換) — tout le reste est `origine: "web"` ou `null`.
- Rythme : **incrémental et non bloquant** — la v1 part avec les seules écritures `verifiee` (les 3 kanji du corpus d'abord, puis les validées).

## Termes de grades

Décision [Termes de grades : trancher les divergences kyu/dan du corpus](https://github.com/DDorch/aikidoagro/issues/51) : **la FFAAA, la fédération du club, est la référence canonique** des grades.

Les **11 termes** de grades inclus : `kyu`, `1er kyu`, `7e kyu`, `ceintures des kyu`, `dan`, `shodan`, `nidan`, `sandan`, `yondan`, `yudansha`, `hakama`.

- **Table des ceintures kyu** (canonique, FFAAA/AFA) : jaune (5e kyu) → orange (4e) → verte (3e) → bleue (2e) → marron (1er kyu). Divergence AAA/Jyushinkan (6e jaune, 7e blanc à bande) **signalée** en note.
- **1er kyu** : ceinture **marron** conservée. **7e kyu** : ancré au programme AAA/Ki-Rei-Shinkan, signalé comme tel.
- **Délais dan** (canoniques, FFAAA) : shodan = 12 mois après le 1er kyu ; nidan = 2 ans (nuance FFH « 2 ans après 1er dan » / guide actuel « 2 ans session à session » signalée). Divergences ASU (shodan 120 h + 12 mois ; nidan 30 mois + ~400 h) et AFA (shodan 12 mois + 4–5 ans) **signalées**. Rien d'inventé au-delà de nidan.
- **Échelle des dan** : pas d'échelle maximale canonique ; « 1 à 10 » signalé comme variante AFA.
- **Hakama** : « obligatoire dès le 6e kyu » signalé comme règle du manuel ASU, pas FFAAA.
- Les divergences s'affichent en **notes visibles** (« Selon les sources : … ») sous la définition canonique ; le rendu exact reste une décision d'implémentation.

## Liens croisés

Décisions [Catégories, index alphabétique et liens croisés](https://github.com/DDorch/aikidoagro/issues/44) et [Correspondances termes ↔ pages du site](https://github.com/DDorch/aikidoagro/issues/45) :

- **Liens durs seulement sur correspondance exacte** ; cibles : `/techniques/<slug>/`, `/attaques/<slug>/`, `/situations/<slug>/` — **jamais `/progressions/`**.
- **Liens automatiques** : fusionnés **au build** par le script reproductible `correspondances-glossaire-match.py` (branche `research/glossaire-liens`, avec `correspondances-glossaire.json` : 48 termes en lien exact, 28 plausibles, 168 sans équivalent site). Le script est **rejoué à chaque changement du référentiel**.
- **Liens « voir aussi »** : les 28 correspondances plausibles sont **validées humainement par le mainteneur** ; celles qu'il valide sont stockées dans `data/glossaire-liens-manuels.json` (fichier séparé — la règle « les liens ne vivent pas dans `glossaire.json` » tient) et fusionnées au build avec celles du script.
- **Pas de lien terme → mouvement primaire** : les termes pointent vers les pages d'entité, jamais vers les pages de mouvement en tant que lien principal.
- Trous connus **sans lien** : katate dori générique (pas de page), uki-otoshi et ushiro-hage-ijime (en attente d'un terme corpus) — tracés hors de cette carte.

## Réduction du `GLOSSARY.md`

Décision [Réduire le GLOSSARY.md aux termes en lien direct avec les noms de techniques](https://github.com/DDorch/aikidoagro/issues/48) — critère triple : un terme reste dans le `GLOSSARY.md` des agents s'il satisfait au moins un des critères :

- **(a)** nom d'entité du référentiel (technique, attaque, situation, progression, source) ;
- **(b)** terme club-spécifique du travail vidéo (coupe, tranchant, omote…) ;
- **(c)** terme du domaine référentiel/site (mouvement, consigne de repérage, révision ciblée…).

Application aux sections actuelles du `GLOSSARY.md` :

| Section `GLOSSARY.md` | Sort |
| --- | --- |
| Rôles | **Déplacée** au glossaire public |
| Attaques | **Conservée** (critère a : noms d'attaques du référentiel) |
| Atemi : les coups | **Théorie atemi déplacée** au glossaire public ; les noms d'entité conservés |
| Dori : les saisies | **Dori générique déplacé** ; les saisies nommant des entités du référentiel conservées (critère a) |
| Principes et familles de techniques | **waza / katame / nage déplacés** ; le reste conservé selon le critère |
| Postures et déplacements | **kamae déplacé** au glossaire public (le référentiel n'a pas de champ kamae) ; postures/déplacements nommant des entités conservés |
| Mouvement | **Conservée** (critère c) |
| Vidéos | **Conservée** (critère b/c) |
| Révision | **Conservée** (critère c : révision ciblée) |
| Praxis | **Déplacée** au glossaire public |
| Sources | **Conservée**, recalculée après réduction |

- `sokumen uchi` : **supprimé** du `GLOSSARY.md` et **signalé comme trou** (ni au référentiel, ni à l'inventaire) — le signalement vit hors de cette carte.
- **Aucune note d'exception pour mae geri** (décision du mainteneur).
- La section « Sources » du `GLOSSARY.md` est recalculée après réduction.

## Page `/glossaire/`

- Route : `/glossaire/` — index **A–Z** des termes, chaque entrée avec : terme (+ variantes), badges de catégories, définition canonique, note de divergence visible le cas échéant, écriture japonaise **seulement si `verifiee`**, liens durs (correspondances exactes) et liens « voir aussi » validés.
- **Pas de filtres, pas de moteur de recherche en v1.**
- La carte n'a pas tranché l'ajout à la navigation principale (celle-ci reste les cinq pages actées) : en v1, la page est **liée depuis le hub `/techniques/`** ; l'ajout à la navigation est une décision d'implémentation.
- Le rendu (mise en page, mobile, imprimable) est libre — détails UX laissés au brouillard de la carte, non bloquants.

## Étapes d'implémentation (ordonnées)

1. **Migrer l'inventaire** : extraire `data-candidat/inventaire-glossaire.json` de la branche `research/glossaire-inventaire` et produire `data/glossaire.json` (migration `definition_fr` → `definition`, catégories, divergences).
2. **Recatégoriser** : scinder `autre` (armes/exercices/concepts/corps), scinder `positions`/`deplacements`, scinder les deux mots de kata, appliquer seiza → suwari waza (nuance).
3. **Renseigner les grades** : 11 termes, définitions canoniques FFAAA, divergences signalées (table des ceintures, délais dan, hakama, échelle des dan).
4. **Valider les écritures japonaises en AFK** contre ja.wikipedia (écritures web + kanji du `GLOSSARY.md` conservé) ; poser `statut` ; générer la liste d'audit.
5. **Faire valider les 28 liens plausibles** par le mainteneur ; consigner les validés dans `data/glossaire-liens-manuels.json` (seule étape qui requiert le mainteneur).
6. **Réduire le `GLOSSARY.md`** selon le critère triple ; supprimer `sokumen uchi` + signaler le trou ; recalculer « Sources ».
7. **Construire la page** `/glossaire/` (Astro) : index A–Z, badges, entrées ; fusion au build des liens automatiques (`correspondances-glossaire-match.py`) et manuels ; lien depuis le hub `/techniques/`.
8. **Vérifier** les critères d'acceptation ci-dessous.

## Critères d'acceptation

- Chaque entrée de `data/glossaire.json` a un `id` unique, un `terme`, au moins une catégorie et une `definition` non vide ; toutes les catégories appartiennent à l'enum ci-dessus.
- Les 244 termes de l'inventaire sont présents (migration fidèle ; aucun terme perdu).
- Aucune écriture japonaise n'est affichée sans `statut: "verifiee"` ; toute écriture `web` a une `source` URL ; aucune écriture inventée.
- Les liens durs ne pointent que vers `/techniques/`, `/attaques/`, `/situations/` existants ; le build échoue sur un lien cassé ; jamais vers `/progressions/`.
- L'index A–Z couvre tous les termes ; aucun filtre en v1 ; pas de moteur de recherche.
- Le `GLOSSARY.md` ne contient plus les sections déplacées ; `sokumen uchi` absent et trou signalé ; aucune note mae geri.
- Le référentiel n'est pas modifié par cette implémentation (les trous côté référentiel sont tracés séparément).
- Aucun terme français n'est traduit en caractères japonais.

## Sources

- Corpus : `/DocDD/Dropbox/AikidoAgro/Site Internet/Techniques-Grades-Progressions/` — 16 documents (15 PDF + Hombu dojo.txt), français et anglais.
- Inventaire : branche `research/glossaire-inventaire` — `data-candidat/inventaire-glossaire.json`, `data-candidat/inventaire-glossaire-note.md`.
- Correspondances : branche `research/glossaire-liens` — `correspondances-glossaire.json`, `correspondances-glossaire-match.py`.
- Décisions : tickets [Inventaire des termes et définitions du corpus PDF (16 documents)](https://github.com/DDorch/aikidoagro/issues/49), [Correspondances termes ↔ pages du site (référentiel et pages existantes)](https://github.com/DDorch/aikidoagro/issues/45), [Modèle de données de data/glossaire.json](https://github.com/DDorch/aikidoagro/issues/47), [Catégories, index alphabétique et liens croisés de la page glossaire](https://github.com/DDorch/aikidoagro/issues/44), [Réduire le GLOSSARY.md aux termes en lien direct avec les noms de techniques](https://github.com/DDorch/aikidoagro/issues/48), [Termes de grades : trancher les divergences kyu/dan du corpus](https://github.com/DDorch/aikidoagro/issues/51), [Workflow de validation des écritures japonaises issues du web](https://github.com/DDorch/aikidoagro/issues/50).
- Référence sûre pour les écritures japonaises : [ja.wikipedia.org](https://ja.wikipedia.org/wiki/%E5%90%88%E6%B0%97%E9%81%93) (décision du mainteneur).