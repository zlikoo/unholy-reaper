import { z } from "zod";
import { dateField, enumField, optionalText, requiredText } from "@/lib/validation";

export const warningSchema = z.object({
  memberId: requiredText("Mitglied", 64),
  type: enumField(["WARNING", "STRIKE"] as const, "Verwarnung oder Strike"),
  date: dateField("Datum"),
  rule: optionalText("Regel", 160),
  incident: requiredText("Vorfall", 3000),
  statement: optionalText("Stellungnahme", 3000),
  sanction: optionalText("Konsequenz", 1000),
});
