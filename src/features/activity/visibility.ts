import { can, type Actor } from "@/features/auth/permissions";
import { LOG_ENTITIES, type LogEntity } from "@/lib/labels";

/** Log-Bereiche, die jemand trotz Log-Zugriff nicht sieht (Beiträge nur für President/Treasurer). */
export function hiddenLogEntities(actor: Actor): LogEntity[] {
  return can(actor, "dues.manage") ? [] : ["DUES"];
}

export function visibleLogEntities(actor: Actor): LogEntity[] {
  const hidden = hiddenLogEntities(actor);
  return LOG_ENTITIES.filter((e) => !hidden.includes(e));
}
