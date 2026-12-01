/**
 * Email de bienvenue du calendrier de l'Avent 2026 (transactionnel, envoyé par
 * /api/avent-inscription juste après l'inscription).
 *
 * C'est ici, et seulement ici, que le code de Noël est communiqué : il ne
 * figure jamais sur le site. Chiffres et dates viennent de OFFRE_NOEL
 * (src/data/avent-2026.ts) pour ne pas diverger de la page.
 *
 * BROUILLON à valider par Fred avant mise en ligne.
 */
import { ANNEE_AVENT, OFFRE_NOEL } from '../../data/avent-2026';

const SITE = 'https://musique-facile.fr';
const URL_CALENDRIER = `${SITE}/calendrier-de-l-avent/`;
const URL_OFFRE = `${SITE}${OFFRE_NOEL.href}`;

const escapeHtml = (s: string): string =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string);

const baseStyle = `font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Arial,sans-serif;line-height:1.6;color:#1a1a2e`;
const wrapStyle = `max-width:600px;margin:0 auto;padding:24px;background:#ffffff`;
const btnStyle = `display:inline-block;padding:14px 28px;background:#6C3FA0;color:#ffffff;font-weight:600;font-size:16px;text-decoration:none;border-radius:8px`;
const footerStyle = `font-size:13px;color:#666666;line-height:1.5;border-top:1px solid #eeeeee;padding-top:16px;margin-top:32px`;

export function buildAventWelcomeEmail(prenom: string | null): { subject: string; html: string; text: string } {
  const nom = prenom?.trim() || null;
  const salutHtml = nom ? `Salut ${escapeHtml(nom)},` : 'Salut,';
  const salutTexte = nom ? `Salut ${nom},` : 'Salut,';
  const fin = `${OFFRE_NOEL.finLibelle} ${ANNEE_AVENT}`;

  const subject = `Bienvenue dans le calendrier de l'Avent (avec ton code de Noël)`;

  const html = `<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><title>Bienvenue dans le calendrier de l'Avent</title></head>
<body style="margin:0;background:#f8f9fc;${baseStyle}">
  <div style="${wrapStyle}">
    <p style="font-size:18px;margin:0 0 16px">${salutHtml}</p>

    <p>Merci pour ton inscription au calendrier de l'Avent de Musique Facile.</p>

    <p>Le principe est simple. Chaque matin à 7&nbsp;h&nbsp;30, jusqu'au 24 décembre, une nouvelle case s'ouvre sur le site avec une courte vidéo. Les cases déjà ouvertes restent en place, tu peux les revoir quand tu veux.</p>

    <p>Tu n'as pas besoin d'y penser tous les jours : je t'envoie un récapitulatif <strong>le mercredi et le dimanche</strong>, avec les vidéos des jours passés.</p>

    <p style="text-align:center;margin:28px 0">
      <a href="${URL_CALENDRIER}" style="${btnStyle}">Ouvrir le calendrier</a>
    </p>

    <div style="background:#f5f0fa;border-left:4px solid #6C3FA0;padding:16px 20px;border-radius:6px;margin:24px 0">
      <p style="margin:0 0 8px"><strong>Ton code de Noël : <span style="font-size:20px;white-space:nowrap">${OFFRE_NOEL.code}</span></strong></p>
      <p style="margin:0 0 8px">Il est réservé aux inscrits du calendrier. Avec lui, le Pack passe à <strong>${OFFRE_NOEL.prix}&nbsp;€ au lieu de ${OFFRE_NOEL.prixBarre}&nbsp;€</strong>, jusqu'au ${fin} inclus.</p>
      <p style="margin:0 0 8px">Tu le saisis au moment de payer. Le Pack reste un paiement unique, avec accès à vie et garantie 15&nbsp;jours remboursé.</p>
      <p style="margin:0"><a href="${URL_OFFRE}" style="color:#5a3488;font-weight:600">Voir ce que contient le Pack</a></p>
    </div>

    <p>Si tu as une question, réponds simplement à cet email.</p>

    <p style="margin-top:24px">Bonne musique, et bon mois de décembre.<br>Fred</p>

    <div style="${footerStyle}">
      Fred Fieffé, Musique Facile.<br>
      Tu reçois cet email parce que tu viens de t'inscrire au calendrier de l'Avent sur musique-facile.fr.<br>
      Pour te désinscrire en 1 clic : <a href="{{unsubscribe}}" style="color:#666666">cliquer ici</a>.
    </div>
  </div>
</body></html>`;

  const text = `${salutTexte}

Merci pour ton inscription au calendrier de l'Avent de Musique Facile.

Le principe est simple. Chaque matin à 7 h 30, jusqu'au 24 décembre, une nouvelle case s'ouvre sur le site avec une courte vidéo. Les cases déjà ouvertes restent en place, tu peux les revoir quand tu veux.

Tu n'as pas besoin d'y penser tous les jours : je t'envoie un récapitulatif le mercredi et le dimanche, avec les vidéos des jours passés.

Ouvrir le calendrier : ${URL_CALENDRIER}

TON CODE DE NOËL : ${OFFRE_NOEL.code}
Il est réservé aux inscrits du calendrier. Avec lui, le Pack passe à ${OFFRE_NOEL.prix} € au lieu de ${OFFRE_NOEL.prixBarre} €, jusqu'au ${fin} inclus.
Tu le saisis au moment de payer. Le Pack reste un paiement unique, avec accès à vie et garantie 15 jours remboursé.
Voir ce que contient le Pack : ${URL_OFFRE}

Si tu as une question, réponds simplement à cet email.

Bonne musique, et bon mois de décembre.
Fred

Fred Fieffé, Musique Facile
Tu reçois cet email parce que tu viens de t'inscrire au calendrier de l'Avent sur musique-facile.fr.
`;

  return { subject, html, text };
}
