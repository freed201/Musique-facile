/**
 * E-mails de la carte cadeau (transactionnels Brevo), envoyés par
 * /api/carte-cadeau-webhook :
 *  - e-mail à l'acheteur : le code, la date limite, le mode d'emploi, le bon en pièce jointe ;
 *  - e-mail « code sous 24 heures » quand les codes sont épuisés ;
 *  - notification à Fred (code complet, acheteur, prénoms saisis, session) ;
 *  - alerte à Fred quand les codes sont épuisés.
 *
 * Même mécanique que _avent-emails.ts / avent-inscription.ts : fetch direct sur
 * l'API v3 de Brevo, sans SDK. BROUILLON à valider par Fred.
 */
import {
  CARTE_PRIX,
  CARTE_URL_UTILISER_ABSOLUE,
  CARTE_REMBOURSEMENT,
  CARTE_CONTACT_EMAIL,
} from '../../data/carte-cadeau';

const BREVO_SMTP_URL = 'https://api.brevo.com/v3/smtp/email';

export interface Mail {
  subject: string;
  html: string;
  text: string;
}

const escapeHtml = (s: string): string =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string);

const baseStyle = `font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Arial,sans-serif;line-height:1.6;color:#1a1a2e`;
const wrapStyle = `max-width:600px;margin:0 auto;padding:24px;background:#ffffff`;
const btnStyle = `display:inline-block;padding:14px 28px;background:#6C3FA0;color:#ffffff;font-weight:600;font-size:16px;text-decoration:none;border-radius:8px`;
const footerStyle = `font-size:13px;color:#666666;line-height:1.5;border-top:1px solid #eeeeee;padding-top:16px;margin-top:32px`;

const page = (title: string, body: string) => `<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><title>${escapeHtml(title)}</title></head>
<body style="margin:0;background:#f8f9fc;${baseStyle}">
  <div style="${wrapStyle}">
${body}
    <div style="${footerStyle}">Fred Fieffé, Musique Facile.</div>
  </div>
</body></html>`;

const salut = (prenom: string | null) => (prenom ? `Bonjour ${prenom},` : 'Bonjour,');

/** E-mail à l'acheteur, avec le code. Le PDF du bon est ajouté à l'envoi (pièce jointe). */
export function buildBuyerEmail(p: { prenom: string | null; code: string; validUntilLabel: string }): Mail {
  const { code, validUntilLabel } = p;
  const subject = `Votre carte cadeau Musique Facile : le code et le bon à offrir`;

  const html = page(
    subject,
    `    <p style="font-size:18px;margin:0 0 16px">${escapeHtml(salut(p.prenom))}</p>
    <p>Merci pour votre achat. Votre carte cadeau Musique Facile est prête : elle permet d'offrir <strong>le Pack de son choix</strong> (guitare, ukulélé ou piano).</p>

    <div style="background:#f5f0fa;border-left:4px solid #6C3FA0;padding:16px 20px;border-radius:6px;margin:24px 0;text-align:center">
      <p style="margin:0 0 4px;font-size:14px;color:#555555">Le code de la carte cadeau</p>
      <p style="margin:0;font-size:32px;font-weight:700;letter-spacing:1px;white-space:nowrap">${escapeHtml(code)}</p>
      <p style="margin:8px 0 0;font-size:15px">Valable jusqu'au <strong>${escapeHtml(validUntilLabel)}</strong></p>
    </div>

    <p>Le bon cadeau est en pièce jointe (PDF) : vous pouvez l'imprimer et le remettre en main propre, ou transférer cet e-mail.</p>

    <h3 style="margin:24px 0 8px;font-size:17px">Comment la personne l'utilise</h3>
    <ol style="padding-left:20px;margin:0 0 16px">
      <li>Elle choisit son Pack (guitare, ukulélé, piano débutant ou piano avancé), depuis la page du mode d'emploi.</li>
      <li>Sur la page de paiement, elle saisit le code dans le champ coupon : le prix passe à 0&nbsp;€.</li>
      <li>Elle crée son accès et commence. L'accès reste ouvert à vie.</li>
    </ol>
    <p style="text-align:center;margin:24px 0">
      <a href="${CARTE_URL_UTILISER_ABSOLUE}" style="${btnStyle}">Voir le mode d'emploi</a>
    </p>
    <p style="font-size:14px;color:#555555">Le code est à usage unique. Le QR code du bon mène directement à cette page.</p>

    <h3 style="margin:24px 0 8px;font-size:17px">Remboursement</h3>
    <p>${escapeHtml(CARTE_REMBOURSEMENT)}</p>

    <p>Une question ? Répondez simplement à cet e-mail ou écrivez à ${escapeHtml(CARTE_CONTACT_EMAIL)}.</p>
    <p style="margin-top:24px">Bonne musique à la personne qui va la recevoir.<br>Fred</p>`,
  );

  const text = `${salut(p.prenom)}

Merci pour votre achat. Votre carte cadeau Musique Facile est prête : elle permet d'offrir le Pack de son choix (guitare, ukulélé ou piano).

LE CODE DE LA CARTE CADEAU : ${code}
Valable jusqu'au ${validUntilLabel}

Le bon cadeau est en pièce jointe (PDF) : vous pouvez l'imprimer et le remettre en main propre, ou transférer cet e-mail.

COMMENT LA PERSONNE L'UTILISE
1. Elle choisit son Pack (guitare, ukulélé, piano débutant ou piano avancé), depuis la page du mode d'emploi : ${CARTE_URL_UTILISER_ABSOLUE}
2. Sur la page de paiement, elle saisit le code dans le champ coupon : le prix passe à 0 €.
3. Elle crée son accès et commence. L'accès reste ouvert à vie.

Le code est à usage unique. Le QR code du bon mène directement à la page du mode d'emploi.

REMBOURSEMENT
${CARTE_REMBOURSEMENT}

Une question ? Répondez simplement à cet e-mail ou écrivez à ${CARTE_CONTACT_EMAIL}.

Bonne musique à la personne qui va la recevoir.
Fred
`;
  return { subject, html, text };
}

/** E-mail à l'acheteur quand tous les codes sont déjà attribués : le code suivra sous 24 heures. */
export function buildPendingBuyerEmail(p: { prenom: string | null }): Mail {
  const subject = 'Votre carte cadeau Musique Facile : votre code vous sera envoyé sous 24 heures';
  const html = page(
    subject,
    `    <p style="font-size:18px;margin:0 0 16px">${escapeHtml(salut(p.prenom))}</p>
    <p>Merci pour votre achat de la carte cadeau Musique Facile.</p>
    <p>Votre code vous sera envoyé par e-mail sous 24 heures, avec le bon à imprimer et le mode d'emploi. Je m'en occupe personnellement.</p>
    <p>Une question d'ici là ? Répondez simplement à cet e-mail ou écrivez à ${escapeHtml(CARTE_CONTACT_EMAIL)}.</p>
    <p style="margin-top:24px">Fred</p>`,
  );
  const text = `${salut(p.prenom)}

Merci pour votre achat de la carte cadeau Musique Facile.

Votre code vous sera envoyé par e-mail sous 24 heures, avec le bon à imprimer et le mode d'emploi. Je m'en occupe personnellement.

Une question d'ici là ? Répondez simplement à cet e-mail ou écrivez à ${CARTE_CONTACT_EMAIL}.

Fred
`;
  return { subject, html, text };
}

export interface FredNotice {
  code: string;
  validUntilLabel: string;
  buyerEmail: string;
  destinataire: string;
  expediteur: string;
  sessionId: string;
  amountLabel: string;
}

/** Notification à Fred : le code attribué (complet), l'acheteur, les prénoms saisis. */
export function buildFredNotification(n: FredNotice): Mail {
  const subject = `Carte cadeau vendue : ${n.code}`;
  const rows: [string, string][] = [
    ['Montant', n.amountLabel],
    ['Code attribué', n.code],
    ['Valable jusqu\'au', n.validUntilLabel],
    ['E-mail de l\'acheteur', n.buyerEmail],
    ['Pour (destinataire)', n.destinataire || 'non renseigné'],
    ['De la part de', n.expediteur || 'non renseigné'],
    ['Session Stripe', n.sessionId],
  ];
  const html = page(
    subject,
    `    <p>Une carte cadeau vient d'être vendue et envoyée automatiquement.</p>
    <table style="border-collapse:collapse;margin:16px 0">${rows
      .map(
        ([k, v]) =>
          `<tr><td style="padding:4px 16px 4px 0;color:#555555">${escapeHtml(k)}</td><td style="padding:4px 0"><strong>${escapeHtml(v)}</strong></td></tr>`,
      )
      .join('')}</table>`,
  );
  const text = `Une carte cadeau vient d'être vendue et envoyée automatiquement.\n\n${rows
    .map(([k, v]) => `${k} : ${v}`)
    .join('\n')}\n`;
  return { subject, html, text };
}

/** Alerte à Fred : plus de code disponible pour cet achat. */
export function buildStockAlert(n: {
  buyerEmail: string;
  destinataire: string;
  expediteur: string;
  sessionId: string;
  index: number;
  total: number;
}): Mail {
  const subject = 'URGENT carte cadeau : plus aucun code disponible';
  const lines = [
    `Un achat de carte cadeau (${CARTE_PRIX.display}) n'a pas pu recevoir de code : les ${n.total} codes sont déjà attribués (achat n° ${n.index + 1}).`,
    `L'acheteur a reçu un e-mail lui annonçant son code sous 24 heures.`,
    '',
    `E-mail de l'acheteur : ${n.buyerEmail || 'inconnu'}`,
    `Pour : ${n.destinataire || 'non renseigné'}`,
    `De la part de : ${n.expediteur || 'non renseigné'}`,
    `Session Stripe : ${n.sessionId}`,
    '',
    'À faire : créer de nouveaux coupons dans Podia, les ajouter à CARTE_CADEAU_CODES dans Vercel (à la suite des précédents) et redéployer, puis rejouer l\'événement dans Stripe (Développeurs, Webhooks) ou envoyer le code à la main.',
  ];
  const html = page(subject, lines.map((l) => (l ? `    <p>${escapeHtml(l)}</p>` : '')).join('\n'));
  return { subject, html, text: lines.join('\n') + '\n' };
}

export interface SendParams {
  apiKey: string;
  senderEmail: string;
  senderName: string;
  to: { email: string; name?: string };
  mail: Mail;
  tags: string[];
  replyTo?: { email: string };
  attachment?: { name: string; content: string }[];
}

/** Envoi transactionnel. Lève une erreur (avec le statut HTTP) si Brevo refuse : l'appelant décide de rejouer. */
export async function sendBrevoEmail(p: SendParams): Promise<void> {
  const res = await fetch(BREVO_SMTP_URL, {
    method: 'POST',
    headers: { accept: 'application/json', 'api-key': p.apiKey, 'content-type': 'application/json' },
    body: JSON.stringify({
      sender: { email: p.senderEmail, name: p.senderName },
      to: [p.to],
      ...(p.replyTo ? { replyTo: p.replyTo } : {}),
      subject: p.mail.subject,
      htmlContent: p.mail.html,
      textContent: p.mail.text,
      tags: p.tags,
      ...(p.attachment ? { attachment: p.attachment } : {}),
    }),
  });
  if (!res.ok) throw new Error(`Brevo HTTP ${res.status}`);
}
