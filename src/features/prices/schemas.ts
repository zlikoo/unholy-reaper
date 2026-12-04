import { z } from "zod";
import { checkbox, optionalText, requiredText } from "@/lib/validation";

/** Optionale ganze Zahl ≥ 0, leer = null. Erlaubt "12.500" und "$1.200". */
function optionalInt(label: string, max: number) {
  return z.preprocess(
    (value) => {
      let raw = typeof value === "string" ? value.replace(/[\s$]/g, "") : "";
      if (raw === "") return null;
      if (/^\d{1,3}(\.\d{3})+$/.test(raw)) raw = raw.replace(/\./g, "");
      return Number(raw.replace(",", "."));
    },
    z
      .number({ error: `${label} muss eine Zahl sein.` })
      .int(`${label} muss eine ganze Zahl sein.`)
      .min(0, `${label} darf nicht negativ sein.`)
      .max(max, `${label} ist zu groß.`)
      .nullable(),
  );
}

export const priceItemSchema = z.object({
  name: requiredText("Name", 80),
  price: optionalInt("Preis", 100_000_000),
  ammo: optionalText("Munition", 40),
  rounds: optionalInt("Schuss", 10_000),
  joule: optionalInt("Joule", 100_000),
  range: optionalInt("Reichweite", 100_000),
  /** Im Spiel legal (Häkchen), sonst illegal */
  legal: checkbox,
  categoryId: requiredText("Kategorie", 64),
});

export const priceCategorySchema = z.object({
  name: requiredText("Kategorie", 60),
});
