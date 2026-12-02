/**
 * Année du calendrier de l'Avent en cours, dans un module à part.
 *
 * `src/utils/avent.ts` est aussi chargé par le script client de l'accueil.
 * S'il importait `src/data/avent-2026.ts`, le bundler embarquerait tout le
 * tableau des cases, donc les identifiants YouTube des vidéos pas encore
 * sorties, dans le JavaScript public. Ce module ne contient que l'année.
 */
export const ANNEE_AVENT = 2026;
