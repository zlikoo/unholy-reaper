"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { actionError, actionSuccess, noPermission, validationError, type ActionState } from "@/lib/action-state";
import { INTEL_GROUP_KIND_LABELS, INTEL_INCIDENT_TYPE_LABELS, INTEL_RELATION_LABELS, MAP_PLACE_TYPE_LABELS, MAP_PLACE_TYPES, type MapPlaceTypeValue } from "@/lib/labels";
import { formatMoney } from "@/lib/format";
import { formToObject } from "@/lib/validation";
import { collectChanges, logActivity } from "@/features/activity/log";
import { can } from "@/features/auth/permissions";
import { requireUser } from "@/features/auth/session";
import { expectedTiles, getPendingUpload, MAP_KEY, MAP_PENDING_KEY, type MapInfo, TILE_SIZE, writeSetting } from "./map-settings";
import { sanitizePoints } from "./points";
import { groupSchema, incidentSchema, personSchema, purchaseSchema } from "./schemas";

function revalidateIntel(groupId?: string) {
  revalidatePath("/akte");
  if (groupId) {
    revalidatePath(`/akte/gruppen/${groupId}`);
    revalidatePath(`/akte/gruppen/${groupId}/bearbeiten`);
  }
}

// ---------------------------------------------------------------- Gruppen

function groupData(form: FormData) {
  const parsed = groupSchema.safeParse(formToObject(form));
  if (!parsed.success) return { ok: false as const, error: validationError(parsed.error) };
  const { useColor2, color2, relationReason, ...rest } = parsed.data;
  if (useColor2 && !color2) return { ok: false as const, error: actionError("Bitte die zweite Farbe wählen.", { color2: ["Farbe fehlt."] }) };
  return { ok: true as const, data: { ...rest, color2: useColor2 ? (color2 ?? null) : null }, relationReason };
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
  // Geändertes Verhältnis landet mit Grund als Vorfall in der Kartei (Verlauf)
  if (before.relation !== group.relation) {
    await db.intelIncident.create({
      data: {
        groupId: group.id,
        date: new Date(),
        type: "RELATION",
        title: `Verhältnis: ${INTEL_RELATION_LABELS[before.relation]} → ${INTEL_RELATION_LABELS[group.relation]}`,
        description: result.relationReason,
        createdById: user.id,
      },
    });
  }
  const rings = (g: { ringWeapons: boolean; ringDrugs: boolean; ringFence: boolean }) =>
    [g.ringWeapons && "Waffen", g.ringDrugs && "Drogen", g.ringFence && "Hehler"].filter(Boolean).join(", ") || "keiner";
  const colors = (g: { color: string; color2: string | null }) => [g.color, g.color2].filter(Boolean).join(" / ");
  const changes = collectChanges({
    Name: [before.name, group.name],
    Art: [INTEL_GROUP_KIND_LABELS[before.kind], INTEL_GROUP_KIND_LABELS[group.kind]],
    Verhältnis: [INTEL_RELATION_LABELS[before.relation], INTEL_RELATION_LABELS[group.relation]],
    Farbe: [colors(before), colors(group)],
    Anführer: [before.leader, group.leader],
    Gebiet: [before.area, group.area],
    Ringe: [rings(before), rings(group)],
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

// ---------------------------------------------------------------- Kartei: Mitglieder, Ankäufe, Vorfälle

async function groupName(groupId: string) {
  const group = await db.intelGroup.findUnique({ where: { id: groupId }, select: { name: true } });
  return group?.name ?? null;
}

export async function savePersonAction(groupId: string, personId: string | null, _prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  if (!can(user, "intel.manage")) return noPermission();
  const name = await groupName(groupId);
  if (!name) return actionError("Gruppe nicht gefunden.");
  const parsed = personSchema.safeParse(formToObject(formData));
  if (!parsed.success) return validationError(parsed.error);
  const data = parsed.data;

  if (personId) {
    const existing = await db.intelPerson.findUnique({ where: { id: personId } });
    if (!existing || existing.groupId !== groupId) return actionError("Person nicht gefunden.");
    await db.intelPerson.update({ where: { id: personId }, data });
  } else {
    await db.intelPerson.create({ data: { ...data, groupId, createdById: user.id } });
  }
  await logActivity({
    userId: user.id,
    action: personId ? "intel.person.update" : "intel.person.create",
    entityType: "INTEL",
    entityId: groupId,
    summary: `Akte: ${data.name}${data.nickname ? ` „${data.nickname}“` : ""} (${name}) ${personId ? "bearbeitet" : "eingetragen"}`,
  });
  revalidateIntel(groupId);
  return actionSuccess(personId ? "Gespeichert." : `${data.name} eingetragen.`);
}

export async function deletePersonAction(personId: string): Promise<ActionState> {
  const user = await requireUser();
  if (!can(user, "intel.manage")) return noPermission();
  const person = await db.intelPerson.findUnique({ where: { id: personId }, include: { group: { select: { name: true } } } });
  if (!person) return actionError("Person nicht gefunden.");
  await db.intelPerson.delete({ where: { id: personId } });
  await logActivity({
    userId: user.id,
    action: "intel.person.delete",
    entityType: "INTEL",
    entityId: person.groupId,
    summary: `Akte: ${person.name} aus der Kartei von „${person.group.name}“ entfernt`,
  });
  revalidateIntel(person.groupId);
  return actionSuccess("Entfernt.");
}

export async function savePurchaseAction(groupId: string, purchaseId: string | null, _prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  if (!can(user, "intel.manage")) return noPermission();
  const name = await groupName(groupId);
  if (!name) return actionError("Gruppe nicht gefunden.");
  const parsed = purchaseSchema.safeParse(formToObject(formData));
  if (!parsed.success) return validationError(parsed.error);
  const data = parsed.data;

  if (purchaseId) {
    const existing = await db.intelPurchase.findUnique({ where: { id: purchaseId } });
    if (!existing || existing.groupId !== groupId) return actionError("Eintrag nicht gefunden.");
    await db.intelPurchase.update({ where: { id: purchaseId }, data });
  } else {
    await db.intelPurchase.create({ data: { ...data, groupId, createdById: user.id } });
  }
  await logActivity({
    userId: user.id,
    action: purchaseId ? "intel.purchase.update" : "intel.purchase.create",
    entityType: "INTEL",
    entityId: groupId,
    summary: `Akte: „${name}“ kauft ${data.item} für ${formatMoney(data.price)} pro Stück an${purchaseId ? " (geändert)" : ""}`,
  });
  revalidateIntel(groupId);
  return actionSuccess(purchaseId ? "Gespeichert." : `${data.item} eingetragen.`);
}

export async function deletePurchaseAction(purchaseId: string): Promise<ActionState> {
  const user = await requireUser();
  if (!can(user, "intel.manage")) return noPermission();
  const purchase = await db.intelPurchase.findUnique({ where: { id: purchaseId }, include: { group: { select: { name: true } } } });
  if (!purchase) return actionError("Eintrag nicht gefunden.");
  await db.intelPurchase.delete({ where: { id: purchaseId } });
  await logActivity({
    userId: user.id,
    action: "intel.purchase.delete",
    entityType: "INTEL",
    entityId: purchase.groupId,
    summary: `Akte: Ankauf von ${purchase.item} bei „${purchase.group.name}“ gelöscht`,
  });
  revalidateIntel(purchase.groupId);
  return actionSuccess("Gelöscht.");
}

/** Vorfälle melden darf jedes Vollmitglied; ändern und löschen der Vorstand oder wer ihn gemeldet hat. */
export async function saveIncidentAction(groupId: string, incidentId: string | null, _prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  if (!can(user, "intel.report")) return noPermission();
  const manage = can(user, "intel.manage");
  const name = await groupName(groupId);
  if (!name) return actionError("Gruppe nicht gefunden.");
  const parsed = incidentSchema.safeParse(formToObject(formData));
  if (!parsed.success) return validationError(parsed.error);
  const data = { ...parsed.data, confidential: manage ? parsed.data.confidential : false };
  if (data.date.getTime() > Date.now() + 86_400_000) return actionError("Das Datum liegt in der Zukunft.", { date: ["Bitte ein vergangenes Datum wählen."] });

  if (incidentId) {
    const existing = await db.intelIncident.findUnique({ where: { id: incidentId } });
    if (!existing || existing.groupId !== groupId) return actionError("Vorfall nicht gefunden.");
    if (!manage && existing.createdById !== user.id) return noPermission();
    await db.intelIncident.update({ where: { id: incidentId }, data: { ...data, confidential: manage ? data.confidential : existing.confidential } });
  } else {
    await db.intelIncident.create({ data: { ...data, groupId, createdById: user.id } });
  }
  await logActivity({
    userId: user.id,
    action: incidentId ? "intel.incident.update" : "intel.incident.create",
    entityType: "INTEL",
    entityId: groupId,
    summary: `Akte: Vorfall mit „${name}“ ${incidentId ? "geändert" : "gemeldet"}: ${INTEL_INCIDENT_TYPE_LABELS[data.type]}, ${data.title}`,
  });
  revalidateIntel(groupId);
  return actionSuccess(incidentId ? "Gespeichert." : "Vorfall gemeldet.");
}

export async function deleteIncidentAction(incidentId: string): Promise<ActionState> {
  const user = await requireUser();
  if (!can(user, "intel.report")) return noPermission();
  const incident = await db.intelIncident.findUnique({ where: { id: incidentId }, include: { group: { select: { name: true } } } });
  if (!incident) return actionError("Vorfall nicht gefunden.");
  if (!can(user, "intel.manage") && incident.createdById !== user.id) return noPermission();
  await db.intelIncident.delete({ where: { id: incidentId } });
  await logActivity({
    userId: user.id,
    action: "intel.incident.delete",
    entityType: "INTEL",
    entityId: incident.groupId,
    summary: `Akte: Vorfall mit „${incident.group.name}“ gelöscht (${incident.title})`,
  });
  revalidateIntel(incident.groupId);
  return actionSuccess("Gelöscht.");
}

// ---------------------------------------------------------------- Orte (Pins) auf der Karte

export type PlaceInput = {
  id?: string;
  type: string;
  name: string;
  x: number;
  y: number;
  groupId?: string | null;
  notes?: string | null;
  confidential?: boolean;
};

/** Ort setzen oder ändern (Vorstand). Koordinaten 0–1 wie bei den Turfs. */
export async function savePlaceAction(input: PlaceInput): Promise<TurfResult> {
  const user = await requireUser();
  if (!can(user, "intel.manage")) return { ok: false, error: "Dafür fehlt dir die Berechtigung." };
  if (!(MAP_PLACE_TYPES as readonly string[]).includes(input.type)) return { ok: false, error: "Bitte eine Art wählen." };
  const name = typeof input.name === "string" ? input.name.trim().slice(0, 60) : "";
  if (!name) return { ok: false, error: "Bitte einen Namen eingeben." };
  const valid = (n: unknown) => typeof n === "number" && Number.isFinite(n) && n >= 0 && n <= 1;
  if (!valid(input.x) || !valid(input.y)) return { ok: false, error: "Ungültige Position." };
  const notes = typeof input.notes === "string" && input.notes.trim() ? input.notes.trim().slice(0, 300) : null;
  let groupId: string | null = null;
  if (input.groupId) {
    const group = await db.intelGroup.findUnique({ where: { id: input.groupId }, select: { id: true } });
    if (!group) return { ok: false, error: "Gruppe nicht gefunden." };
    groupId = group.id;
  }
  const data = {
    type: input.type as MapPlaceTypeValue,
    name,
    x: Math.round(input.x * 1e6) / 1e6,
    y: Math.round(input.y * 1e6) / 1e6,
    groupId,
    notes,
    confidential: Boolean(input.confidential),
  };
  let id = input.id;
  if (id) {
    const existing = await db.mapPlace.findUnique({ where: { id } });
    if (!existing) return { ok: false, error: "Ort nicht gefunden." };
    await db.mapPlace.update({ where: { id }, data });
  } else {
    id = (await db.mapPlace.create({ data: { ...data, createdById: user.id } })).id;
  }
  await logActivity({
    userId: user.id,
    action: input.id ? "intel.place.update" : "intel.place.create",
    entityType: "INTEL",
    entityId: groupId,
    summary: `Akte: ${MAP_PLACE_TYPE_LABELS[data.type]} „${name}“ auf der Karte ${input.id ? "geändert" : "eingetragen"}`,
  });
  revalidateIntel(groupId ?? undefined);
  return { ok: true, id };
}

export async function deletePlaceAction(placeId: string): Promise<TurfResult> {
  const user = await requireUser();
  if (!can(user, "intel.manage")) return { ok: false, error: "Dafür fehlt dir die Berechtigung." };
  const place = await db.mapPlace.findUnique({ where: { id: placeId } });
  if (!place) return { ok: false, error: "Ort nicht gefunden." };
  await db.mapPlace.delete({ where: { id: placeId } });
  await logActivity({
    userId: user.id,
    action: "intel.place.delete",
    entityType: "INTEL",
    entityId: place.groupId,
    summary: `Akte: ${MAP_PLACE_TYPE_LABELS[place.type as MapPlaceTypeValue]} „${place.name}“ von der Karte gelöscht`,
  });
  revalidateIntel(place.groupId ?? undefined);
  return { ok: true, id: placeId };
}
