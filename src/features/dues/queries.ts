import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import type { Role } from "@/generated/prisma/enums";
import { db } from "@/lib/db";
import { ROLES } from "@/lib/labels";
import { duesStatus, type DuesStatus } from "./status";

type Client = Prisma.TransactionClient | typeof db;

/** Beitragspflichtig sind alle aktiven Mitglieder ab Prospect (Hangarounds nicht). */
export const DUES_ROLES: readonly Role[] = ROLES.filter((r) => r !== "HANGAROUND");

export function isDuesMember(member: { role: Role; active: boolean }) {
  return member.active && DUES_ROLES.includes(member.role);
}

/** Bis wann ein Mitglied bezahlt hat (Ende des letzten bezahlten Zeitraums). */
export async function getCoveredUntil(memberId: string, client: Client = db) {
  const latest = await client.duesPayment.findFirst({
    where: { memberId },
    orderBy: [{ coversUntil: "desc" }, { createdAt: "desc" }],
    select: { coversUntil: true },
  });
  return latest?.coversUntil ?? null;
}

export type DuesRow = {
  id: string;
  name: string;
  roadName: string | null;
  role: Role;
  isAdmin: boolean;
  lastPaidAt: Date | null;
  status: DuesStatus;
};

/** Beitragsstatus aller beitragspflichtigen Mitglieder, Überfällige zuerst. */
export async function getDuesOverview(now = new Date()): Promise<DuesRow[]> {
  const [members, coverage] = await Promise.all([
    db.user.findMany({
      where: { active: true, role: { in: [...DUES_ROLES] } },
      select: { id: true, name: true, roadName: true, role: true, isAdmin: true },
    }),
    db.duesPayment.groupBy({ by: ["memberId"], _max: { coversUntil: true, paidAt: true } }),
  ]);
  const byMember = new Map(coverage.map((c) => [c.memberId, c._max]));
  const order = { overdue: 0, never: 1, soon: 2, ok: 3 } as const;
  return members
    .map((m) => {
      const max = byMember.get(m.id);
      return { ...m, lastPaidAt: max?.paidAt ?? null, status: duesStatus(max?.coversUntil ?? null, now) };
    })
    .sort(
      (a, b) =>
        order[a.status.state] - order[b.status.state] ||
        (a.status.daysLeft ?? 0) - (b.status.daysLeft ?? 0) ||
        ROLES.indexOf(a.role) - ROLES.indexOf(b.role) ||
        a.name.localeCompare(b.name, "de"),
    );
}
