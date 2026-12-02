/**
 * src/data/offre-noel.ts — les quatre Packs et l'offre de Noël 2026.
 *
 * Source unique pour /offre/ et pour le bloc tarifs de l'accueil
 * (PricingPreview). Les Packs, leurs liens d'achat et les prix des formations
 * vendues seules viennent de la maquette de rentrée (branche
 * exploration/home-rentree-2026, src/data/home-v2.ts), vérifiés sur les fiches
 * cours le 1er décembre 2026.
 *
 * L'OFFRE DE NOËL (décision de Fred, 1er décembre 2026)
 * Le Pack passe de 99 € à 79 € avec un code réservé aux inscrits du calendrier
 * de l'Avent, du 1er au 31 décembre 2026 inclus. Le code n'est jamais écrit sur
 * le site : il arrive dans l'e-mail de bienvenue du calendrier et se saisit
 * dans le panier. Le prix public reste 99 € (c'est lui que déclare le JSON-LD).
 *
 * Règles (cf. .claude/rules/contenu-credibilite.md) : seul prix barré, 99 € ;
 * date de fin affichée et tenue ; ni compteur, ni rareté, ni pourcentage.
 *
 * APRÈS LE 31 DÉCEMBRE
 * `noelActive()` passe à faux : le build ne rend plus aucune mention de Noël.
 * Entre la date et le build suivant, le composant NoelSwitch masque les blocs
 * `data-noel` dans le navigateur. Ce fichier peut alors être nettoyé.
 */

export type Theme = 'guitar' | 'piano' | 'ukulele';

export interface Pack {
  /** Identifiant d'ancre et de suivi (`cta-<id>`, `final-cta-<id>`). */
  id: 'guitare' | 'ukulele' | 'piano-debutant' | 'piano-avance';
  theme: Theme;
  name: string;
  /** « la guitare » — pour « Commencer la guitare ». */
  object: string;
  level: string;
  /** Pour qui c'est fait, en une phrase. */
  audience: string;
  /** Page d'achat Podia. */
  url: string;
  /** Formations comprises, avec le prix de chacune vendue seule (fiche cours). */
  includes: { title: string; price: string }[];
  /** Capture réelle de l'interface du cours. */
  image: string;
  imageAlt: string;
  imageWidth: number;
  imageHeight: number;
}

/** Prix public d'un Pack, hors code. */
export const packPrice = { display: '99 €', value: 99 } as const;

export const packs: Pack[] = [
  {
    id: 'guitare',
    theme: 'guitar',
    name: 'Pack Guitare',
    object: 'la guitare',
    level: 'Débutant',
    audience: "Vous n'avez jamais tenu une guitare, ou vous avez laissé tomber il y a des années.",
    url: 'https://ecole.musique-facile.fr/pack-guitare-cadeau',
    includes: [
      { title: 'Cours Guitare Débutant', price: '89 €' },
      { title: 'Guitare Odyssée, un an de progression', price: '149 €' },
      { title: 'Le Shuffle, rythmes blues', price: '29 €' },
    ],
    image: '/images/cours/apprendre-guitare-debutant/timeline-3.webp',
    imageAlt:
      "Écran du cours de guitare : Fred face caméra, le diagramme de l'accord de C et ses doigts filmés en gros plan",
    imageWidth: 1888,
    imageHeight: 1062,
  },
  {
    id: 'ukulele',
    theme: 'ukulele',
    name: 'Pack Ukulélé',
    object: 'le ukulélé',
    level: 'Débutant',
    audience: "Vous voulez l'instrument le plus simple pour commencer, et vous amuser vite.",
    url: 'https://ecole.musique-facile.fr/pack-ukulele',
    includes: [
      { title: 'Cours Ukulélé Débutant', price: '79 €' },
      { title: 'La Rythmique au ukulélé', price: '79 €' },
      { title: 'Le Shuffle', price: '29 €' },
    ],
    image: '/images/cours/apprendre-ukulele-debutant/timeline-1.webp',
    imageAlt:
      "Écran du cours de ukulélé : Fred joue, le diagramme de l'accord E7 s'affiche à côté, ses doigts sont filmés en gros plan",
    imageWidth: 1880,
    imageHeight: 1060,
  },
  {
    id: 'piano-debutant',
    theme: 'piano',
    name: 'Pack Piano Débutant',
    object: 'le piano',
    level: 'Débutant',
    audience: 'Vous rêvez de piano, mais le solfège vous a toujours arrêté à la porte.',
    url: 'https://ecole.musique-facile.fr/pack-piano-debutant-cadeau',
    includes: [
      { title: 'Piano Débutant, 148 leçons', price: '299 €' },
      { title: 'Lire les Notes de Musique', price: '79 €' },
    ],
    image: '/images/cours/piano-facile-apprendre-debutant/timeline-1.webp',
    imageAlt:
      'Écran du cours de piano : Fred face caméra, le clavier virtuel avec la note jouée surlignée, et ses mains filmées du dessus',
    imageWidth: 1874,
    imageHeight: 1048,
  },
  {
    id: 'piano-avance',
    theme: 'piano',
    name: 'Pack Piano Avancé',
    object: 'le piano',
    level: 'Déjà pianiste',
    audience:
      "Vous jouez déjà, et vous voulez de la technique, de l'harmonie et un an de progression guidée.",
    url: 'https://ecole.musique-facile.fr/pack-avance-piano-cadeau',
    includes: [
      { title: 'Piano Odyssée, 52 semaines de progression', price: '149 €' },
      { title: 'Le Cycle des Quintes', price: '79 €' },
      { title: 'Maîtriser les Accords au Piano', price: '79 €' },
    ],
    image: '/images/cours/maitrise-technique-piano-avancee/timeline-1.webp',
    imageAlt:
      'Écran du cours de piano avancé : Fred et un musicien invité au clavier, les mains filmées du dessus',
    imageWidth: 1884,
    imageHeight: 1064,
  },
];

/** Date du relevé des prix « seul » sur les fiches cours. */
export const pricesCheckedLabel = '1er décembre 2026';

/* -------------------------------------------------------------------------
   Offre de Noël
   ------------------------------------------------------------------------- */

export const noel = {
  price: { display: '79 €', value: 79 },
  /** Premier et dernier jour, pour l'affichage. */
  startsLabel: '1er décembre',
  endsLabel: '31 décembre 2026',
  endsShort: '31 décembre',
  /**
   * Fin de l'offre : 31 décembre 2026 à 23 h 59 min 59 s, heure de Paris.
   * La bascule se fait donc le 1er janvier 2027 à 00:00 à Paris (UTC+1),
   * soit le 31 décembre 2026 à 23:00 UTC.
   */
  endsAt: Date.UTC(2026, 11, 31, 23, 0, 0),
  /** Inscription au calendrier de l'Avent : c'est là qu'on obtient le code. */
  signupUrl: '/calendrier-de-l-avent/#inscription',
} as const;

/**
 * Instant de référence. En développement seulement, `PUBLIC_NOEL_NOW`
 * (ex. `PUBLIC_NOEL_NOW=2027-01-02 npx astro dev`) simule une autre date pour
 * vérifier le rendu d'après l'offre. Ignoré en production.
 */
function referenceTime(): number {
  const simulated = import.meta.env.DEV ? import.meta.env.PUBLIC_NOEL_NOW : undefined;
  const parsed = simulated ? Date.parse(simulated) : NaN;
  return Number.isNaN(parsed) ? Date.now() : parsed;
}

/** Vrai tant que l'offre de Noël court. Évalué au build. */
export function noelActive(at: number = referenceTime()): boolean {
  return at < noel.endsAt;
}

/* -------------------------------------------------------------------------
   Textes partagés de /offre/
   ------------------------------------------------------------------------- */

/** Quatre engagements, chacun renvoyant à une note en bas de page. */
export const reassurance: { label: string; note: string; href?: string; linkLabel?: string }[] = [
  {
    label: 'Paiement unique',
    note: "Le prix affiché se paie une fois. Il n'y a pas d'abonnement.",
  },
  {
    label: 'Accès à vie, mises à jour comprises',
    note: "L'accès à une formation achetée n'expire pas, et les mises à jour du cours sont incluses.",
  },
  {
    label: '15 jours satisfait ou remboursé',
    note: 'Garantie satisfait ou remboursé de 15 jours. La demande se fait par la page contact.',
    href: '/contact/',
    linkLabel: 'la page contact',
  },
  {
    label: 'Un seul prof sur les parcours débutant',
    note: 'Fred Fieffé enregistre chaque leçon des formations débutant. Des musiciens invités interviennent uniquement sur certains cours avancés.',
    href: '/a-propos/',
    linkLabel: 'la page à propos de Fred',
  },
];

export interface FaqItem {
  q: string;
  a: string;
}

/** Questions propres à l'offre de Noël. Affichées seulement pendant l'offre, hors JSON-LD. */
export const noelFaq: FaqItem[] = [
  {
    q: 'Comment obtenir le Pack à 79 € ?',
    a: "Inscrivez-vous au calendrier de l'Avent. Le code de Noël est dans l'e-mail de bienvenue. Vous choisissez ensuite votre Pack et vous saisissez le code dans le panier : le prix passe de 99 € à 79 €.",
  },
  {
    q: "Jusqu'à quand le code de Noël fonctionne-t-il ?",
    a: "Jusqu'au 31 décembre 2026 inclus. À partir du 1er janvier, le Pack revient à 99 €.",
  },
];

/** Questions permanentes. Ce sont elles que reprend le JSON-LD FAQPage. */
export const offerFaq: FaqItem[] = [
  {
    q: "Comment accéder aux cours après l'achat ?",
    a: "Vous recevez vos accès par e-mail dans les 24 heures. Vous vous connectez sur la plateforme de l'école et vous commencez. L'accès n'expire pas.",
  },
  {
    q: "Peut-on tester avant d'acheter ?",
    a: "Non : vous obtenez tout de suite la formation complète, à vie. La garantie de 15 jours couvre l'achat : si ça ne vous convient pas, un message depuis la page contact suffit et vous êtes remboursé.",
  },
  {
    q: 'Les Packs conviennent-ils à un grand débutant ?',
    a: 'Oui, sauf le Pack Piano Avancé, prévu pour ceux qui jouent déjà. Les trois autres partent du niveau zéro, une notion à la fois, sans prérequis.',
  },
  {
    q: 'Y a-t-il un accompagnement si je bloque ?',
    a: 'Oui, par e-mail, à contact@musique-facile.fr. Fred répond lui-même.',
  },
  {
    q: 'Puis-je avoir une facture ?',
    a: "Oui, elle vous est envoyée par e-mail après l'achat.",
  },
  {
    q: 'Combien de temps par jour faut-il ?',
    a: 'Quinze minutes par jour suffisent. Les leçons sont courtes, et mieux vaut quinze minutes régulières que deux heures le dimanche.',
  },
];

export const fred = {
  photo: '/images/prof/fred.webp',
  credentials: [
    'Musicien depuis plus de 40 ans',
    "15 ans d'enseignement",
    'Auteur de méthodes chez Hal Leonard',
    'Formateur LinkedIn Learning et Skilleos',
    'Meilleur formateur Skilleos 2023/2024',
  ],
  aboutUrl: '/a-propos/',
};
