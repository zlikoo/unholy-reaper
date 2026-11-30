import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { can, seesAllLockers, type Actor } from "@/features/auth/permissions";

// Sichtbarkeit von Schließfächern: President und Admins sehen alle Fächer, alle anderen nur
// Fächer, die für ihren Rang freigeschaltet sind. Hangarounds sehen keine.
// Waffen, die in einem unsichtbaren Fach liegen, sind ebenfalls unsichtbar.
// Ausgegebene oder verlorene Waffen liegen in keinem Fach und sind für alle Mitglieder sichtbar.

export function lockerWhere(actor: Actor): Prisma.LockerWhereInput {
  if (!can(actor, "club.view")) return { id: "__none__" };
  if (seesAllLockers(actor)) return {};
  return { access: { some: { role: actor.role } } };
}

export function weaponWhere(actor: Actor): Prisma.WeaponWhereInput {
  if (!can(actor, "club.view")) return { id: "__none__" };
  if (seesAllLockers(actor)) return {};
  return { OR: [{ lockerId: null }, { locker: { is: { access: { some: { role: actor.role } } } } }] };
}

export function movementWhere(actor: Actor): Prisma.WeaponMovementWhereInput {
  if (!can(actor, "club.view")) return { id: "__none__" };
  if (seesAllLockers(actor)) return {};
  return { OR: [{ lockerId: null }, { locker: { is: { access: { some: { role: actor.role } } } } }] };
}

export async function canAccessLocker(actor: Actor, lockerId: string) {
  const locker = await db.locker.findFirst({ where: { AND: [{ id: lockerId }, lockerWhere(actor)] }, select: { id: true } });
  return Boolean(locker);
}

export type LockerOption = { id: string; label: string };

/** Schließfächer, die der Rang sehen darf, für Auswahlfelder. */
export async function getLockerOptions(actor: Actor): Promise<LockerOption[]> {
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
