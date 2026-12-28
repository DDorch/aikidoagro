# R2 — Apparier le catalogue « Aïkido Clubs Cheminots » aux mouvements du référentiel

Ticket de recherche [#25](https://github.com/DDorch/aikidoagro/issues/25) (carte wayfinder #23). Branche jetable `research/r2-catalogue-cheminots` — **ne rien integrer** : l'integration est le ticket D1, apres revue du mainteneur. `data/referentiel.json` n'est pas modifie par cette branche.

## Source

- Catalogue : https://www.aikidopatrice.com/techniques (page Squarespace, legere, recuperable via `curl -sL -H "User-Agent: Mozilla/5.0"` ;  exemplaire local : `/tmp/cheminots.html`).

- La page contient **deux sections** qui listent les memes videos :
  1. « Liste des techniques classés par grade » — H3 = grade (5e→1er kyu), puis situations (TACHI/SUWARI/HANMI HANDACHI WAZA), attaques, techniques dans des `<li>` (avec lien youtu.be si video, sinon texte simple).
  2. « Liste des techniques classés par attaque » — H3 = attaque, puis situations, puis techniques (lien si video, sinon texte simple).
  Les liens `https://www.youtube.com/user/aikidopatrice/videos` (4 occurrences, pied de page) sont des liens de chaine : **exclus du comptage**.

- Referentiel : `data/referentiel.json` (157 mouvements, 6 situations, 17 attaques, 21 techniques).

## Methode

1. **Extraction** : parseur HTML sur les deux sections ; chaque ligne = une entree (grade, situation, attaque, technique, id video le cas echeant). Une meme video peut apparaitre plusieurs fois (grade + index + grades multiples) : on travaille sur les **44 videos uniques**.
2. **Appariement** : pour chaque video, on resout (situation, attaque, technique) via les `nom` du referentiel, puis on cherche les mouvements dont le triple `situationId/attaqueId/techniqueId` correspond. Normalisation : minuscules, accents retires (NFD), ponctuation/parentheses ignorees, espaces compresses.
3. **Variantes connues** tolerees explicitement (dictionnaire) : Shiho nage→Shihoo nage, Tenchi nage→Tenshi nage, Aikiotoshi/Aïkiotoshi→Aiki otoshi, Kokyu ho→Kokyu hoo (aucune video concernée) ; attaques : Ryokata dori→(Mae) Ryo kata dori, Ushiro ryokata dori→Ushiro Ryo Kata dori, Ushiro ryohiji dori→Ushiro Ryo hiji dori, Katadori men uchi→Kata dori Men uchi. Chaque variante resolue est signalee dans les listes.
4. **Deja sur le site** : ids YouTube extraits des `mouvements[].videos[].url` du referentiel, compares aux ids du catalogue.

## Compteurs

| Grandeur | Valeur |
|---|---|
| Entrees du catalogue (2 sections, techniques listees) | 285 |
| — dont avec lien video | 86 |
| — dont sans video (technique listee sans lien) | 199 |
| Videos uniques (youtu.be, hors liens de chaine) | 44 |
| Appariees a exactement 1 mouvement (confiance) | 38 |
| Ambigues (plusieurs mouvements candidats) | 1 |
| Non appariees | 5 |
| Deja sur le site (ids presents dans `referentiel.json`) | 3 |

Verifications : 38 + 1 + 5 = 44 videos uniques. Les 3 videos deja sur le site sont aussi dans les 38 appariees (elles existent deja dans le referentiel ET dans le catalogue).

## Variantes resolues (signalees pour revue)

| Video id | Variante catalogue → nom referentiel | Mouvement |
|---|---|---|
| 06JwDjxdQCQ | attaque : Ushiro ryohiji dori → Ushiro Ryo hiji dori · technique : — | 48 `tachi-waza-ushiro-ryo-hiji-dori-ikkyo` |
| DI5fjEtuCM0 | attaque : — · technique : Shiho nage → Shihoo nage | 146 `tachi-waza-ai-hanmi-katate-dori-shihoo-nage` |
| WAVmjeOpkuI | attaque : Ryokata dori → (Mae) Ryo kata dori · technique : — | 49 `tachi-waza-mae-ryo-kata-dori-sokumen-irimi-nage` |
| Y69RNSwFy6U | attaque : — · technique : Aikiotoshi → Aiki otoshi | 34 `tachi-waza-katate-dori-gyaku-hanmi-aiki-otoshi` |
| d9EdYRlV5ZA | attaque : — · technique : Tenchi nage → Tenshi nage | 68 `tachi-waza-katate-dori-gyaku-hanmi-tenshi-nage` |
| i1yBTthM28U | attaque : Katadori men uchi → Kata dori Men uchi · technique : — | 20 `tachi-waza-kata-dori-men-uchi-ikkyo` |
| ltsk47HgX9w | attaque : Ushiro ryokata dori → Ushiro Ryo Kata dori · technique : — | 18 `tachi-waza-ushiro-ryo-kata-dori-ikkyo` |
| oIZtN3p0NxA | attaque : Katadori men uchi → Kata dori Men uchi · technique : — | 22 `tachi-waza-kata-dori-men-uchi-sankyo` |
| uc0Grd7kpRg | attaque : — · technique : Tenchi nage → Tenshi nage | 89 `tachi-waza-ryote-dori-tenshi-nage` |

Variantes sans impact video : « Kokyu ho » / « Kokyu » n'ont **aucune video** dans le catalogue (sauf les 2 exemples 2e kyu « Toutes les attaques », voir non-apparies).

## Liste 1 — Videos appariees avec confiance (38)

Format : `video_id` (grade(s) catalogue) → mouvement `id` — situation / attaque / technique. Marque **[var]** = variante de nom resolue (voir ci-dessus). **[deja-site]** = video deja presente sur le site.

| Video id | Grade(s) | Mouvement | Situation / Attaque / Technique |
|---|---|---|---|
| [06JwDjxdQCQ](https://youtu.be/06JwDjxdQCQ) | 2e KYU | 48 `tachi-waza-ushiro-ryo-hiji-dori-ikkyo` | Tachi waza / Ushiro Ryo hiji dori / Ikkyo **[var]** |
| [0F4EZvc96I8](https://youtu.be/0F4EZvc96I8) | 2e KYU | 39 `tachi-waza-ryote-dori-kote-gaeshi` | Tachi waza / Ryote dori / Kote gaeshi  |
| [1_eExXhiD2w](https://youtu.be/1_eExXhiD2w) | 4e KYU | 150 `suwari-waza-shomen-uchi-ikkyo` | Suwari waza / Shomen uchi / Ikkyo **[deja-site]** |
| [3P1vJSocCgo](https://youtu.be/3P1vJSocCgo) | 4e KYU | 81 `tachi-waza-kata-dori-ikkyo` | Tachi waza / Kata dori / Ikkyo **[deja-site]** |
| [4i7ZJElOMdQ](https://youtu.be/4i7ZJElOMdQ) | 3e KYU | 194 `tachi-waza-ushiro-ryote-dori-nikyo` | Tachi waza / Ushiro Ryote dori / Nikyo  |
| [ACvrpWQuX8c](https://youtu.be/ACvrpWQuX8c) | 3e KYU | 158 `suwari-waza-shomen-uchi-yonkyo` | Suwari waza / Shomen uchi / Yonkyo  |
| [Ad5Sp-wiou4](https://youtu.be/Ad5Sp-wiou4) | 4e KYU | 147 `suwari-waza-ai-hanmi-katate-dori-ikkyo` | Suwari waza / Ai Hanmi katate dori / Ikkyo  |
| [BJGRevH5i9s](https://youtu.be/BJGRevH5i9s) | 3e KYU | 191 `tachi-waza-shomen-uchi-yonkyo` | Tachi waza / Shomen uchi / Yonkyo  |
| [DI5fjEtuCM0](https://youtu.be/DI5fjEtuCM0) | 5e KYU | 146 `tachi-waza-ai-hanmi-katate-dori-shihoo-nage` | Tachi waza / Ai Hanmi katate dori / Shihoo nage **[var]** |
| [Kgz-P72jPYQ](https://youtu.be/Kgz-P72jPYQ) | 4e KYU | 88 `tachi-waza-yokomen-uchi-ude-kime-nage` | Tachi waza / Yokomen uchi / Ude kime nage  |
| [OgnJciEwMCk](https://youtu.be/OgnJciEwMCk) | 4e KYU | 72 `tachi-waza-katate-dori-gyaku-hanmi-ikkyo` | Tachi waza / Katate dori (Gyaku hanmi) / Ikkyo  |
| [QA5ioqiHOV8](https://youtu.be/QA5ioqiHOV8) | 2e KYU | 56 `suwari-waza-yokomen-uchi-gokyo` | Suwari waza / Yokomen uchi / Gokyo  |
| [RFU4r4Y4DEg](https://youtu.be/RFU4r4Y4DEg) | 2e KYU | 36 `tachi-waza-shomen-uchi-soto-kaiten-nage` | Tachi waza / Shomen uchi / Soto kaiten nage  |
| [SdYAeRI3n0E](https://youtu.be/SdYAeRI3n0E) | 2e KYU | 33 `tachi-waza-katate-dori-gyaku-hanmi-sumi-otoshi` | Tachi waza / Katate dori (Gyaku hanmi) / Sumi otoshi  |
| [UcLR386LpCs](https://youtu.be/UcLR386LpCs) | 2e KYU | 45 `tachi-waza-chudan-tsuki-ikkyo` | Tachi waza / Chudan tsuki / Ikkyo  |
| [WAVmjeOpkuI](https://youtu.be/WAVmjeOpkuI) | 2e KYU | 49 `tachi-waza-mae-ryo-kata-dori-sokumen-irimi-nage` | Tachi waza / (Mae) Ryo kata dori / Sokumen irimi nage **[var]** |
| [Y69RNSwFy6U](https://youtu.be/Y69RNSwFy6U) | 2e KYU | 34 `tachi-waza-katate-dori-gyaku-hanmi-aiki-otoshi` | Tachi waza / Katate dori (Gyaku hanmi) / Aiki otoshi **[var]** |
| [YcAotXibAfo](https://youtu.be/YcAotXibAfo) | 4e KYU | 148 `suwari-waza-ai-hanmi-katate-dori-irimi-nage` | Suwari waza / Ai Hanmi katate dori / Irimi nage  |
| [ZN0xDA6iwig](https://youtu.be/ZN0xDA6iwig) | 2e KYU | 41 `tachi-waza-ai-hanmi-katate-dori-koshi-nage` | Tachi waza / Ai Hanmi katate dori / Koshi nage  |
| [_aeT-Bd8jwg](https://youtu.be/_aeT-Bd8jwg) | 4e KYU | 80 `tachi-waza-katate-dori-gyaku-hanmi-sokumen-irimi-nage` | Tachi waza / Katate dori (Gyaku hanmi) / Sokumen irimi nage  |
| [c1IGa--L7F8](https://youtu.be/c1IGa--L7F8) | 4e KYU | 84 `tachi-waza-ai-hanmi-katate-dori-kote-gaeshi` | Tachi waza / Ai Hanmi katate dori / Kote gaeshi  |
| [d9EdYRlV5ZA](https://youtu.be/d9EdYRlV5ZA) | 5e KYU | 68 `tachi-waza-katate-dori-gyaku-hanmi-tenshi-nage` | Tachi waza / Katate dori (Gyaku hanmi) / Tenshi nage **[var]** |
| [eujBtLK8ZX4](https://youtu.be/eujBtLK8ZX4) | 2e KYU | 47 `tachi-waza-jodan-tsuki-hiji-kime-osae` | Tachi waza / Jodan tsuki / Hiji kime osae  |
| [hs4CwP6fnCY](https://youtu.be/hs4CwP6fnCY) | 4e KYU | 74 `tachi-waza-katate-dori-gyaku-hanmi-nikyo` | Tachi waza / Katate dori (Gyaku hanmi) / Nikyo  |
| [i1yBTthM28U](https://youtu.be/i1yBTthM28U) | 2e KYU | 20 `tachi-waza-kata-dori-men-uchi-ikkyo` | Tachi waza / Kata dori Men uchi / Ikkyo **[var]** **[deja-site]** |
| [krcNKdZ8vKU](https://youtu.be/krcNKdZ8vKU) | 4e KYU | 86 `tachi-waza-shomen-uchi-kote-gaeshi` | Tachi waza / Shomen uchi / Kote gaeshi  |
| [ltsk47HgX9w](https://youtu.be/ltsk47HgX9w) | 2e KYU | 18 `tachi-waza-ushiro-ryo-kata-dori-ikkyo` | Tachi waza / Ushiro Ryo Kata dori / Ikkyo **[var]** |
| [nLsIrMSNIp4](https://youtu.be/nLsIrMSNIp4) | 2e KYU | 61 `hanmi-handachi-waza-shomen-uchi-kote-gaeshi` | Hanmi Handachi waza / Shomen uchi / Kote gaeshi  |
| [oIZtN3p0NxA](https://youtu.be/oIZtN3p0NxA) | 2e KYU | 22 `tachi-waza-kata-dori-men-uchi-sankyo` | Tachi waza / Kata dori Men uchi / Sankyo **[var]** |
| [ptPG8pT9k3U](https://youtu.be/ptPG8pT9k3U) | 4e KYU | 82 `tachi-waza-kata-dori-nikyo` | Tachi waza / Kata dori / Nikyo  |
| [sRprJWkXwFE](https://youtu.be/sRprJWkXwFE) | 5e KYU | 64 `tachi-waza-ai-hanmi-katate-dori-ikkyo` | Tachi waza / Ai Hanmi katate dori / Ikkyo  |
| [tqEbgxsl-H8](https://youtu.be/tqEbgxsl-H8) | 4e KYU | 90 `tachi-waza-ushiro-ryote-dori-sankyo` | Tachi waza / Ushiro Ryote dori / Sankyo  |
| [uc0Grd7kpRg](https://youtu.be/uc0Grd7kpRg) | 4e KYU | 89 `tachi-waza-ryote-dori-tenshi-nage` | Tachi waza / Ryote dori / Tenshi nage **[var]** |
| [v9xkRJy7FFQ](https://youtu.be/v9xkRJy7FFQ) | 4e KYU | 149 `suwari-waza-shomen-uchi-irimi-nage` | Suwari waza / Shomen uchi / Irimi nage  |
| [wgQGWFfxJeA](https://youtu.be/wgQGWFfxJeA) | 5e KYU | 66 `tachi-waza-ai-hanmi-katate-dori-irimi-nage` | Tachi waza / Ai Hanmi katate dori / Irimi nage  |
| [x28RBYW8Mt0](https://youtu.be/x28RBYW8Mt0) | 2e KYU | 43 `tachi-waza-ushiro-ryote-dori-juji-garami` | Tachi waza / Ushiro Ryote dori / Juji garami  |
| [x3B16x9PKQc](https://youtu.be/x3B16x9PKQc) | 2e KYU | 188 `hanmi-handachi-waza-katate-dori-gyaku-hanmi-soto-kaiten-nage` | Hanmi Handachi waza / Katate dori (Gyaku hanmi) / Soto kaiten nage  |
| [yKRKAjww4-Q](https://youtu.be/yKRKAjww4-Q) | 2e KYU | 46 `tachi-waza-chudan-tsuki-irimi-nage` | Tachi waza / Chudan tsuki / Irimi nage  |

## Liste 2 — Non appariees ou ambigues (6) — pour revue du mainteneur

### Ambigue : [Nh_8QCAZwwI](https://youtu.be/Nh_8QCAZwwI) (grade 3e KYU) — Ude kime nage
- Le catalogue place la meme video a deux endroits : « Katate ryote dori » (3e kyu) et « katate dori (Gyaku hanmi) » (index par attaque).
- Deux mouvements candidats, tous deux valides dans le referentiel :
  - 152 `tachi-waza-katate-ryote-dori-ude-kime-nage` — Tachi waza / Katate ryote dori / Ude kime nage
  - 79 `tachi-waza-katate-dori-gyaku-hanmi-ude-kime-nage` — Tachi waza / Katate dori (Gyaku hanmi) / Ude kime nage
- **Decision mainteneur** : rattacher a l'un des deux (ou aux deux ?) — la video ne peut financer qu'un rattachement unique dans `mouvements[].videos`.

### Non appariee : [0vOxybyieAU](https://youtu.be/0vOxybyieAU) (grade 2e KYU)
- Contexte(s) catalogue : [grade/2e KYU] TACHI WAZA / Toutes les attaques / Kokyu (exemple 1 - exemple 2)
- attaque inconnue: Toutes les attaques
- Pourquoi : attaque catalogue = « Toutes les attaques » (pas une attaque nommee) ET technique « Kokyu » ambiguë (referentiel : Kokyu hoo *et* Kokyu nage). Aucune video de Kokyu nommee d'ailleurs dans le catalogue.

### Non appariee : [BVvEhAbz3Vs](https://youtu.be/BVvEhAbz3Vs) (grade 3e KYU)
- Contexte(s) catalogue : [grade/3e KYU] TACHI WAZA / Ryote dori / Shiho nage ; [attaque] TACHI WAZA / Ryote dori / Shiho nage
- aucun mouvement (('tachi-waza', 'ryote-dori', 'shihoo-nage')) — ctx [grade/3e KYU] TACHI WAZA / Ryote dori / Shiho nage
- Pourquoi : le referentiel n'a pas de mouvement Tachi waza / Ryote dori / Shihoo nage (il existe Tachi waza / Ryote dori / Koshi nage #166 et / Kokyu nage #192, mais pas Shihoo nage sous Ryote dori).

### Non appariee : [DgKy9g71eOw](https://youtu.be/DgKy9g71eOw) (grade 2e KYU)
- Contexte(s) catalogue : [grade/2e KYU] TACHI WAZA / katate dori (Gyaku hanmi) / Koshi nage ; [attaque] TACHI WAZA / katate dori (Gyaku hanmi) / Koshi nage
- aucun mouvement (('tachi-waza', 'katate-dori-gyaku-hanmi', 'koshi-nage')) — ctx [grade/2e KYU] TACHI WAZA / katate dori (Gyaku hanmi) / Koshi nage
- Pourquoi : le referentiel n'a pas de mouvement Tachi waza / Katate dori (Gyaku hanmi) / Koshi nage (Koshi nage existe sous Ai Hanmi katate dori #41, Ryote dori #166, Kata dori Men uchi #184, Ushiro katate dori kubi shime #187).

### Non appariee : [VY1dTZCYSpw](https://youtu.be/VY1dTZCYSpw) (grade 3e KYU)
- Contexte(s) catalogue : [grade/3e KYU] TACHI WAZA / Yokomen uchi / Sankyo (omote - ura) ; [attaque] TACHI WAZA / Yokomen uchi / Sankyo
- aucun mouvement (('tachi-waza', 'yokomen-uchi', 'sankyo')) — ctx [grade/3e KYU] TACHI WAZA / Yokomen uchi / Sankyo
- Pourquoi : le referentiel n'a pas de mouvement Tachi waza / Yokomen uchi / Sankyo (il existe Suwari waza / Yokomen uchi / Sankyo #54 — le catalogue place bien la video en TACHI WAZA, 3e kyu et dans l'index).

### Non appariee : [nzpAA12t6pU](https://youtu.be/nzpAA12t6pU) (grade 2e KYU)
- Contexte(s) catalogue : [grade/2e KYU] TACHI WAZA / Toutes les attaques / Kokyu (exemple 1 - exemple 2)
- attaque inconnue: Toutes les attaques
- Pourquoi : attaque catalogue = « Toutes les attaques » (pas une attaque nommee) ET technique « Kokyu » ambiguë (referentiel : Kokyu hoo *et* Kokyu nage). Aucune video de Kokyu nommee d'ailleurs dans le catalogue.

## Videos deja sur le site (3)

| Video id | Mouvement existant | Situation / Attaque / Technique |
|---|---|---|
| i1yBTthM28U | 20 `tachi-waza-kata-dori-men-uchi-ikkyo` | Tachi waza / Kata dori Men uchi / Ikkyo |
| 3P1vJSocCgo | 81 `tachi-waza-kata-dori-ikkyo` | Tachi waza / Kata dori / Ikkyo |
| 1_eExXhiD2w | 150 `suwari-waza-shomen-uchi-ikkyo` | Suwari waza / Shomen uchi / Ikkyo |

## Donnees brutes (pour D1)

- `research/r2/appariement-videos.csv` — 44 lignes (une par video unique) : statut, mouvement cible, contextes catalogue, notes.
- `research/r2/appariement-raw.json` — details par video (contextes, candidats, notes, variantes).
- `research/r2/catalogue-cheminots-entries.json` — les 285 entrees brutes du catalogue (2 sections, avec/sans video).

## Limites

- Appariement strict sur le triple situation+attaque+technique ; aucun appariement flou (distance d'édition) n'a ete accepte.
- Les annotations « (omote) », « (omote - ura) » du catalogue sont ignorees pour l'appariement (elles ne changent pas le triple) ; elles restent visibles dans `technique_raw`.
- Les 2 videos « Kokyu » 2e kyu et les 5 non-appariees demandent une decision humaine avant integration D1.
