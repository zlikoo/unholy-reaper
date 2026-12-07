import { z } from "zod";
import { ROLES } from "@/lib/labels";
import { checkbox, dateField, enumField, optionalId, optionalText, requiredText } from "@/lib/validation";
import { PASSWORD_MIN_LENGTH } from "@/features/auth/password";

const roleValues = ROLES as [(typeof ROLES)[number], ...(typeof ROLES)[number][]];

export const usernameField = z.preprocess(
  (value) => (typeof value === "string" ? value.trim().toLowerCase() : ""),
  z
    .string()
    .min(3, "Der Benutzername braucht mindestens 3 Zeichen.")
    .max(30, "Der Benutzername darf höchstens 30 Zeichen haben.")
    .regex(/^[a-z0-9._-]+$/, "Nur Kleinbuchstaben, Ziffern, Punkt, Unterstrich und Bindestrich."),
);

export const passwordField = z
  .string()
  .min(PASSWORD_MIN_LENGTH, `Das Passwort muss mindestens ${PASSWORD_MIN_LENGTH} Zeichen haben.`)
  .max(200, "Das Passwort ist zu lang.");

/** Telefonnummer: Ziffern, dazu + - / ( ) und Leerzeichen; leer = keine. */
export const phoneField = optionalText("Die Telefonnummer", 20).refine(
  (value) => value === null || (/^[0-9+\-/() ]+$/.test(value) && (value.match(/\d/g)?.length ?? 0) >= 3),
  "Die Telefonnummer besteht aus Ziffern (dazu nur + - / und Leerzeichen).",
);

export const phoneSchema = z.object({ phone: phoneField });

/** Kick: Grund ist freiwillig, steht aber im Log und beim Mitglied. */
export const kickSchema = z.object({ reason: optionalText("Der Grund", 300) });

export const memberSchema = z.object({
  username: usernameField,
  name: requiredText("Name", 80),
  roadName: optionalText("Road Name", 40),
  phone: phoneField,
  role: enumField(roleValues, "einen Rang"),
  joinedAt: dateField("Beitrittsdatum"),
  notes: optionalText("Notizen", 2000),
  sponsorId: optionalId,
  active: checkbox,
  isAdmin: checkbox,
});

export const createMemberSchema = memberSchema.extend({ password: passwordField });

export const resetPasswordSchema = z.object({ password: passwordField });
