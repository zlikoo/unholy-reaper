import type { MajorityType } from "@/generated/prisma/enums";
import { Badge } from "@/components/ui/badge";
import { MAJORITY_LABELS } from "@/lib/labels";
import { resolutionPassed } from "../result";

export function ResolutionItem({
  resolution,
  actions,
}: {
  resolution: { title: string; description: string | null; majority: MajorityType; votesYes: number; votesNo: number; votesAbstain: number };
  actions?: React.ReactNode;
}) {
  const passed = resolutionPassed(resolution);
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0 space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={passed ? "green" : "red"}>{passed ? "Angenommen" : "Abgelehnt"}</Badge>
          <p className="text-sm font-semibold text-bone">{resolution.title}</p>
        </div>
        {resolution.description && <p className="whitespace-pre-line text-sm text-ash">{resolution.description}</p>}
        <p className="text-xs text-ash">
          <span className="text-emerald-300">{resolution.votesYes} Ja</span> · <span className="text-red-300">{resolution.votesNo} Nein</span> ·{" "}
          {resolution.votesAbstain} Enthaltung · {MAJORITY_LABELS[resolution.majority]}
        </p>
      </div>
      {actions}
    </div>
  );
}
