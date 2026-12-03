/**
 * POST /api/carte-cadeau-webhook/
 *
 * ⚠️ URL à déclarer dans Stripe AVEC le slash final : https://musique-facile.fr/api/carte-cadeau-webhook/
 * Sans lui, le site répond 308 (trailingSlash 'always') et Stripe, qui ne suit pas
 * les redirections, considère la livraison comme échouée.
 * Webhook Stripe de la carte cadeau : dès qu'un achat est payé, attribue le
 * code suivant et envoie l'e-mail à l'acheteur (code, bon PDF en pièce jointe,
 * mode d'emploi), puis notifie Fred.
 *
 * Événements à activer dans Stripe (Développeurs > Webhooks) :
 *   checkout.session.completed            (traité si payment_status = paid)
 *   checkout.session.async_payment_succeeded
 * Les autres événements et les sessions d'un autre lien de paiement reçoivent 200 sans effet.
 *
 * Fonctionnement (sans base de données, sans SDK Stripe) :
 *  1. Signature : en-tête Stripe-Signature, HMAC-SHA256 de `${t}.${corps brut}`
 *     avec STRIPE_WEBHOOK_SECRET, comparaison à temps constant, tolérance 5 min.
 *  2. Idempotence : si la metadata du PaymentIntent contient déjà
 *     `carte_cadeau_envoyee` (ou `carte_cadeau_statut`), rien n'est renvoyé.
 *  3. Attribution : toutes les sessions payées du lien de paiement sont listées
 *     via l'API Stripe, triées (created puis id) ; l'index de la session courante
 *     est l'index du code dans CARTE_CADEAU_CODES. Deux achats simultanés ne
 *     partagent donc pas un code, et un rejeu retrouve le même.
 *  4. Codes épuisés : alerte à Fred + e-mail « code sous 24 heures » à l'acheteur,
 *     réponse 200 (Stripe ne rejoue pas en boucle).
 *  5. Après l'envoi, la metadata du PaymentIntent reçoit `carte_cadeau_envoyee`
 *     (le code) et `carte_cadeau_valide_jusquau` (AAAA-MM-JJ).
 *  Erreur Brevo ou Stripe transitoire : réponse 500, Stripe rejoue l'événement.
 *  Les journaux ne contiennent ni e-mail ni code complet (masque MF-***XYZ).
 *
 * Env vars (Vercel + .env local) :
 *   STRIPE_SECRET_KEY               -- clé API RESTREINTE : lecture Checkout Sessions,
 *                                      lecture/écriture PaymentIntents   [REQUIS]
 *   STRIPE_WEBHOOK_SECRET           -- secret de signature du webhook (whsec_...)   [REQUIS]
 *   STRIPE_CARTE_CADEAU_PAYMENT_LINK -- id du lien de paiement (plink_...)   [REQUIS]
 *   CARTE_CADEAU_CODES              -- codes Podia séparés par des virgules, dans l'ordre d'attribution   [REQUIS]
 *   BREVO_API_KEY                   -- clé API v3 (xkeysib-...)   [REQUIS]
 *   BREVO_SENDER_EMAIL              -- expéditeur validé (déf. contact@musique-facile.fr)
 *   BREVO_SENDER_NAME               -- nom expéditeur (déf. « Fred Fieffé · Musique Facile »)
 *   CONTACT_NOTIFY_EMAIL            -- destinataire des notifications (déf. fred@musique-facile.fr)
 *   (PUBLIC_CARTE_CADEAU_PAYMENT_URL sert à la page de vente, pas à ce webhook.)
 *
 * Ajouter des codes : les ajouter À LA FIN de CARTE_CADEAU_CODES, jamais au début
 * ni au milieu, sinon les index des achats déjà traités changent.
 */
import type { APIRoute } from 'astro';
import { buildBonPdf } from '../../utils/carte-cadeau-bon';
import { CARTE_PRIX } from '../../data/carte-cadeau';
import {
  buildBuyerEmail,
  buildFredNotification,
  buildPendingBuyerEmail,
  buildStockAlert,
  sendBrevoEmail,
} from './_carte-cadeau-emails';
import {
  StripeError,
  codeForSession,
  customField,
  formatDateFr,
  getPaymentIntent,
  listCompletedSessions,
  maskCode,
  parseCodes,
  setPaymentIntentMetadata,
  validUntilIso,
  verifyStripeSignature,
  type StripeSession,
} from './_carte-cadeau-stripe';

export const prerender = false;

const HANDLED = new Set(['checkout.session.completed', 'checkout.session.async_payment_succeeded']);

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });

export const POST: APIRoute = async ({ request }) => {
  const secretKey = process.env.STRIPE_SECRET_KEY;
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  const paymentLink = process.env.STRIPE_CARTE_CADEAU_PAYMENT_LINK;
  const codes = parseCodes(process.env.CARTE_CADEAU_CODES);
  const brevoKey = process.env.BREVO_API_KEY;
  if (!secretKey || !webhookSecret || !paymentLink || !brevoKey) {
    console.error('[carte-cadeau-webhook] Configuration incomplète (variables Stripe ou Brevo manquantes)');
    return json({ error: 'Service non configuré' }, 500);
  }

  // Corps brut : indispensable à la vérification de la signature.
  const rawBody = await request.text();
  const sig = verifyStripeSignature(rawBody, request.headers.get('stripe-signature'), webhookSecret);
  if (!sig.ok) {
    console.warn('[carte-cadeau-webhook] Signature refusée :', sig.reason);
    return json({ error: 'Signature invalide' }, 400);
  }

  let event: { id?: string; type?: string; data?: { object?: StripeSession } };
  try {
    event = JSON.parse(rawBody);
  } catch {
    return json({ error: 'Corps invalide' }, 400);
  }

  const session = event.data?.object;
  if (!event.type || !HANDLED.has(event.type) || !session?.id) {
    return json({ received: true, ignored: 'événement non traité' });
  }
  if (session.payment_link !== paymentLink) {
    return json({ received: true, ignored: 'autre lien de paiement' });
  }
  if (session.payment_status !== 'paid') {
    // Paiement asynchrone en attente : async_payment_succeeded suivra.
    return json({ received: true, ignored: 'paiement non confirmé' });
  }

  const senderEmail = process.env.BREVO_SENDER_EMAIL || 'contact@musique-facile.fr';
  const senderName = process.env.BREVO_SENDER_NAME || 'Fred Fieffé · Musique Facile';
  const fredEmail = process.env.CONTACT_NOTIFY_EMAIL || 'fred@musique-facile.fr';
  const base = { apiKey: brevoKey, senderEmail, senderName };

  try {
    const piId = session.payment_intent;
    if (!piId) throw new Error('PaymentIntent absent de la session');

    // Idempotence.
    const pi = await getPaymentIntent(piId, secretKey);
    if (pi.metadata?.carte_cadeau_envoyee || pi.metadata?.carte_cadeau_statut) {
      console.log('[carte-cadeau-webhook] Déjà traité, rien à renvoyer :', session.id);
      return json({ received: true, already: true });
    }

    // Attribution du code.
    const sessions = await listCompletedSessions(paymentLink, secretKey);
    const result = codeForSession(sessions, session.id, codes);
    if ('missing' in result) {
      // La liste Stripe n'a pas encore rattrapé l'événement : on laisse Stripe rejouer.
      throw new StripeError('session absente de la liste Stripe', 0, true);
    }

    const buyerEmail = session.customer_details?.email?.trim() || '';
    const fullName = session.customer_details?.name?.trim() || '';
    const prenom = fullName ? fullName.split(/\s+/)[0]!.slice(0, 40) : null;
    const destinataire = customField(session, 'destinataire');
    const expediteur = customField(session, 'expediteur');

    if ('overflow' in result) {
      console.error(`[carte-cadeau-webhook] Codes épuisés (achat n° ${result.index + 1} pour ${codes.length} codes)`, session.id);
      await sendBrevoEmail({
        ...base,
        to: { email: fredEmail },
        mail: buildStockAlert({
          buyerEmail,
          destinataire,
          expediteur,
          sessionId: session.id,
          index: result.index,
          total: codes.length,
        }),
        tags: ['carte-cadeau', 'alerte-stock'],
      });
      if (buyerEmail) {
        await sendBrevoEmail({
          ...base,
          to: prenom ? { email: buyerEmail, name: prenom } : { email: buyerEmail },
          replyTo: { email: fredEmail },
          mail: buildPendingBuyerEmail({ prenom }),
          tags: ['carte-cadeau', 'code-sous-24h'],
        });
      }
      await setPaymentIntentMetadata(piId, { carte_cadeau_statut: 'en_attente_code' }, secretKey);
      return json({ received: true, pending: true });
    }

    const { code } = result;
    const validIso = validUntilIso(session.created);
    const validLabel = formatDateFr(validIso);

    if (buyerEmail) {
      const pdf = await buildBonPdf({ code, validUntilLabel: validLabel, destinataire, expediteur });
      await sendBrevoEmail({
        ...base,
        to: prenom ? { email: buyerEmail, name: prenom } : { email: buyerEmail },
        replyTo: { email: fredEmail },
        mail: buildBuyerEmail({ prenom, code, validUntilLabel: validLabel }),
        tags: ['carte-cadeau', 'code-acheteur'],
        attachment: [{ name: 'carte-cadeau-musique-facile.pdf', content: Buffer.from(pdf).toString('base64') }],
      });
    } else {
      console.error('[carte-cadeau-webhook] Aucune adresse e-mail acheteur, code attribué :', maskCode(code), session.id);
    }

    await setPaymentIntentMetadata(
      piId,
      { carte_cadeau_envoyee: code, carte_cadeau_valide_jusquau: validIso },
      secretKey,
    );
    console.log('[carte-cadeau-webhook] Carte envoyée :', maskCode(code), session.id);

    // Notification à Fred : utile mais pas critique, on ne rejoue pas pour elle.
    try {
      await sendBrevoEmail({
        ...base,
        to: { email: fredEmail },
        mail: buildFredNotification({
          code,
          validUntilLabel: validLabel,
          buyerEmail: buyerEmail || 'non renseigné',
          destinataire,
          expediteur,
          sessionId: session.id,
          amountLabel: CARTE_PRIX.display,
        }),
        tags: ['carte-cadeau', 'notification-fred'],
      });
    } catch (err) {
      console.warn('[carte-cadeau-webhook] Notification à Fred échouée :', (err as Error).message);
    }

    return json({ received: true, sent: true });
  } catch (err) {
    // Brevo, Stripe ou réseau : 500 pour que Stripe rejoue l'événement.
    console.error('[carte-cadeau-webhook] Erreur, Stripe rejouera :', (err as Error).message);
    return json({ error: 'Traitement échoué, nouvel essai attendu' }, 500);
  }
};
