import "server-only";
import { db } from "@/lib/db";
import { MEMBER_ROLES } from "@/lib/labels";

/** Ein Eintrag der Notfallliste: nur Name und Nummer (kein Rang, kein Spitzname), weil die Liste auch an EMS geht. */
export type EmergencyContact = { id: string; name: string; phone: string | null };

/** Alle aktiven Mitglieder ab Prospect (ohne Hangarounds und Unity), nach Namen sortiert wie ein Telefonbuch. */
export async function getEmergencyContacts(): Promise<EmergencyContact[]> {
  const members = await db.user.findMany({
    where: { active: true, role: { in: MEMBER_ROLES } },
    select: { id: true, name: true, phone: true },
  });
  return members.sort((a, b) => a.name.localeCompare(b.name, "de"));
}
