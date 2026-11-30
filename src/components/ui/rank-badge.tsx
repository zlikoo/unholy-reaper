import type { Role } from "@/generated/prisma/enums";
import { ROLE_LABELS, ROLE_TONES } from "@/lib/labels";
import { Badge } from "./badge";

/** Club-Rang, bei Admins zusätzlich das Admin-Abzeichen. */
export function RankBadge({ role, isAdmin }: { role: Role; isAdmin?: boolean | null }) {
  return (
    <span className="inline-flex flex-wrap items-center gap-1">
      <Badge tone={ROLE_TONES[role]}>{ROLE_LABELS[role]}</Badge>
      {isAdmin && <Badge tone="violet">Admin</Badge>}
    </span>
  );
}
