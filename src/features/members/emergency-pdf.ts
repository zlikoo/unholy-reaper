import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { PDFDocument, rgb, StandardFonts, type PDFFont, type PDFPage } from "pdf-lib";
import { formatDateTime } from "@/lib/format";
import { ROLE_LABELS } from "@/lib/labels";
import { EMERGENCY_SECTIONS, type EmergencyContact } from "./emergency";

// Notfallkontakte als PDF (A4, weißer Hintergrund zum Ausdrucken).
// Die Standardschrift Helvetica kann Umlaute, ß und „ “; andere Zeichen werden ersetzt.

const A4: [number, number] = [595.28, 841.89];
const MARGIN = 48;
const ROW = 22;
const RED = rgb(0.6, 0.07, 0.09);
const INK = rgb(0.1, 0.1, 0.11);
const GREY = rgb(0.42, 0.42, 0.45);
const ZEBRA = rgb(0.955, 0.955, 0.96);
const LINE = rgb(0.85, 0.85, 0.87);

/** Spalten: Name, Road Name, Rang, Telefon (x-Positionen) */
const COLS = { name: MARGIN + 8, road: MARGIN + 190, rank: MARGIN + 300, phone: MARGIN + 410 };

async function loadLogo() {
  try {
    return await readFile(path.join(process.cwd(), "public", "logo.png"));
  } catch {
    return null; // ohne Logo geht es auch
  }
}

/** Zeichen, die die Schrift nicht kann, durch „?“ ersetzen (sonst bricht pdf-lib ab). */
function safe(font: PDFFont, text: string) {
  const supported = new Set(font.getCharacterSet());
  return [...text].map((c) => (supported.has(c.codePointAt(0) ?? 0) ? c : "?")).join("");
}

/** Text auf eine Breite kürzen (mit …). */
function fit(font: PDFFont, text: string, size: number, width: number) {
  let t = safe(font, text);
  if (font.widthOfTextAtSize(t, size) <= width) return t;
  while (t.length > 1 && font.widthOfTextAtSize(`${t}…`, size) > width) t = t.slice(0, -1);
  return `${t.trimEnd()}…`;
}

export async function buildEmergencyPdf(members: EmergencyContact[], now = new Date()) {
  const doc = await PDFDocument.create();
  doc.setTitle("Notfallkontakte – Unholy Reaper MC");
  doc.setAuthor("Unholy Reaper MC");
  doc.setCreationDate(now);
  const regular = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const logoBytes = await loadLogo();
  const logo = logoBytes ? await doc.embedPng(logoBytes).catch(() => null) : null;

  const withPhone = members.filter((m) => m.phone).length;
  const pages: PDFPage[] = [];
  let page!: PDFPage;
  let y = 0;

  function newPage(first: boolean) {
    page = doc.addPage(A4);
    pages.push(page);
    const [w, h] = A4;
    y = h - MARGIN;
    if (first) {
      const logoH = 64;
      if (logo) {
        const logoW = (logo.width / logo.height) * logoH;
        page.drawImage(logo, { x: MARGIN, y: y - logoH, width: logoW, height: logoH });
      }
      const tx = MARGIN + (logo ? 84 : 0);
      page.drawText("Notfallkontakte", { x: tx, y: y - 28, size: 24, font: bold, color: INK });
      page.drawText(safe(regular, `Unholy Reaper MC · Stand ${formatDateTime(now)}`), { x: tx, y: y - 46, size: 10, font: regular, color: GREY });
      page.drawText(safe(regular, `${withPhone} von ${members.length} Mitgliedern mit Nummer`), { x: tx, y: y - 60, size: 10, font: regular, color: GREY });
      y -= logoH + 14;
    } else {
      page.drawText("Notfallkontakte (Fortsetzung)", { x: MARGIN, y: y - 12, size: 11, font: bold, color: GREY });
      y -= 26;
    }
    page.drawRectangle({ x: MARGIN, y, width: w - 2 * MARGIN, height: 2, color: RED });
    y -= 22;
  }

  function sectionHeader(title: string, count: number) {
    page.drawText(safe(bold, title.toUpperCase()), { x: MARGIN, y, size: 11, font: bold, color: RED });
    const label = `${title.toUpperCase()}  `;
    page.drawText(`${count}`, { x: MARGIN + bold.widthOfTextAtSize(safe(bold, label), 11), y, size: 9, font: regular, color: GREY });
    y -= 8;
    page.drawRectangle({ x: MARGIN, y, width: A4[0] - 2 * MARGIN, height: 0.6, color: LINE });
    y -= ROW - 6;
  }

  newPage(true);
  for (const section of EMERGENCY_SECTIONS) {
    const rows = members.filter((m) => section.roles.includes(m.role));
    if (rows.length === 0) continue;
    // Überschrift nicht allein unten auf der Seite stehen lassen
    if (y < MARGIN + 40 + 2 * ROW) newPage(false);
    sectionHeader(section.title, rows.length);
    rows.forEach((m, i) => {
      if (y < MARGIN + 30) {
        newPage(false);
        sectionHeader(`${section.title} (Forts.)`, rows.length);
      }
      if (i % 2 === 0) page.drawRectangle({ x: MARGIN, y: y - 7, width: A4[0] - 2 * MARGIN, height: ROW, color: ZEBRA });
      page.drawText(fit(bold, m.name, 10.5, COLS.road - COLS.name - 8), { x: COLS.name, y, size: 10.5, font: bold, color: INK });
      if (m.roadName) {
        page.drawText(fit(regular, `„${m.roadName}“`, 10.5, COLS.rank - COLS.road - 8), { x: COLS.road, y, size: 10.5, font: regular, color: INK });
      }
      page.drawText(fit(regular, ROLE_LABELS[m.role], 9.5, COLS.phone - COLS.rank - 8), { x: COLS.rank, y, size: 9.5, font: regular, color: GREY });
      if (m.phone) {
        page.drawText(fit(bold, m.phone, 12, A4[0] - MARGIN - COLS.phone), { x: COLS.phone, y: y - 0.5, size: 12, font: bold, color: INK });
      } else {
        page.drawText("keine Nummer", { x: COLS.phone, y, size: 9.5, font: regular, color: GREY });
      }
      y -= ROW;
    });
    y -= 14;
  }

  // Fußzeile mit Seitenzahl
  pages.forEach((p, i) => {
    p.drawRectangle({ x: MARGIN, y: MARGIN - 14, width: A4[0] - 2 * MARGIN, height: 0.6, color: LINE });
    p.drawText("Vertraulich · nur für Clubmitglieder", { x: MARGIN, y: MARGIN - 28, size: 8.5, font: regular, color: GREY });
    const label = `Seite ${i + 1} von ${pages.length}`;
    p.drawText(label, { x: A4[0] - MARGIN - regular.widthOfTextAtSize(label, 8.5), y: MARGIN - 28, size: 8.5, font: regular, color: GREY });
  });

  return doc.save();
}
