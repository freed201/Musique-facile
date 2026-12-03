/**
 * GET /api/carte-cadeau-bon/?session_id=cs_...  (slash final obligatoire : trailingSlash 'always')
 * Renvoie le bon cadeau (PDF A5) d'un achat payé : c'est le bouton « Télécharger
 * le bon cadeau » de /carte-cadeau/merci/.
 *
 * Vérifie auprès de Stripe que la session existe, est payée et vient du bon lien
 * de paiement. Le code est lu dans la metadata du PaymentIntent
 * (`carte_cadeau_envoyee`) ; sinon il est recalculé par l'index, comme dans le
 * webhook. Réponse 404 générique dans tous les autres cas (l'identifiant de
 * session est le seul secret : on ne dit pas pourquoi ça échoue).
 *
 * Env vars (Vercel + .env local) :
 *   STRIPE_SECRET_KEY                -- clé API RESTREINTE : lecture Checkout Sessions,
 *                                       lecture/écriture PaymentIntents   [REQUIS]
 *   STRIPE_CARTE_CADEAU_PAYMENT_LINK -- id du lien de paiement (plink_...)   [REQUIS]
 *   CARTE_CADEAU_CODES               -- codes Podia séparés par des virgules (repli par index)   [REQUIS]
 *   STRIPE_WEBHOOK_SECRET            -- utilisé par le webhook seulement
 *   PUBLIC_CARTE_CADEAU_PAYMENT_URL  -- utilisé par la page de vente seulement
 */
import type { APIRoute } from 'astro';
import { getClientIp, rateLimit, tooManyRequests } from './_rate-limit';
import { buildBonPdf } from '../../utils/carte-cadeau-bon';
import {
  StripeError,
  codeForSession,
  customField,
  formatDateFr,
  getPaymentIntent,
  getSession,
  listCompletedSessions,
  maskCode,
  parseCodes,
  validUntilIso,
} from './_carte-cadeau-stripe';

export const prerender = false;

const json = (data: unknown, status: number) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });

const notFound = () => json({ error: 'Bon introuvable' }, 404);

export const GET: APIRoute = async ({ request, url }) => {
  const rl = rateLimit(`carte-cadeau-bon:${getClientIp(request)}`, { limit: 10, windowMs: 60_000 });
  if (!rl.ok) return tooManyRequests(rl.retryAfter);

  const sessionId = url.searchParams.get('session_id') ?? '';
  if (!/^cs_[A-Za-z0-9_]{8,200}$/.test(sessionId)) return notFound();

  const secretKey = process.env.STRIPE_SECRET_KEY;
  const paymentLink = process.env.STRIPE_CARTE_CADEAU_PAYMENT_LINK;
  if (!secretKey || !paymentLink) {
    console.error('[carte-cadeau-bon] Configuration incomplète (variables Stripe manquantes)');
    return json({ error: 'Service non configuré' }, 500);
  }

  try {
    const session = await getSession(sessionId, secretKey);
    if (session.payment_link !== paymentLink || session.payment_status !== 'paid') return notFound();

    let code = '';
    let validIso = validUntilIso(session.created);
    if (session.payment_intent) {
      const pi = await getPaymentIntent(session.payment_intent, secretKey);
      code = pi.metadata?.carte_cadeau_envoyee ?? '';
      if (code && pi.metadata?.carte_cadeau_valide_jusquau) validIso = pi.metadata.carte_cadeau_valide_jusquau;
    }
    if (!code) {
      const sessions = await listCompletedSessions(paymentLink, secretKey);
      const result = codeForSession(sessions, session.id, parseCodes(process.env.CARTE_CADEAU_CODES));
      if (!('code' in result)) return notFound();
      code = result.code;
    }

    const pdf = await buildBonPdf({
      code,
      validUntilLabel: formatDateFr(validIso),
      destinataire: customField(session, 'destinataire'),
      expediteur: customField(session, 'expediteur'),
    });
    console.log('[carte-cadeau-bon] Bon téléchargé :', maskCode(code));
    return new Response(pdf, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': 'attachment; filename="carte-cadeau-musique-facile.pdf"',
        'Cache-Control': 'private, no-store',
      },
    });
  } catch (err) {
    if (err instanceof StripeError && err.status === 404) return notFound();
    console.error('[carte-cadeau-bon] Erreur :', (err as Error).message);
    return json({ error: 'Service indisponible' }, 502);
  }
};
