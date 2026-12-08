"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { AttendanceStatus } from "@/generated/prisma/enums";
import { db } from "@/lib/db";
import { actionError, actionSuccess, noPermission, validationError, type ActionState } from "@/lib/action-state";
import { formatDate } from "@/lib/format";
import { ATTENDANCE_STATUSES, MAJORITY_LABELS } from "@/lib/labels";
import { formToObject } from "@/lib/validation";
import { collectChanges, describeChanges, logActivity } from "@/features/activity/log";
import { can } from "@/features/auth/permissions";
import { requireUser } from "@/features/auth/session";
import { getChurchMembers } from "./queries";
import { resolutionPassed } from "./result";
import { meetingSchema, resolutionSchema } from "./schemas";

function revalidateChurch(meetingId?: string) {
  revalidatePath("/church");
  if (meetingId) revalidatePath(`/church/${meetingId}`);
  revalidatePath("/profil");
  revalidatePath("/");
}

const meetingLabel = (m: { title: string; date: Date }) => `${m.title} vom ${formatDate(m.date)}`;

export async function createMeetingAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  if (!can(user, "church.manage")) return noPermission();

  const parsed = meetingSchema.safeParse(formToObject(formData));
  if (!parsed.success) return validationError(parsed.error);

  const meeting = await db.meeting.create({ data: { ...parsed.data, createdById: user.id } });
  await logActivity({
    userId: user.id,
    action: "church.create",
    entityType: "CHURCH",
    entityId: meeting.id,
    summary: `${meetingLabel(meeting)} angelegt`,
  });

  revalidateChurch();
  redirect(`/church/${meeting.id}`);
}

export async function updateMeetingAction(meetingId: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  if (!can(user, "church.manage")) return noPermission();

  const meeting = await db.meeting.findUnique({ where: { id: meetingId } });
  if (!meeting) return actionError("Church nicht gefunden.");

  const parsed = meetingSchema.safeParse(formToObject(formData));
  if (!parsed.success) return validationError(parsed.error);
  const data = parsed.data;

  await db.meeting.update({ where: { id: meeting.id }, data });
  const changes = collectChanges({
    Titel: [meeting.title, data.title],
    Datum: [formatDate(meeting.date), formatDate(data.date)],
    Ort: [meeting.location, data.location],
  });
  const minutesChanged = (meeting.minutes ?? "") !== (data.minutes ?? "");
  // Beim Mitschreiben wird oft gespeichert. Reine Protokolländerungen derselben Person landen
  // deshalb höchstens alle 15 Minuten im Log.
  const recentlyLogged =
    Object.keys(changes).length === 0 &&
    minutesChanged &&
    (await db.activityLog.findFirst({
      where: {
        action: "church.update",
        entityId: meeting.id,
        userId: user.id,
        createdAt: { gte: new Date(Date.now() - 15 * 60_000) },
      },
      select: { id: true },
    })) !== null;
  if ((Object.keys(changes).length > 0 || minutesChanged) && !recentlyLogged) {
    const parts = [describeChanges(changes), minutesChanged ? "Protokoll geändert" : ""].filter(Boolean);
    await logActivity({
      userId: user.id,
      action: "church.update",
      entityType: "CHURCH",
      entityId: meeting.id,
      summary: `${meetingLabel(data)} bearbeitet: ${parts.join("; ")}`,
      changes,
    });
  }

  revalidateChurch(meeting.id);
  // „Speichern“ im Schreibmodus bleibt auf der Seite, „Speichern und schließen“ geht zum Protokoll.
  if (formData.get("after") === "stay") return actionSuccess();
  redirect(`/church/${meeting.id}`);
}

export async function deleteMeetingAction(meetingId: string): Promise<ActionState> {
  const user = await requireUser();
  if (!can(user, "church.manage")) return noPermission();

  const meeting = await db.meeting.findUnique({ where: { id: meetingId } });
  if (!meeting) return actionError("Church nicht gefunden.");

  await db.meeting.delete({ where: { id: meeting.id } });
  await logActivity({
    userId: user.id,
    action: "church.delete",
    entityType: "CHURCH",
    entityId: meeting.id,
    summary: `${meetingLabel(meeting)} gelöscht`,
  });

  revalidateChurch();
  redirect("/church");
}

/** Anwesenheit speichern. Felder `att_<memberId>` mit PRESENT, EXCUSED, ABSENT oder leer (nicht erfasst). */
export async function saveAttendanceAction(meetingId: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  if (!can(user, "church.manage")) return noPermission();

  const meeting = await db.meeting.findUnique({ where: { id: meetingId }, include: { attendance: true } });
  if (!meeting) return actionError("Church nicht gefunden.");

  const allowed = new Set((await getChurchMembers(meeting.attendance.map((a) => a.memberId))).map((m) => m.id));
  const entries: Array<{ memberId: string; status: AttendanceStatus }> = [];
  for (const [key, value] of formData.entries()) {
    if (!key.startsWith("att_") || typeof value !== "string" || value === "") continue;
    const memberId = key.slice(4);
    if (!allowed.has(memberId)) return actionError("Unbekanntes Mitglied in der Anwesenheitsliste.");
    if (!ATTENDANCE_STATUSES.includes(value as AttendanceStatus)) return actionError("Ungültiger Anwesenheitsstatus.");
    entries.push({ memberId, status: value as AttendanceStatus });
  }

  await db.$transaction([
    db.meetingAttendance.deleteMany({ where: { meetingId: meeting.id } }),
    db.meetingAttendance.createMany({ data: entries.map((e) => ({ ...e, meetingId: meeting.id })) }),
  ]);

  const count = (status: AttendanceStatus) => entries.filter((e) => e.status === status).length;
  await logActivity({
    userId: user.id,
    action: "church.attendance",
    entityType: "CHURCH",
    entityId: meeting.id,
    summary: `Anwesenheit für ${meetingLabel(meeting)} gespeichert: ${count("PRESENT")} anwesend, ${count("EXCUSED")} entschuldigt, ${count("ABSENT")} gefehlt`,
  });

  revalidateChurch(meeting.id);
  return actionSuccess("Anwesenheit gespeichert.");
}

export async function addResolutionAction(meetingId: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  if (!can(user, "church.manage")) return noPermission();

  const meeting = await db.meeting.findUnique({ where: { id: meetingId }, select: { id: true, title: true, date: true } });
  if (!meeting) return actionError("Church nicht gefunden.");

  const parsed = resolutionSchema.safeParse(formToObject(formData));
  if (!parsed.success) return validationError(parsed.error);
  const data = parsed.data;

  const sortOrder = await db.meetingResolution.count({ where: { meetingId: meeting.id } });
  const resolution = await db.meetingResolution.create({ data: { ...data, meetingId: meeting.id, sortOrder } });
  const result = resolutionPassed(resolution) ? "angenommen" : "abgelehnt";
  await logActivity({
    userId: user.id,
    action: "church.resolution",
    entityType: "CHURCH",
    entityId: meeting.id,
    summary: `Beschluss „${resolution.title}“ (${meetingLabel(meeting)}) ${result}: ${data.votesYes} Ja, ${data.votesNo} Nein, ${data.votesAbstain} Enthaltung, ${MAJORITY_LABELS[data.majority]}`,
  });

  revalidateChurch(meeting.id);
  return actionSuccess(`Beschluss eingetragen: ${result}.`);
}

export async function deleteResolutionAction(resolutionId: string): Promise<ActionState> {
  const user = await requireUser();
  if (!can(user, "church.manage")) return noPermission();

  const resolution = await db.meetingResolution.findUnique({
    where: { id: resolutionId },
    include: { meeting: { select: { id: true, title: true, date: true } } },
  });
  if (!resolution) return actionError("Beschluss nicht gefunden.");

  await db.meetingResolution.delete({ where: { id: resolution.id } });
  await logActivity({
    userId: user.id,
    action: "church.resolution.delete",
    entityType: "CHURCH",
    entityId: resolution.meetingId,
    summary: `Beschluss „${resolution.title}“ (${meetingLabel(resolution.meeting)}) gelöscht`,
  });

  revalidateChurch(resolution.meetingId);
  return actionSuccess("Beschluss gelöscht.");
}
