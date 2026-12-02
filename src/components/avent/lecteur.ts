/**
 * Lecteur du calendrier de l'Avent : l'iframe YouTube n'existe qu'après un clic
 * du visiteur. Avant ça, la page ne demande rien à YouTube (ni miniature, ni
 * script) : même philosophie que VideoEmbed.astro.
 */
export function creerLecteur(embedUrl: string, titre: string): HTMLIFrameElement {
  const iframe = document.createElement('iframe');
  iframe.className = 'av-lecteur';
  iframe.src = embedUrl;
  iframe.title = titre;
  iframe.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
  iframe.referrerPolicy = 'strict-origin-when-cross-origin';
  return iframe;
}

/** Retire l'iframe (et donc la connexion à YouTube) du conteneur. */
export function retirerLecteur(hote: HTMLElement): void {
  hote.querySelector('iframe')?.removeAttribute('src');
  hote.replaceChildren();
}
