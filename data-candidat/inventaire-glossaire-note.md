# Inventaire des termes et définitions du corpus PDF — note de synthèse

- **Ticket** : [#49 — Inventaire des termes et définitions du corpus PDF (16 documents)](https://github.com/DDorch/aikidoagro/issues/49)
- **Carte wayfinder** : [#43](https://github.com/DDorch/aikidoagro/issues/43)
- **Date d'extraction** : 2026-12-31
- **Corpus** : `/DocDD/Dropbox/AikidoAgro/Site Internet/Techniques-Grades-Progressions/`
- **Livrable machine** : [`inventaire-glossaire.json`](./inventaire-glossaire.json) (244 termes distincts)

> Note : l'énoncé parlait de « 16 PDF + 1 txt ». Le corpus contient en réalité **15 PDF + 1 fichier texte** (`Hombu dojo.txt`) = **16 fichiers**. Les 16 ont été traités ; aucun n'a été entièrement ignoré (voir §2 pour les couvertures partielles).

---

## 1. Méthode d'extraction

- **Couche texte** : extraction Markdown par `anymd` (conserve les marqueurs `<!-- page N -->`).
- **Scans sans couche texte** (ou couche corrompue) : rasterisation des pages (PyMuPDF) puis **OCR Albert `lightonocr-3-4b`** via `ocr_page.py`. Concerne `aikido-student-manual` (AAA), `PRH_dubutant`, `Memento Julien` (scans image) et `!USAF.testing` (couche texte illisible, rescamée et OCRisée).
- **Repère de page** : les pages citées sont des **pages du fichier PDF** (pas les pages imprimées). Pour `PRH`, la page imprimée = page PDF + 19 (ex. PDF p.20 = page imprimée 39) ; les sources citent la page PDF.
- **Écriture japonaise** : renseignée **uniquement** lorsqu'elle apparaît littéralement dans le PDF source (cas de `転換`, `合氣道`, `合気道`). Partout ailleurs le champ est `null` — **aucun kanji inventé**. Le `GLOSSARY.md` déjà présent dans le dépôt contient des kanji (仕手, 受身, 正面打ち…) mais **ils ne proviennent pas de ce corpus** et n'ont donc pas été réutilisés comme `ecriture_japonaise`.
- **Traduction** : les définitions sont reformulées en français (y compris pour les sources anglophones, conformément à Q2/Q4 du porteur) ; les glosses anglais littéraux sont conservés entre guillemets `« … »` quand ils éclairent l'étymologie.

---

## 2. Corpus et couverture (16 fichiers)

« Termes » = nombre de termes distincts de l'inventaire citant ce fichier (un même terme peut citer plusieurs fichiers, la somme dépasse donc 244).

| # | Fichier | Pages | Langue / nature | Extraction | Termes | Remarques |
|---|---------|:---:|------|------|:---:|------|
| 1 | `aikido-student-manual_aikido association of America.pdf` | 30 | Anglais (AAA) | OCR | **173** | Source la plus riche ; glossaires p.28-30. |
| 2 | `aikido-ffaaa-guide-debutant.pdf` | 15 | Français (FFAAA) | texte | 119 | Glossaire bilingue p.12-13. |
| 3 | `Manuel du pratiquant web 2022.pdf` | 17 | Français (FFAB) | texte | 88 | Manuel complet (projets, exercices, vocabulaire). |
| 4 | `Fascicule-debutant-carnet-rouge AFA.pdf` | 42 | Français (AFA) | texte | 81 | Ceintures kyu, saisies, glossaire p.36-40. |
| 5 | `aikido-pinner-club-aik-beginners-guide.pdf` | 15 | Anglais (Pinner Club) | texte | 80 | Listes de saisies/techniques par kyu. |
| 6 | `asuhandbook.pdf` | 16 | Anglais (ASU) | texte | 79 | Handbook philosophique + vocabulaire. |
| 7 | `livret-jeunes-ffaaa.pdf` | 19 | Français (FFAAA jeunes) | texte | 79 | Lexique kids p.13-14. |
| 8 | `GuidedudebutantFFAAA_historique.pdf` | 22 | Français (FFAAA hist.) | texte | 67 | Guide historique ; listes d'examens. |
| 9 | `2011_kyu_requirements.pdf` | 8 | Anglais (programme kyu) | texte | 54 | Exigences par kyu + glossaire. |
| 10 | `Ki-Rei-Shinkan-Aikido-Kyu-Testing-Requirements.pdf` | 3 | Anglais (Ki-Rei-Shinkan) | texte | 50 | Programme de testing ; orthographe propre. |
| 11 | `PRH_dubutant_aikido-saintgilles.be.pdf` | 39 | Français (PRH Saint-Gilles) | OCR | 46 | Bases, saisies, techniques, vocabulaire p.37. |
| 12 | `Memento Julien - aikido-et-musubi-rhone-alpes.pdf` | 19 | Français (memento) | OCR | 45 | Memento des techniques ; `転換` p.15. |
| 13 | `techniquesgrades.pdf` | 13 | Français (diaporama) | texte | 44 | **Couverture partielle** : diaporama de noms de techniques + listes kyu, peu de définitions. |
| 14 | `!USAF.testing.4.twin.2010.pdf` | 1 | Anglais (USAF) | OCR (couche corrompue) | 35 | Nomenclature de testing ; rescamée car couche texte illisible. |
| 15 | `Hombu dojo.txt` | — | Japonais romanisé (Hombu) | texte | 11 | **Couverture partielle** : listes d'exigences kyu (5e→1e), orthographes propres (`Kakatedori`, `Zagi kokyuho`), pas de définitions. |
| 16 | `Beginners-Guide_griffithaikido.com.au.pdf` | 8 | Anglais (Griffith) | texte | 5 | **Couverture faible** : surtout des infos club / philosophie ; très peu de termes définis. |

**Documents ignorés / partiellement exploitorés** : aucun fichier n'a été écarté. Trois offrent néanmoins peu de matière définitionnelle :
- `techniquesgrades.pdf` (diaporama de noms, quasi aucune définition) ;
- `Hombu dojo.txt` (listes d'exigences, pas de définitions) ;
- `Beginners-Guide_griffithaikido.com.au.pdf` (plutôt info club / motivation, 5 termes seulement).

---

## 3. Résultat — volumes

- **Total de termes distincts** : **244**
- **Ventilation par catégorie** :

| Catégorie | Termes |
|---------|:---:|
| autre | 85 |
| techniques | 46 |
| positions | 35 |
| saisies_dori | 30 |
| attaques | 16 |
| rôles | 14 |
| grades | 11 |
| ukemi | 7 |
| **Total** | **244** |

> La catégorie `autre` est la plus fournie (85) : c'est le signe d'un **manque de catégories dédiées** (voir §6).

---

## 4. Écriture japonaise présente dans le corpus

Seuls **deux termes** apparaissent avec une écriture japonaise littérale dans les PDF :

| Terme | Écriture | Source | Page |
|-------|:---:|------|:---:|
| `aikido` | 合氣道 (forme traditionnelle) | `aikido-student-manual…pdf` | p.1 |
| `aikido` | 合気道 (forme moderne) | `!USAF.testing.4.twin.2010.pdf` | p.1 |
| `tenkan` | 転換 | `Memento Julien…pdf` | p.15 |

Tous les autres termes ont `ecriture_japonaise = null` (aucun invention). La double graphie de `aikido` est signalée dans le champ `divergence` du terme.

---

## 5. Termes aux définitions divergentes

Divergences relevées et marquées dans le champ `divergence` du JSON :

**Gradés / ceintures**
- **`7e kyu` / `ceintures des kyu (couleurs)`** — correspondance ceinture divergente selon les fédérations : AAA/Jyushinkan donnent le jaune au **6e** kyu et le blanc à bande au **7e** (AIS p.23), tandis que AFA/FFAAA/Pinner donnent le jaune au **5e** kyu (AFA p.6 ; PIN p.3).
- **`dan`** — AFA : « degré de ceinture noire allant de 1 à 10 » ; les autres sources donnent des délais entre grades sans échelle maximale explicite.
- **`shodan`** — délais différents : FFAAA 12 mois après 1er kyu (FFH p.20) ; ASU 120 h + 12 mois après ikkyu (ASU p.10) ; AFA 12 mois être 1er kyu + 4-5 ans de pratique (AFA p.34).
- **`nidan`** — FFAAA 2 ans après 1er dan (FFH p.20) vs guide FFAAA actuel « 2 ans session à session » (FFG p.13) vs ASU 30 mois + ~400 h après shodan (ASU p.10).

**Saisies / dori**
- **`ryote dori`** — ambiguïté : « deux poignets » (AFA, MAN) mais Pinner (p.15) assimile `Ryote Dori` à `Ryo Katate Dori` (un seul poignet saisi à deux mains) ; PRH : `ryote` = les deux côtés saisis.
- **`katate ryote dori`** — PRH (p.20) le définit comme « saisie de l'avant-bras à deux mains ».
- **`mune dori`** — `mune` = poitrine (AIS) ; les sources françaises traduisent par « revers » (partie haute du keikogi) ; Memento glose « muna : revers ».
- **`kata dori`** — `kata` = épaule (Memento, MAN) mais le glossaire AAA donne `katatori` = « shoulder **or lapel** » (AIS p.29) — recouvrement avec `mune dori`.
- **`katate dori`** — KYU2011/USAF distinguent `katate dori` (poignet) de `katatedori` ; l'OCR du texte Hombu lit « Kakatedori shihonage ».
- **`tekubi`** — `kote` vs `tekubi` tous deux traduits « poignet » ; ASU restreint `kote` au **dos de la main**.
- **`ushiro mune dakishime`** — orthographe incertaine dans l'OCR du manuel FFAB (« ushiro hagajime ») ; Pinner : « Ushiro Mune Dakishime ».

**Positions / déplacements**
- **`tenkan`** — usage AAA : `tenkan`/`irimi` désignent les **variations de projection**, `omote`/`ura` celles d'**immobilisation** (AIS p.16) ; les autres sources les traitent comme déplacements indifférenciés.
- **`omote`** — guide FFFAA : `omote`/`ura` plutôt « recto/verso, pile/face » que « positif/négatif » ; AAA : `omote` = « to the front », `ura` = « to the rear ».
- **`ai hanmi`** — orthographes multiples : aï hammi / aihanmi / aihammi / ai hanmi.
- **`seiza`** — variantes : seiza / seisa (Memento) / saeza (glossaire AFA) / kissa (livret jeunes, « à genoux sur les orteils »).

**Techniques**
- **`osae waza`** — `osae waza` (immobilisation) et `katame waza` (contrôle articulaire) utilisés comme synonymes par PRH (p.24) et le guide FFAAA, alors que AIS distingue `katame-waza` (pinning) et `kansetsu-waza` (joint locking).
- **`kokyu nage`** — étymologie variable : MAN (KO expire / KYU inspire) vs AIS « literally breath throw » vs FFFAA « techniques fondées sur le rythme ».
- **`kata`** — homonymie relevée par les sources : `kata` « forme codifiée » vs `kata` « épaule » (FFG p.12 liste les deux acceptions).

**Rôles / ukemi**
- **`uke`** — le manuel FFAB (MAN p.8) définit aussi « aïte » comme le partenaire ; les autres sources ne retiennent que `uke`.
- **`mae ukemi`** — Pinner (p.5) le décrit comme un **roulement de côté** ; les autres le décrivent comme chute avant + roulement.
- **`kokyu dosa`** — classé `ukemi` par proximité (exercice de réception/résistance en seiza) mais c'est avant tout un exercice de ki/rythme — voir `kokyu`.

**Concepts / étiquette**
- **`kamiza`** — kamiza (siège divin, sens shinto) vs shomen (la face/le devant) : les sources les utilisent l'un pour l'autre (AIS p.11 : « the kamiza may also be called the shomen »).
- **`joseki`** — AIS : côté droit d'assises ; FFAAA : « mur d'honneur » (confondu avec kamiza/joseki du mur).
- **`tokonoma`** — PRH utilise « tokonoma » là où les autres sources disent kamiza/shomen.
- **`gi`** — AFA distingue keikogi (veste) / judogi (tenue de judo) / kimono (vêtement traditionnel) ; FFG et AIS traitent gi/keikogi/dogi comme synonymes.
- **`budo`** — lecture étymologique « arrêter la lance poussante » (ASU) vs « voie du guerrier / art martial » (FFAAA, FFAB).
- **`aikido`** — double graphie calligraphique 合氣道 (trad., AIS) / 合気道 (mod., USAF).

---

## 6. Lacunes relevées

1. **Catégories dédiées manquantes.** L'ensemble proposé `{rôles, attaques, ukemi, saisies/dori, techniques, positions, grades, autre}` place 85 termes dans `autre` par défaut. Les grandes familles actuellement entassées dans `autre` mériteraient leur catégorie :
   - **armes / équipement** : bokken, jo, tanto, bokuto, hakama, gi/keikogi, katana, tachi, wakizashi, bo, shinai, iaito…
   - **déplacements / tai-sumi** : tai sabaki, irimi, tenkan (comme déplacement), sumi…
   - **exercices / entraînement** : undo, aikitaiso, suburi, randori, jiyo waza, kokyu ho, funakogi undo…
   - **parties du corps** : ashi, ude, hiji, kubi, mune, hiza, kote/tekubi, tegatana…
   - **concepts / philosophie / étiquette** : ki, aiki, musubi, zanshin, kiai, ma-ai, dojo, kamiza, joseki, rei, onegai shimasu…
2. **Sources anglophones à traduire.** Six documents sont en anglais (AIS, ASU, USAF, KYU, KRS, GRI) ; leurs définitions ont été traduites en français (Q2/Q4), mais les nuances philosophiques (ASU) sont parfois perdues à la traduction.
3. **Documents « listes sans définitions ».** `techniquesgrades.pdf`, `Hombu dojo.txt` et le guide Griffith fournissent des **noms** (techniques, exigences kyu) sans définitions : peu de termes extractibles, et aucune définition à reformuler.
4. **Variation orthographique forte.** Un même terme apparaît sous plusieurs romanisations (`ai hammi`/`aihanmi`, `seiza`/`seisa`/`saeza`/`kissa`, `Kakatedori`/`Katatedori`, `shihonage`/`shiho nage`). Les variantes sont consignées dans `variantes`, mais une **norme de romanisation** reste à trancher.
5. **Chevauchements sémantiques.** Plusieurs paires se recoupent (`osae`/`katame` waza, `kamiza`/`shomen`/`joseki`/`tokonoma`, `kote`/`tekubi`, `mune dori`/`kata dori`) : le modèle de données devra gérer les **synonymes** et les **acceptions multiples** d'un même mot (`kata`).

---

## 7. Termes de grades kyu / dan

**Termes de grade (catégorie `grades`, 11)** : `kyu`, `1er kyu`, `7e kyu`, `ceintures des kyu (couleurs)`, `dan`, `shodan`, `nidan`, `sandan`, `yondan`, `yudansha`, `hakama`.

**Séquence des ceintures kyu** (variante la plus répandue, AFA/Pinner) : jaune (5e) → orange (4e) → verte (3e) → bleue (2e) → marron (1er). ⚠️ Divergence AAA/Jyushinkan : 7e = blanc à bande, 6e = jaune (AIS p.23).

**Grades dan** : `shodan` (1er dan, « débutant » — la ceinture noire marque le début), `nidan`, `sandan`, `yondan`, `yudansha` (titulaire d'un grade dan). Les **délais** entre grades varient fortement selon les sources (voir §5).

**Grade lié** : `hakama` — obligatoire dès le 6e kyu dans le manuel ASU (p.11).

---

## 8. Points d'attention pour les prochaines décisions

1. **Modèle de données.** L'inventaire actuel fusionne les sources en **une seule définition française** par terme, avec les divergences signalées en ligne (`divergence`). Pour aller plus loin, envisager :
   - un champ **définition par source** (plutôt qu'une fusion) afin de préserver les nuances par fédération ;
   - un tableau **`variantes`** normalisé (déjà présent) + une **forme canonique** unique ;
   - un champ **`synonymes`** / **`voir_aussi`** pour les recouvrements (`osae`↔`katame`, `kamiza`↔`shomen`).
2. **Catégories.** Recommandation de scinder `autre` (85 termes) en au moins : `armes_equipement`, `deplacements`, `exercices`, `corps`, `concepts_philosophie`, `etiquette_dojo`. À trancher avec le porteur.
3. **Écriture japonaise.** Politique confirmée : kanji **seulement s'il est littéral dans le PDF**. Le `GLOSSARY.md` du dépôt contient des kanji hors corpus — à documenter séparément (et étiqueter « non corpus ») s'il doit être fusionné.
4. **Système de grades de référence.** La divergence de couleurs kyu (5e vs 6e pour le jaune) et de délais dan exige une **décision du porteur** sur la fédération servant de référence (AFA/FFAAA vs AAA/Jyushinkan vs ASU).
5. **Romanisation.** Fixer une norme (type Hepburn révisée) pour unifier les variantes (`shihonage`/`shiho nage`, `ai hanmi`/`aihammi`, etc.).