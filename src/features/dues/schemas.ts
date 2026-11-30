import { z } from "zod";
import { checkbox, dateField, optionalText, positiveInt, requiredText } from "@/lib/validation";

export const MAX_DUES_WEEKS = 12;

/** Optionaler Betrag: leer = Wochen × Wochenbeitrag. */
const optionalAmount = z.preprocess(
  (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
  positiveInt("Betrag", 10_000_000).optional(),
);

export const duesPaymentSchema = z.object({
  memberId: requiredText("Mitglied", 64),
  weeks: positiveInt("Wochen", MAX_DUES_WEEKS),
  amount: optionalAmount,
  paidAt: dateField("Zahlungsdatum"),
  /** Rückstand nicht nachzahlen, Zeitraum beginnt am Zahlungstag. */
  startFresh: checkbox,
  note: optionalText("Notiz", 300),
});

export const duesAmountSchema = z.object({
  amount: positiveInt("Wochenbeitrag", 10_000_000),
});
