"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { actionError, actionSuccess, noPermission, validationError, type ActionState } from "@/lib/action-state";
import { INTEL_GROUP_KIND_LABELS, INTEL_RELATION_LABELS } from "@/lib/labels";
import { formToObject } from "@/lib/validation";
import { collectChanges, logActivity } from "@/features/activity/log";
import { can } from "@/features/auth/permissions";
import { requireUser } from "@/features/auth/session";
import { expectedTiles, getPendingUpload, MAP_KEY, MAP_PENDING_KEY, type MapInfo, TILE_SIZE, writeSetting } from "./map-settings";
import { sanitizePoints } from "./points";
import { groupSchema } from "./schemas";

function revalidateIntel(groupId?: string) {
  revalidatePath("/akte");
  if (groupId) revalidatePath(`/akte/gruppen/${groupId}`);
}

// ---------------------------------------------------------------- Gruppen

function groupData(form: FormData) {
  const parsed = groupSchema.safeParse(formToObject(form));
  if (!parsed.success) return { ok: false as const, error: validationError(parsed.error) };
  const { useColor2, color2, ...rest } = parsed.data;
  if (useColor2 && !color2) return { ok: false as const, error: actionError("Bitte die zweite Farbe wählen.", { color2: ["Farbe fehlt."] }) };
  return { ok: true as const, data: { ...rest, color2: useColor2 ? (color2 ?? null) : null } };
}

export async function createGroupAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  if (!can(user, "intel.manage")) return noPermission();
  const result = groupData(formData);
  if (!result.ok) return result.error;

  const group = await db.intelGroup.create({ data: { ...result.data, createdById: user.id } });
  await logActivity({
    userId: user.id,
    action: "intel.group.create",
    entityType: "INTEL",
    entityId: group.id,
    summary: `Akte: Gruppe „${group.name}“ angelegt (${INTEL_GROUP_KIND_LABELS[group.kind]}, ${INTEL_RELATION_LABELS[group.relation]})`,
  });
  revalidateIntel();
  redirect(`/akte?gruppe=${group.id}`);
}

export async function updateGroupAction(groupId: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  if (!can(user, "intel.manage")) return noPermission();
  const before = await db.intelGroup.findUnique({ where: { id: groupId } });
  if (!before) return actionError("Gruppe nicht gefunden.");
  const result = groupData(formData);
  if (!result.ok) return result.error;

  const group = await db.intelGroup.update({ where: { id: groupId }, data: result.data });
  const colors = (g: { color: string; color2: string | null }) => [g.color, g.color2].filter(Boolean).join(" / ");
  const changes = collectChanges({
    Name: [before.name, group.name],
    Art: [INTEL_GROUP_KIND_LABELS[before.kind], INTEL_GROUP_KIND_LABELS[group.kind]],
    Verhältnis: [INTEL_RELATION_LABELS[before.relation], INTEL_RELATION_LABELS[group.relation]],
    Farbe: [colors(before), colors(group)],
    Anführer: [before.leader, group.leader],
    Gebiet: [before.area, group.area],
    Notizen: before.notes === group.notes ? ["", ""] : ["alt", "neu"],
  });
  await logActivity({
    userId: user.id,
    action: "intel.group.update",
    entityType: "INTEL",
    entityId: group.id,
    summary: `Akte: Gruppe „${group.name}“ bearbeitet`,
    changes,
  });
  revalidateIntel(group.id);
  return actionSuccess("Gespeichert.");
}

export async function deleteGroupAction(groupId: string): Promise<ActionState> {
  const user = await requireUser();
  if (!can(user, "intel.manage")) return noPermission();
  const group = await db.intelGroup.findUnique({ where: { id: groupId }, include: { _count: { select: { turfs: true } } } });
  if (!group) return actionError("Gruppe nicht gefunden.");
  await db.intelGroup.delete({ where: { id: groupId } });
  await logActivity({
    userId: user.id,
    action: "intel.group.delete",
    entityType: "INTEL",
    entityId: groupId,
    summary: `Akte: Gruppe „${group.name}“ mit ${group._count.turfs} ${group._count.turfs === 1 ? "Turf" : "Turfs"} gelöscht`,
  });
  revalidateIntel();
  redirect("/akte");
}

// ---------------------------------------------------------------- Turfs

export type TurfResult = { ok: true; id: string } | { ok: false; error: string };

/** Neuen Turf speichern (ohne id) oder die Ecken/den Namen eines vorhandenen ändern. */
export async function saveTurfAction(input: { id?: string; groupId: string; name?: string | null; points: unknown }): Promise<TurfResult> {
  const user = await requireUser();
  if (!can(user, "intel.manage")) return { ok: false, error: "Dafür fehlt dir die Berechtigung." };
  const points = sanitizePoints(input.points);
  if (!points) return { ok: false, error: "Ein Turf braucht mindestens 3 Ecken." };
  const name = typeof input.name === "string" && input.name.trim() ? input.name.trim().slice(0, 60) : null;

  const group = await db.intelGroup.findUnique({ where: { id: input.groupId }, select: { id: true, name: true } });
  if (!group) return { ok: false, error: "Gruppe nicht gefunden." };

  if (input.id) {
    const existing = await db.turf.findUnique({ where: { id: input.id } });
    if (!existing || existing.groupId !== group.id) return { ok: false, error: "Turf nicht gefunden." };
    await db.turf.update({ where: { id: existing.id }, data: { points: JSON.stringify(points), name } });
    await logActivity({
      userId: user.id,
      action: "intel.turf.update",
      entityType: "INTEL",
      entityId: group.id,
      summary: `Akte: Turf${name ? ` „${name}“` : ""} von „${group.name}“ geändert (${points.length} Ecken)`,
    });
    revalidateIntel(group.id);
    return { ok: true, id: existing.id };
  }

  const turf = await db.turf.create({ data: { groupId: group.id, name, points: JSON.stringify(points), createdById: user.id } });
  await logActivity({
    userId: user.id,
    action: "intel.turf.create",
    entityType: "INTEL",
    entityId: group.id,
    summary: `Akte: Turf${name ? ` „${name}“` : ""} für „${group.name}“ eingezeichnet`,
  });
  revalidateIntel(group.id);
  return { ok: true, id: turf.id };
}

export async function deleteTurfAction(turfId: string): Promise<TurfResult> {
  const user = await requireUser();
  if (!can(user, "intel.manage")) return { ok: false, error: "Dafür fehlt dir die Berechtigung." };
  const turf = await db.turf.findUnique({ where: { id: turfId }, include: { group: { select: { id: true, name: true } } } });
  if (!turf) return { ok: false, error: "Turf nicht gefunden." };
  await db.turf.delete({ where: { id: turfId } });
  await logActivity({
    userId: user.id,
    action: "intel.turf.delete",
    entityType: "INTEL",
    entityId: turf.group.id,
    summary: `Akte: Turf${turf.name ? ` „${turf.name}“` : ""} von „${turf.group.name}“ gelöscht`,
  });
  revalidateIntel(turf.group.id);
  return { ok: true, id: turfId };
}

// ---------------------------------------------------------------- Karte hochladen
// Der Browser zerlegt das Bild in Kacheln und schickt sie in Paketen an /api/akte/kacheln.
// Erst wenn alle da sind, wird die neue Version aktiv; die alten Kacheln werden dann gelöscht.

export type UploadStart = { ok: true; version: number; side: number; maxZoom: number } | { ok: false; error: string };

export async function startMapUploadAction(input: { width: number; height: number }): Promise<UploadStart> {
  const user = await requireUser();
  if (!can(user, "intel.manage")) return { ok: false, error: "Dafür fehlt dir die Berechtigung." };
  const { width, height } = input;
  if (!Number.isInteger(width) || !Number.isInteger(height) || width < 512 || height < 512) {
    return { ok: false, error: "Das Bild ist zu klein (mindestens 512 × 512 Pixel)." };
  }
  if (width > 16384 || height > 16384) return { ok: false, error: "Das Bild ist zu groß (höchstens 16.384 Pixel pro Seite)." };

  const maxZoom = Math.ceil(Math.log2(Math.max(width, height) / TILE_SIZE));
  const side = TILE_SIZE * 2 ** maxZoom;
  const last = await db.mapTile.aggregate({ _max: { version: true } });
  const version = (last._max.version ?? 0) + 1;
  await writeSetting(MAP_PENDING_KEY, { version, side, maxZoom, width, height, startedAt: new Date().toISOString(), userId: user.id });
  return { ok: true, version, side, maxZoom };
}

export async function finishMapUploadAction(version: number, format: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const user = await requireUser();
  if (!can(user, "intel.manage")) return { ok: false, error: "Dafür fehlt dir die Berechtigung." };
  const pending = await getPendingUpload();
  if (!pending || pending.version !== version) return { ok: false, error: "Der Upload ist abgelaufen. Bitte noch einmal starten." };
  const count = await db.mapTile.count({ where: { version } });
  const expected = expectedTiles(pending.maxZoom);
  if (count !== expected) return { ok: false, error: `Es fehlen Kacheln (${count} von ${expected}). Bitte noch einmal hochladen.` };

  const info: MapInfo = {
    version,
    side: pending.side,
    maxZoom: pending.maxZoom,
    format: /^image\/(webp|png|jpeg)$/.test(format) ? format : "image/png",
    width: pending.width,
    height: pending.height,
    uploadedAt: new Date().toISOString(),
    uploadedBy: user.roadName ?? user.name,
  };
  await writeSetting(MAP_KEY, info);
  await db.setting.deleteMany({ where: { key: MAP_PENDING_KEY } });
  await db.mapTile.deleteMany({ where: { version: { not: version } } });
  await logActivity({
    userId: user.id,
    action: "intel.map.upload",
    entityType: "INTEL",
    summary: `Akte: neue Karte hochgeladen (${pending.width} × ${pending.height} Pixel, ${expected} Kacheln)`,
  });
  revalidateIntel();
  return { ok: true };
}
