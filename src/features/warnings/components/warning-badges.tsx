import type { WarningStatus, WarningType } from "@/generated/prisma/enums";
import { Badge } from "@/components/ui/badge";
import { WARNING_STATUS_LABELS, WARNING_STATUS_TONES, WARNING_TYPE_LABELS, WARNING_TYPE_TONES } from "@/lib/labels";

export function WarningBadges({ type, status }: { type: WarningType; status: WarningStatus }) {
  return (
    <span className="inline-flex flex-wrap gap-1">
      <Badge tone={WARNING_TYPE_TONES[type]}>{WARNING_TYPE_LABELS[type]}</Badge>
      <Badge tone={WARNING_STATUS_TONES[status]}>{WARNING_STATUS_LABELS[status]}</Badge>
    </span>
  );
}

/** Kurzfassung offener Einträge, z. B. "1 Strike, 2 Verwarnungen offen". */
export function openCountText(counts: { WARNING: number; STRIKE: number }) {
  const parts = [];
  if (counts.STRIKE) parts.push(`${counts.STRIKE} ${counts.STRIKE === 1 ? "Strike" : "Strikes"}`);
  if (counts.WARNING) parts.push(`${counts.WARNING} ${counts.WARNING === 1 ? "Verwarnung" : "Verwarnungen"}`);
  return parts.length ? `${parts.join(", ")} offen` : "Nichts offen";
}
