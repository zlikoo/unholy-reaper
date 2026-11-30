"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { actionSuccess, noPermission, validationError, type ActionState } from "@/lib/action-state";
import { formToObject } from "@/lib/validation";
import { collectChanges, describeChanges, logActivity } from "@/features/activity/log";
import { can } from "@/features/auth/permissions";
import { requireUser } from "@/features/auth/session";
import { RADIO_CHANNELS } from "./channels";
import { radioSchema } from "./schemas";
import { getRadio, RADIO_KEY } from "./settings";

export async function updateRadioAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  if (!can(user, "radio.manage")) return noPermission();

  const parsed = radioSchema.safeParse(formToObject(formData));
  if (!parsed.success) return validationError(parsed.error);
  const data = parsed.data;

  const { channels } = await getRadio();
  const changes = collectChanges(Object.fromEntries(RADIO_CHANNELS.map((c) => [c.label, [channels[c.key], data[c.key]]])));
  if (Object.keys(changes).length === 0) return actionSuccess("Keine Änderung.");

  const value = JSON.stringify({ ...data, updatedById: user.id });
  await db.setting.upsert({ where: { key: RADIO_KEY }, create: { key: RADIO_KEY, value }, update: { value } });
  await logActivity({
    userId: user.id,
    action: "settings.radio",
    entityType: "SETTINGS",
    summary: `Funk geändert: ${describeChanges(changes)}`,
    changes,
  });

  revalidatePath("/");
  return actionSuccess("Funk gespeichert.");
}
