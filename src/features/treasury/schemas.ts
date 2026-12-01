import { z } from "zod";
import { TRANSACTION_CATEGORIES } from "@/lib/labels";
import { checkbox, dateField, dateTimeField, enumField, optionalId, positiveInt, requiredText } from "@/lib/validation";

/** Clubbeiträge werden unter "Beiträge" erfasst (damit der bezahlte Zeitraum stimmt), Spielhallen-Buchungen in der Spielhalle. */
export const MANUAL_TRANSACTION_CATEGORIES = TRANSACTION_CATEGORIES.filter((c) => c !== "DUES" && c !== "CASINO");

const categories = MANUAL_TRANSACTION_CATEGORIES as [
  (typeof TRANSACTION_CATEGORIES)[number],
  ...(typeof TRANSACTION_CATEGORIES)[number][],
];

export const transactionSchema = z.object({
  type: enumField(["DEPOSIT", "WITHDRAWAL"] as const, "Einzahlung oder Auszahlung"),
  amount: positiveInt("Betrag", 100_000_000),
  category: enumField(categories, "eine Kategorie"),
  description: requiredText("Beschreibung", 200),
  memberId: optionalId,
  date: dateTimeField("Datum"),
});

export const thresholdSchema = z.object({
  threshold: z.preprocess(
    (value) => {
      let raw = typeof value === "string" ? value.replace(/[\s$]/g, "") : "";
      if (/^\d{1,3}(\.\d{3})+$/.test(raw)) raw = raw.replace(/\./g, "");
      raw = raw.replace(",", ".");
      return raw === "" ? undefined : Number(raw);
    },
    z
      .number({ error: "Bitte einen Betrag angeben." })
      .int("Bitte einen ganzen Betrag angeben.")
      .min(0, "Der Betrag darf nicht negativ sein.")
      .max(100_000_000, "Der Betrag ist zu groß."),
  ),
});

export const importSchema = z.object({
  text: requiredText("Tabelle", 100_000),
  date: dateField("Datum"),
  category: enumField(categories, "eine Kategorie"),
  autoCategory: checkbox,
});
