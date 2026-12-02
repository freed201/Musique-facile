# Plan d'évolution décembre 2026

Issu de l'audit du 1er décembre 2026 (page d'accueil, Search Console, Bing Webmaster Tools, YouTube) et des 24 décisions de Fred. Ce fichier sert de passage de relais entre sessions : il contient tout ce qu'une session neuve doit savoir. Statut de chaque lot à tenir à jour ici.

## Règles de travail

- **Modèles** : Opus orchestre. Développement = agents Sonnet. Textes, titres, choix éditoriaux et design = agents Fable.
- **Changement de modèle** : quand la session doit changer de modèle, s'arrêter et l'annoncer à Fred sur une ligne `------------------ MODEL : XXX -------------`, puis lui donner un prompt de relance à coller après `/clear`.
- **Un lot = une branche partie de `master` + une PR.** Jamais de commit ni de push direct sur `master` (hook bloquant). Fred valide avant fusion.
- Tout contenu public est un **brouillon à valider par Fred**. Lois de crédibilité : `.claude/rules/contenu-credibilite.md`.
- Validation : `npm run build`, puis contrôle visuel bureau et mobile (390 px).
- Slugs des 40 tutos du livre intouchables (cibles de QR codes) : on change les titres, jamais les URL.

## Chiffres vérifiés le 1er décembre 2026

- YouTube `@Musique-Facile` : **82,8 k abonnés, 16 981 531 vues, 1 480 vidéos**. Donc « 80K+ abonnés », « 15M+ vues » et « 1 400+ vidéos » sont justes.
- Avis : 4,7/5 sur 929 avis. 80 000+ élèves. 15 ans d'enseignement.
- Google, 3 mois : 9 500 clics, dont 8 952 sur le blog et 562 sur tout le reste.
- Bing, 3 mois : 735 clics, 24 500 citations IA (Copilot et partenaires).

## Lot A — Calendrier de l'Avent (priorité, la case 1 est sortie le 1er décembre)

Statut : FAIT — PR #83 fusionnée le 2 décembre 2026. Le premier design a été refusé par Fred le 1er décembre (froid, peu visible). Le 2 décembre, il a retenu le design « machine à bille » produit à partir du brief `seo-audit/rapports/2026-12-01-prompt-design-avent-openai.md` : une illustration de machine musicale où la bille avance d'une case chaque matin, avec la vue en liste, l'affiche de la case du jour et le nouveau bloc d'accueil. Sans le titre « La fugue de la bille », et sans nouvelles images : affiche guitare pour les cases guitare, recadrage neutre de la machine (`apercu.webp`) pour les autres. Images dans `public/images/avent/` (232 Ko). La logique serveur, l'inscription et le SEO sont inchangés.

Réalisé :
- Page `/calendrier-de-l-avent/` rendue côté serveur (`prerender = false`) : les cases s'ouvrent à 7 h 30 sans redéploiement ; cache CDN calé sur la prochaine ouverture (30 à 600 s). Données dans `src/data/avent-2026.ts` : pour ajouter un short, renseigner `youtubeId` (le titre public YouTube est repris tout seul si `titre` est vide).
- Aucune image YouTube chargée par le visiteur (façade dessinée, iframe `youtube-nocookie` au clic). JSON-LD `VideoObject` des seules cases ouvertes. Sitemap et `public/llms.txt` à jour.
- Bloc « La case du jour » sous le hero de l'accueil, décidé côté navigateur, masqué à partir du 26 décembre ; aucun identifiant de vidéo à venir dans le JavaScript public.
- Inscription : `POST /api/avent-inscription` → liste Brevo 44 uniquement, puis email de bienvenue transactionnel avec le code `FALALA` (`src/pages/api/_avent-emails.ts`). Arbitrage : la bienvenue part du site dès l'inscription (le Lot E ne garde que les récapitulatifs du mercredi et du dimanche), sinon les inscrits de décembre n'auraient pas le code.
- Cases 6, 12, 18, 24 : encart d'offre (79 € au lieu de 99 €, code par email, jusqu'au 31 décembre). Le code n'apparaît jamais sur la page.

Reste pour Fred :
- Chaque short doit être **public à 7 h 30** le jour dit : une case s'ouvre dès qu'elle a un identifiant, et une vidéo encore privée affiche « Cette vidéo est privée ».
- Ajouter `BREVO_LIST_AVENT_2026=44` au `.env` local et à `.env.example` (fichiers inaccessibles aux agents).
- Tester une vraie inscription après déploiement de la preview (réception de l'email, lien de désinscription `{{unsubscribe}}`).

- Page `/calendrier-de-l-avent/` (URL réutilisée chaque année), indexable, 24 cases. Une case s'ouvre à **7 h 30, heure de Paris**, le jour dit. Les cases passées restent visibles.
- Données dans un fichier unique (ex. `src/data/avent-2026.ts`) : jour, identifiant YouTube, titre, lien vers le tuto ou le cours lié. Une case sans identifiant affiche « Rendez-vous à 7 h 30 ».
- Vidéo en façade `youtube-nocookie.com` (déjà autorisé par la CSP), format vertical.
- Shorts connus :
  - Jour 1 : `IcopdBT_4bE`
  - Jour 2 : `gPn7Irt-UJo`
  - Jour 3 : `pi-26ENXeRg`
  - Jour 4 : `0xC4M7m87DA`
  - Jour 5 : à venir
  - Jour 6 : `nO6nNNgw3PY`
  - Jour 7 : `DjaJOyr4ZY8`
  - Jours 8 à 24 : Fred les envoie par lots
- Bloc « La case du jour » sur l'accueil, juste sous le hero. Il disparaît seul le 26 décembre. Habillage de saison discret, pas de neige animée.
- Inscription : « Recevez le récapitulatif le mercredi et le dimanche ». Liste Brevo dédiée : **liste n° 44 « Calendrier de l'Avent 2026 »**, créée le 1er décembre. La variable `BREVO_LIST_AVENT_2026=44` est déjà dans Vercel (production et preview) ; l'ajouter à `.env.example` et au `.env` local. Le code de Noël est dans l'email de bienvenue. Réutiliser `/api/subscribe` ou un endpoint calqué sur `stage-inscription.ts`.
- Cases 6, 12, 18, 24 : elles portent l'offre. Les autres restent sans message commercial.
- Données structurées `VideoObject` par vidéo ouverte. Ajouter la page au sitemap et à `public/llms.txt`.
- La branche distante `blog/chansons-noel-piano` contient un article de Noël : à lier depuis le calendrier s'il est publié.

## Lot B — Urgences

Statut : EN REVUE — branche `fix/urgences-lot-b`, PR #84 à valider par Fred (rebasée sur master après la fusion du Lot A, le 2 décembre 2026).

Réalisé :
- Débordement mobile : la cause n'était pas le menu mais la rangée de pastilles du carrousel de témoignages (433 px) ; `/faq/` débordait aussi (394 px, cartes décalées avant animation). Les deux corrigés ; le menu mobile gagne `aria-expanded` à jour et la fermeture par Échap.
- Mentions : corrigées sur l'accueil comme demandé, et « certifié » retiré partout où il qualifiait Fred (`/a-propos/`, `/faq/`, `About`, `Avantages`, `FAQ`) ; « +15 000 personnes » retiré aussi de `QuizCTA`.
- Accueil : le Pack à 99 € passe devant les cours seuls, plus de « Plus populaire » sur le piano à 299 €.
- `/offre/` réécrite sur l'offre de Noël à partir de la branche d'exploration, sans ses polices ni sa palette (système visuel actuel du site). Le code n'est pas affiché. Après le 31 décembre, bascule côté navigateur vers le Pack à 99 €.

Reste pour Fred :
- Le `<title>` et la meta description de `/offre/` ne changent qu'au prochain déploiement : **redéployer le 1er janvier** (le cron de publication programmée ne reconstruit que les jours où un article paraît).
- Décidé le 2 décembre : le code FALALA vaut pour les quatre Packs, Piano Avancé compris. Arbitrages « bonnes pratiques » : les prix des formations vendues seules restent dans les cartes (relevés sur les fiches, étiquetés comme tels, jamais présentés comme ancien prix) ; « accès sous 24 heures » remplacé par « dès le paiement », comme les fiches cours (« Accès immédiat ») ; « trois semaines » au ukulélé conservé (promesse de la fiche ukulélé) ; badge du Pack sur l'accueil ramené à « Recommandé ».
- « Certificat de réussite », « Support prioritaire », « Conformité PCI », « Sans condition ni question » dans le bloc tarifs de l'accueil : à vérifier au Lot C.

1. **Bug mobile** : le menu mobile fermé (`Header.astro`, `.mobile-menu` rangé hors écran à droite) élargit la page à 433 px sur un écran de 390 px. Corriger sans casser l'ouverture du menu.
2. **Mentions à corriger** :
   - « Sans carte bancaire » (`HeroModern.astro`) : retirer.
   - « +15 000 personnes ont trouvé leur instrument » (`QuizTeaser.astro`) : retirer.
   - « Formateur certifié » (`TrustSignals.astro`) → « Formateur LinkedIn Learning ». Dans le JSON-LD de `index.astro`, « Professeur de Musique Certifié » → « Professeur de musique, formateur LinkedIn Learning ».
   - « YouTube 100 000+ vues » (`TrustSignals.astro`) → « 16 M+ de vues ». Aligner `/offre/` sur le même chiffre.
   - FAQ de l'accueil : « plus de 400 vidéos HD » → « plus de 1 400 vidéos ».
   - « 80K+ abonnés » : juste, on garde.
3. **Pack en avant sur l'accueil** : le piano est affiché 299 € « Plus populaire » alors que le Pack à 99 € le contient.
4. **`/offre/`** : reprendre la réécriture de la branche `exploration/home-rentree-2026` (elle porte « Offre de rentrée jusqu'au 16 octobre ») et la passer sur l'offre de Noël ci-dessous. Plus de « Offre limitée » sans date, plus de « -74 % », plus de « valeur 378 € ».

### Offre de Noël

- **Pack à 79 € au lieu de 99 €** avec le code **`FALALA`**, du 1er au **31 décembre 2026**, réservé aux inscrits du calendrier.
- Seul prix barré autorisé : 99 €. Date de fin affichée et tenue. Aucun compteur de places.
- Le code est créé à la main par Fred dans Podia (Ventes > Coupons) : Podia n'a ni API ni MCP pour cela.

## Lot C — Page d'accueil

Statut : À FAIRE

- H1 : « Cours de musique en ligne : guitare, piano, ukulélé ». La promesse actuelle passe en sous-titre.
- Fusionner les tarifs dans les cartes cours (le bloc tarifs fait 5 160 px sur mobile) et supprimer la FAQ tarifs en double.
- Deuxième bouton du hero : le quiz `/quel-instrument-choisir/` à la place du blog.
- Un seul délai sur toute la page : « 30 jours ».
- Quatre liens vers les guides piliers. La vidéo de Fred viendra plus tard (à tourner, voir « À la charge de Fred »).
- Étoiles des avis : afficher 4,7 et non 4 pleines sur 5. Précharger l'image LCP du hero (`cours-piano-guitare-ukulele.webp`) au lieu du fond. Retirer la balise `keywords`.

## Lot D — Référencement technique

Statut : À FAIRE

- **Fiches cours non indexées** (« Explorée, actuellement non indexée ») : `/cours/apprendre-guitare-debutant/`, `/cours/piano-facile-apprendre-debutant/` et d'autres. Décision : fusionner chaque page `/cours/programme/<slug>/` dans sa fiche `/cours/<slug>/` avec une redirection 301 (`astro.config.mjs > redirects`), en reprenant dans la fiche le contenu utile du programme. Mettre à jour sitemap et liens internes.
- **IndexNow** : clé à la racine de `public/`, ping au déploiement.
- **Redirections 404** : `/blog/choisir-ukulele-2025/`, `/blog/Nous-on-sait-guitare-tuto/`, `/IMAGINE`, `/livres/les-plus-belles-comptines-tongue-drum/Non disponible`.
- `/stage2026/` : stage passé, à désindexer ou rediriger.
- `public/llms.txt` : ajouter le solfège, les guides piliers, le calendrier.

## Lot E — Contenu (agents Fable)

Statut : À FAIRE

- **Lien vers la fiche cours dans chaque tuto** du blog (lien éditorial dans le corps, pas un formulaire).
- **Titres et descriptions des 15 tutos les plus vus**, avec les mots tapés (« accords », « tablature ») : hallelujah, un-autre-monde, whats-up, stand-by-me, foule-sentimentale, wonderwall, les-copains-dabord, redemption-song, la-seine, une-belle-histoire, hey-jude, back-to-black, smells-like-teen-spirit, perfect, one.
- **Cinq guides les plus cités par les IA**, à mettre à jour avec des liens clairs vers les cours : `apprendre-la-guitare-facilement-guide-complet-pour-debutants`, `debuter-le-piano-bases-essentielles`, `guide-complet-apprentissage-piano`, `methodes-apprentissage-piano-debutant`, `quel-ukulele-acheter-guide-comparatif-debutant`.
- **Emails** : bienvenue du calendrier avec le code, puis récapitulatifs du mercredi et du dimanche (via `/brevo-sequence`, test à Fred obligatoire).
- **Bon cadeau PDF** à imprimer (pipeline Puppeteer des lead magnets).
- **YouTube**, textes à remettre à Fred : nom et description de chaîne en français pour remplacer la version anglaise « Play Music Easy », et playlist « Débuter le ukulélé ».

## À la charge de Fred

- ~~Créer le code `FALALA` dans Podia~~ : fait le 1er décembre.
- Bon cadeau : créer dans Podia un produit « Bon cadeau » puis, à chaque vente, un code à usage unique valant 100 % (Podia n'a pas de fonction cadeau).
- Vercel : ajouter `VERCEL_DEPLOY_HOOK` et `CRON_SECRET` (PR #79 fusionnée le 1er décembre ; sans elles la publication programmée répond 503).
- YouTube Studio : remplacer la traduction anglaise de la chaîne.
- Envoyer les liens des shorts des jours 5 et 8 à 24.
- Tourner la vidéo d'accueil (60 à 75 secondes).

## Reporté

- Regroupement musique-facile.fr / ukulele-facile.fr : on garde les deux sites.
- Recherche de mentions extérieures : plus tard.
- Chantiers `docs/VERCEL-OPTIMISATIONS.md` : inchangés.
