import { z } from "zod";
import { ROLES } from "@/lib/labels";
import { optionalId, optionalText, requiredText } from "@/lib/validation";
import { parseDateInput } from "@/lib/dates";

const asString = (value: unknown) => (typeof value === "string" ? value.trim() : "");

export const lockerSchema = z.object({
  name: requiredText("Name", 60),
  number: requiredText("Schließfachnummer", 20),
  location: optionalText("Standort", 120),
  /** Mitglied, auf das das Fach läuft (leer = noch keiner eingetragen) */
  ownerId: optionalId,
  /** Leer = nicht bezahlt / unbekannt */
  paidAt: z.preprocess(asString, z.string()).transform((value, ctx) => {
    if (value === "") return null;
    const date = parseDateInput(value);
    if (!date) {
      ctx.addIssue({ code: "custom", message: "„Bezahlt am“ ist ungültig." });
      return z.NEVER;
    }
    return date;
  }),
  notes: optionalText("Notizen", 1000),
  /** PIN aus Ziffern und/oder Buchstaben. Beim Bearbeiten: leer = unverändert. */
  code: z.preprocess(
    asString,
    z
      .string()
      .max(20, "Die PIN darf höchstens 20 Zeichen haben.")
      .refine((v) => v === "" || /^[\p{L}\p{N}]+$/u.test(v), "Die PIN besteht nur aus Ziffern und/oder Buchstaben (ohne Leerzeichen)."),
  ),
  roles: z
    .array(z.enum(ROLES as [(typeof ROLES)[number], ...(typeof ROLES)[number][]]))
    // President und Vice haben immer Zugriff (Admins und Unity sehen ohnehin alles), Hangarounds nie.
    .transform((roles) => [
      ...new Set([...roles.filter((r) => r !== "HANGAROUND" && r !== "UNITY"), "PRESIDENT" as const, "VICE_PRESIDENT" as const]),
    ]),
});

/** FormData → Objekt inkl. aller angehakten Ränge. */
export function lockerFormInput(formData: FormData) {
  const input: Record<string, unknown> = {};
  for (const [key, value] of formData.entries()) if (key !== "roles" && typeof value === "string") input[key] = value;
  input.roles = formData.getAll("roles").filter((v): v is string => typeof v === "string");
  return input;
}
