# Décryptage du tableau d'examens officiel du Hombudô — mapping au référentiel

Recherche du ticket [#77](https://github.com/DDorch/aikidoagro/issues/77) (carte
[#75](https://github.com/DDorch/aikidoagro/issues/75)). Question : que contient
le tableau d'examens officiel du Hombudô grade par grade (5ème → 1er Kyu), et
quels mouvements de `data/referentiel.json` y correspondent ?

## Sources

- **Source primaire EN** : [Aikikai Hombudô — Examination Guidelines](https://aikikai.or.jp/eng/hombudojo/grading/) (récupérée le 2027-01-01).
- **Source primaire JP** : [合気会 Hombu Dojo — 昇級・昇段審査要項](https://aikikai.or.jp/hombudojo/grading/) (même tableau, en japonais ; lien trouvé depuis la page d'accueil [hombudojo](https://aikikai.or.jp/hombudojo/)).
- **Référentiel local** : `data/referentiel.json` (6 situations, 21 attaques, 27 techniques, 269 mouvements, 21 progressions) à `main` (bd077c7).

## Méthode

L'extraction Markdown automatisée de la page EN tronque et désaligne le
tableau (symptôme signalé dans le ticket). Contournement : parsing du **HTML
brut** des deux pages avec respect des attributs `colspan`, puis recoupement
cellule par cellule entre la version EN et la version JP. Les deux versions
donnent une structure identique (14 colonnes : grade, jours de pratique, puis
12 familles de techniques) — la grille ci-dessous est donc doublement attestée.

Légende posturale du tableau officiel : `zagi` (座技) = technique assise
(suwari-waza) ; `半身半立` (hanmi-handachi) = assis/debout ; `立技` (tachi waza)
= debout. Cellules sans mention de posture : posture non précisée par le
tableau (ambiguïté A1).

## 1. Grille reconstituée (colonnes = familles de techniques)

### 5ème Kyu — 30 jours de pratique (入会後30日以上)

| Famille | Contenu du tableau |
|---|---|
| Ikkyo | shomen-uchi (正面打) |
| Nikyo → Gokyo | — (cellule colspan vide) |
| Shihō-nage | katatedori (片手取) |
| Irimi-nage | shomen-uchi (正面打) |
| Kote-gaeshi → Jiyū-waza | — (colspan vide) |
| Kokyū-hō | zagi (座技) |

### 4ème Kyu — 40 jours après le 5ème Kyu

| Famille | Contenu du tableau |
|---|---|
| Ikkyo | shomen-uchi (正面打) |
| Nikyo | kata-dori (肩取) |
| Sankyo → Gokyo | — (colspan vide) |
| Shihō-nage | yokomen-uchi (横面打) |
| Irimi-nage | shomen-uchi (正面打) |
| Kote-gaeshi → Jiyū-waza | — (colspan vide) |
| Kokyū-hō | zagi (座技) |

### 3ème Kyu — 50 jours après le 4ème Kyu

| Famille | Contenu du tableau |
|---|---|
| Ikkyo, Nikyo, Sankyo, Yonkyo | shomen-uchi, **zagi et tachi waza** (正面打・座技および立技) — cellule colspan=4 commune |
| Gokyo | — |
| Shihō-nage | ryōte-dori (両手取), yokomen-uchi (横面打) |
| Irimi-nage | shomen-uchi (正面打), tsuki (突) |
| Kote-gaeshi | shomen-uchi (正面打), tsuki (突) |
| Kaiten-nage | — |
| Tenchi-nage | ryōte-dori (両手取) |
| Jiyū-waza | — |
| Kokyū-hō | zagi (座技) |

### 2ème Kyu — 50 jours après le 3ème Kyu

| Famille | Contenu du tableau |
|---|---|
| Ikkyo, Nikyo, Sankyo, Yonkyo | shomen-uchi (zagi et tachi waza) ; kata-dori (zagi et tachi waza) — colspan=4 commun |
| Gokyo | — |
| Shihō-nage | katatedori, **hanmi-handachi** (片手取・半身半立) |
| Irimi-nage | shomen-uchi ; tsuki (**tachi waza**) ; katatedori |
| Kote-gaeshi | shomen-uchi ; tsuki (**tachi waza**) ; katatedori |
| Kaiten-nage | kata-dori (片手取) |
| Tenchi-nage | ryōte-dori (両手取) |
| Jiyū-waza | kata-dori (片手取) |
| Kokyū-hō | zagi (座技) |

### 1er Kyu — 60 jours après le 2ème Kyu

| Famille | Contenu du tableau |
|---|---|
| Ikkyo, Nikyo, Sankyo, Yonkyo | shomen-uchi (zagi et tachi) ; yokomen-uchi (zagi et tachi) ; kata-dori (zagi et tachi) ; ushiro-ryōte-dori (後両手取, sans mention de posture) — colspan=4 commun |
| Gokyo | yokomen-uchi (横面打, sans mention de posture) |
| Shihō-nage | katatedori (片手取), ryōte-dori (両手取) + icône `hanmi.svg`/`kakko1.svg`, alt « 半身半立および立技 » (hanmi-handachi et tachi waza) |
| Irimi-nage | shomen-uchi ; tsuki ; katatedori |
| Kote-gaeshi | shomen-uchi ; tsuki ; katatedori |
| Kaiten-nage | shomen-uchi ; tsuki ; katatedori |
| Tenchi-nage | ryōte-dori (両手取) |
| Jiyū-waza | kata-dori (片手取), ryōte-dori (両手取), morote-dori (諸手取) |
| Kokyū-hō | zagi **et tachi waza** (座技・立技) |

Notes de bas de tableau (EN/JP concordantes) : « Morotedori is two hands
holding one hand » (諸手取 = une main tenant deux… en fait les deux mains sur
une main) ; « continue the same technique, left and right, ura and omote,
until the examiner says stop ». Grades dan (hors périmètre kyu) : 1er Dan =
techniques à mains nues (zagi, hanmi-handachi, tachi) pour shōmen-uchi,
yokomen-uchi, tsuki, toutes les prises d'épaules/coudes/col/poignets/mains et
les prises de dos ; 2e Dan + tantō-dori et futari-gake ; 3e Dan + tachi-dori,
jō-dori, tanin-zugake ; 4e Dan + jiyū-waza et dissertation.

## 2. Mapping au référentiel (`data/referentiel.json`)

Convention : `katatedori`/`katadori` → attaques `katate-dori-gyaku-hanmi`
(alias « Katate dori ») **et/ou** `ai-hanmi-katate-dori` (le tableau ne
précise pas laquelle — ambiguïté A2) ; `tsuki` → `chudan-tsuki` et/ou
`jodan-tsuki` (A3) ; `kaiten-nage` → `soto-kaiten-nage` et/ou
`uchi-kaiten-nage` (A4) ; `morote-dori` → `katate-ryote-dori` (A5) ;
`zagi` → `suwari-waza`, `tachi waza` → `tachi-waza`, `hanmi-handachi` →
`hanmi-handachi-waza`. Libellé des mouvements = champ `legacyTitle`
(situation, attaque, technique).

### 5ème Kyu

| Cellule du tableau | Mouvements du référentiel |
|---|---|
| Ikkyo × shomen-uchi (posture non précisée) | `suwari-waza-shomen-uchi-ikkyo` (Suwari waza, Shomen uchi, Ikkyo) ; `tachi-waza-shomen-uchi-ikkyo` (Tachi waza, Shomen uchi, Ikkyo) |
| Shihō-nage × katatedori (posture non précisée) | `tachi-waza-katate-dori-gyaku-hanmi-shihoo-nage` (Tachi waza, Katate dori, Shihoo nage) ; `tachi-waza-ai-hanmi-katate-dori-shihoo-nage` (Tachi waza, Ai Hanmi katate dori, Shihoo nage) ; `hanmi-handachi-waza-katate-dori-gyaku-hanmi-shihoo-nage` (Hanmi Handachi waza, Katate dori, Shihoo nage) |
| Irimi-nage × shomen-uchi (posture non précisée) | `suwari-waza-shomen-uchi-irimi-nage` ; `tachi-waza-shomen-uchi-irimi-nage` ; `hanmi-handachi-waza-shomen-uchi-irimi-nage` |
| Kokyū-hō × zagi | `suwari-waza-ryote-dori-kokyu-hoo` (Suwari waza, Ryote dori, Kokyu ho) — posture conforme, mais le référentiel ajoute une attaque (ryote-dori) que le tableau ne nomme pas (L5) |

### 4ème Kyu

| Cellule du tableau | Mouvements du référentiel |
|---|---|
| Ikkyo × shomen-uchi | `suwari-waza-shomen-uchi-ikkyo` ; `tachi-waza-shomen-uchi-ikkyo` |
| Nikyo × kata-dori | `suwari-waza-kata-dori-nikyo` (Suwari waza, Kata dori, Nikyo) ; `tachi-waza-kata-dori-nikyo` (Tachi waza, Kata dori, Nikyo) |
| Shihō-nage × yokomen-uchi | `tachi-waza-yokomen-uchi-shihoo-nage` ; `hanmi-handachi-waza-yokomen-uchi-shihoo-nage` |
| Irimi-nage × shomen-uchi | `suwari-waza-shomen-uchi-irimi-nage` ; `tachi-waza-shomen-uchi-irimi-nage` ; `hanmi-handachi-waza-shomen-uchi-irimi-nage` |
| Kokyū-hō × zagi | `suwari-waza-ryote-dori-kokyu-hoo` (cf. L5) |

### 3ème Kyu

| Cellule du tableau | Mouvements du référentiel |
|---|---|
| Ikkyo/Nikyo/Sankyo/Yonkyo × shomen-uchi (zagi + tachi) | suwari-waza-shomen-uchi-{ikkyo, nikyo, sankyo, yonkyo} (4) + tachi-waza-shomen-uchi-{ikkyo, nikyo, sankyo, yonkyo} (4) — **8 mouvements, tous présents** |
| Shihō-nage × ryōte-dori | `tachi-waza-ryote-dori-shihoo-nage` ; `hanmi-handachi-waza-ryote-dori-shihoo-nage` |
| Shihō-nage × yokomen-uchi | `tachi-waza-yokomen-uchi-shihoo-nage` ; `hanmi-handachi-waza-yokomen-uchi-shihoo-nage` |
| Irimi-nage × shomen-uchi | `suwari-waza-shomen-uchi-irimi-nage` ; `tachi-waza-shomen-uchi-irimi-nage` |
| Irimi-nage × tsuki | `tachi-waza-chudan-tsuki-irimi-nage` ; `tachi-waza-jodan-tsuki-irimi-nage` — pas de version suwari-waza (A3/L2) |
| Kote-gaeshi × shomen-uchi | `suwari-waza-shomen-uchi-kote-gaeshi` ; `tachi-waza-shomen-uchi-kote-gaeshi` |
| Kote-gaeshi × tsuki | `tachi-waza-chudan-tsuki-kote-gaeshi` ; `tachi-waza-jodan-tsuki-kote-gaeshi` — pas de version suwari (A3/L2) |
| Tenchi-nage × ryōte-dori | `tachi-waza-ryote-dori-tenchi-nage` |
| Kokyū-hō × zagi | `suwari-waza-ryote-dori-kokyu-hoo` (cf. L5) |

### 2ème Kyu

| Cellule du tableau | Mouvements du référentiel |
|---|---|
| Ikkyo/Nikyo/Sankyo/Yonkyo × shomen-uchi (zagi + tachi) | suwari-waza-shomen-uchi-{ikkyo, nikyo, sankyo, yonkyo} + tachi-waza-shomen-uchi-{ikkyo, nikyo, sankyo, yonkyo} (8) |
| Ikkyo/Nikyo/Sankyo/Yonkyo × kata-dori (zagi + tachi) | suwari-waza-kata-dori-{ikkyo, nikyo, sankyo, yonkyo} + tachi-waza-kata-dori-{ikkyo, nikyo, sankyo, yonkyo} (8) |
| Shihō-nage × katatedori (hanmi-handachi) | `hanmi-handachi-waza-katate-dori-gyaku-hanmi-shihoo-nage` — **correspondance exacte** sur la posture |
| Irimi-nage × shomen-uchi (tachi) | `tachi-waza-shomen-uchi-irimi-nage` |
| Irimi-nage × tsuki (tachi) | `tachi-waza-chudan-tsuki-irimi-nage` ; `tachi-waza-jodan-tsuki-irimi-nage` |
| Irimi-nage × katatedori (posture non précisée) | `tachi-waza-katate-dori-gyaku-hanmi-irimi-nage` ; `tachi-waza-ai-hanmi-katate-dori-irimi-nage` (+ variantes suwari/hanmi gyaku-hanmi presentes mais posture non exigée par la cellule) |
| Kote-gaeshi × shomen-uchi (tachi) | `tachi-waza-shomen-uchi-kote-gaeshi` |
| Kote-gaeshi × tsuki (tachi) | `tachi-waza-chudan-tsuki-kote-gaeshi` ; `tachi-waza-jodan-tsuki-kote-gaeshi` |
| Kote-gaeshi × katatedori (posture non précisée) | `tachi-waza-katate-dori-gyaku-hanmi-kote-gaeshi` ; `tachi-waza-ai-hanmi-katate-dori-kote-gaeshi` |
| Kaiten-nage × kata-dori | `hanmi-handachi-waza-kata-dori-soto-kaiten-nage` **seul** — pas de tachi/suwari, pas de uchi-kaiten (L1) |
| Tenchi-nage × ryōte-dori | `tachi-waza-ryote-dori-tenchi-nage` |
| Jiyū-waza × kata-dori | **lacune** : aucun mouvement `jyuwaza` × kata-dori (L3) |
| Kokyū-hō × zagi | `suwari-waza-ryote-dori-kokyu-hoo` (cf. L5) |

### 1er Kyu

| Cellule du tableau | Mouvements du référentiel |
|---|---|
| Ikkyo/Nikyo/Sankyo/Yonkyo × shomen-uchi (zagi + tachi) | suwari-waza-shomen-uchi-{ikkyo, nikyo, sankyo, yonkyo} + tachi-waza-shomen-uchi-{ikkyo, nikyo, sankyo, yonkyo} (8) |
| Idem × yokomen-uchi (zagi + tachi) | suwari-waza-yokomen-uchi-{ikkyo, nikyo, sankyo, yonkyo} + tachi-waza-yokomen-uchi-{ikkyo, nikyo, sankyo, yonkyo} (8) |
| Idem × kata-dori (zagi + tachi) | suwari-waza-kata-dori-{ikkyo, nikyo, sankyo, yonkyo} + tachi-waza-kata-dori-{ikkyo, nikyo, sankyo, yonkyo} (8) |
| Idem × ushiro-ryōte-dori (posture non précisée) | tachi-waza-ushiro-ryote-dori-{ikkyo, nikyo, sankyo, yonkyo} (4) ; **pas de versions suwari-waza** (L4) |
| Gokyo × yokomen-uchi (posture non précisée) | `suwari-waza-yokomen-uchi-gokyo` ; `tachi-waza-yokomen-uchi-gokyo` |
| Shihō-nage × katatedori (icône hanmi + tachi) | `tachi-waza-katate-dori-gyaku-hanmi-shihoo-nage` ; `tachi-waza-ai-hanmi-katate-dori-shihoo-nage` ; `hanmi-handachi-waza-katate-dori-gyaku-hanmi-shihoo-nage` |
| Shihō-nage × ryōte-dori (icône hanmi + tachi) | `tachi-waza-ryote-dori-shihoo-nage` ; `hanmi-handachi-waza-ryote-dori-shihoo-nage` |
| Irimi-nage × shomen-uchi | `suwari-waza-shomen-uchi-irimi-nage` ; `tachi-waza-shomen-uchi-irimi-nage` ; `hanmi-handachi-waza-shomen-uchi-irimi-nage` |
| Irimi-nage × tsuki | `tachi-waza-chudan-tsuki-irimi-nage` ; `tachi-waza-jodan-tsuki-irimi-nage` (A3) |
| Irimi-nage × katatedori | `suwari-waza-katate-dori-gyaku-hanmi-irimi-nage` ; `suwari-waza-ai-hanmi-katate-dori-irimi-nage` ; `tachi-waza-katate-dori-gyaku-hanmi-irimi-nage` ; `tachi-waza-ai-hanmi-katate-dori-irimi-nage` ; `hanmi-handachi-waza-katate-dori-gyaku-hanmi-irimi-nage` |
| Kote-gaeshi × shomen-uchi | `suwari-waza-shomen-uchi-kote-gaeshi` ; `tachi-waza-shomen-uchi-kote-gaeshi` ; `hanmi-handachi-waza-shomen-uchi-kote-gaeshi` |
| Kote-gaeshi × tsuki | `tachi-waza-chudan-tsuki-kote-gaeshi` ; `tachi-waza-jodan-tsuki-kote-gaeshi` (A3) |
| Kote-gaeshi × katatedori | `suwari-waza-katate-dori-gyaku-hanmi-kote-gaeshi` ; `tachi-waza-katate-dori-gyaku-hanmi-kote-gaeshi` ; `tachi-waza-ai-hanmi-katate-dori-kote-gaeshi` ; `hanmi-handachi-waza-katate-dori-gyaku-hanmi-kote-gaeshi` |
| Kaiten-nage × shomen-uchi | `tachi-waza-shomen-uchi-soto-kaiten-nage` ; `tachi-waza-shomen-uchi-uchi-kaiten-nage` |
| Kaiten-nage × tsuki | `tachi-waza-{chudan,jodan}-tsuki-{soto,uchi}-kaiten-nage` (4) (A3/A4) |
| Kaiten-nage × katatedori | `tachi-waza-katate-dori-gyaku-hanmi-soto-kaiten-nage` ; `hanmi-handachi-waza-katate-dori-gyaku-hanmi-soto-kaiten-nage` ; `tachi-waza-katate-dori-gyaku-hanmi-uchi-kaiten-nage` ; `hanmi-handachi-waza-katate-dori-gyaku-hanmi-uchi-kaiten-nage` ; `tachi-waza-ai-hanmi-katate-dori-uchi-kaiten-nage` ; `hanmi-handachi-waza-katate-dori-gyaku-hanmi-uchi-kaiten-nage` — **pas de soto-kaiten-nage en ai-hanmi** (A4) |
| Tenchi-nage × ryōte-dori | `tachi-waza-ryote-dori-tenchi-nage` |
| Jiyū-waza × kata-dori, ryōte-dori, morote-dori | **lacune** : les 4 mouvements `jyuwaza` existants sont tachi-waza × shomen-uchi, tachi-waza × ushiro-ryote-dori, tachi-waza × niningake, tanto-dori × shomen-uchi — aucun avec kata-dori/ryōte-dori/morote-dori (L3) |
| Kokyū-hō × zagi et tachi | zagi : `suwari-waza-ryote-dori-kokyu-hoo` ; tachi : `tachi-waza-katate-dori-gyaku-hanmi-kokyu-hoo`, `tachi-waza-katate-ryote-dori-kokyu-hoo` — attaques non précisées par le tableau (L5) |

Tous les slugs cités ci-dessus ont été vérifiés existants dans
`data/referentiel.json` (269 mouvements, `main` bd077c7).

## 3. Lacunes (contenu du tableau sans mouvement équivalent)

- **L1 — Kaiten-nage × kata-dori (2ème Kyu)** : le référentiel ne connaît que
  `hanmi-handachi-waza-kata-dori-soto-kaiten-nage`. Pas de version tachi, pas
  de version suwari, pas de uchi-kaiten-nage depuis kata-dori.
- **L2 — Irimi-nage et Kote-gaeshi × tsuki en zagi (3ème Kyu)** : le tableau
  ne restreint pas la posture pour ces cellules (le « zagi and tachi waza »
  explicite ne porte que sur la cellule colspan ikkyo→yonkyo) ; or le
  référentiel ne comporte **aucun** mouvement suwari-waza × tsuki. Si le
  zagi est attendu ici, c'est une lacune ; sinon (lecture tachi seule) il n'y
  a pas de lacune — voir ambiguïté A6.
- **L3 — Jiyū-waza (2ème Kyu × kata-dori ; 1er Kyu × kata-dori, ryōte-dori,
  morote-dori)** : aucun mouvement de nature `jyuwaza` avec ces attaques. Les
  jiyū-waza du référentiel portent sur shomen-uchi, ushiro-ryote-dori,
  niningake, tanto-dori/shomen-uchi.
- **L4 — Ikkyo→Yonkyo × ushiro-ryōte-dori (1er Kyu) en zagi** : pas de
  versions suwari-waza (le tableau ne précise pas la posture pour cette
  attaque ; voir A6).
- **L5 — Kokyū-hō « pur »** : les cellules Kokyū-hō du tableau ne nomment que
  une posture (zagi aux kyu 5→2, zagi + tachi au 1er Kyu), sans attaque. Les
  trois mouvements `kokyu-hoo` du référentiel sont tous armés
  (ryote-dori, katate-dori gyaku-hanmi, katate-ryote-dori). Aucun mouvement
  de kokyū-hō « sans attaque » n'existe ; la correspondance existante
  (`suwari-waza-ryote-dori-kokyu-hoo` pour la colonne « zagi ») ajoute une
  attaque que la source ne mentionne pas.

Hors périmètre kyu (mentionnées pour contexte) : les contenus 1er→4e Dan
(tantō-dori, futari-gake, tachi-dori, jō-dori, tanin-zugake) ne sont pas
mappés ; le référentiel possède bien des situations `tanto-dori` et `jo-dori`
mais pour d'autres progressions.

## 4. Ambiguïtés

- **A1 — Posture non précisée** : les cellules 5ème/4ème Kyu (ikkyo, shihō,
  irimi) et plusieurs cellules du 1er Kyu (ushiro-ryōte-dori, gokyo ×
  yokomen-uchi, irimi/kote/kaiten × shomen-uchi/tsuki/katatedori) ne disent
  pas dans quelle posture les techniquer. Le référentiel propose souvent
  plusieurs postures ; le choix de la progression (ex. tachi pour le 5ème
  Kyu existant) est donc un arbitrage, pas une contrainte de la source.
- **A2 — « katatedori » générique** : le référentiel découpe la prise en
  `katate-dori-gyaku-hanmi` (alias « Katate dori ») et
  `ai-hanmi-katate-dori`. Le tableau officiel ne dit jamais laquelle ; les
  deux sont des candidats plausibles pour chaque cellule « katatedori ».
- **A3 — « tsuki »** : le tableau dit simplement 突/tsuki ; le référentiel
  distingue `chudan-tsuki` et `jodan-tsuki`. Les deux sont des candidats.
- **A4 — « kaiten-nage »** : le tableau ne précise ni soto ni uchi. Le
  référentiel a `soto-kaiten-nage` (6 mouvements) et `uchi-kaiten-nage` (10).
  Fait notable : il n'existe **pas** de soto-kaiten-nage en ai-hanmi
  (contrairement à l'uchi).
- **A5 — « morote-dori »** : la note de bas de page dit « two hands holding
  one hand » ; le ticket/référentiel conventionne
  `katate-ryote-dori` (« Katate ryote dori ») pour morote-dori. Cohérent mais
  à confirmer par le mainteneur (le terme could aussi recouvrir `ryote-dori`
  selon les écoles).
- **A6 — Portée du « (zagi and tachi waza) »** : dans la cellule colspan=4
  ikkyo→yonkyo des grades 3→1, la mention de posture porte sur shomen-uchi /
  yokomen-uchi / kata-dori mais **pas** sur « ushiro ryotedori » (1er Kyu) ;
  on ne sait pas si les attaques sans mention sont limitées au tachi ou
  ouvertes à toutes les postures (cf. L2, L4).
- **A7 — Colonne Kokyū-hō « zagi »** : à lire soit « kokyū-hō exécuté en
  zagi », soit « techniques assises » au sens large. La lecture retenue ici
  est la première (cohérente avec la colonne dédiée kokyū-hō), mais la seconde
  n'est pas exclue par la source.
- **A8 — Lecture des colspan** : la cellule colspan=4 « Shomen-uchi (zagi and
  tachi waza) » s'étendant sur ikkyo→yonkyo se lit naturellement « pour
  chacune des quatre familles, shomen-uchi en zagi et en tachi » ; une lecture
  alternative (« la famille shomen-uchi dans son ensemble ») n'apporte rien de
  vérifiable et a été écartée.

## 5. Conformité de la progression existante « hombu-dojo-5eme-kyu »

La progression porte 4 mouvements (champ `progressions` des mouvements) :

| Mouvement | Verdict vs tableau officiel 5ème Kyu |
|---|---|
| `tachi-waza-shomen-uchi-ikkyo` | **Conforme** — cellule Ikkyo × shomen-uchi. Le tableau ne précise pas la posture (A1) ; le choix tachi est un arbitrage licite. |
| `tachi-waza-shomen-uchi-irimi-nage` | **Conforme** — cellule Irimi-nage × shomen-uchi, même remarque posture. |
| `tachi-waza-katate-dori-gyaku-hanmi-shihoo-nage` | **Conforme** — cellule Shihō-nage × katatedori. Le gyaku-hanmi est l'un des deux katatedori possibles (A2) ; la posture tachi est un arbitrage (A1). |
| `suwari-waza-ryote-dori-kokyu-hoo` | **Conforme sur la posture, écart sur l'attaque** — la colonne Kokyū-hō du 5ème Kyu dit seulement « zagi » (座技) : la posture suwari est correcte, mais l'attaque ryote-dori est un ajout du référentiel que la source ne mentionne pas (L5/A7). |

Aucun mouvement manquant par rapport aux 4 cellules non vides du 5ème Kyu
(ikkyo, shihō-nage, irimi-nage, kokyū-hō) : la progression couvre bien les 4
familles, une representative chacune.

## 6. Pistes pour les tickets suivants (#79, #81)

1. Pour chaque grade, la liste des mouvements mappés ci-dessus donne le
   périmètre brut des progressions `hombu-dojo-4eme-kyu` →
   `hombu-dojo-1er-kyu` à créer (#81) ; les décisions A1/A2/A3/A4 (posture,
   variante de katatedori, tsuki chudan/jodan, soto/uchi) doivent être
   tranchées par le mainteneur grade par grade (#79).
2. Les lacunes L1–L5 seront recensées en description, pas créées (volonté
   explicite du ticket).
3. La progression 5ème Kyu existante pourrait être complétée d'une note de
   source pointant vers ce document.