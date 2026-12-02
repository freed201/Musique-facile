/**
 * Calendrier de l'Avent : interactions de la machine à bille.
 *
 * Le HTML (numéros, zones cliquables, vue en liste) est écrit par le serveur ;
 * ce module anime la bille, ouvre la fenêtre de lecture et gère l'état de la
 * page laissée ouverte. L'iframe YouTube n'est créée qu'au clic.
 * Un seul requestAnimationFrame à la fois.
 */
import { COURBES, DECOR, repos } from './parcours';
import { creerLecteur, retirerLecteur } from './lecteur';
import type { CaseClient } from './types';

const SVG_NS = 'http://www.w3.org/2000/svg';
const NBSP = ' ';

export function initCalendrier(): void {
  const racine = document.querySelector<HTMLElement>('[data-av-calendrier]');
  if (!racine) return;

  const $ = <T extends Element = HTMLElement>(id: string) => document.getElementById(id) as unknown as T;
  const scene = $<SVGSVGElement>('av-machine');
  const orbe = $('av-orbe');
  const ombre = $('av-ombre');
  const touche = $('av-touche');
  const bulle = $('av-bulle');
  const annonce = $('av-annonce');
  const dialogue = $<HTMLDialogElement>('av-lecteur-dialogue');
  const hoteDialogue = $('av-lecteur-media');
  const hoteJour = document.getElementById('av-media-jour');
  const panneauJour = document.getElementById('av-panneau-jour');
  const boutonJouer = document.getElementById('av-jouer') as HTMLButtonElement | null;
  const libelleJouer = boutonJouer?.querySelector('[data-libelle]') ?? null;
  const calendrier = $('av-calendrier');
  const rejouer = $<HTMLButtonElement>('av-rejouer');
  const basculer = $<HTMLButtonElement>('av-bascule');
  const carteHit = $<SVGRectElement>('av-carte-zone');
  const carteMobile = $<HTMLButtonElement>('av-carte-mobile');

  const cases = JSON.parse(racine.dataset.cases ?? '[]') as CaseClient[];
  const courante = cases[Number(racine.dataset.scene ?? 1) - 1];
  const aujourdhui = racine.dataset.aujourdhui === 'oui';
  const petit = matchMedia('(max-width:700px)');
  const reduit = matchMedia('(prefers-reduced-motion: reduce)');
  const ouverte = (c: CaseClient) => c.e === 'ouverte';

  let choisie = courante.j;
  let liste = false;
  let animation: { jour: number; fin?: () => void } | null = null;
  let frame = 0;
  let appelant: HTMLElement | null = null;
  let observateur: IntersectionObserver | null = null;
  let posOrbe: [number, number] = repos(choisie);
  const afficheJour = hoteJour?.querySelector('img')?.getAttribute('src') ?? '';

  const creer = (balise: string, attrs: Record<string, string | number> = {}, texte = '') => {
    const el = document.createElementNS(SVG_NS, balise);
    for (const [nom, valeur] of Object.entries(attrs)) el.setAttribute(nom, String(valeur));
    el.textContent = texte;
    return el;
  };

  function etiquette(c: CaseClient): string {
    if (ouverte(c)) return `${c.d} · ${c.t}${c.o ? ' · Avec l’offre de Noël' : ''}`;
    return `${c.d} · ${c.e === 'en-attente' ? `Rendez-vous à 7${NBSP}h${NBSP}30` : 'À venir'}`;
  }
  const annoncer = (texte: string) => { annonce.textContent = texte; };
  function survol(c: CaseClient, actif: boolean) {
    bulle.hidden = !actif;
    if (actif) bulle.textContent = etiquette(c);
  }

  function positionner(x: number, y: number, saut = 0, creux = 0, roulis = 0) {
    posOrbe = [x, y];
    orbe.setAttribute('transform', `translate(${x} ${y + creux}) rotate(${roulis})`);
    ombre.setAttribute('cx', String(x + 2));
    ombre.setAttribute('cy', String(y + 15 + saut));
    ombre.setAttribute('opacity', String(Math.max(0.22, 0.9 - saut / 64)));
    touche.setAttribute('transform', `translate(0 ${creux})`);
    document.getElementById('av-chiffre-7')?.setAttribute('transform', `translate(0 ${creux})`);
    if (petit.matches) {
      // Cadrage serré qui suit la bille.
      const vx = Math.max(0, Math.min(DECOR.largeur - 660, x - 290));
      const vy = Math.max(DECOR.y, Math.min(DECOR.y + DECOR.hauteur - 363, y - 181));
      scene.setAttribute('viewBox', [vx, vy, 660, 363].join(' '));
    } else {
      scene.setAttribute('viewBox', `${DECOR.x} ${DECOR.y} ${DECOR.largeur} ${DECOR.hauteur}`);
    }
  }

  function afficherCarton(n: number) {
    const c = cases[n - 1];
    const date = n === 1 ? '1er décembre' : `${n} décembre`;
    $('av-carton-date').textContent = date;
    $('av-carton-lire').textContent = ouverte(c) ? '▶ Lire la vidéo' : `À 7${NBSP}h${NBSP}30`;
    for (const el of [carteHit, carteMobile]) {
      el.setAttribute('aria-label', etiquette(c));
      el.setAttribute('aria-disabled', String(!ouverte(c)));
    }
  }

  function arreter() {
    cancelAnimationFrame(frame);
    frame = 0;
    animation = null;
    scene.removeAttribute('aria-busy');
  }

  function terminer() {
    if (!animation) return;
    const { jour, fin } = animation;
    arreter();
    choisie = jour;
    positionner(...repos(jour));
    afficherCarton(jour);
    if (!reduit.matches && jour === courante.j) {
      const [x, y] = repos(jour);
      const notes = creer('g', { class: 'av-notes', 'aria-hidden': 'true' });
      for (const [decalage, glyphe] of [[-21, '♪'], [17, '♫']] as const) {
        notes.append(creer('text', { x: x + decalage, y: y - 18, class: 'av-note' }, glyphe));
      }
      $('av-gravure').append(notes);
      setTimeout(() => notes.remove(), 480);
    }
    fin?.();
  }

  function deplacer(jour: number, fin?: () => void) {
    arreter();
    bulle.hidden = true;
    const depart = repos(Math.max(1, jour - 1));
    const arrivee = repos(jour);
    const chemin = creer('path', {
      d: jour === 1 ? `M${arrivee.join(' ')} l.01 0` : `M${depart.join(' ')} ${COURBES[jour]}`,
    }) as SVGPathElement;
    animation = { jour, fin };
    if (reduit.matches) { terminer(); return; }
    const longueur = chemin.getTotalLength();
    const duree = jour === 7 ? 1180 : jour === 8 ? 1040 : 700;
    scene.setAttribute('aria-busy', 'true');
    let t0: number | null = null;
    function pas(maintenant: number) {
      if (!animation || animation.jour !== jour) return;
      if (t0 === null) t0 = maintenant;
      const t = Math.min(1, (maintenant - t0) / duree);
      const s = t * t * (3 - 2 * t);
      const pt = chemin.getPointAtLength(longueur * s);
      const hauteur = jour === 7
        ? Math.max(0, 427 - pt.y) * Math.min(1, Math.max(0, (pt.x - 635) / 65))
        : jour === 1 ? 10 * Math.sin(t * Math.PI) : 0;
      const creux = jour === 7 ? 3 * Math.max(0, 1 - Math.abs(t - 0.89) / 0.09)
        : jour === 8 ? 3 * Math.max(0, 1 - t * 8) : 0;
      positionner(pt.x, pt.y - (jour === 1 ? hauteur : 0), hauteur, creux, 24 * Math.sin(t * Math.PI));
      if (t < 1) frame = requestAnimationFrame(pas); else terminer();
    }
    frame = requestAnimationFrame(pas);
  }

  // ---------- Lecteur ----------
  function fermerEnLigne() {
    if (!hoteJour || !hoteJour.querySelector('iframe')) return;
    retirerLecteur(hoteJour);
    const affiche = document.createElement('img');
    affiche.className = 'av-affiche';
    affiche.src = afficheJour;
    affiche.width = 99;
    affiche.height = 176;
    affiche.alt = '';
    hoteJour.append(affiche);
    panneauJour?.classList.remove('av-panneau-jour--lecture');
    if (libelleJouer) libelleJouer.textContent = 'Lire la vidéo';
  }

  function ouvrirFenetre(n: number, source: HTMLElement) {
    if (dialogue.open) return;
    const c = cases[n - 1];
    if (!c.u) return;
    fermerEnLigne();
    appelant = source;
    $('av-lecteur-titre').textContent = c.t ?? '';
    $('av-lecteur-jour').textContent = c.d;
    hoteDialogue.replaceChildren(creerLecteur(c.u, c.t ?? ''));
    dialogue.showModal();
    $('av-fermer').focus();
  }

  function demanderJour(c: CaseClient, source: HTMLElement) {
    observateur?.disconnect();
    if (!ouverte(c)) { annoncer(etiquette(c)); survol(c, true); return; }
    if (dialogue.open) return;
    if (source.classList.contains('av-case')) {
      source.classList.remove('av-case--deplie');
      void source.offsetWidth;
      source.classList.add('av-case--deplie');
    }
    deplacer(c.j, () => ouvrirFenetre(c.j, source));
  }

  function auClavier(el: Element, action: () => void) {
    el.addEventListener('click', action);
    el.addEventListener('keydown', (e) => {
      const k = (e as KeyboardEvent).key;
      if (k === 'Enter' || k === ' ') { e.preventDefault(); action(); }
    });
  }

  // ---------- Câblage des éléments écrits par le serveur ----------
  document.querySelectorAll<SVGRectElement>('.av-zone[data-jour]').forEach((zone) => {
    const c = cases[Number(zone.dataset.jour) - 1];
    auClavier(zone, () => demanderJour(c, zone as unknown as HTMLElement));
    for (const type of ['pointerenter', 'focus']) zone.addEventListener(type, () => survol(c, true));
    for (const type of ['pointerleave', 'blur']) zone.addEventListener(type, () => survol(c, false));
  });
  document.querySelectorAll<HTMLButtonElement>('.av-case[data-jour]').forEach((tuile) => {
    const c = cases[Number(tuile.dataset.jour) - 1];
    tuile.addEventListener('click', () => demanderJour(c, tuile));
  });
  auClavier(carteHit, () => demanderJour(cases[choisie - 1], carteHit as unknown as HTMLElement));
  carteMobile.addEventListener('click', () => demanderJour(cases[choisie - 1], carteMobile));

  function majMiseEnPage() {
    rejouer.hidden = liste && !petit.matches;
    if (petit.matches) { scene.setAttribute('aria-hidden', 'true'); $('av-zones').setAttribute('display', 'none'); }
    else { scene.removeAttribute('aria-hidden'); $('av-zones').removeAttribute('display'); }
    positionner(...posOrbe);
  }
  majMiseEnPage();
  afficherCarton(choisie);
  petit.addEventListener('change', majMiseEnPage);
  reduit.addEventListener('change', () => { if (reduit.matches) terminer(); });

  basculer.addEventListener('click', () => {
    liste = !liste;
    calendrier.classList.toggle('av-calendrier--liste', liste);
    basculer.setAttribute('aria-expanded', String(liste));
    basculer.textContent = liste ? 'Revenir à la machine' : 'Voir les cases en liste';
    rejouer.hidden = liste && !petit.matches;
  });

  rejouer.disabled = !ouverte(courante);
  rejouer.addEventListener('click', () => {
    observateur?.disconnect();
    deplacer(courante.j, () => annoncer(`La bille est sur la case ${courante.j}.`));
  });

  // Première entrée de la machine dans le champ : la bille rejoint le jour ouvert.
  if (ouverte(courante) && !reduit.matches && 'IntersectionObserver' in window) {
    observateur = new IntersectionObserver((entrees) => {
      if (!entrees.some((e) => e.isIntersecting)) return;
      observateur?.disconnect();
      if (!animation && !dialogue.open && !hoteJour?.querySelector('iframe')) deplacer(courante.j);
    }, { threshold: 0.28 });
    observateur.observe($('av-panneau-machine'));
  }

  // ---------- Case du jour : lecteur en ligne ----------
  boutonJouer?.addEventListener('click', () => {
    if (!ouverte(courante) || !hoteJour || !courante.u) return;
    if (hoteJour.querySelector('iframe')) { fermerEnLigne(); return; }
    observateur?.disconnect();
    arreter();
    choisie = courante.j;
    positionner(...repos(choisie));
    afficherCarton(choisie);
    hoteJour.replaceChildren(creerLecteur(courante.u, courante.t ?? ''));
    panneauJour?.classList.add('av-panneau-jour--lecture');
    if (libelleJouer) libelleJouer.textContent = 'Fermer le lecteur';
  });

  // ---------- Fenêtre de lecture ----------
  $('av-fermer').addEventListener('click', () => dialogue.close());
  dialogue.addEventListener('click', (e) => {
    if (e.target !== dialogue) return;
    const r = dialogue.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialogue.close();
  });
  dialogue.addEventListener('close', () => {
    retirerLecteur(hoteDialogue);
    if (appelant?.isConnected && appelant.getClientRects().length) appelant.focus();
    else boutonJouer?.focus();
    appelant = null;
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !dialogue.open && animation) {
      arreter();
      positionner(...repos(choisie));
      afficherCarton(choisie);
    }
  });

  // ---------- Page laissée ouverte : recharger à la prochaine ouverture ----------
  const prochaine = Date.parse(racine.dataset.prochaine ?? '');
  function verifierOuverture() {
    if (Number.isNaN(prochaine) || Date.now() < prochaine) return;
    // Ne jamais couper une vidéo en cours, ni boucler si le CDN sert encore l'ancienne page.
    if (dialogue.open || hoteJour?.querySelector('iframe')) { setTimeout(verifierOuverture, 60_000); return; }
    try {
      const dernier = Number(sessionStorage.getItem('av-rechargement') ?? 0);
      if (Date.now() - dernier < 30_000) return;
      sessionStorage.setItem('av-rechargement', String(Date.now()));
    } catch { /* stockage indisponible : on recharge une seule fois par événement */ }
    location.reload();
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) verifierOuverture(); });
  const delai = prochaine - Date.now() + 2000;
  if (delai > 0 && delai < 2 ** 31 - 1) setTimeout(verifierOuverture, delai);
}
