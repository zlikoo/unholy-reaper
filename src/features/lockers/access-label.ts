import type { Role } from "@/generated/prisma/enums";
import { OFFICER_ROLES } from "@/features/auth/permissions";
import { ROLE_LABELS, ROLES } from "@/lib/labels";

const MEMBERS = ROLES.filter((r) => r !== "HANGAROUND");
const FULLPATCH_AND_UP = MEMBERS.filter((r) => r !== "PROSPECT");

/** Kurzfassung der Freigaben, z. B. "alle Mitglieder", "ab Fullpatch" oder "President, Vice President". */
export function describeAccess(roles: readonly Role[]) {
  const has = (list: readonly Role[]) => list.every((r) => roles.includes(r));
  if (has(MEMBERS)) return "alle Mitglieder";
  if (has(FULLPATCH_AND_UP)) return "ab Fullpatch";
  const sorted = ROLES.filter((r) => roles.includes(r));
  if (has(OFFICER_ROLES)) {
    const extra = sorted.filter((r) => !OFFICER_ROLES.includes(r)).map((r) => ROLE_LABELS[r]);
    return ["Officers", ...extra].join(", ");
  }
  return sorted.map((r) => ROLE_LABELS[r]).join(", ");
}
