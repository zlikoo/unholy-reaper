import "server-only";
import type { Role } from "@/generated/prisma/enums";
import { db } from "@/lib/db";
import { ROLES } from "@/lib/labels";

export type EmergencyContact = { id: string; name: string; roadName: string | null; role: Role; phone: string | null };

/** Abschnitte der Notfallliste: Führung zuerst, damit im Notfall die richtigen Leute oben stehen. */
export const EMERGENCY_SECTIONS: { title: string; roles: Role[]; showRank: boolean }[] = [
  { title: "Führung", roles: ["PRESIDENT", "VICE_PRESIDENT", "SERGEANT_AT_ARMS", "TREASURER", "ROAD_CAPTAIN", "ENFORCER"], showRank: true },
  { title: "Fullpatches", roles: ["MEMBER"], showRank: false },
  { title: "Prospects", roles: ["PROSPECT"], showRank: false },
  { title: "Hangarounds", roles: ["HANGAROUND"], showRank: false },
];

/** Alle aktiven Mitglieder mit Telefonnummer, nach Rang und Name sortiert. */
export async function getEmergencyContacts(): Promise<EmergencyContact[]> {
  const members = await db.user.findMany({
    where: { active: true },
    select: { id: true, name: true, roadName: true, role: true, phone: true },
  });
  return members.sort((a, b) => ROLES.indexOf(a.role) - ROLES.indexOf(b.role) || a.name.localeCompare(b.name, "de"));
}
