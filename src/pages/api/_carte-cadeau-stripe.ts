/**
 * _carte-cadeau-stripe.ts — outils Stripe de la carte cadeau, SANS SDK.
 *
 * Module partagé (préfixe `_` : pas une route) par carte-cadeau-webhook.ts et
 * carte-cadeau-bon.ts. Aucune dépendance locale : il se teste seul.
 *
 * Attribution d'un code sans base de données : on liste toutes les sessions
 * Checkout payées du lien de paiement, triées par date de création puis par id.
 * L'index de la session dans cette liste est l'index du code dans
 * CARTE_CADEAU_CODES. Deux achats simultanés ont donc deux index différents, et
 * un rejeu du webhook retrouve le même code.
 * Limite connue : si un paiement asynchrone plus ancien est confirmé APRÈS un
 * plus récent, les index se décalent. PayPal et carte sont immédiats, donc le
 * cas est théorique ; dans le doute, vérifier à la main dans le tableau Stripe.
 */
import { createHmac, timingSafeEqual } from 'node:crypto';

const STRIPE_API = 'https://api.stripe.com/v1';

export interface StripeSession {
  id: string;
  created: number;
  payment_status?: string;
  status?: string;
  payment_link?: string | null;
  payment_intent?: string | null;
  customer_details?: { email?: string | null; name?: string | null } | null;
  custom_fields?: { key: string; label?: { custom?: string | null } | null; text?: { value?: string | null } | null }[] | null;
  amount_total?: number | null;
  currency?: string | null;
}

/** Erreur Stripe : `transient` vaut vrai quand un nouvel essai a une chance de réussir. */
export class StripeError extends Error {
  constructor(
    message: string,
    public status: number,
    public transient: boolean,
  ) {
    super(message);
  }
}

/* ------------------------------------------------------------------ signature */

export interface SignatureResult {
  ok: boolean;
  reason?: 'missing' | 'format' | 'tolerance' | 'mismatch';
}

/**
 * Vérifie l'en-tête Stripe-Signature : `t=<timestamp>,v1=<hmac>[,v1=...]`.
 * HMAC-SHA256 de `${t}.${rawBody}` avec le secret du webhook, comparaison à
 * temps constant, tolérance de 5 minutes sur l'horodatage.
 */
export function verifyStripeSignature(
  rawBody: string,
  header: string | null | undefined,
  secret: string,
  toleranceSeconds = 300,
  nowSeconds: number = Math.floor(Date.now() / 1000),
): SignatureResult {
  if (!header || !secret) return { ok: false, reason: 'missing' };

  let timestamp = '';
  const signatures: string[] = [];
  for (const part of header.split(',')) {
    const i = part.indexOf('=');
    if (i < 0) continue;
    const key = part.slice(0, i).trim();
    const value = part.slice(i + 1).trim();
    if (key === 't') timestamp = value;
    else if (key === 'v1') signatures.push(value);
  }
  if (!/^\d+$/.test(timestamp) || signatures.length === 0) return { ok: false, reason: 'format' };

  if (Math.abs(nowSeconds - Number(timestamp)) > toleranceSeconds) {
    return { ok: false, reason: 'tolerance' };
  }

  const expected = createHmac('sha256', secret).update(`${timestamp}.${rawBody}`, 'utf8').digest();
  const match = signatures.some((sig) => {
    if (!/^[0-9a-f]{64}$/i.test(sig)) return false;
    const given = Buffer.from(sig, 'hex');
    return given.length === expected.length && timingSafeEqual(given, expected);
  });
  return match ? { ok: true } : { ok: false, reason: 'mismatch' };
}

/* ------------------------------------------------------------------ appels API */

async function stripeFetch<T>(path: string, secretKey: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${STRIPE_API}${path}`, {
      ...init,
      headers: {
        Authorization: `Bearer ${secretKey}`,
        ...(init?.body ? { 'Content-Type': 'application/x-www-form-urlencoded' } : {}),
      },
    });
  } catch (err) {
    throw new StripeError(`réseau : ${(err as Error).message}`, 0, true);
  }
  if (!res.ok) {
    // 429 et 5xx : on peut réessayer. 4xx : demande invalide ou introuvable.
    throw new StripeError(`HTTP ${res.status} sur ${path.split('?')[0]}`, res.status, res.status === 429 || res.status >= 500);
  }
  return (await res.json()) as T;
}

export const getSession = (id: string, secretKey: string) =>
  stripeFetch<StripeSession>(`/checkout/sessions/${encodeURIComponent(id)}`, secretKey);

export interface PaymentIntent {
  id: string;
  metadata?: Record<string, string>;
}

export const getPaymentIntent = (id: string, secretKey: string) =>
  stripeFetch<PaymentIntent>(`/payment_intents/${encodeURIComponent(id)}`, secretKey);

/** Écrit (fusionne) des clés dans la metadata d'un PaymentIntent. */
export function setPaymentIntentMetadata(id: string, metadata: Record<string, string>, secretKey: string) {
  const body = new URLSearchParams();
  for (const [k, v] of Object.entries(metadata)) body.set(`metadata[${k}]`, v);
  return stripeFetch<PaymentIntent>(`/payment_intents/${encodeURIComponent(id)}`, secretKey, {
    method: 'POST',
    body: body.toString(),
  });
}

/** Toutes les sessions terminées du lien de paiement (pagination starting_after). */
export async function listCompletedSessions(paymentLinkId: string, secretKey: string): Promise<StripeSession[]> {
  const all: StripeSession[] = [];
  let startingAfter: string | undefined;
  for (let page = 0; page < 50; page++) {
    const qs = new URLSearchParams({ payment_link: paymentLinkId, status: 'complete', limit: '100' });
    if (startingAfter) qs.set('starting_after', startingAfter);
    const data = await stripeFetch<{ data: StripeSession[]; has_more: boolean }>(
      `/checkout/sessions?${qs.toString()}`,
      secretKey,
    );
    all.push(...data.data);
    if (!data.has_more || data.data.length === 0) break;
    startingAfter = data.data[data.data.length - 1]!.id;
  }
  return all;
}

/* ------------------------------------------------------------------ attribution */

/** Sessions payées, triées par `created` puis par `id` (ordre stable et déterministe). */
export function orderPaidSessions(sessions: StripeSession[]): StripeSession[] {
  return sessions
    .filter((s) => s.payment_status === 'paid')
    .sort((a, b) => a.created - b.created || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}

/** Index de la session dans la liste ordonnée, ou -1 si elle n'y figure pas. */
export function sessionIndex(sessions: StripeSession[], sessionId: string): number {
  return orderPaidSessions(sessions).findIndex((s) => s.id === sessionId);
}

/** « a, b ,c » -> ['a','b','c'] (vides ignorés). */
export function parseCodes(raw: string | undefined): string[] {
  return (raw ?? '')
    .split(',')
    .map((c) => c.trim())
    .filter(Boolean);
}

/** Code d'une session : { code } si l'index existe, { overflow: true } si les codes sont épuisés, { missing: true } si la session est absente de la liste. */
export function codeForSession(
  sessions: StripeSession[],
  sessionId: string,
  codes: string[],
): { code: string; index: number } | { overflow: true; index: number } | { missing: true } {
  const index = sessionIndex(sessions, sessionId);
  if (index < 0) return { missing: true };
  const code = codes[index];
  return code ? { code, index } : { overflow: true, index };
}

/* ------------------------------------------------------------------ utilitaires */

/** « MF-ABC123 » -> « MF-***123 » pour les journaux. */
export const maskCode = (code: string): string => `MF-***${code.slice(-3)}`;

/** Prénom saisi dans un champ personnalisé du lien de paiement, nettoyé (40 caractères max). */
export function customField(session: StripeSession, key: string): string {
  // Stripe dérive la clé du libellé saisi dans le tableau de bord : on cherche la
  // clé exacte, puis un indice dans la clé ou le libellé, puis l'ordre des champs
  // (1er = destinataire, 2e = expéditeur).
  const fields = session.custom_fields ?? [];
  const hints: Record<string, RegExp> = {
    destinataire: /destinataire|recoit|re[cç]oit|prenom/i,
    expediteur: /expediteur|exp[eé]diteur|partde|part de/i,
  };
  const label = (f: (typeof fields)[number]) => `${f.key} ${f.label?.custom ?? ''}`;
  const byKey = fields.find((f) => f.key === key);
  const byHint = hints[key] ? fields.find((f) => hints[key]!.test(label(f))) : undefined;
  const byOrder = key === 'destinataire' ? fields[0] : key === 'expediteur' ? fields[1] : undefined;
  const raw = (byKey ?? byHint ?? byOrder)?.text?.value ?? '';
  // eslint-disable-next-line no-control-regex
  return raw.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 40);
}

/** Date de fin de validité : 12 mois après la création de la session (jour UTC), au format AAAA-MM-JJ. */
export function validUntilIso(createdSeconds: number, months = 12): string {
  const d = new Date(createdSeconds * 1000);
  const day = d.getUTCDate();
  const target = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + months, 1));
  const lastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  target.setUTCDate(Math.min(day, lastDay));
  return target.toISOString().slice(0, 10);
}

/** « 2027-12-03 » -> « 3 décembre 2027 » (« 1er » pour le premier du mois). */
export function formatDateFr(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  const label = new Date(Date.UTC(y!, m! - 1, d!)).toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
  return label.replace(/^1 /, '1er ');
}
