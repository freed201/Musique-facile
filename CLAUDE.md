# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Langue

Le site, le contenu et la communication sont **en français**. Réponds en français. Conserve les accents et caractères spéciaux corrects partout (contenu, commits, commentaires).

## Présentation

`musique-facile.fr` — site pédagogique de cours de musique en ligne (guitare, piano, ukulélé, solfège) construit avec **Astro 4** en `output: 'hybrid'` (pages statiques + quelques endpoints SSR), déployé sur **Vercel**. Trois piliers de contenu : formations vidéo (`courses`), blog éducatif SEO (`blog`), e-books/guides (`livres`). Pas de framework UI (pas de React/Vue), pas de Tailwind : Astro + CSS pur piloté par tokens.

## Commandes

```bash
npm run dev                  # Serveur de dev → http://localhost:4321
npm run build                # Build prod (dist/) PUIS patch-vercel-runtime.mjs (voir Gotchas)
npm run preview              # Sert le build local
npm run optimize-images      # JPG/PNG → WebP récursif dans public/images (sharp, idempotent)
npm run lead-magnet:build-all # Régénère les 3 PDF lead magnets depuis content/lead-magnets/*.md
npm run analyze:bundle       # Taille du bundle + top 10 des plus gros JS
npm run blog:analyze         # Diagnostic visibilité des articles blog → seo-audit/BLOG-ARTICLES-ANALYSIS.json
npm run chords:generate      # Régénère les diagrammes d'accords SVG (public/images/blog/accords-*)
```

Node 24 requis (`package.json`, `engines.node`). Il n'y a **ni linter, ni suite de tests** dans ce repo — la validation se fait via `npm run build` (le build échoue si un schéma Zod de content collection est violé) et via revue manuelle / audits (voir `seo-audit/`, agents).

## Garde-fous automatiques (à connaître AVANT d'éditer)

Cinq hooks `PreToolUse` enregistrés dans `.claude/settings.json`. Trois **bloquent** (exit 2) — ce ne sont pas des suggestions :

- **`.claude/hooks/check-content-laws.sh`** (matcher `Write|Edit`, scope `src/content/**` + `src/pages/**`, ignore `.claude/` et `CLAUDE.md`) : refuse toute écriture contenant **« essai gratuit »** ou **« 2847 »**. Ce sont des règles légales/factuelles, pas stylistiques — voir ci-dessous.
- **`.claude/hooks/check-no-secrets.sh`** (matcher `Bash`) : bloque `git commit`/`git add` qui exposeraient une clé Brevo (`xkeysib-…`), une affectation `BREVO_API_KEY=…`, ou un fichier `.env`.
- **`.claude/hooks/check-protect-master.sh`** (matcher `Bash`) : bloque `git commit`/`git push` directs sur `master` (= prod Vercel) — toujours passer par une branche + PR.

Deux **avertissent** sans bloquer (exit 0) : `check-csp-sync.sh` (édition de `vercel.json` — rappel de lancer `npm run check:headers` ; et alerte si une seconde source d'en-têtes réapparaît) et `check-img-alt.sh` (`<img>` sans attribut `alt`).

### Lois de crédibilité du contenu (DGCCRF) — non négociables

Source : **`.claude/rules/contenu-credibilite.md`**. Le contenu public engage la responsabilité légale. Tout nouveau contenu reste un **BROUILLON à valider par Fred**.

- **Chiffres officiels figés** : avis = **4,7/5 sur 929 avis** (jamais 2847). Fred Fieffé = **musicien 40+ ans**, **15 ans d'enseignement** (pas 20, pas 35), **80 000+ élèves**. Aucune statistique « décorative » inventée — tout doit être sourçable.
- **Modèle commercial** : paiement unique, accès à vie, **garantie 15 jours remboursé**. Il n'y a **PAS d'essai gratuit** — ne jamais écrire cette mention.
- **Interdits DGCCRF** : fausse rareté / fausse urgence (compteurs, « plus que X places » — les composants `UrgencyBanner`/`FOMONotifications` ont été supprimés, ne pas les recréer) ; fausses études/citations non vérifiables (« étude MIT/Stanford… »).

## Architecture

### Content collections (`src/content/`)

`src/content/config.ts` définit le schéma Zod de **3 collections** seulement : `courses`, `livres`, `blog`. Ces schémas sont riches et **structurants** — modifier le frontmatter d'un `.md` sans respecter le schéma fait échouer le build.

- **`courses`** (18 fiches) : frontmatter très dense décrivant toute la page formation — `hero` (vidéo Vimeo, stats, CTA prix), `timeline[]` (étapes de progression → schema HowTo), `teachers`, `preuveSociale` (testimonials/stats → schema Review), `pricing`, `courseIncludes`, `faq` (→ schema FAQPage), `theme` (`guitar|piano|ukulele|solfege`), `affichage`/`classement`/`bestSeller`.
- **`blog`** (~100 articles) : SEO avancé en **silos** — `pillar` (booléen) + `siloSlug` (référence à l'article pilier). Champs CRO (`leadMagnet`, `hideInlineOptIn`, `hideBuyingGuide`), `products[]` (guides d'achat → schema Product/ItemList), `faqs[]`, `videos[]`, `podcast`, navigation multi-page (`multi`/`prev`/`next`/`number`). Publication filtrée : un article n'apparaît que si `prod: "Y"` **et** `datePublished ≤ aujourd'hui`.
- **`livres`** (5) : e-books (→ schema Book).

⚠️ **Collections « lâches »** : `src/content/programmes/` (18) et `src/content/ressources/` (7) sont chargées via `getCollection('programmes')` / `getCollection('ressources')` mais **n'ont aucun schéma Zod** dans `config.ts`. Astro les tolère sans validation — sois prudent avec leur frontmatter (aucun filet de sécurité au build).

### Pages & routing (`src/pages/`)

Routing file-based Astro. Routes dynamiques principales (toutes via `getStaticPaths` + `getCollection`) :
- `cours/[slug].astro` → `courses` (layout `CourseLayout`, génère 4 schemas : Review, HowTo, FAQPage, Offer)
- `blog/[slug].astro` → `blog` (layout `ArticleLayout` ; injecte `BuyingGuideCard`, `InlineOptIn`, `RelatedArticles`, schemas Breadcrumb/Product/FAQ)
- `livres/[slug].astro`, `ressources/[slug].astro`, `guides/[slug].astro`, `cours/programme/[slug].astro`

Index filtrés par instrument : `blog/{guitare,piano,solfege,ukulele}.astro`, `ressources-gratuites/{guitare,piano,ukulele}.astro`. `sitemap.xml.ts` génère le sitemap. Le reste est un ensemble de landing pages statiques.

**SSR vs statique** : le site est `output: 'hybrid'` → tout est statique **sauf** les endpoints `src/pages/api/*.ts`, qui portent `export const prerender = false` et deviennent des Vercel Functions.

### Layouts (`src/layouts/`)

Tous wrappent `Header` → `<slot/>` → `FooterModern` et incluent `ConsentManager`. Spécialisés : `Layout` (générique), `CourseLayout` (enrichit titre/description SEO avec stats + profs, schema Course), `ArticleLayout` (enrichit pour articles-morceau : accords/tempo/difficulté, gère `AutoFAQ`), `ProgrammeLayout`.

### Composants (`src/components/`, ~66)

Regroupés par fonction — les familles structurantes :
- **SEO / Schema.org** : `BreadcrumbsSchema`, `FAQSchema`, `ProductListSchema`, `AuthorBio` (E-E-A-T), `JsonLD`.
- **Capture email / CRO** : `blog/InlineOptIn` (opt-in contextuel ~65 % de l'article, POST `/api/subscribe`), `LeadCaptureForm` / `EmailCaptureForm` (hero lead magnet), `StickyCTAMobile` (CTA sticky mobile), `blog/BuyingGuideCard`, `blog/ArticleCTA`, `StageInscriptionForm` (POST `/api/stage-inscription`). **Le blog est déjà saturé en capture** — ne pas ajouter de formulaire en fin d'article (doublon avec `InlineOptIn`).
- **Consentement** : `ConsentManager` (tarteaucitron.js, charge GTM **uniquement après consentement**).

### Endpoints API (`src/pages/api/`)

Tous en SSR (`prerender = false`), intégration **Brevo** par `fetch` direct sur l'API v3 (pas de SDK), authent header `api-key`. Fichiers `_`-préfixés = modules partagés (pas des routes).
- `subscribe.ts` (POST) : opt-in + envoi email J0 du lead magnet PDF. Mapping instrument → liste Brevo (`BREVO_LIST_GUITARE/PIANO/UKULELE`, fallback `BREVO_LIST_GENERAL`). Templates J0 dans `_lead-magnet-emails.ts`.
- `contact.ts` (POST) : contact `/liens` → Brevo + notification à Fred (reply-to du visiteur).
- `stage-inscription.ts` (POST) : stage ukulélé 2026 → liste **isolée** `BREVO_LIST_STAGE_2026` (RGPD) + 2 emails (notif Fred + confirmation prospect).
- `avent-inscription.ts` (POST) : inscription au calendrier de l'Avent → liste **isolée** `BREVO_LIST_AVENT_2026` (44) + email de bienvenue avec le code de Noël (`_avent-emails.ts`). La page `/calendrier-de-l-avent/` est elle aussi rendue côté serveur (`prerender = false`) : ses cases s'ouvrent à 7 h 30, heure de Paris, sans redéploiement (données : `src/data/avent-2026.ts`).
- `carte-cadeau-webhook.ts` (POST, webhook Stripe, URL **avec slash final** `/api/carte-cadeau-webhook/` sinon 308) : à chaque achat de la carte cadeau (lien de paiement Stripe, carte + PayPal), attribue le code Podia suivant de `CARTE_CADEAU_CODES` (index de la session parmi les sessions payées du lien, sans base de données), envoie par Brevo le code + le bon PDF (`src/utils/carte-cadeau-bon.ts`, pdf-lib + qrcode) et notifie Fred. Idempotence via la metadata du PaymentIntent. `carte-cadeau-bon.ts` (GET `/api/carte-cadeau-bon/?session_id=`) re-télécharge le bon. Variables : `STRIPE_SECRET_KEY` (clé restreinte), `STRIPE_WEBHOOK_SECRET`, `STRIPE_CARTE_CADEAU_PAYMENT_LINK`, `CARTE_CADEAU_CODES` (ajouter les nouveaux codes **à la fin**), `PUBLIC_CARTE_CADEAU_PAYMENT_URL` (lue au build). Pages : `/carte-cadeau/`, `/carte-cadeau/merci/`, `/carte-cadeau/utiliser/` (cible du QR code). Les vrais codes ne sont jamais dans le dépôt.
- `_rate-limit.ts` : **rate-limiting en mémoire, fenêtre fixe par IP** (`getClientIp` via `x-forwarded-for`). Limites : subscribe 6/60 s, contact & stage 4/60 s. ⚠️ State **réinitialisé à chaque cold start Vercel** et non partagé entre instances → best-effort (à migrer vers un store type Upstash/KV pour du durable).

### Utils partagés (`src/utils/`)

`videoSchema.ts` / `podcastSchema.ts` (génération JSON-LD), `external-link-rel.mjs` (règle de `rel` sur les liens sortants), `outil-accords.ts` (calculs de l'outil « Quel accord apprendre ensuite ? »). Les en-têtes de sécurité ne sont **plus** définis ici : `vercel.json > headers` en est la source unique depuis le 2026-09-02, gardée par `npm run check:headers` (voir `.claude/rules/coherence-en-tetes-securite.md`).

### Markdown : plugins remark custom (`src/remark-*.mjs`)

Branchés dans `astro.config.mjs > markdown.remarkPlugins` :
- `remark-custom-blocks.mjs` : blocs `::: info|tip|warning|section-colored {…}` → `<div class="…-box">`.
- `remark-optimize-images.mjs` : lit les dimensions réelles (anti-CLS), force `loading="lazy"`, enrichit les `alt` faibles (accessibilité + citabilité LLM).
- `remark-lazy-images.mjs` : 1re image en `eager`/`fetchpriority=high` (LCP), les suivantes en `lazy`.

### Styles & thèmes (`src/styles/`)

CSS **piloté par tokens**, mobile-first, aucune couleur/espacement en dur. `design-tokens.css` définit toute l'échelle (couleurs, typo Poppins/Inter, espacements 4/8 px, radius, ombres, z-index, dark mode via `prefers-color-scheme` + `[data-theme="dark"]`, `prefers-reduced-motion`). **Thématisation par instrument** : les classes `.theme-guitar` (vert), `.theme-piano` (bleu), `.theme-ukulele` (ambre), `.theme-solfege` (rouge) réaffectent `--theme-current` ; le défaut (root) est le violet de marque `#6C3FA0`.

## Déploiement (Vercel) & Gotchas

- **`scripts/patch-vercel-runtime.mjs` (postbuild, essentiel)** : l'adapter `@astrojs/vercel` v7 fige les functions sur `nodejs18.x` (EOL) ; ce patch réécrit les `.vc-config.json` en `nodejs24.x`. Il tourne automatiquement après `npm run build` — ne pas le retirer ni builder sans lui pour la prod.
- **Version de Node du build** : elle vient de `engines.node` dans `package.json` (`24.x`), qui **surcharge** le réglage du tableau de bord Vercel. Changer l'un sans l'autre fait tourner le build et les functions sur deux versions différentes. Vercel fait échouer les builds en Node 20 depuis le 1er octobre 2026.
- **Publication programmée d'un article** : le site étant généré au build, un article avec `prod: "Y"` et une `datePublished` future n'existe pas tant qu'aucun build n'a lieu après cette date. Le cron déclaré dans `vercel.json` appelle `/api/publier-programme` chaque matin ; cette route relance un build **uniquement** le jour où un article doit paraître. Elle exige `CRON_SECRET` et `VERCEL_DEPLOY_HOOK` dans les variables d'environnement Vercel, sans quoi elle refuse de s'exécuter (503) et rien n'est publié automatiquement.
- **Vercel ignore `public/_redirects` et `public/_headers`** (format Netlify). Les redirections vivent dans `astro.config.mjs > redirects` (chemins **internes**, traduits en 301 par l'adapter) et dans `vercel.json > redirects` (domaines satellites + destinations **externes**, qui ne marchent pas dans la config Astro). Les en-têtes (CSP, cache, sécurité) sont dans `vercel.json > headers`.
- **Pas de rollupOptions custom** dans `astro.config.mjs` : un chunking `manualChunks: 'vendor'` cassait le bundle SSR Vercel (`ERR_MODULE_NOT_FOUND` au runtime). Laisser Vite gérer le chunking.
- **Variables d'environnement** : copier `.env.example` → `.env`. Clés requises en prod : `BREVO_API_KEY`, `BREVO_LIST_GENERAL`, `BREVO_LIST_STAGE_2026`, `BREVO_LIST_AVENT_2026`, `PUBLIC_GTM_ID`, `PUBLIC_SITE_URL` (cette dernière documentée mais le domaine reste en dur dans plusieurs endroits — dette connue).

## Optimisations Vercel (perf/SEO, PAS de coût)

`docs/VERCEL-OPTIMISATIONS.md` liste les chantiers d'optimisation Vercel (SSR→statique des landing, cache PDF, recompression images, `inlineStylesheets`). ⚠️ Motivation = **vitesse de chargement + SEO uniquement** : le site consomme ~5 Go/mois, très loin des limites du plan — aucun enjeu de coût.

**Au démarrage d'une session** : si des chantiers y sont encore en statut **À FAIRE**, les mentionner brièvement à Fred (titre + priorité), **sans les lancer**, puis attendre ses instructions.

## Documentation de référence

- `docs/` : référentiel numéroté `1-…` à `10 - …` (architecture, conventions, workflow publication, SEO/GEO, images, funnel CRO, runbook, structured data, checklists, best practices — ⚠️ partiellement obsolète, décrit Netlify/ActiveCampaign, voir bandeaux en tête) + `vercel-checklist.md`, `VERCEL-OPTIMISATIONS.md`, `BREVO_SETUP.md`, `EMAIL_SEQUENCES.md` (à jour).
- `CHANGELOG_DEV.md` : historique des refontes (palette violet, emojis → SVG inline, animations, layouts cours « decision-first »).
- `content/lead-magnets/` (racine, ≠ `src/content/`) : sources markdown des PDF lead magnets (syntaxe custom `:::chord`/`:::chords` pour les diagrammes d'accords, rendues par `scripts/lead-magnet-to-pdf.mjs` via Puppeteer).

## Agents & skills du projet

Agents (`.claude/agents/`) :
- **`geo-auditor`** : audite une URL publiée pour sa citabilité LLM (ChatGPT/Claude/Perplexity/Gemini) et sa visibilité Google ; utilise Playwright si dispo. Captures dans `seo-audit/captures/`, jamais à la racine.
- **`web-dev-lead`** : pilote le dev Astro/CRO (planification, changelog, perf) ; mémoire persistante dans `.claude/agent-memory/web-dev-lead/`.

Skills (`.claude/skills/`) — workflows récurrents de gestion du site :
- **/nouvel-article** : authoring d'un article blog conforme (frontmatter, silo, médias) → délègue à /preflight-publication.
- **/preflight-publication** : contrôle pré-commit du contenu (build Zod, DGCCRF, frontmatter, secrets) → verdict GO/NO-GO.
- **/audit-blog** : diagnostic des ~100 articles (visibilité, silos, frontmatter, doublons).
- **/check-deploiement** : vérifs post-deploy Vercel (build, runtime, pages clés, GTM, en-têtes).
- **/campagne-geo** : campagne d'audits GEO multi-pages via `geo-auditor`, synthèse comparative dans `seo-audit/rapports/`.
- **/brevo-sequence** : templates/séquences email Brevo via MCP (test à Fred obligatoire, jamais d'envoi réel sans confirmation).
