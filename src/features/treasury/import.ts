// Übernahme von Buchungen aus einer Tabelle (z. B. aus Excel kopiert).
// Reine Funktionen ohne Server-Abhängigkeiten: laufen im Browser (Vorschau) und auf dem Server.
import type { TransactionCategory } from "@/generated/prisma/enums";

export type ImportRow = {
  line: number;
  description: string;
  type: "DEPOSIT" | "WITHDRAWAL";
  amount: number;
  category: TransactionCategory;
};

export type ImportResult = { rows: ImportRow[]; errors: string[]; skipped: number };

export const MAX_IMPORT_ROWS = 500;

/** "$8.500", "8500", "8 500 $", "-4.787" → Zahl; leer → null; ungültig → NaN */
export function parseMoney(raw: string): number | null {
  let value = raw.replace(/[\s$€ ]/g, "");
  if (value === "" || value === "-") return null;
  const negative = value.startsWith("-") || value.startsWith("−");
  value = value.replace(/^[-−+]/, "");
  if (/^\d{1,3}(\.\d{3})+$/.test(value)) value = value.replace(/\./g, "");
  else if (/^\d{1,3}(,\d{3})+$/.test(value)) value = value.replace(/,/g, "");
  if (!/^\d+$/.test(value)) return Number.NaN;
  const number = Number(value);
  return negative ? -number : number;
}

const looksLikeMoney = (cell: string) => /^[-−+]?\s*\$?\s*[\d.,\s]+\s*\$?$/.test(cell.trim()) && /\d/.test(cell);

const KEYWORDS: Array<[RegExp, TransactionCategory]> = [
  [/spende/i, "DONATION"],
  [/verkauf/i, "SALE"],
  [/waffe|munition|ammo|weste/i, "WEAPONS"],
  [/tuning|motorr|fahrzeug|bike|reparatur|burrito|youga|hustler|gauntlet|zombie|tank(en|füllung)/i, "VEHICLES"],
];

export function guessCategory(description: string, fallback: TransactionCategory): TransactionCategory {
  return KEYWORDS.find(([pattern]) => pattern.test(description))?.[1] ?? fallback;
}

/**
 * Erwartet je Zeile: Verwendung, Einnahme, Ausgabe (Tabulator oder Semikolon getrennt).
 * Eine einzelne Zahl mit Minus gilt als Ausgabe. Zeilen ohne Betrag (oder 0) werden übersprungen,
 * Kopfzeilen wie "Verwendung | Einnahmen | Ausgaben" ebenso.
 */
export function parseImport(text: string, fallback: TransactionCategory = "OTHER", autoCategory = true): ImportResult {
  const rows: ImportRow[] = [];
  const errors: string[] = [];
  let skipped = 0;

  text.replace(/\r\n?/g, "\n").split("\n").forEach((raw, index) => {
    const line = index + 1;
    if (raw.trim() === "") return;
    const cells = (raw.includes("\t") ? raw.split("\t") : raw.split(";")).map((c) => c.trim());
    const start = cells.findIndex((c) => c !== "" && !looksLikeMoney(c));
    if (start === -1) {
      errors.push(`Zeile ${line}: keine Verwendung gefunden.`);
      return;
    }
    const description = cells[start].replace(/\s+/g, " ");
    const amounts = cells.slice(start + 1);
    if (/^verwendung$/i.test(description) || amounts.some((c) => /einnahme|ausgabe/i.test(c))) {
      skipped++;
      return;
    }
    if (description.length > 200) {
      errors.push(`Zeile ${line}: Verwendung ist länger als 200 Zeichen.`);
      return;
    }
    const income = parseMoney(amounts[0] ?? "");
    const expense = parseMoney(amounts[1] ?? "");
    if (Number.isNaN(income) || Number.isNaN(expense)) {
      errors.push(`Zeile ${line} („${description}“): Betrag nicht lesbar. Bitte nur ganze Dollar-Beträge.`);
      return;
    }
    const category = autoCategory ? guessCategory(description, fallback) : fallback;
    const add = (type: ImportRow["type"], amount: number) => {
      if (amount > 100_000_000) errors.push(`Zeile ${line} („${description}“): Betrag ist zu groß.`);
      else rows.push({ line, description, type, amount, category });
    };
    let found = false;
    if (income !== null && income !== 0) {
      found = true;
      if (income < 0) add("WITHDRAWAL", -income);
      else add("DEPOSIT", income);
    }
    if (expense !== null && expense !== 0) {
      found = true;
      add("WITHDRAWAL", Math.abs(expense));
    }
    if (!found) skipped++;
  });

  if (rows.length > MAX_IMPORT_ROWS) errors.push(`Höchstens ${MAX_IMPORT_ROWS} Buchungen auf einmal.`);
  return { rows, errors, skipped };
}
