/**
 * POST /api/avent-inscription
 * Inscription au rappel quotidien du calendrier de l'Avent 2026.
 *
 * Body JSON :
 * {
 *   prenom?: string (facultatif, 80 caractères max)
 *   email: string (requis)
 *   consent: boolean (requis, doit valoir true)
 * }
 *
 * Effets :
 *  1. Inscrit le contact dans Brevo, UNIQUEMENT dans la liste dédiée
 *     BREVO_LIST_AVENT_2026 (ni liste générale, ni liste instrument).
 *     Attributs : PRENOM (si fourni), SOURCE = calendrier-avent-2026, OPTIN_DATE.
 *     Si l'ajout échoue, la route répond 502.
 *  2. Envoie l'email de bienvenue (transactionnel, buildAventWelcomeEmail).
 *     Si cet envoi échoue alors que le contact est ajouté, la route répond
 *     quand même { ok: true } et journalise l'échec.
 *  Aucune notification à Fred.
 *
 * Env vars :
 *   BREVO_API_KEY           -- clé API v3 (xkeysib-...)
 *   BREVO_LIST_AVENT_2026   -- ID numérique de la liste dédiée (44)
 *   BREVO_SENDER_EMAIL      -- (optionnel) défaut : contact@musique-facile.fr
 *   BREVO_SENDER_NAME       -- (optionnel) défaut : Fred Fieffé · Musique Facile
 */
import type { APIRoute } from 'astro';
import { getClientIp, rateLimit, tooManyRequests } from './_rate-limit';
import { buildAventWelcomeEmail } from './_avent-emails';

export const prerender = false;

const BREVO_CONTACTS_URL = 'https://api.brevo.com/v3/contacts';
const BREVO_SMTP_URL = 'https://api.brevo.com/v3/smtp/email';

interface AventBody {
  prenom?: string;
  email?: string;
  consent?: boolean;
}

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

const isValidEmail = (email: string): boolean =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 254;

export const POST: APIRoute = async ({ request }) => {
  const rl = rateLimit(`avent:${getClientIp(request)}`, { limit: 4, windowMs: 60_000 });
  if (!rl.ok) return tooManyRequests(rl.retryAfter);

  let body: AventBody;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Requête invalide' }, 400);
  }

  const { prenom, email, consent } = body ?? {};

  if (typeof email !== 'string' || !isValidEmail(email.trim())) {
    return json({ error: 'Email invalide' }, 400);
  }
  if (consent !== true) return json({ error: 'Consentement requis' }, 400);

  const apiKey = process.env.BREVO_API_KEY;
  if (!apiKey) return json({ error: 'Service email non configuré' }, 500);

  const listeAvent = parseInt(process.env.BREVO_LIST_AVENT_2026 ?? '', 10);
  if (Number.isNaN(listeAvent)) return json({ error: 'Liste non configurée' }, 500);

  const senderEmail = process.env.BREVO_SENDER_EMAIL || 'contact@musique-facile.fr';
  const senderName = process.env.BREVO_SENDER_NAME || 'Fred Fieffé · Musique Facile';

  const emailPropre = email.trim().toLowerCase();
  const prenomPropre =
    typeof prenom === 'string' && prenom.trim() ? prenom.trim().slice(0, 80) : null;

  const headers = { accept: 'application/json', 'api-key': apiKey, 'content-type': 'application/json' };

  try {
    const contactRes = await fetch(BREVO_CONTACTS_URL, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        email: emailPropre,
        listIds: [listeAvent],
        attributes: {
          ...(prenomPropre ? { PRENOM: prenomPropre } : {}),
          SOURCE: 'calendrier-avent-2026',
          OPTIN_DATE: new Date().toISOString(),
        },
        updateEnabled: true,
      }),
    });

    // 201 = créé, 204 = contact existant mis à jour.
    if (contactRes.status !== 201 && contactRes.status !== 204) {
      const errData = await contactRes.json().catch(() => ({}));
      console.error('[avent-inscription] Ajout du contact échoué :', contactRes.status, errData);
      return json({ error: "Inscription impossible pour le moment" }, 502);
    }

    try {
      const mail = buildAventWelcomeEmail(prenomPropre);
      const mailRes = await fetch(BREVO_SMTP_URL, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          sender: { email: senderEmail, name: senderName },
          to: [prenomPropre ? { email: emailPropre, name: prenomPropre } : { email: emailPropre }],
          subject: mail.subject,
          htmlContent: mail.html,
          textContent: mail.text,
          tags: ['calendrier-avent-2026', 'bienvenue'],
        }),
      });
      if (!mailRes.ok) {
        console.warn('[avent-inscription] Email de bienvenue échoué :', mailRes.status);
      }
    } catch (err) {
      console.warn('[avent-inscription] Email de bienvenue : erreur', err);
    }

    return json({ ok: true });
  } catch (err) {
    console.error('[avent-inscription] Erreur inattendue :', err);
    return json({ error: 'Service indisponible' }, 503);
  }
};
