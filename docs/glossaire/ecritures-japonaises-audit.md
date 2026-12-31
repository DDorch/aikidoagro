# Audit des écritures japonaises — glossaire public

Trace d'audit générée depuis `data/glossaire.json` (étape 4 de la spec
[`docs/glossaire/specification-page-glossaire.md`](specification-page-glossaire.md))
— liste de relecture des écritures japonaises. Une ligne par écriture : terme,
écriture, origine, source, statut.

## Méthode

- **Amorçage** : kanji relevés dans le `GLOSSARY.md` réduit et dans le
  `GLOSSARY.md` d'avant réduction (`git show 437b7cc:GLOSSARY.md`), entrées
  déplacées au glossaire public comprises (rôles tori/uke/ukemi, Praxis
  dojo/keikogi/tatami, théorie atemi, dori générique, familles
  waza/katame/nage, kamae). Aucune écriture inventée : un terme sans écriture
  attestée dans le GLOSSARY.md ni dans Wikipédia reste à `null`.
- **Référence sûre** : Wikipédia — [ja.wikipedia.org](https://ja.wikipedia.org/wiki/%E5%90%88%E6%B0%97%E9%81%93)
  d'abord, fr.wikipedia.org et autres wikis en repli. Aucune écriture n'est
  citée sans avoir été vue sur la page Wikipédia référencée.
- **Statuts** : `verifiee` = écriture vue sur la page citée (affichée par la
  page) ; `a_valider` = non confirmable (non affichée, non purgée). L'origine
  `corpus` (aikido, tenkan) est inchangée : kanji attestés dans le corpus.
- Généré le 2026-12-31 depuis `data/glossaire.json` (champ `ecriture_japonaise`).

## Écritures (37 : 2 corpus, 35 web — 37 verifiees, 0 a valider)

| Terme | Écriture | Origine | Source | Statut |
|---|---|---|---|---|
| atemi | 当身 | web | [ja.wikipedia.org — 当身](https://ja.wikipedia.org/wiki/%E5%BD%93%E8%BA%AB) | verifiee |
| chudan tsuki | 中段突き | web | [fr.wikipedia.org — Techniques d'aïkido](https://fr.wikipedia.org/wiki/Techniques_d%27a%C3%AFkido) | verifiee |
| jodan tsuki | 上段突き | web | [fr.wikipedia.org — Techniques d'aïkido](https://fr.wikipedia.org/wiki/Techniques_d%27a%C3%AFkido) | verifiee |
| kata dori men uchi | 肩取り面打ち | web | [fr.wikipedia.org — Techniques d'aïkido](https://fr.wikipedia.org/wiki/Techniques_d%27a%C3%AFkido) | verifiee |
| shomen uchi | 正面打ち | web | [ja.wikipedia.org — 合気道](https://ja.wikipedia.org/wiki/%E5%90%88%E6%B0%97%E9%81%93) | verifiee |
| yokomen uchi | 横面打ち | web | [ja.wikipedia.org — 合気道](https://ja.wikipedia.org/wiki/%E5%90%88%E6%B0%97%E9%81%93) | verifiee |
| aikido | 合氣道 | corpus | aikido-student-manual_aikido association of America.pdf, p. 1 | verifiee |
| dojo | 道場 | web | [ja.wikipedia.org — 道場](https://ja.wikipedia.org/wiki/%E9%81%93%E5%A0%B4) | verifiee |
| gi | 稽古着 | web | [ja.wikipedia.org — 合気道](https://ja.wikipedia.org/wiki/%E5%90%88%E6%B0%97%E9%81%93) | verifiee |
| tatami | 畳 | web | [ja.wikipedia.org — 畳](https://ja.wikipedia.org/wiki/%E7%95%B3) | verifiee |
| tegatana | 手刀 | web | [ja.wikipedia.org — 合気道](https://ja.wikipedia.org/wiki/%E5%90%88%E6%B0%97%E9%81%93) | verifiee |
| irimi | 入身 | web | [ja.wikipedia.org — 合気道](https://ja.wikipedia.org/wiki/%E5%90%88%E6%B0%97%E9%81%93) | verifiee |
| kamae | 構え | web | [ja.wikipedia.org — 合気道](https://ja.wikipedia.org/wiki/%E5%90%88%E6%B0%97%E9%81%93) | verifiee |
| suwari waza | 座技 | web | [ja.wikipedia.org — 合気道](https://ja.wikipedia.org/wiki/%E5%90%88%E6%B0%97%E9%81%93) | verifiee |
| tachi waza | 立ち技 | web | [ja.wikipedia.org — 合気道](https://ja.wikipedia.org/wiki/%E5%90%88%E6%B0%97%E9%81%93) | verifiee |
| tenkan | 転換 | corpus | Memento Julien - aikido-et-musubi-rhone-alpes.pdf, p. 15 | verifiee |
| tori | 取り | web | [ja.wikipedia.org — 合気道](https://ja.wikipedia.org/wiki/%E5%90%88%E6%B0%97%E9%81%93) | verifiee |
| uke | 受け | web | [ja.wikipedia.org — 合気道](https://ja.wikipedia.org/wiki/%E5%90%88%E6%B0%97%E9%81%93) | verifiee |
| dori | 取り | web | [fr.wikipedia.org — Techniques d'aïkido](https://fr.wikipedia.org/wiki/Techniques_d%27a%C3%AFkido) | verifiee |
| kata dori | 肩取り | web | [fr.wikipedia.org — Techniques d'aïkido](https://fr.wikipedia.org/wiki/Techniques_d%27a%C3%AFkido) | verifiee |
| katate dori | 片手取り | web | [ja.wikipedia.org — 合気道](https://ja.wikipedia.org/wiki/%E5%90%88%E6%B0%97%E9%81%93) | verifiee |
| katate ryote dori | 片手両手取り | web | [fr.wikipedia.org — Techniques d'aïkido](https://fr.wikipedia.org/wiki/Techniques_d%27a%C3%AFkido) | verifiee |
| mune dori | 胸取り | web | [fr.wikipedia.org — Techniques d'aïkido](https://fr.wikipedia.org/wiki/Techniques_d%27a%C3%AFkido) | verifiee |
| ryokata dori | 両肩取り | web | [fr.wikipedia.org — Techniques d'aïkido](https://fr.wikipedia.org/wiki/Techniques_d%27a%C3%AFkido) | verifiee |
| ryote dori | 両手取り | web | [fr.wikipedia.org — Techniques d'aïkido](https://fr.wikipedia.org/wiki/Techniques_d%27a%C3%AFkido) | verifiee |
| ushiro waza | 後ろ技 | web | [fr.wikipedia.org — Techniques d'aïkido](https://fr.wikipedia.org/wiki/Techniques_d%27a%C3%AFkido) | verifiee |
| gokyo | 五教 | web | [ja.wikipedia.org — 合気道](https://ja.wikipedia.org/wiki/%E5%90%88%E6%B0%97%E9%81%93) | verifiee |
| ikkyo | 一教 | web | [ja.wikipedia.org — 合気道](https://ja.wikipedia.org/wiki/%E5%90%88%E6%B0%97%E9%81%93) | verifiee |
| kokyu ho | 呼吸法 | web | [ja.wikipedia.org — 呼吸法](https://ja.wikipedia.org/wiki/%E5%91%BC%E5%90%B8%E6%B3%95) | verifiee |
| nage | 投げ | web | [ja.wikipedia.org — 合気道](https://ja.wikipedia.org/wiki/%E5%90%88%E6%B0%97%E9%81%93) | verifiee |
| nage waza | 投げ技 | web | [ja.wikipedia.org — 投げ技](https://ja.wikipedia.org/wiki/%E6%8A%95%E3%81%92%E6%8A%80) | verifiee |
| nikkyo | 二教 | web | [ja.wikipedia.org — 合気道](https://ja.wikipedia.org/wiki/%E5%90%88%E6%B0%97%E9%81%93) | verifiee |
| osae waza | 固め技 | web | [ja.wikipedia.org — 固技](https://ja.wikipedia.org/wiki/%E5%9B%BA%E6%8A%80) | verifiee |
| sankyo | 三教 | web | [ja.wikipedia.org — 合気道](https://ja.wikipedia.org/wiki/%E5%90%88%E6%B0%97%E9%81%93) | verifiee |
| waza | 技 | web | [ja.wikipedia.org — 合気道](https://ja.wikipedia.org/wiki/%E5%90%88%E6%B0%97%E9%81%93) | verifiee |
| yonkyo | 四教 | web | [ja.wikipedia.org — 合気道](https://ja.wikipedia.org/wiki/%E5%90%88%E6%B0%97%E9%81%93) | verifiee |
| ukemi | 受身 | web | [ja.wikipedia.org — 受身](https://ja.wikipedia.org/wiki/%E5%8F%97%E8%BA%AB) | verifiee |


## Cas litigieux et notes

1. **irimi** : le GLOSSARY.md (avant réduction) attestait 入り ; ja.wikipedia
   ([合気道](https://ja.wikipedia.org/wiki/%E5%90%88%E6%B0%97%E9%81%93),
   「入身」（いりみ）) et fr.wikipedia
   ([Techniques d'aïkido](https://fr.wikipedia.org/wiki/Techniques_d%27a%C3%AFkido),
   « Irimi et tenkan - 入身 転換 ») attestent **入身** pour le concept d'aïkido
   → écriture **入身** posée (la référence Wikipédia prime) ; 入り non cité.
2. **nage** : le GLOSSARY.md attestait 投げる (forme du verbe) ; ja.wikipedia
   (合気道, « 当身が七分で技（**投げ**）三分 ») atteste **投げ** pour la
   projection → écriture **投げ** posée ; 投げる non cité.
3. **tori / dori — homonymes 取り** : tori (le rôle) est attesté sur
   ja.wikipedia (合気道, 「取り」（捕り）」（相手の攻撃を捌いて技を掛ける側）) ;
   dori (la saisie) sur fr.wikipedia (Techniques d'aïkido, « Saisies : dori -
   取り »). Les deux termes portent donc 取り, chacun avec sa source. Le
   GLOSSARY.md attestait aussi 仕手 (shite) et 投げる (nage) comme *alias* de
   tori — non repris (alias, pas écritures de « tori » lui-même).
4. **osae waza ← katame waza** : l'inventaire fond katame waza en variante
   d'osae waza ; le GLOSSARY.md attestait 固め技 pour katame waza → écriture
   **固め技** posée sur l'entrée « osae waza » (source : ja.wikipedia
   [固技](https://ja.wikipedia.org/wiki/%E5%9B%BA%E6%8A%80), qui contient une
   section « 合気道 »). osae (押え) et katame (固め) ne sont pas strictement
   synonymes ; la fusion vient de l'inventaire (PRH : « techniques se terminant
   par une immobilisation : katame waza »).
5. **gi ← keikogi** : l'inventaire fond keikogi en variante de gi ; le
   GLOSSARY.md attestait 稽古着 pour keikogi → écriture **稽古着** posée sur
   l'entrée « gi » (source : ja.wikipedia 合気道, « [[道着|稽古着]] »). L'écriture
   propre à « gi » (着) n'est attestée nulle part → non posée.
6. **tegatana** : l'article dédié ja.wikipedia [手刀](https://ja.wikipedia.org/wiki/%E6%89%8B%E5%88%80)
   traite du geste rituel (lecture てがたな) ; dans le contexte d'aïkido,
   ja.wikipedia (合気道) écrit 手刀（しゅとう）→ même écriture **手刀**, source
   ja.wikipedia 合気道 (usage martial).
7. **waza / kamae** : pas d'article dédié ja.wikipedia (技 redirige vers
   技術 ; 構え inexistant) → écritures confirmées par l'usage dans l'article
   合気道 (技の形態 / 技の呼び方 ; 半身の構え) — confirmation par usage.
8. **Repli fr.wikipedia** : chudan tsuki 中段突き, jodan tsuki 上段突き, dori
   取り, ryote dori 両手取り, katate ryote dori 片手両手取り, kata dori 肩取り,
   ryokata dori 両肩取り, mune dori 胸取り, kata dori men uchi 肩取り面打ち,
   ushiro waza 後ろ技 n'ont pas d'article ja.wikipedia dédié → validés sur
   fr.wikipedia (Techniques d'aïkido), repli autorisé par la spec.
9. **sokumen uchi** : fr.wikipedia atteste 側面打ち, mais aucun terme
   correspondant dans `glossaire.json` (spec : entrée retirée du GLOSSARY.md et
   signalée comme trou) → non posée.

## Termes laissés à `null` (pistes non exploitées)

- **mae geri** (前蹴り), **sode dori** (袖取り), **hanmi handachi waza**
  (半身半立技), **ushiro katate dori** (後ろ片手取り), **ushiro hiji dori**
  (後ろ肘取り), **sokumen** (position, ≠ sokumen uchi) : écritures attestées sur
  fr.wikipedia (ou absentes), mais hors périmètre de l'amorçage GLOSSARY.md —
  laissées à `null`, à ajouter ultérieurement si le mainteneur le souhaite.
- Les 207 autres termes : aucune écriture attestée dans le GLOSSARY.md ni dans
  Wikipédia pour eux → `null` (règle « aucune écriture inventée »).

## Régénération

La table se régénère depuis `data/glossaire.json` :

```sh
node -e "const d=JSON.parse(require('fs').readFileSync('data/glossaire.json','utf8'));
for (const t of d.termes) { const e=t.ecriture_japonaise; if(!e) continue;
  const src = e.origine==='web'
    ? '['+new URL(e.source).hostname+' — '+decodeURIComponent(new URL(e.source).pathname.split('/').pop()).replace(/_/g,' ')+']('+e.source+')'
    : e.source;
  console.log('| '+t.terme+' | '+e.texte+' | '+e.origine+' | '+src+' | '+e.statut+' |'); }"
```