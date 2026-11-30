import { z } from "zod";
import { optionalText, requiredText } from "@/lib/validation";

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

export const recipeSchema = z.object({
  name: requiredText("Name", 60),
  output: optionalInt("Menge", 1_000_000),
  outputUnit: optionalText("Einheit", 30),
  salePrice: optionalInt("Erlös pro Stück", 100_000_000),
  buyer: optionalText("Abnehmer", 80),
  steps: requiredText("Schritte", 5000),
  notes: optionalText("Hinweise", 2000),
});
