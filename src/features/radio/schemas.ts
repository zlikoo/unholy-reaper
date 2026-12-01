import { z } from "zod";

/** Kanal: leer oder dreistellige Zahl ohne Komma (100 bis 999). */
function channel(label: string) {
  return z.preprocess(
    (value) => (typeof value === "string" ? value.trim() : ""),
    z
      .string()
      .refine((v) => v === "" || /^[1-9]\d{2}$/.test(v), `${label}: bitte eine dreistellige Zahl ohne Komma (100 bis 999).`)
      .transform((v) => (v === "" ? null : v)),
  );
}

export const radioSchema = z.object({
  primary: channel("Primary"),
  secondary: channel("Secondary"),
  auto: channel("Auto"),
});
