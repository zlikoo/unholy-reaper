import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Kennzahl-Kachel: Bezeichnung, Wert, optional Zusatzzeile. */
export function Stat({
  label,
  value,
  sub,
  icon,
  accent = false,
  className,
}: {
  label: string;
  value: ReactNode;
  sub?: ReactNode;
  icon?: ReactNode;
  accent?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-lg border border-line bg-panel/92 p-4",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm text-ash">{label}</p>
        {icon && <span className="text-ash/70">{icon}</span>}
      </div>
      <p className={cn("mt-1 font-display font-medium tabular-nums text-bone", accent ? "text-4xl" : "text-3xl")}>{value}</p>
      {sub && <div className="mt-1 text-xs text-ash">{sub}</div>}
    </div>
  );
}
