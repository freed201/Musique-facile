/**
 * carte-cadeau-bon.ts — le bon cadeau à imprimer (PDF A5 paysage).
 *
 * Généré avec pdf-lib (polices standard Helvetica, accents en WinAnsi) et un QR
 * code PNG produit par `qrcode`, qui mène à la page /carte-cadeau/utiliser/.
 * Conçu pour rester lisible imprimé en noir et blanc : texte noir sur fond
 * blanc, le violet de marque ne sert qu'au bandeau et au cadre.
 */
import { PDFDocument, StandardFonts, rgb, type PDFFont } from 'pdf-lib';
import QRCode from 'qrcode';
import { CARTE_URL_UTILISER_ABSOLUE, CARTE_URL_UTILISER_COURTE } from '../data/carte-cadeau';

export interface BonOptions {
  code: string;
  /** Date limite déjà formatée, ex. « 3 décembre 2027 ». */
  validUntilLabel: string;
  destinataire?: string;
  expediteur?: string;
}

const VIOLET = rgb(0x6c / 255, 0x3f / 255, 0xa0 / 255);
const NOIR = rgb(0.08, 0.08, 0.1);
const GRIS = rgb(0.35, 0.35, 0.4);
const BLANC = rgb(1, 1, 1);

/** A5 paysage, en points. */
const W = 595.28;
const H = 419.53;

/** Retire ce que la police standard ne sait pas écrire (hors WinAnsi). */
function safe(text: string, font: PDFFont): string {
  let out = '';
  for (const ch of text.normalize('NFC')) {
    try {
      font.encodeText(ch);
      out += ch;
    } catch {
      out += '?';
    }
  }
  return out;
}

/** Plus grande taille (≤ max) pour laquelle le texte tient dans maxWidth. */
function fit(text: string, font: PDFFont, max: number, maxWidth: number): number {
  const w = font.widthOfTextAtSize(text, max);
  return w <= maxWidth ? max : (max * maxWidth) / w;
}

export async function buildBonPdf(opts: BonOptions): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  pdf.setTitle('Carte cadeau Musique Facile');
  pdf.setAuthor('Musique Facile');
  pdf.setSubject('Bon cadeau');
  const page = pdf.addPage([W, H]);
  const regular = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);

  const text = (t: string, x: number, y: number, size: number, font: PDFFont, color = NOIR) =>
    page.drawText(safe(t, font), { x, y, size, font, color });

  // Cadre
  page.drawRectangle({ x: 14, y: 14, width: W - 28, height: H - 28, borderColor: VIOLET, borderWidth: 2.5 });

  // Bandeau
  const bandH = 76;
  page.drawRectangle({ x: 14, y: H - 14 - bandH, width: W - 28, height: bandH, color: VIOLET });
  text('Carte cadeau', 40, H - 14 - 36, 15, regular, BLANC);
  text('Musique Facile', 40, H - 14 - 62, 28, bold, BLANC);

  // Colonne gauche
  const left = 40;
  const colW = 330;
  let y = H - 14 - bandH - 34;

  const pour = opts.destinataire?.trim();
  const de = opts.expediteur?.trim();
  if (pour) {
    text(`Pour : ${pour}`, left, y, fit(`Pour : ${pour}`, bold, 17, colW), bold);
    y -= 24;
  }
  if (de) {
    text(`De la part de : ${de}`, left, y, fit(`De la part de : ${de}`, regular, 14, colW), regular);
    y -= 24;
  }
  if (pour || de) y -= 4;

  text('Un Pack de formations au choix :', left, y, 13, bold);
  text('guitare, ukulélé ou piano', left, y - 17, 13, bold);
  y -= 52;

  // Code
  const boxH = 64;
  page.drawRectangle({ x: left, y: y - boxH + 14, width: colW, height: boxH, borderColor: NOIR, borderWidth: 1.5 });
  text('VOTRE CODE', left + 12, y + 2, 9, bold, GRIS);
  const code = safe(opts.code, bold);
  const size = fit(code, bold, 38, colW - 24);
  text(code, left + 12, y - 36 + (38 - size) / 2, size, bold);
  y -= boxH + 8;

  text(`Valable jusqu'au ${opts.validUntilLabel}`, left, y - 6, 13, bold);

  // QR code
  const qrPng = await QRCode.toBuffer(CARTE_URL_UTILISER_ABSOLUE, {
    type: 'png',
    margin: 1,
    width: 480,
    errorCorrectionLevel: 'M',
    color: { dark: '#000000', light: '#FFFFFF' },
  });
  const qr = await pdf.embedPng(qrPng);
  const qrSize = 138;
  const qrX = W - 40 - qrSize;
  const qrY = H - 14 - bandH - 34 - qrSize;
  page.drawImage(qr, { x: qrX, y: qrY, width: qrSize, height: qrSize });

  // Pied de page
  page.drawLine({ start: { x: 40, y: 62 }, end: { x: W - 40, y: 62 }, thickness: 0.75, color: GRIS });
  const line1 = 'Scannez le QR code ou rendez-vous sur';
  text(line1, 40, 42, 11, regular, NOIR);
  text(CARTE_URL_UTILISER_COURTE, 40 + regular.widthOfTextAtSize(`${line1} `, 11), 42, 11, bold, VIOLET);
  text(
    'Choisissez votre Pack, saisissez ce code dans le champ coupon au moment du paiement : le prix passe à 0 €.',
    40,
    27,
    9,
    regular,
    GRIS,
  );

  return pdf.save();
}
