import { calendarDaysBetween } from "@/lib/dates";

/** Clubbeiträge werden wöchentlich fällig. */
export const DUES_PERIOD_DAYS = 7;
export const DUES_PERIOD_MS = DUES_PERIOD_DAYS * 86_400_000;

export type DuesState = "ok" | "soon" | "overdue" | "never";

export type DuesStatus = {
  state: DuesState;
  /** Bezahlt bis */
  coversUntil: Date | null;
  /** Tage bis zur Fälligkeit (negativ = überfällig) */
  daysLeft: number | null;
  /** Offene Wochen (nur bei überfällig) */
  weeksOwed: number;
};

export function duesStatus(coversUntil: Date | null, now = new Date()): DuesStatus {
  if (!coversUntil) return { state: "never", coversUntil: null, daysLeft: null, weeksOwed: 0 };
  const daysLeft = calendarDaysBetween(now, coversUntil);
  if (daysLeft < 0) {
    return { state: "overdue", coversUntil, daysLeft, weeksOwed: Math.ceil(-daysLeft / DUES_PERIOD_DAYS) };
  }
  return { state: daysLeft <= 1 ? "soon" : "ok", coversUntil, daysLeft, weeksOwed: 0 };
}
