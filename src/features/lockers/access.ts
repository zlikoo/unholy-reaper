import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { can, seesAllLockers, type Actor } from "@/features/auth/permissions";

// Sichtbarkeit von Schließfächern: President, Vice und Admins sehen alle Fächer, alle anderen nur
// Fächer, die für ihren Rang freigeschaltet sind, und ihr eigenes Fach (Besitzer). Hangarounds sehen keine.
// Waffen, die in einem unsichtbaren Fach liegen, sind ebenfalls unsichtbar.
// Ausgegebene oder verlorene Waffen liegen in keinem Fach und sind für alle Mitglieder sichtbar.

/** Wer schaut: Rang plus (falls bekannt) die eigene ID, damit der Besitzer sein Fach immer sieht. */
type Viewer = Actor & { id?: string };

/** Für den Rang freigegeben oder das eigene Fach. */
function rankOrOwner(actor: Viewer): Prisma.LockerWhereInput {
  const byRank: Prisma.LockerWhereInput = { access: { some: { role: actor.role } } };
  return actor.id ? { OR: [byRank, { ownerId: actor.id }] } : byRank;
}

export function lockerWhere(actor: Viewer): Prisma.LockerWhereInput {
  if (!can(actor, "club.view")) return { id: "__none__" };
  if (seesAllLockers(actor)) return {};
  return rankOrOwner(actor);
}

export function weaponWhere(actor: Viewer): Prisma.WeaponWhereInput {
  if (!can(actor, "club.view")) return { id: "__none__" };
  if (seesAllLockers(actor)) return {};
  return { OR: [{ lockerId: null }, { locker: { is: rankOrOwner(actor) } }] };
}

export function movementWhere(actor: Viewer): Prisma.WeaponMovementWhereInput {
  if (!can(actor, "club.view")) return { id: "__none__" };
  if (seesAllLockers(actor)) return {};
  return { OR: [{ lockerId: null }, { locker: { is: rankOrOwner(actor) } }] };
}

export async function canAccessLocker(actor: Viewer, lockerId: string) {
  const locker = await db.locker.findFirst({ where: { AND: [{ id: lockerId }, lockerWhere(actor)] }, select: { id: true } });
  return Boolean(locker);
}

export type LockerOption = { id: string; label: string };

/** Schließfächer, die der Rang sehen darf, für Auswahlfelder. */
export async function getLockerOptions(actor: Viewer): Promise<LockerOption[]> {
  const lockers = await db.locker.findMany({
    where: lockerWhere(actor),
    select: { id: true, name: true, number: true, location: true },
    orderBy: [{ number: "asc" }, { name: "asc" }],
  });
  return lockers.map((l) => ({
    id: l.id,
    label: `${l.number ? `Fach ${l.number} · ` : ""}${l.name}${l.location ? ` (${l.location})` : ""}`,
  }));
}
