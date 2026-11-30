import { TIMEZONE } from "@/lib/format";

/** Schließfächer müssen alle 14 Tage bezahlt werden, sonst sind sie nicht zugänglich. */
export const RENT_PERIOD_DAYS = 14;
/** Ab so vielen Resttagen gilt ein Fach als "bald fällig". */
export const RENT_WARN_DAYS = 3;

export type RentState = "ok" | "soon" | "overdue" | "unknown";

export type RentStatus = {
  state: RentState;
  /** Bezahlt bis (Fälligkeit) */
  dueAt: Date | null;
  /** Tage bis zur Fälligkeit (negativ = überfällig) */
  daysLeft: number | null;
};

/** Kalendertag in der App-Zeitzone als UTC-Zahl, damit Tage sauber gezählt werden. */
function dayNumber(date: Date) {
  const [y, m, d] = new Intl.DateTimeFormat("en-CA", { timeZone: TIMEZONE }).format(date).split("-").map(Number);
  return Date.UTC(y, m - 1, d) / 86_400_000;
}

export function rentStatus(paidAt: Date | null, now = new Date()): RentStatus {
  if (!paidAt) return { state: "unknown", dueAt: null, daysLeft: null };
  const dueAt = new Date(paidAt.getTime() + RENT_PERIOD_DAYS * 86_400_000);
  const daysLeft = dayNumber(dueAt) - dayNumber(now);
  const state: RentState = daysLeft < 0 ? "overdue" : daysLeft <= RENT_WARN_DAYS ? "soon" : "ok";
  return { state, dueAt, daysLeft };
}

/** Sortierung: überfällig zuerst, dann nach Fälligkeit, unbekannt zuletzt. */
export function compareRent(a: Date | null, b: Date | null) {
  if (!a && !b) return 0;
  if (!a) return 1;
  if (!b) return -1;
  return a.getTime() - b.getTime();
}
