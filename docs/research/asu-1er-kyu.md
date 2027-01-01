# Le 1er Kyu ASU a-t-il des techniques propres ?

Ticket [DDorch/aikidoagro#76](https://github.com/DDorch/aikidoagro/issues/76) — carte [#75](https://github.com/DDorch/aikidoagro/issues/75), ticket bloqué par #76 : [#78 « Corriger les progressions ASU en non-cumulatif »](https://github.com/DDorch/aikidoagro/issues/78).

## Question

Le 1er Kyu ASU possède-t-il des techniques qui lui sont propres, au-delà de ce que couvre le 2ème Kyu ? Dans le référentiel (`data/referentiel.json`), les progressions ASU sont actuellement cumulatives (« All previous techniques plus ») et `asu-1er-kyu` liste exactement les mêmes 30 mouvements que `asu-2eme-kyu`. Si la règle « progressions non cumulatives pour toutes les familles » décidée à la session de tracé du 2027-01-01 s'appliquait telle quelle, le 1er Kyu ASU pourrait sembler se vider : d'où cette vérification de la source primaire avant toute suppression.

## Source primaire

[ASU Requirements for Testing and Promotion](https://asu.org/student-handbook/asu-requirements-for-testing-and-promotion/) (student handbook d'Aikido Schools of Ueshiba, mis à jour par résolution du conseil d'administration le 31 mars 2017 et le 30 janvier 2019). La page précise : « test technique requirements have not changed since edition 3 (2011) of the ASU Student Handbook ».

Section « Requirements for Kyu Promotion », gradation ASU telle que publiée :

| Grade | Exigence | Techniques ajoutées |
| --- | --- | --- |
| Rokyu (30 jours / 3 mois) | — | Tenkan ; shomenuchi ikkyo et iriminage ; munetsuki kotegaeshi ; katate dori shihonage ; kokyu tanden ho |
| Gokyu (60 jours / 4 mois) | All previous techniques plus | Shomenuchi nikyo ; kata dori ikkyo and nikyo ; munetsuki kaitennage |
| Yonkyu (60 jours / 4 mois) | All previous techniques plus | Shomenuchi sankyo and yonkyo ; yokomenuchi ikkyo, kotegaeshi and iriminage ; ryote dori tenchinage and shihonage ; katate dori ryote mochi kokyu tanden ho |
| Sankyu (70 jours / 4 mois) | All previous techniques plus | Ushiro ryokata dori ikkyo ; ushiro ryote dori shihonage ; ushiro kubi shime kotegaeshi ; ushiro waza kokyunage |
| Nikyu (80 jours / 6 mois) | All previous techniques plus | Yokomenuchi nikyo, sankyo and yonkyo ; koshinage (shomenuchi, katate dori, yokomenuchi, munetsuki) ; hanmi handachi (katate dori shihonage, ryote dori shihonage) ; suwariwaza (shomenuchi ikkyo, kata dori ikkyo, yokomenuchi ikkyo) |
| **Ikkyu (90 jours / 6 mois)** | **All previous techniques plus** | **Jiyu waza : standing, hanmi handachi, suwariwaza ; tanto dori : munetsuki, shomenuchi, yokomenuchi** |

La source est sans ambiguïté : le 1er Kyu ASU ajoute au cumul des grades précédents deux blocs de contenus qui lui sont propres :

1. **Jiyû-waza** (travail libre) en trois postures : debout (standing), hanmi handachi, suwariwaza. Ce sont des exercices de libre expression, sans technique nommée.
2. **Tanto dori** (défense contre le poignard) contre trois attaques : munetsuki (punch), shomenuchi, yokomenuchi. La source ne précise pas la technique de finition attendu pour chacune — seuls les types d'attaque sont listés.

**Réponse à la question du ticket : oui.** Le 1er Kyu ASU a des exigences qui lui sont propres ; il n'est ni vide, ni identique au 2ème Kyu.

## Constat sur le référentiel actuel

- `asu-1er-kyu` et `asu-2eme-kyu` portent exactement les mêmes 30 mouvements (`122, 123, 124, 134, 137, 150, 161, 168, 18, 183, 191, 200, 203, 204, 205, 208, 215, 217, 218, 220, 241, 52, 62, 67, 69, 70, 73, 81, 82, 89`). Ce n'est correct sous **aucune** lecture : même en conservant la lecture cumulative, le 1er Kyu devrait contenir les 30 mouvements du 2ème Kyu **plus** jiyû-waza et tanto dori.
- Le référentiel ne contient **aucun mouvement de jiyû-waza** (les situations `tachi-waza`, `hanmi-handachi-waza` et `suwari-waza` existent, mais aucun mouvement n'exprime un travail libre ASU).
- La situation `tanto-dori` existe avec 4 mouvements (`tanto-dori-yokomen-uchi-gokyo`, `tanto-dori-yokomen-uchi-shihoo-nage`, `tanto-dori-shomen-uchi-gokyo`, `tanto-dori-shomen-uchi-jyuwaza`), mais ils sont rattachés aux progressions FFAAA/CSDGE (shodan, nidan) et il n'existe **aucune attaque munetsuki** dans le référentiel. La source ASU ne donnant pas les techniques de tanto dori, le rattachement de ces mouvements existants au 1er Kyu ASU reste une interprétation à trancher (ticket #78 / grilling), pas un fait de source.

## Recommandation

**Conserver la progression `asu-1er-kyu` — ne pas la supprimer.** Elle n'est pas vide : la source lui donne des exigences propres (jiyû-waza ×3 postures, tanto dori ×3 attaques). La supprimer effacerait le fait que l'examen du 1er Kyu a un contenu distinct.

Sous la règle non cumulative décidée (carte #75), `asu-1er-kyu` ne listerait que ces contenus propres — et **aucun n'a aujourd'hui de mouvement équivalent dans le référentiel**. Conformément à la règle tracée (« contenus de la page sans mouvement équivalent : relier uniquement l'existant, recenser les lacunes dans la description »), la progression est conservée avec ses lacunes recensées dans la description. C'est le ticket #78 qui arbitrera s'il relie les mouvements tanto dori existants (interprétation) ou seulement s'il recense les lacunes.

Les cinq autres progressions ASU (6ème à 2ème Kyu) sont également concernées par le dé-cumulage : leurs listes deviennent « techniques propres au grade » (le 6ème Kyu, premier grade, est inchangé en contenu).

## Formulation proposée pour les descriptions dé-cumulées

Description commune aux progressions ASU (6ème → 2ème Kyu) :

> Aikido Schools of Ueshiba — techniques propres à cette progression ; la liste n'est pas cumulative, mais l'examen exige aussi les techniques des grades inférieurs, sélectionnables via le filtre de révision. Référence : [ASU Requirements for Testing and Promotion](https://asu.org/student-handbook/asu-requirements-for-testing-and-promotion/)

Description spécifique au 1er Kyu :

> Aikido Schools of Ueshiba — 1er Kyu : jiyû-waza (debout, hanmi handachi, suwariwaza) et tanto dori (munetsuki, shomenuchi, yokomenuchi). Aucun mouvement équivalent du référentiel pour l'instant : lacunes recensées. L'examen exige aussi les techniques des grades inférieurs, sélectionnables via le filtre de révision. Référence : [ASU Requirements for Testing and Promotion](https://asu.org/student-handbook/asu-requirements-for-testing-and-promotion/)

Remarques de vocabulaire (cf. `GLOSSARY.md` et la spécification de consultation) : on parle de **progression** (pas « grade ») et de **source** pour la référence ; la formulation ci-dessus conserve « grade » uniquement là où la source ASU l'emploie pour décrire l'exigence d'examen.

## Limites de la vérification

- La page HTML du student handbook est la version à jour (résolutions du conseil 2017 et 2019) et sert de source primaire. La carte PDF de référence rapide ([ASU Test Techniques Quick Reference Card](https://asu.org/wp-content/uploads/2016/09/ASU-Test-Techniques-Card.pdf)) n'a pas pu être extraite dans cet environnement (type de contenu non supporté) ; la page elle-même atteste que les exigences techniques n'ont pas changé depuis l'édition 3 (2011), ce qui couvre la cohérence avec le PDF.
- La version espagnole du handbook ([Requisitos de ASU para Pruebas y Promociones](https://asu.org/student-handbook/requisitos-de-asu-para-pruebas-y-promociones/)) n'a pas été lue : la version anglaise mise à jour par le conseil fait foi.