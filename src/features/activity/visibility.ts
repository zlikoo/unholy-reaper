import { can, type Actor } from "@/features/auth/permissions";
import { LOG_ENTITIES, type LogEntity } from "@/lib/labels";

/**
 * Log-Bereiche, die jemand trotz Log-Zugriff nicht sieht: Beiträge nur für President/Vice/Treasurer,
 * die Spielhalle nur für die, die sie sehen (vor der Freigabe nur der Treasurer).
 */
export function hiddenLogEntities(actor: Actor, { casinoVisible = false }: { casinoVisible?: boolean } = {}): LogEntity[] {
  const hidden: LogEntity[] = [];
  if (!can(actor, "dues.view")) hidden.push("DUES");
  if (!casinoVisible) hidden.push("CASINO");
  return hidden;
}

export function visibleLogEntities(actor: Actor, options?: { casinoVisible?: boolean }): LogEntity[] {
  const hidden = hiddenLogEntities(actor, options);
  return LOG_ENTITIES.filter((e) => !hidden.includes(e));
}
