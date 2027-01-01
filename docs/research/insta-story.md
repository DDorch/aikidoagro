# Recherche : afficher la dernière story Instagram du club sans service tiers

Ticket : [DDorch/aikidoagro#64](https://github.com/DDorch/aikidoagro/issues/64) — carte parente [#1](https://github.com/DDorch/aikidoagro/issues/1), arbitrage [#65](https://github.com/DDorch/aikidoagro/issues/65).
Date de la recherche : 2027-01-01. Méthode : sources primaires (documentation officielle Meta for Developers, Instagram Help Center via les références qu'elle cite, recommandations CNIL, documentation GitHub) ; chaque fait est renvoyé à la source qui le porte (liste complète en fin de document). Les pages Meta rendues en JavaScript ont été lues via leur export Markdown officiel (`/documentation/….md`) ; quand un texte n'a pas pu être récupéré, la limite est signalée explicitement.

## Résumé

- **Les stories ne sont intégrables nulle part officiellement.** L'oEmbed Instagram (seul mécanisme d'embed public d'Instagram) prend en charge les posts photo, vidéo, Reel et Feed, et **exclut explicitement les stories** ([oEmbed](https://developers.facebook.com/documentation/instagram-platform/oembed)).
- **La seule voie « sans service tiers » pour une story est l'API officielle Graph/Meta** : `GET /{ig-user-id}/stories`, réservée aux comptes professionnels (Business/Creator), avec jeton à vie courte (~60 jours, renouvelable). Sur un site statique GitHub Pages sans backend, cela passe par une **GitHub Action planifiée** qui commite un instantané (média + JSON) dans le repo. C'est faisable, mais : stories disponibles **24 h** seulement, jeton à renouveler, setup Meta complet (app, permission, compte pro), et une zone grise juridique sur le **ré-hébergement des médias** (dont les stories avec musique sous licence ne sont pas téléchargeables via l'API).
- **Les highlights ne sont pas récupérables via l'API** : l'objet [IG User](https://developers.facebook.com/documentation/instagram-platform/instagram-graph-api/reference/ig-user) n'expose aucun edge `highlights` (la page de référence dédiée n'existe pas ; l'edge list officielle ne liste que `stories`, `media`, `tags`, etc.), et les highlights ne sont pas intégrables via oEmbed. Ils restent donc une voie « manuel / tiers » uniquement.
- **Recommandation** (détail en fin) : pour le site statique du club, garder **l'embed officiel du dernier post** (décision [#4](https://github.com/DDorch/aikidoagro/issues/4), zéro coût, zéro risque) comme socle ; si le mainteneur veut malgré tout des stories, la **GitHub Action + Graph API** est la seule voie sans tiers mais son rapport effort/bénéfice est faible (24 h de fenêtre, médias expirants, setup Meta lourd) ; l'alternative la plus robuste à effort comparable est d'**épingler un highlight** côté Instagram et de le re-capturer manuellement ou via un widget tiers — au choix du mainteneur dans [#65](https://github.com/DDorch/aikidoagro/issues/65).

## 1. Ce qu'Instagram autorise officiellement à intégrer

Source principale : documentation officielle « [Embed an Instagram Post](https://developers.facebook.com/documentation/instagram-platform/oembed) » (oEmbed).

- L'oEmbed Instagram (`GET /instagram_oembed?url=<URL_DU_POST>`) renvoie le HTML d'embed et les métadonnées d'un post pour l'afficher sur un site ou une app. périmètre officiel : « Supports photo, video, Reel, and Feed posts ». Les **guides** sont couverts par le même mécanisme d'embed côté application (le [Help Center Instagram](https://help.instagram.com/620154495870484), référencé par la doc Meta comme procédure pour récupérer le code d'embed, traite posts/Reels/guides/profil — texte exact non récupérable programmatically, page rendue en JavaScript ; à confirmer à la main).
- **Les stories ne peuvent pas être intégrées** : la doc oEmbed énonce noir sur blanc « **Stories are not supported** ». Aucun autre mécanisme d'embed public de story n'existe côté Instagram.
- Restrictions d'usage de l'oEmbed (verbatim de la doc) : le endpoint est « **only** meant to be used for embedding Instagram content in websites and apps » ; consommer, manipuler, extraire ou **persister** les métadonnées et contenus au-delà de l'affichage front-end est « **strictement interdit** » (strictly prohibited) ; comptes privé/inactif/restreint par âge non pris en charge ; comptes ayant désactivé les embeds non pris en charge ; limite de 1 000 requêtes/heure.
- Conséquence pour le projet : l'embed officiel (décision [#4](https://github.com/DDorch/aikidoagro/issues/4)) reste la seule forme d'intégration « story-like »… qui n'est pas une story. Un post épinglé/récemment publié est le maximum integralement propre.

## 2. Graph API (Meta) : lire les stories

### 2.1 L'endpoint existe

Source : référence officielle [IG User → `stories`](https://developers.facebook.com/documentation/instagram-platform/instagram-graph-api/reference/ig-user/stories).

- `GET /{ig-user-id}/stories` renvoie la liste des stories (objets [IG Media](https://developers.facebook.com/documentation/instagram-platform/reference/instagram-media)) d'un compte Instagram.
- Limitations officielles :
  - « **Stories are only available for 24 hours** » — au-delà, l'endpoint ne les renvoie plus ;
  - pas de stories de Live Video ;
  - une seule légende par story ;
  - le champ `media_url` est **omis** pour les vidéos contenant un audio sous droit (bibliothèque audio Instagram, signalé pour violation de droits) — donc une story avec musique populaire peut être listée mais pas téléchargeable.

### 2.2 Prérequis : compte professionnel, app Meta, permission

- L'[IG Platform overview](https://developers.facebook.com/documentation/instagram-platform/overview) précise que les API Instagram s'adressent aux « Instagram **professional** accounts, including business and creator accounts ». Un compte personnel classique n'y a pas accès : le club doit d'abord passer son compte en Business ou Creator (gratuit, depuis l'app Instagram).
- Trois setups API existent (même [overview](https://developers.facebook.com/documentation/instagram-platform/overview) et tableau [Requirements de IG User](https://developers.facebook.com/documentation/instagram-platform/instagram-graph-api/reference/ig-user)) :
  - **Unified Login** (recommandé pour les nouvelles intégrations) : jeton « Business Integration System User », hôte `graph.facebook.com`, permission `instagram_basic` ;
  - **Instagram Login** : jeton Instagram User, hôte `graph.instagram.com`, permission `instagram_business_basic` ;
  - **Facebook Login** : c'est le setup documenté pour l'edge `stories` dans sa référence — permissions `instagram_basic` + `pages_read_engagement` (plus `ads_management`/`ads_read` si le rôle Page vient du Business Manager).
- Réserve honnête : la référence de l'edge `stories` ne documente que les permissions du setup Facebook Login ; le tableau Requirements associe `instagram_business_basic` à Instagram Login pour l'objet IG User en général, mais la doc ne confirme pas explicitement que l'edge `stories` est ouvert sous ce setup. À vérifier au moment de l'implémentation (un test avec un jeton réel tranchera).
- **App Review** : source [App Review for Instagram API](https://developers.facebook.com/documentation/instagram-platform/app-review). Scénario « My app is only for a business I own or manage » avec **Standard Access → App Review non requise**. Le club (propriétaire de son compte) peut donc utiliser son propre jeton sans passer de revue Meta — à condition de rester dans ce scénario (appMono-utilisateur, pas de tiers).

### 2.3 Cycle de vie des jetons

- Setup Facebook Login : [Access Tokens](https://developers.facebook.com/documentation/facebook-login/guides/access-tokens) — jetons courts « typically last about one to two hours », jetons longs « last about 60 days », avec l'avertissement « Do not depend on these lifetimes remaining the same — they may change without warning or expire early ».
- Setup Instagram Login : [Business Login for Instagram](https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-instagram-login/business-login) — échange d'un jeton court contre un jeton long « valid for 60 days », renouvelable via `https://graph.instagram.com/refresh_access_token` « for another 60 days ».
- Pour une GitHub Action : le jeton long (60 j) se place dans les **secrets du repo** (jamais côté client, cf. §2.4) ; l'Action peut se renouveler elle-même via l'endpoint `refresh_access_token` tant que le jeton courant est valide. Risque opérationnel : si l'Action échoue plusieurs semaines de suite (secret expiré, permission révoquée), le renouvellement automatique casse et il faut re-générer le jeton à la main dans le App Dashboard.

### 2.4 Voie sans service tiers sur un site statique : GitHub Action planifiée

Prémisses du projet (carte [#1](https://github.com/DDorch/aikidoagro/issues/1)) : site statique Astro sur GitHub Pages, aucun backend, aucun secret possible côté client. Donc :

- Aucun appel `graph.facebook.com`/`graph.instagram.com` ne peut partir du navigateur (le jeton serait public). Le seul emplacement possible pour le jeton est le **côté build** : une [GitHub Action planifiée](https://docs.github.com/en/actions/reference/workflows-and-actions/variables#using-secrets-in-github-actions) ([déclencheur `schedule` (cron)](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule)) qui, à intervalle régulier :
  1. appelle `GET /{ig-user-id}/stories` avec le jeton des [secrets du repo](https://docs.github.com/en/actions/security-for-github-actions/security-guides/using-secrets-in-github-actions) ;
  2. télécharge le média de la dernière story et le commite dans le repo (ex. `public/insta/latest.{jpg,mp4}`) avec un petit JSON (`date`, `id`, `permalink`) ;
  3. laisse le build Astro du site afficher ce média en le lien vers la story/source.
- Faisabilité technique : **oui**, tout est gratuit (GitHub Actions publiques = minutes gratuites pour un repo public ; Pages déjà en place). Coût côté club : setup unique (app Meta, permission, jeton long, secrets GitHub) + maintenance du workflow.
- Limites réelles :
  - **fenêtre 24 h** : une Action planifiée toutes les X heures ne capturera la story que si elle tombe dans la fenêtre de 24 h suivant la publication ; sans publication récente, l'endpoint renvoie vide → le site doit prévoir un état « pas de story » ;
  - `schedule` GitHub peut être **retardé** en période de charge et les workflows planifiés sont **désactivés après 60 jours d'inactivité du repo** (cf. doc GitHub sur le déclencheur `schedule`) ;
  - les stories avec audio sous droit ne sont pas téléchargeables (`media_url` omis, §2.1) → l'instantané sera parfois impossible ;
  - les URLs CDN des médias Instagram sont signées et **éphémères** (paramètre d'expiration visible sur tout média servi par `cdninstagram.com`) : d'où la nécessité de commiter une copie dans le repo plutôt que de hotlinker.

## 3. CGU et vie privée

- **oEmbed** : réutilisation au-delà de l'affichage front-end strictement interdite (§1). Une Action qui persiste les médias oEmbed serait donc hors CGU — ce n'est pas la voie recommandée de toute façon.
- **Scraping non authentifié** : la [Conditions de la plateforme Meta](https://developers.facebook.com/terms/) (version FR et EN vérifiées le 2027-01-01) imposent de traiter les Données de la Plateforme dans le respect des lois et des politiques Meta, interdisent notamment le traitement sans consentement pour créer des profils (§3.a « Pratiques interdites ») et exigent de protéger jetons et identifiants. **Limite de cette recherche** : la clause historique des CGU grand public d'Instagram (« ne pas collecter d'informations par moyen automatisé ») n'a pas pu être récupérée textuellement — les pages `help.instagram.com` et `instagram.com/about/terms` sont rendues en JavaScript sans rendu serveur exploitable, et l'archivage Wayback était en rate-limit pendant la recherche. Il existe une jurisprudence abondante (Meta c. des scrapeurs) contre le scraping non authentifié ; le scraping de stories sans jeton doit donc être considéré comme **interdit par les CGU grand public d'Instagram et à risks juridiques**, même si la citation exacte reste à vérifier à la main. Toute voie « sans service tiers » sérieuse passe donc par l'API authentifiée (§2), pas par du scraping.
- **Ré-hébergement des médias de story** : les médias sont publiés par le club lui-même (le club est titulaire des droits sur ses photos), donc le risque de droits d'auteur tiers est faible — **sauf** les stories avec musique de la bibliothèque Instagram, que l'API refuse de fournir (§2.1) et dont la réutilisation hors d'Instagram poserait un problème de droits musicaux. Le point restant : les CGU Meta n'encouragent pas la copie automatisée hors de leurs produits ; un instantané ponctuel pour affichage sur le site du club (contenu déjà public, éphémère, avec suppression facile) est une zone grise à assumer, pas un risque nul.
- **RGPD / images de personnes** : les stories peuvent contenir des personnes identifiables (adhérents, enfants ?). Les republicuer sur le site = traitement de données personnelles au sens du RGPD : base légale (consentement des personnes photographiées ou intérêt du club à considérer), et le site doit le couvrir par sa politique de confidentialité. C'est un sujet éditorial pour le club (comme déjà ouvert en [#5](https://github.com/DDorch/aikidoagro/issues/5) pour les photos du corpus).
- **CNIL / traceurs** : un embed officiel Instagram charge des traceurs Meta chez le visiteur. La [recommandation « cookies et autres traceurs » de la CNIL (version consolidée du 16 janvier 2026)](https://www.cnil.fr/sites/default/files/2026-01/recommandation_cookies_consolidee.pdf) rappelle que, hors exceptions de l'article 82 de la loi Informatique et Libertés, tout traceur non strictement nécessaire impose **information + consentement préalable** ; les exemptions portent sur des cas étroits (ex. cookie de préférence linguistique, mesure d'audience exempte sous conditions) et ne couvrent pas les plugins de réseaux sociaux. Conséquence : **tout** embed ou widget tiers Instagram (officiel comme non officiel) expose le site à une obligation de consentement — y compris la voie recommandée en [#4](https://github.com/DDorch/aikidoagro/issues/4) si l'embed est chargé au chargement de la page. Un média **auto-hébergé** (copie commited, §2.4) ou un simple lien hypertexte n'est pas exposé à ce problème de traceur.

## 4. Expiration 24 h, site statique, et highlights

- **24 h** : la doc officielle est sans ambiguïté (« Stories are only available for 24 hours », §2.1). Pour un site statique mis à jour par build, une story n'a d'intérêt « dernière story » que si le build/Action est au moins quotidien ; sinon le site affichera alternativement « vide » ou un périmé. C'est la limite structurelle de la demande du mainteneur : **la notion même de « dernière story » n'existe que 24 h après publication**.
- **Highlights** : persistants par conception (épinglés par le compte, visibles sans expiration). Côté API :
  - l'objet [IG User](https://developers.facebook.com/documentation/instagram-platform/instagram-graph-api/reference/ig-user) liste tous ses edges (`media`, `stories`, `tags`, `mentioned_media`, `live_media`, `business_discovery`, etc.) — **aucun edge `highlights`** ; la page de référence `ig-user/highlights` n'existe pas (404 sur Meta for Developers). Il n'existe donc **pas de voie officielle API** pour récupérer des highlights.
  - Côté embed : l'oEmbed ne couvre que posts/Reel/Feed — les highlights ne sont pas intégrables non plus.
  - Conséquence : la voie « highlights » n'existe réellement que (a) manuellement (capture d'écran / téléchargement fait maison dans Instagram par le club, commit dans le repo — zéro API, zéro jeton, mais coût humain à chaque mise à jour) ou (b) via un service tiers qui scrape (voir §5).
- Comparaison : une **story** = fraîche mais éphémère et API-exploitable 24 h ; un **highlight** = persistant, éditorialement choisissable par le club, mais uniquement en manuel ou via tiers ; un **post épinglé/récent** = intégrable officiellement, persistant, et c'est le statu quo de la décision [#4](https://github.com/DDorch/aikidoagro/issues/4).

## 5. État du compte du club (best effort, sans connexion)

- Le profil [instagram.com/aikidoagro](https://www.instagram.com/aikidoagro/) répond 200 et est **public** (visible sans connexion, y compris par les robots Meta). Métadonnées Open Graph servies au crawler : « AikidoAgro (@aikidoagro) • Instagram photos and videos — **462 Followers, 206 Following, 118 Posts** », photo de profil présente, bio « … un art martial, un art de vivre ✨ 🥋 Club d'Aikido FFAAA - Montpellier SupAgro depuis 2002 — contact : aikidoagro@free.fr ».
- **Type de compte non déterminable sans connexion** : le HTML public ne porte ni catégorie professionnelle ni badge Business/Creator (le champ `business_category` rendu est `null`). L'API de profil web d'Instagram renvoie 404 sans session pour **tous** les comptes testés (y compris `instagram`), donc pas de signal. Il faudra que le mainteneur vérifie dans l'app Instagram que le compte est bien **Business ou Creator** (prérequis §2.2) ; s'il est personnel, le passage en professionnel est gratuit et sans perte de followers.
- Mention externe : la fiche club de la [Ligue Occitanie FFAAA](https://aikido-ligue-occitanie-ffaaa.fr/clubs-herault) et l'annuaire [Aikido-Agro, Montpellier](https://www.findglocal.com/FR/Montpellier/359076870787612/A%C3%AFkido-Agro) confirment l'identité du club ; aucune source tierce ne documente le type de compte Instagram.

## 6. Comparatif des voies

| Voie | Faisabilité | Coût côté club | Maintenance | Risques CGU / vie privée |
|---|---|---|---|---|
| **A. Embed officiel du dernier post** (statu quo [#4](https://github.com/DDorch/aikidoagro/issues/4)) | Très facile : code d'embed dans `index.astro` (emplacement déjà prévu, [index.astro:67](https://github.com/DDorch/aikidoagro/blob/main/src/pages/index.astro#L67)) | Faible : mettre à jour l'URL du post à chaque publication | Manuelle, à chaque post ; embed cassable si le compte désactive les embeds | Faible côté contenu (embed autorisé) ; traceur Meta au chargement → consentement CNIL si l'embed est chargé dès l'ouverture de la page ; pas de story |
| **B. Graph API + GitHub Action planifiée** (§2.4) | Faisable mais lourde : app Meta, permission, jeton 60 j renouvelé, workflow cron, instantané committed | Setup unique estimé plusieurs heures + re-génération du jeton ~tous les 2 mois ; Action parfois en retard/désactivée (60 j d'inactivité) | Moyenne : jeton, secrets, cas « pas de story », médias audio sous droit non récupérables | Fenêtre 24 h ; copie de médias dans le repo = zone grise CGU Meta (copie hors produit) ; RGPD si personnes identifiables ; aucun traceur si média auto-hébergé |
| **C. Highlights** | Pas de voie API (aucun edge officiel, §4) ; manuel (capture/téléchargement par le club) ou tiers | Manuel : re-capter à chaque changement de highlight | Manuelle si manuel ; sinon déléguée à un tiers | Manuel : identique à A côté contenu ; tiers : scraping probable → CGU Instagram, voir D |
| **D. Widget tiers** (comparaison seulement) | Existent pour les posts/feeds (ex. [Behold](https://behold.so/widgets/), qui ne propose pas de stories — la demande « stories/highlights » est encore une [wishlist](https://community.elfsight.com/t/instagram-stories-highlights-stories/6914) chez Elfsight) ; pour les stories, ils passent implicitement par du scraping/API privées | Abonnement mensuel ; dépendance à un vendor | Déléguée mais fragile (le vendor peut changer/casser/fermer) | Élévéés : scraping non authentifié probable (interdit par les CGU grand public, §3) ; partage de données visiteurs avec le tiers ; traceurs ; RGPD |
| **E. Lien simple vers le profil/la story** | Très facile : lien texte/icône (déjà présent en [index.astro:61](https://github.com/DDorch/aikidoagro/blob/main/src/pages/index.astro#L61)) | Quasi nul | Nulle | Quasi nuls : aucun embed, aucun traceur, aucune copie ; mais aucune preview sur le site |

## 7. Recommandation pour l'arbitrage [#65](https://github.com/DDorch/aikidoagro/issues/65)

1. **Socle recommandé : A (embed officiel du dernier post) + E (lien vers le profil).** C'est la décision [#4](https://github.com/DDorch/aikidoagro/issues/4) déjà prise, sans risque CGU, sans jeton, sans maintenance technique ; le lien vers le profil couvre le besoin « voir les stories » à zéro coût. Prévoir un bandeau de consentement (ou un embed différé au clic) pour la conformité CNIL traceurs.
2. **Si le mainteneur veut vraiment des stories : B, à condition de l'accepter en connaissance de cause.** C'est la seule voie sans service tiers, mais le rapport effort/bénéfice est faible pour un site statique : setup Meta complet, jeton 60 j à renouveler, fenêtre de 24 h qui rend l'affichage « dernière story » intermittent, médias musicaux non récupérables, et une copie de médias dans le repo à assumer juridiquement. À n'engager que si la story est un canal éditorial central pour le club.
3. **Éviter C-manuel comme automatique et D (widgets tiers)** : D contredit la contrainte « sans service tiers » du ticket et ajoute un risque CGU/scraping + abonnement ; C n'a aucun appui API et retombe sur le club.
4. **Piste intermédiaire éditoriale à proposer dans [#65](https://github.com/DDorch/aikidoagro/issues/65)** : demander au club d'**épingler un highlight « Actus »** et de le mettre à jour rarement ; le site le montre via capture committed ponctuelle (coût humain minimal, zéro API, zéro risque), ce qui contourne le problème des 24 h sans infrastructure.

## 8. Sources

Documentation officielle Meta for Developers (lues via leur export Markdown `/documentation/….md`) :

- Embed an Instagram Post (oEmbed) — https://developers.facebook.com/documentation/instagram-platform/oembed
- IG User → stories (edge, limitations 24 h, permissions) — https://developers.facebook.com/documentation/instagram-platform/instagram-graph-api/reference/ig-user/stories
- IG User (liste des edges ; absence de `highlights` ; tableau Requirements des setups) — https://developers.facebook.com/documentation/instagram-platform/instagram-graph-api/reference/ig-user
- Instagram Platform overview (comptes professionnels, trois setups) — https://developers.facebook.com/documentation/instagram-platform/overview
- App Review for Instagram API (Standard Access sans revue pour son propre business) — https://developers.facebook.com/documentation/instagram-platform/app-review
- Business Login for Instagram (jetons courts/longs 60 j, refresh) — https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-instagram-login/business-login
- Access Tokens (durées de vie des jetons) — https://developers.facebook.com/documentation/facebook-login/guides/access-tokens
- Conditions de la plateforme Meta (FR/EN) — https://developers.facebook.com/terms/

Instagram :

- Profil public du club — https://www.instagram.com/aikidoagro/ (métadonnées OG : 462 abonnés, 118 posts, bio club FFAAA Montpellier)
- Help Center, procédure d'embed (référencée par la doc Meta oEmbed) — https://help.instagram.com/620154495870484

CNIL :

- Recommandation « cookies et autres traceurs », version consolidée du 16 janvier 2026 (consentement préalable, exemptions) — https://www.cnil.fr/sites/default/files/2026-01/recommandation_cookies_consolidee.pdf

GitHub :

- Secrets dans les Actions — https://docs.github.com/en/actions/security-for-github-actions/security-guides/using-secrets-in-github-actions
- Déclencheur planifié `schedule` (cron, retards, désactivation après 60 j d'inactivité) — https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule

Comparatif widgets tiers (sources éditeurs, pour la comparaison seule) :

- Behold widgets (pas de stories) — https://behold.so/widgets/
- Elfsight Community, demande stories/highlights (wishlist) — https://community.elfsight.com/t/instagram-stories-highlights-stories/6914

Contexte projet :

- Tickets [#64](https://github.com/DDorch/aikidoagro/issues/64), [#65](https://github.com/DDorch/aikidoagro/issues/65), [#4](https://github.com/DDorch/aikidoagro/issues/4), [#1](https://github.com/DDorch/aikidoagro/issues/1), [#5](https://github.com/DDorch/aikidoagro/issues/5) ; [src/pages/index.astro](https://github.com/DDorch/aikidoagro/blob/main/src/pages/index.astro) (lien Instagram ligne 61, commentaire d'embed lignes 67-68).

## 9. Limites de cette recherche

- Texte intégral des CGU grand public d'Instagram non récupéré (pages JS + Wayback rate-limited) : la clause anti-scraping est qualifiée « interdite par les CGU et à risques » sur la base de la connaissance établie et de la jurisprudence, citation exacte à vérifier à la main avant tout arbitrage définitif.
- Contenu exact du Help Center 620154495870484 (procédure d'embed, périmètre guides) non extrait textuellement (page JS) ; le périmètre technique retenu s'appuie sur la doc oEmbed Meta qui le référence.
- Permissions de l'edge `stories` sous les setups Instagram Login / Unified Login non documentées explicitement (réserve énoncée en §2.2).
- Type de compte du club (Business/Creator vs personnel) non vérifiable sans connexion ; à confirmer par le mainteneur (§5).