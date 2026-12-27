# Rapport de migration SPIP

Produit par `scripts/migrate-spip.mjs` à partir de `material_old_spip_website/aikidoagro.sql`.
Sorties : `data/referentiel.json`, `docs/import/club/`, ce rapport.

## Comptages

| Élément | Attendu (spécification) | Obtenu |
| --- | --- | --- |
| Articles rubrique Techniques | 159 | 159 |
| Mouvements après fusion | 157 | 157 |
| Techniques | 21 | 21 |
| Attaques | 17 | 17 |
| Situations | 6 (dont Jo dori sans mouvement) | 6 (Jo dori sans mouvement) |
| Progressions | 15 | 15 |
| Sources | 9 (marqueur « Aucune référence » exclu) | 9 |
| Occurrences vidéo brutes | 218 | 218 |
| Identifiants YouTube distincts | 175 | 175 |
| Enregistrements vidéo | 216 | 216 |
| URL vidéo distinctes | 214 | 214 |
| Mouvements sans vidéo | 8 | 49, 51, 59, 60, 63, 105, 190, 193 |
| Mouvements à vidéo générale seule | 9 | 9 |
| Descriptions de mouvements | 73 | 73 |
| Descriptions de mots-clés | 23 dont le marqueur | 20 dans le JSON + 2 réduites à leur URL (reprises dans source.url) + 1 note de curation ci-dessous |
| Brouillons du club | 5 | 5 |

## Fusions et corrections

- Fusion 154/180/203 en un seul mouvement (ID principal 154, `legacyIds` 154, 180, 203) ; vidéos dédoublonnées par URL normalisée.
- Article 201 : tag technique Ikkyo (4) corrigé en Nikyo (13).
- Article 190 : sans tag ; situation (Tachi waza) et attaque (Shomen uchi) reconstruites depuis le titre ; nature jyuwaza.
- Articles 190, 193, 197 : nature jyuwaza, sans technique.
- Article 145 (Shikko) : nature exercice.
- Libellé « Katate dori (Gyaku hamni) » corrigé en « Katate dori (Gyaku hanmi) ».
- Fautes de titre corrigées dans les titres générés, non propagées comme alias : « lkkyo » → Ikkyo, « Ushi kaiten nage » → Uchi kaiten nage.

## Alias migrés

| Entité | Alias | Mouvements concernés |
| --- | --- | --- |
| Shihoo nage | Shiho nage | 24, 35, 62, 109, 113, 126, 139 |
| Katate dori (Gyaku hanmi) | Katate dori | 31, 32, 33, 34, 59, 60, 67, 68, 72, 74, 75, 76, 77, 78, 79, 80, 106, 160, 161, 162, 163, 164, 176, 188, 202 |
| (Mae) Ryo kata dori | Mae Ryo kata dori | 49 |
| (Mae) Ryo kata dori | Ryo Kata dori | 50, 51 |
| Kokyu hoo | Kokyu ho | 71 |
| Nikyo | Nikkyo | 74, 82 |
| Hanmi Handachi waza | Hanmi hantachi waza | 174, 175, 189, 202 |
| Ushiro Ryo Kata dori | Ushiro ryokata dori | 174, 175, 185, 189 |
| (Mae) Ryo kata dori | Ryokata dori | 178, 179 |
| Ushiro katate dori kubi shime | Ushiro katate kubi shime | 186, 187 |
| Soto kaiten nage | Sotokaiten nage | 188 |

## Note de curation « Aucune référence »

Le mot-clé SPIP 43 « Aucune référence » n'est pas une source (décision du ticket modèle). Sa note : « Aucune référence n'a été trouvée pour cette technique. ». Elle est conservée ici, hors du modèle public.

## Vidéos

- Identité d'une vidéo : (identifiant YouTube, horodatage `start`). URL normalisée `https://www.youtube.com/watch?v=<id>` avec `&t=<start>` ; paramètres de suivi (`si`, etc.) écartés.
- `generique: true` uniquement pour Kg0qELpCIGA (film Tissier « Aïkido fondamental »).
- Variantes omote/ura renseignées uniquement lorsque le texte du corpus les nomme explicitement.

## Anomalies rencontrées

- Article 190 : sans tag, situation et attaque reconstruites depuis le titre « Tachi waza, Shomen uchi, Jyuwaza ».
- Article 201 : tag technique Ikkyo (4) corrigé en Nikyo (13), conformément au titre « Suwari waza, Kata dori, Nikyo ».

## Hors périmètre (non migré)

- Actualités (25 billets publiés 2015–2024), brochures, fiches d'inscription, pages contact et auteurs.
- Aucune table d'anciennes URL, aucune redirection (décision Q5-C) ; l'ancien site reste l'archive.
