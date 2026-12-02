/**
 * Titres publics des shorts YouTube (serveur uniquement).
 *
 * Interroge l'oEmbed public de YouTube. Une vidéo programmée non publique
 * renvoie 401/403 : on répond alors null, sans jamais lever d'exception.
 * Cache en mémoire du module : 24 h si trouvé, 10 min sinon.
 */

const CACHE_POSITIF_MS = 24 * 60 * 60 * 1000;
const CACHE_NEGATIF_MS = 10 * 60 * 1000;

const cache = new Map<string, { titre: string | null; expire: number }>();

export async function titreYouTube(id: string): Promise<string | null> {
  const maintenant = Date.now();
  const connu = cache.get(id);
  if (connu && connu.expire > maintenant) return connu.titre;

  let titre: string | null = null;
  try {
    const url = `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(
      `https://www.youtube.com/shorts/${id}`,
    )}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(1500) });
    if (res.ok) {
      const data = (await res.json()) as { title?: unknown };
      if (typeof data.title === 'string' && data.title.trim()) titre = data.title.trim();
    }
  } catch {
    titre = null;
  }

  cache.set(id, {
    titre,
    expire: maintenant + (titre ? CACHE_POSITIF_MS : CACHE_NEGATIF_MS),
  });
  return titre;
}
