import { z } from "zod";
import { checkbox, positiveInt, requiredText } from "@/lib/validation";

export const openSessionSchema = z.object({
  memberId: requiredText("Mitglied", 64),
  amount: positiveInt("Betrag", 10_000_000),
  /** Testsession: keine Buchung in der Kasse */
  test: checkbox,
});

/** "100, 250, 500, 1.000" → [100, 250, 500, 1000] */
const betList = z.preprocess(
  (value) => {
    const parts = String(value ?? "")
      .split(/[\s,;/]+/)
      .map((p) => p.replace(/\$/g, "").trim())
      .filter(Boolean);
    return parts.map((p) => (/^\d{1,3}(\.\d{3})+$/.test(p) ? Number(p.replace(/\./g, "")) : Number(p)));
  },
  z
    .array(z.number().int("Einsätze müssen ganze Dollar sein.").min(1, "Einsätze müssen mindestens 1 $ sein.").max(1_000_000, "Ein Einsatz ist zu groß."), {
      error: "Bitte Einsätze angeben, z. B. 100, 250, 500, 1.000.",
    })
    .min(1, "Mindestens ein Einsatz.")
    .max(6, "Höchstens 6 Einsatzstufen.")
    .transform((bets) => [...new Set(bets)].sort((a, b) => a - b)),
);

export const casinoSettingsSchema = z.object({
  bets: betList,
  maxStake: positiveInt("Höchstes Guthaben", 100_000_000),
});
