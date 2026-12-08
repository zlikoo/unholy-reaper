import { z } from "zod";
import { dateTimeField, enumField, optionalText, requiredText } from "@/lib/validation";

/** Stimmen: ganze Zahl ab 0, leer = 0. */
function votes(label: string) {
  return z.preprocess(
    (value) => {
      const raw = typeof value === "string" ? value.trim() : "";
      return raw === "" ? 0 : Number(raw);
    },
    z
      .number({ error: `${label} muss eine Zahl sein.` })
      .int(`${label} muss eine ganze Zahl sein.`)
      .min(0, `${label} darf nicht negativ sein.`)
      .max(500, `${label} ist zu groß.`),
  );
}

export const meetingSchema = z.object({
  title: requiredText("Titel", 80),
  date: dateTimeField("Datum"),
  location: optionalText("Ort", 120),
  // Browser schicken Zeilenumbrüche als \r\n. Einheitlich \n, damit die Länge wie im Eingabefeld zählt.
  minutes: z.preprocess((value) => (typeof value === "string" ? value.replace(/\r\n?/g, "\n") : value), optionalText("Protokoll", 20_000)),
});

export const resolutionSchema = z.object({
  title: requiredText("Beschluss", 160),
  description: optionalText("Beschreibung", 2000),
  majority: enumField(["SIMPLE", "TWO_THIRDS"] as const, "die Mehrheit"),
  votesYes: votes("Ja-Stimmen"),
  votesNo: votes("Nein-Stimmen"),
  votesAbstain: votes("Enthaltungen"),
});
