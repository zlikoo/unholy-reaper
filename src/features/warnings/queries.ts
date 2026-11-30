import "server-only";
import { db } from "@/lib/db";

/** Regel-Titel für die Auswahl (Clubregeln, Hangaround- und Prospect-Regeln). */
export async function getRuleTitles() {
  const rules = await db.clubRule.findMany({
    where: { section: { in: ["CLUB_RULES", "HANGAROUND", "PROSPECT"] } },
    orderBy: [{ section: "asc" }, { sortOrder: "asc" }],
    select: { title: true },
  });
  return [...new Set(rules.map((r) => r.title))];
}

/** Offene Verwarnungen und Strikes je Mitglied. */
export async function getOpenCounts(memberId?: string) {
  const rows = await db.warning.groupBy({
    by: ["memberId", "type"],
    where: { status: "OPEN", ...(memberId ? { memberId } : {}) },
    _count: true,
  });
  const counts = new Map<string, { WARNING: number; STRIKE: number }>();
  for (const row of rows) {
    const entry = counts.get(row.memberId) ?? { WARNING: 0, STRIKE: 0 };
    entry[row.type] = row._count;
    counts.set(row.memberId, entry);
  }
  return counts;
}
