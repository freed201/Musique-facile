/**
 * Logique pure du calendrier de l'Avent.
 *
 * Module isomorphe : importé côté serveur (page, endpoints) ET par des
 * `<script>` client. Aucune API Node, aucune dépendance hors données du site.
 */
import { ANNEE_AVENT } from '../data/avent-annee';
import type { CaseAvent } from '../data/avent-2026';

export type EtatCase = 'ouverte' | 'a-venir' | 'en-attente';
// ouverte    : maintenant >= ouverture ET youtubeId présent
// a-venir    : maintenant < ouverture
// en-attente : maintenant >= ouverture ET pas de youtubeId (« Rendez-vous à 7 h 30 »)

/**
 * Instant d'ouverture d'une case : 7 h 30 heure de Paris le `jour` décembre.
 * En décembre, Paris est toujours en heure d'hiver (UTC+1, le passage à
 * l'heure d'été n'a lieu qu'en mars), donc 7 h 30 Paris = 6 h 30 UTC.
 */
export function ouvertureCase(jour: number, annee: number = ANNEE_AVENT): Date {
  return new Date(Date.UTC(annee, 11, jour, 6, 30));
}

export function etatCase(c: CaseAvent, now: Date): EtatCase {
  if (now.getTime() < ouvertureCase(c.jour).getTime()) return 'a-venir';
  return c.youtubeId ? 'ouverte' : 'en-attente';
}

/** Case la plus récente dont l'ouverture est passée ; null avant le 1er décembre 7 h 30. */
export function caseDuJour(
  cases: CaseAvent[],
  now: Date,
): { case: CaseAvent; etat: EtatCase } | null {
  let retenue: CaseAvent | null = null;
  for (const c of cases) {
    if (ouvertureCase(c.jour).getTime() <= now.getTime() && (!retenue || c.jour > retenue.jour)) {
      retenue = c;
    }
  }
  return retenue ? { case: retenue, etat: etatCase(retenue, now) } : null;
}

/** Prochaine case encore à venir ; null après le 24 à 7 h 30. */
export function prochaineOuverture(
  cases: CaseAvent[],
  now: Date,
): { jour: number; date: Date } | null {
  let suivante: { jour: number; date: Date } | null = null;
  for (const c of cases) {
    const date = ouvertureCase(c.jour);
    if (date.getTime() > now.getTime() && (!suivante || date < suivante.date)) {
      suivante = { jour: c.jour, date };
    }
  }
  return suivante;
}

/** Vrai du 1er décembre 00:00 (Paris) au 26 décembre 00:00 (Paris) exclu. */
export function blocAccueilVisible(now: Date, annee: number = ANNEE_AVENT): boolean {
  const debut = Date.UTC(annee, 11, 1, -1, 0); // minuit Paris = 23 h UTC la veille
  const fin = Date.UTC(annee, 11, 26, -1, 0);
  const t = now.getTime();
  return t >= debut && t < fin;
}

/**
 * En-tête Cache-Control de la page : le CDN ne garde la page que jusqu'à la
 * prochaine ouverture (bornée à 30-600 s), 600 s s'il n'y en a plus.
 * Les cases sont passées en paramètre : ce module est aussi chargé par le
 * script client de l'accueil, et importer ici CASES_AVENT_2026 embarquerait
 * dans le JavaScript public les identifiants des vidéos pas encore sorties.
 */
export function enTeteCacheCalendrier(cases: CaseAvent[], now: Date): string {
  const prochaine = prochaineOuverture(cases, now);
  const secondes = prochaine
    ? Math.min(600, Math.max(30, Math.ceil((prochaine.date.getTime() - now.getTime()) / 1000)))
    : 600;
  return `public, max-age=0, s-maxage=${secondes}, stale-while-revalidate=60`;
}

export function titreCase(c: CaseAvent, titreYouTube?: string | null): string {
  return c.titre ?? titreYouTube ?? `Jour ${c.jour} du calendrier de l'Avent`;
}

export function urlEmbed(id: string): string {
  return `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&playsinline=1&rel=0`;
}

export function urlShort(id: string): string {
  return `https://www.youtube.com/shorts/${id}`;
}

/**
 * VideoObject schema.org (sans @context). À n'appeler que pour une case ouverte.
 * La miniature i.ytimg.com n'apparaît que dans ce JSON-LD : les visiteurs ne
 * chargent aucune image depuis YouTube (choix de confidentialité du site).
 */
export function videoObjectSchema(
  c: CaseAvent,
  titre: string,
  description?: string,
): Record<string, unknown> {
  const id = c.youtubeId ?? '';
  const jour = String(c.jour).padStart(2, '0');
  return {
    '@type': 'VideoObject',
    name: titre,
    description:
      description ??
      `Vidéo du jour ${c.jour} du calendrier de l'Avent Musique Facile : ${titre}`,
    thumbnailUrl: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
    uploadDate: `${ANNEE_AVENT}-12-${jour}T07:30:00+01:00`,
    embedUrl: `https://www.youtube-nocookie.com/embed/${id}`,
    contentUrl: urlShort(id),
    publisher: {
      '@type': 'Organization',
      name: 'Musique Facile',
      url: 'https://musique-facile.fr',
    },
    inLanguage: 'fr',
  };
}

/**
 * Heure de référence d'une requête : `new Date()`, sauf en développement où
 * `?date=<ISO>` force l'heure (captures d'écran). Ignoré en production.
 */
export function maintenantPourRequete(url: URL): Date {
  if ((import.meta as any).env?.DEV) {
    const forcee = url.searchParams.get('date');
    if (forcee) {
      const d = new Date(forcee);
      if (!Number.isNaN(d.getTime())) return d;
    }
  }
  return new Date();
}
