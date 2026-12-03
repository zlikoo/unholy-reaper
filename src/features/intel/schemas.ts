import { z } from "zod";
import { INTEL_GROUP_KINDS, INTEL_RELATIONS } from "@/lib/labels";
import { checkbox, enumField, optionalText, requiredText } from "@/lib/validation";

const hexColor = (label: string) =>
  z.preprocess((v) => String(v ?? "").trim().toLowerCase(), z.string().regex(/^#[0-9a-f]{6}$/, `${label}: bitte eine Farbe wählen.`));

export const groupSchema = z.object({
  name: requiredText("Name", 60),
  kind: enumField(INTEL_GROUP_KINDS, "Art"),
  relation: enumField(INTEL_RELATIONS, "Verhältnis"),
  color: hexColor("Farbe"),
  useColor2: checkbox,
  color2: hexColor("Zweite Farbe").optional().catch(undefined),
  leader: optionalText("Anführer", 80),
  area: optionalText("Gebiet", 160),
  notes: optionalText("Notizen", 4000),
});
