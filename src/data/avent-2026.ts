/**
 * Calendrier de l'Avent 2026 — source unique des 24 cases.
 *
 * Page : /calendrier-de-l-avent/ (URL réutilisée chaque année).
 * Une case s'ouvre le jour dit à 7 h 30, heure de Paris, à condition d'avoir
 * un `youtubeId`. Sans identifiant, la case affiche « Rendez-vous à 7 h 30 ».
 *
 * Pour ajouter un short : renseigner `youtubeId` (11 caractères, celui de
 * l'URL youtube.com/shorts/XXXXXXXXXXX). `titre` et `lien` sont facultatifs :
 * sans titre, la page reprend le titre public de la vidéo sur YouTube.
 *
 * Les cases 6, 12, 18 et 24 portent l'offre de Noël (voir JOURS_OFFRE) ;
 * les autres restent sans message commercial.
 */

export interface LienCase {
  /** Chemin interne relatif, avec slash final (ex. « /cours/cours-de-guitare/ »). */
  href: string;
  /** Texte du lien, tel qu'affiché. */
  libelle: string;
}

export interface CaseAvent {
  /** 1 à 24. */
  jour: number;
  /** Identifiant YouTube du short ; absent tant que Fred ne l'a pas envoyé. */
  youtubeId?: string;
  /** Titre affiché ; à défaut, titre public YouTube, puis titre générique. */
  titre?: string;
  /** Tuto du blog ou cours lié à la vidéo. */
  lien?: LienCase;
  /**
   * Instrument de la vidéo : choisit l'affiche de la case du jour. Une seule
   * affiche existe pour l'instant (guitare) ; sans instrument, ou pour les
   * autres, la page utilise l'aperçu neutre de la machine.
   */
  instrument?: 'guitare' | 'piano' | 'ukulele' | 'solfege';
}

export { ANNEE_AVENT } from './avent-annee';

/** Cases qui portent l'offre de Noël. */
export const JOURS_OFFRE: readonly number[] = [6, 12, 18, 24];

/** Offre de Noël (décision du 1er décembre 2026, plan d'évolution). */
export const OFFRE_NOEL = {
  prix: 79,
  prixBarre: 99,
  code: 'FALALA',
  /** Fin de l'offre, incluse : 31 décembre 2026 à 23 h 59, heure de Paris. */
  finIso: '2026-12-31T23:59:59+01:00',
  finLibelle: '31 décembre',
  href: '/offre/',
} as const;

const ids: Record<number, string> = {
  1: 'IcopdBT_4bE',
  2: 'gPn7Irt-UJo',
  3: 'pi-26ENXeRg',
  4: '0xC4M7m87DA',
  5: 'X8okzeTVTi8',
  6: 'nO6nNNgw3PY',
  7: 'DjaJOyr4ZY8',
  8: 'Tn1LTEZenZo',
  9: '5Qj9w-kVA_g',
  10: 'Oc0tWbndwJE',
  11: 'dUojawOL21g',
  12: '5Dq5PHD1C5I',
  13: 'UMta6VcmKZw',
  14: 'pYE7K5F0rWY',
  15: 'xfto0-X8WG4',
  16: 'Ih0i-g7oDZU',
  17: 'rSHnSEBf57w',
  18: '6E7Hn_MiLZQ',
  19: '0vnpPU8EBSA',
  20: '0PvK8aCySAs',
  21: 'N6TJpUXfQ-M',
  22: '5wpZxBjRU0c',
  23: 'Om9bXhI6u2g',
  24: '0GGWkyl-40c',
};

const details: Record<number, Omit<CaseAvent, 'jour' | 'youtubeId'>> = {
  1: {
    titre: "Progresser à la guitare : le déclic n'arrivera jamais",
    lien: { href: '/cours/cours-de-guitare/', libelle: 'Le cours de guitare' },
    instrument: 'guitare',
  },
};

export const CASES_AVENT_2026: CaseAvent[] = Array.from({ length: 24 }, (_, i) => {
  const jour = i + 1;
  return { jour, youtubeId: ids[jour], ...details[jour] };
});
