/**
 * src/data/carte-cadeau.ts — constantes partagées de la carte cadeau.
 *
 * Utilisé par les trois pages (/carte-cadeau/, /merci/, /utiliser/), par le
 * bon à imprimer et par les e-mails. Les Packs viennent de offre-noel.ts : ce
 * fichier ne les recopie pas.
 *
 * Le paiement se fait sur un lien de paiement Stripe créé par Fred. Son adresse
 * est lue dans PUBLIC_CARTE_CADEAU_PAYMENT_URL ; tant qu'elle manque, la page
 * affiche « bientôt disponible » au lieu d'un lien cassé.
 *
 * Règles (cf. .claude/rules/contenu-credibilite.md) : jamais le prix de Noël,
 * jamais de fausse urgence, jamais « essai gratuit ». BROUILLON à valider par Fred.
 */
import type { FaqItem } from './offre-noel';

export const SITE = 'https://musique-facile.fr';

/** Montant de la carte, en euros. */
export const CARTE_PRIX = { value: 99, display: '99 €' } as const;

/** Durée de validité à compter de l'achat. */
export const CARTE_VALIDITE_MOIS = 12;

export const CARTE_CONTACT_EMAIL = 'contact@musique-facile.fr';

/** Adresses des pages (chemins relatifs) et version absolue pour le QR code et les e-mails. */
export const CARTE_URLS = {
  vente: '/carte-cadeau/',
  merci: '/carte-cadeau/merci/',
  utiliser: '/carte-cadeau/utiliser/',
  bon: '/api/carte-cadeau-bon/',
  contact: '/contact/',
} as const;

export const CARTE_URL_UTILISER_ABSOLUE = `${SITE}${CARTE_URLS.utiliser}`;
/** Forme courte, imprimée sous le QR code. */
export const CARTE_URL_UTILISER_COURTE = 'musique-facile.fr/carte-cadeau/utiliser/';

/** Lien de paiement Stripe, ou chaîne vide s'il n'est pas (encore) défini. */
const rawPaymentUrl = String(import.meta.env.PUBLIC_CARTE_CADEAU_PAYMENT_URL ?? '').trim();
export const CARTE_PAYMENT_URL = /^https:\/\//.test(rawPaymentUrl) ? rawPaymentUrl : '';
export const CARTE_PAYMENT_AVAILABLE = CARTE_PAYMENT_URL !== '';

export const CARTE_LABELS = {
  cta: 'Offrir la carte cadeau',
  ctaPrix: CARTE_PRIX.display,
  indisponible: 'Bientôt disponible',
  indisponibleNote:
    "La carte cadeau n'est pas encore en vente. Revenez dans quelques jours, ou écrivez-nous pour être prévenu.",
  bon: 'Télécharger le bon cadeau',
} as const;

/** Le texte de remboursement, identique partout (pages, e-mail, bon). */
export const CARTE_REMBOURSEMENT =
  "La carte est remboursable sur simple demande dans les 14 jours suivant l'achat, tant que le code n'a pas été utilisé. Ensuite, la garantie de 15 jours du Pack (remboursé si ça ne convient pas) s'applique une fois le Pack activé.";

export const CARTE_VALIDITE_TEXTE =
  "La carte est valable un an à partir de la date d'achat. La date limite est écrite sur le bon et dans l'e-mail de confirmation.";

export const carteFaq: FaqItem[] = [
  {
    q: 'Comment la personne reçoit-elle le cadeau ?',
    a: "C'est vous qui recevez tout par e-mail, dans les minutes qui suivent le paiement : le code, le bon cadeau à imprimer et le mode d'emploi. Vous pouvez ensuite imprimer le bon, ou transférer l'e-mail à la personne.",
  },
  {
    q: 'Quel Pack la personne peut-elle choisir ?',
    a: "Elle choisit celui qu'elle veut : Pack Guitare, Pack Ukulélé, Pack Piano Débutant ou Pack Piano Avancé. Les quatre sont au même prix, et le code vaut pour un seul Pack.",
  },
  {
    q: 'Combien de temps la carte est-elle valable ?',
    a: "Un an à partir de la date d'achat. La date limite est imprimée sur le bon et rappelée dans l'e-mail.",
  },
  {
    q: 'Puis-je être remboursé ?',
    a: "Oui, sur simple demande dans les 14 jours suivant l'achat, tant que le code n'a pas été utilisé. Écrivez à contact@musique-facile.fr.",
  },
  {
    q: 'Et si le Pack ne convient pas à la personne ?',
    a: "Une fois le Pack activé, la garantie de 15 jours s'applique : si ça ne convient pas, un message suffit et le Pack est remboursé. L'accès, lui, reste ouvert à vie tant qu'on le garde.",
  },
];
