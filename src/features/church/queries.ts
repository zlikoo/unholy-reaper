import "server-only";
import type { AttendanceStatus, Role } from "@/generated/prisma/enums";
import { db } from "@/lib/db";
import { memberDisplayName, ROLES } from "@/lib/labels";
import { PERMISSIONS } from "@/features/auth/permissions";

/** Stimmberechtigt und in der Anwesenheitsliste: alle, die die Church sehen (ab Fullpatch). */
/** Wer in der Anwesenheit steht: Vollmitglieder (Unity liest nur mit). */
export const CHURCH_ROLES: readonly Role[] = PERMISSIONS["church.view"].filter((r) => r !== "UNITY");

export type ChurchMember = { id: string; label: string; role: Role; active: boolean };

/** Aktive Mitglieder ab Fullpatch, plus `include` (z. B. inzwischen inaktive Teilnehmer). */
export async function getChurchMembers(include: string[] = []): Promise<ChurchMember[]> {
  const members = await db.user.findMany({
    where: { OR: [{ active: true, role: { in: [...CHURCH_ROLES] } }, ...(include.length ? [{ id: { in: include } }] : [])] },
    select: { id: true, name: true, roadName: true, role: true, active: true },
  });
  return members
    .sort((a, b) => ROLES.indexOf(a.role) - ROLES.indexOf(b.role) || a.name.localeCompare(b.name, "de"))
    .map((m) => ({ id: m.id, label: memberDisplayName(m), role: m.role, active: m.active }));
}

export type AttendanceStats = Record<AttendanceStatus, number> & { meetings: number };

/** Anwesenheit je Mitglied in den letzten `last` Churches (nur vergangene mit erfasster Anwesenheit). */
export async function getAttendanceStats(last = 10, memberId?: string) {
  const meetings = await db.meeting.findMany({
    where: { date: { lte: new Date() }, attendance: { some: {} } },
    orderBy: { date: "desc" },
    take: last,
    select: { id: true },
  });
  const rows = await db.meetingAttendance.groupBy({
    by: ["memberId", "status"],
    where: { meetingId: { in: meetings.map((m) => m.id) }, ...(memberId ? { memberId } : {}) },
    _count: true,
  });
  const stats = new Map<string, AttendanceStats>();
  for (const row of rows) {
    const entry = stats.get(row.memberId) ?? { PRESENT: 0, EXCUSED: 0, ABSENT: 0, meetings: 0 };
    entry[row.status] += row._count;
    entry.meetings += row._count;
    stats.set(row.memberId, entry);
  }
  return { meetingCount: meetings.length, stats };
}
