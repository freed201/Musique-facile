import type { EtatCase } from '../../utils/avent';

/** Une case telle que la page serveur la prépare pour le HTML. */
export interface CaseVue {
  jour: number;
  etat: EtatCase;
  /** « Lundi 7 décembre » (« 1er » pour le premier jour). */
  date: string;
  /** « Mardi », pour les cases fermées. */
  jourSemaine: string;
  /** Renseignés pour les seules cases ouvertes : rien d'une case à venir ne sort du serveur. */
  titre?: string;
  embedUrl?: string;
  shortUrl?: string;
  affiche?: string;
  lien?: { href: string; libelle: string };
  offre: boolean;
}

/** Ce que le script du navigateur reçoit (clés courtes, aucune donnée de case à venir). */
export interface CaseClient {
  j: number;
  e: EtatCase;
  d: string;
  t?: string;
  u?: string;
  a?: string;
  o?: boolean;
}

export function versClient(c: CaseVue): CaseClient {
  return c.etat === 'ouverte'
    ? { j: c.jour, e: c.etat, d: c.date, t: c.titre, u: c.embedUrl, a: c.affiche, o: c.offre }
    : { j: c.jour, e: c.etat, d: c.date };
}

export const AFFICHE_GUITARE = '/images/avent/affiche-guitare.webp';
export const AFFICHE_NEUTRE = '/images/avent/apercu.webp';
