import { CalendarCheck, CalendarClock, CalendarOff, CalendarX } from "lucide-react";
import { formatDate, formatMoney } from "@/lib/format";
import { cn } from "@/lib/utils";
import { duesStatus } from "../status";

const STYLES = {
  ok: "border-emerald-500/30 bg-emerald-500/10 text-emerald-200",
  soon: "border-amber-500/40 bg-amber-500/10 text-amber-200",
  overdue: "border-blood/60 bg-blood/20 text-red-200",
  never: "border-line bg-panel-2 text-ash",
} as const;

/** Beitragsstatus: bezahlt bis, bald fällig, X Wochen offen. */
export function DuesBadge({ coversUntil, weeklyAmount, className }: { coversUntil: Date | null; weeklyAmount?: number; className?: string }) {
  const { state, daysLeft, weeksOwed } = duesStatus(coversUntil);
  const Icon = state === "ok" ? CalendarCheck : state === "soon" ? CalendarClock : state === "overdue" ? CalendarX : CalendarOff;
  let text: string;
  if (state === "never" || !coversUntil || daysLeft === null) text = "Noch nie bezahlt";
  else if (state === "overdue") {
    text = `${weeksOwed} ${weeksOwed === 1 ? "Woche" : "Wochen"} offen`;
    if (weeklyAmount) text += ` · ${formatMoney(weeksOwed * weeklyAmount)}`;
  } else if (daysLeft === 0) text = "Heute fällig";
  else if (state === "soon") text = "Morgen fällig";
  else text = `Bezahlt bis ${formatDate(coversUntil)}`;
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-xs", STYLES[state], className)}>
      <Icon className="size-3.5 shrink-0" aria-hidden />
      {text}
    </span>
  );
}
