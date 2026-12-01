"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { actionSuccess, noPermission, validationError, type ActionState } from "@/lib/action-state";
import { formToObject } from "@/lib/validation";
import { describeChanges, logActivity } from "@/features/activity/log";
import { can } from "@/features/auth/permissions";
import { requireUser } from "@/features/auth/session";
import { randomChannels } from "./random";
import { radioSchema } from "./schemas";
import { getRadio, RADIO_KEY, radioChanges, serializeRadio } from "./settings";

export async function updateRadioAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  if (!can(user, "radio.manage")) return noPermission();

  const parsed = radioSchema.safeParse(formToObject(formData));
  if (!parsed.success) return validationError(parsed.error);
  const data = parsed.data;

  const { channels } = await getRadio();
  const changes = radioChanges(channels, data);
  if (Object.keys(changes).length === 0) return actionSuccess("Keine Änderung.");

  const value = serializeRadio(data, user.id);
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

/** Funk aufgeflogen: sofort neue Zufallskanäle für Primary, Secondary und Auto. */
export async function rotateRadioAction(): Promise<ActionState> {
  const user = await requireUser();
  if (!can(user, "radio.manage")) return noPermission();

  const { channels } = await getRadio();
  const fresh = randomChannels(channels);
  const value = serializeRadio(fresh, user.id);
  await db.setting.upsert({ where: { key: RADIO_KEY }, create: { key: RADIO_KEY, value }, update: { value } });
  const changes = radioChanges(channels, fresh);
  await logActivity({
    userId: user.id,
    action: "settings.radio.rotate",
    entityType: "SETTINGS",
    summary: `Funk aufgeflogen, neue Kanäle erzeugt: ${describeChanges(changes)}`,
    changes,
  });

  revalidatePath("/");
  return actionSuccess("Neue Kanäle erzeugt.");
}
