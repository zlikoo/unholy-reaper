import { calendarDaysBetween } from "@/lib/dates";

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

export function rentStatus(paidAt: Date | null, now = new Date()): RentStatus {
  if (!paidAt) return { state: "unknown", dueAt: null, daysLeft: null };
  const dueAt = new Date(paidAt.getTime() + RENT_PERIOD_DAYS * 86_400_000);
  const daysLeft = calendarDaysBetween(now, dueAt);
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

/** Filter in der Übersicht (URL-Wert → Zustand) mit Bezeichnung. */
export const RENT_FILTERS = [
  { key: "bezahlt", state: "ok", label: "Bezahlt" },
  { key: "bald", state: "soon", label: "Läuft bald ab" },
  { key: "erneuern", state: "overdue", label: "Muss erneuert werden" },
  { key: "unbekannt", state: "unknown", label: "Zahlung unbekannt" },
] as const satisfies ReadonlyArray<{ key: string; state: RentState; label: string }>;
