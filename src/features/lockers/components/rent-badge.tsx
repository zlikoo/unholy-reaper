import { CalendarCheck, CalendarClock, CalendarX, CalendarOff } from "lucide-react";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { RENT_PERIOD_DAYS, rentStatus } from "../rent";

const STYLES = {
  ok: "border-emerald-500/30 bg-emerald-500/10 text-emerald-200",
  soon: "border-amber-500/40 bg-amber-500/10 text-amber-200",
  overdue: "border-blood/60 bg-blood/20 text-red-200",
  unknown: "border-line bg-panel-2 text-ash",
} as const;

/** Mietstatus eines Schließfachs: bezahlt bis, bald fällig, überfällig (nicht zugänglich). */
export function RentBadge({ paidAt, className }: { paidAt: Date | null; className?: string }) {
  const { state, dueAt, daysLeft } = rentStatus(paidAt);
  const Icon = state === "ok" ? CalendarCheck : state === "soon" ? CalendarClock : state === "overdue" ? CalendarX : CalendarOff;

  let text: string;
  if (state === "unknown" || !dueAt || daysLeft === null) text = "Zahlung unbekannt";
  else if (state === "overdue") text = `Überfällig seit ${-daysLeft} ${-daysLeft === 1 ? "Tag" : "Tagen"} – nicht zugänglich`;
  else if (daysLeft === 0) text = "Heute fällig";
  else if (state === "soon") text = `Fällig in ${daysLeft} ${daysLeft === 1 ? "Tag" : "Tagen"} (${formatDate(dueAt)})`;
  else text = `Bezahlt bis ${formatDate(dueAt)}`;

  return (
    <span
      className={cn("inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-xs", STYLES[state], className)}
      title={paidAt ? `Bezahlt am ${formatDate(paidAt)}, gilt ${RENT_PERIOD_DAYS} Tage` : undefined}
    >
      <Icon className="size-3.5 shrink-0" aria-hidden />
      {text}
    </span>
  );
}
