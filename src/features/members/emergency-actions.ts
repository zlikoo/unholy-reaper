"use server";

import { revalidatePath } from "next/cache";
import { actionSuccess, noPermission, type ActionState } from "@/lib/action-state";
import { logActivity } from "@/features/activity/log";
import { can } from "@/features/auth/permissions";
import { requireUser } from "@/features/auth/session";
import { createShareToken, deleteShareToken, getShareLink } from "./emergency-share";

/** Teilen-Link erzeugen oder erneuern (der alte Link funktioniert danach nicht mehr). */
export async function createShareLinkAction(): Promise<ActionState> {
  const user = await requireUser();
  if (!can(user, "emergency.share")) return noPermission();
  const renewed = Boolean(await getShareLink());
  await createShareToken(user.id);
  await logActivity({
    userId: user.id,
    action: renewed ? "emergency.share.renew" : "emergency.share.create",
    entityType: "MEMBER",
    summary: renewed ? "Teilen-Link der Notfallkontakte erneuert (der alte gilt nicht mehr)" : "Teilen-Link für die Notfallkontakte erstellt",
  });
  revalidatePath("/notfall");
  return actionSuccess(renewed ? "Neuer Link erstellt. Der alte funktioniert nicht mehr." : "Link erstellt.");
}

export async function deleteShareLinkAction(): Promise<ActionState> {
  const user = await requireUser();
  if (!can(user, "emergency.share")) return noPermission();
  await deleteShareToken();
  await logActivity({
    userId: user.id,
    action: "emergency.share.delete",
    entityType: "MEMBER",
    summary: "Teilen-Link der Notfallkontakte gesperrt",
  });
  revalidatePath("/notfall");
  return actionSuccess("Link gesperrt.");
}
