/**
 * État du bloc « La case du jour » de l'accueil.
 *
 * Isomorphe, comme avent.ts : appelé au build (rendu de repli) puis par le
 * script du navigateur. Les cases sont passées en paramètre : importer ici
 * CASES_AVENT_2026 embarquerait tous les identifiants de vidéo dans le
 * JavaScript public.
 */
import type { CaseAvent } from '../data/avent-2026';
import { blocAccueilVisible, etatCase } from './avent';

export interface EtatBloc {
  visible: boolean;
  /** Jour affiché : celui d'aujourd'hui (1 avant le 1er, 24 après le 24). */
  jour: number;
  /** Vidéo du jour déjà ouverte (heure passée et identifiant présent). */
  ouverte: boolean;
}

export function etatBloc(cases: CaseAvent[], now: Date): EtatBloc {
  const visible = blocAccueilVisible(now);
  // Paris est à UTC+1 tout le mois de décembre.
  const paris = new Date(now.getTime() + 3_600_000);
  const jourParis = paris.getUTCMonth() === 11 ? paris.getUTCDate() : 1;
  const jour = Math.min(24, Math.max(1, jourParis));
  const c = cases.find((x) => x.jour === jour);
  return { visible, jour, ouverte: c ? etatCase(c, now) === 'ouverte' : false };
}
