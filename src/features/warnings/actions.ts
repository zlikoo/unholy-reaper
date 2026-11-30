"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { actionError, actionSuccess, noPermission, validationError, type ActionState } from "@/lib/action-state";
import { formatDate } from "@/lib/format";
import { memberDisplayName, WARNING_STATUS_LABELS, WARNING_TYPE_LABELS } from "@/lib/labels";
import { formToObject } from "@/lib/validation";
import { collectChanges, describeChanges, logActivity } from "@/features/activity/log";
import { can } from "@/features/auth/permissions";
import { requireUser } from "@/features/auth/session";
import { warningSchema } from "./schemas";

function revalidateWarnings(id?: string) {
  revalidatePath("/verwarnungen");
  if (id) revalidatePath(`/verwarnungen/${id}`);
  revalidatePath("/profil");
  revalidatePath("/mitglieder", "layout");
  revalidatePath("/");
}

const person = { select: { id: true, name: true, roadName: true, active: true } } as const;

async function findMember(memberId: string) {
  return db.user.findUnique({ where: { id: memberId }, ...person });
}

export async function createWarningAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  if (!can(user, "warnings.manage")) return noPermission();

  const parsed = warningSchema.safeParse(formToObject(formData));
  if (!parsed.success) return validationError(parsed.error);
  const data = parsed.data;

  if (data.memberId === user.id) {
    return actionError("Gegen dich selbst kannst du keine Verwarnung eintragen.", { memberId: ["Nicht möglich."] });
  }
  const member = await findMember(data.memberId);
  if (!member) return actionError("Mitglied nicht gefunden.", { memberId: ["Ungültig."] });

  const warning = await db.warning.create({ data: { ...data, createdById: user.id } });
  await logActivity({
    userId: user.id,
    action: "warning.create",
    entityType: "WARNING",
    entityId: warning.id,
    summary: `${WARNING_TYPE_LABELS[warning.type]} für „${memberDisplayName(member)}“ eingetragen${warning.rule ? ` (${warning.rule})` : ""}`,
  });

  revalidateWarnings();
  redirect(`/verwarnungen/${warning.id}`);
}

export async function updateWarningAction(warningId: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  if (!can(user, "warnings.manage")) return noPermission();

  const warning = await db.warning.findUnique({ where: { id: warningId }, include: { member: person } });
  if (!warning) return actionError("Eintrag nicht gefunden.");

  const parsed = warningSchema.safeParse(formToObject(formData));
  if (!parsed.success) return validationError(parsed.error);
  const data = parsed.data;

  if (data.memberId === user.id) {
    return actionError("Gegen dich selbst kannst du keine Verwarnung eintragen.", { memberId: ["Nicht möglich."] });
  }
  const member = data.memberId === warning.memberId ? warning.member : await findMember(data.memberId);
  if (!member) return actionError("Mitglied nicht gefunden.", { memberId: ["Ungültig."] });

  await db.warning.update({ where: { id: warning.id }, data });
  const changes = collectChanges({
    Mitglied: [memberDisplayName(warning.member), memberDisplayName(member)],
    Art: [WARNING_TYPE_LABELS[warning.type], WARNING_TYPE_LABELS[data.type]],
    Datum: [formatDate(warning.date), formatDate(data.date)],
    Regel: [warning.rule, data.rule],
    Vorfall: [warning.incident, data.incident],
    Stellungnahme: [warning.statement, data.statement],
    Konsequenz: [warning.sanction, data.sanction],
  });
  if (Object.keys(changes).length > 0) {
    await logActivity({
      userId: user.id,
      action: "warning.update",
      entityType: "WARNING",
      entityId: warning.id,
      summary: `${WARNING_TYPE_LABELS[data.type]} von „${memberDisplayName(member)}“ bearbeitet: ${describeChanges(changes)}`,
      changes,
    });
  }

  revalidateWarnings(warning.id);
  return actionSuccess("Gespeichert.");
}

export async function setWarningStatusAction(warningId: string, status: "OPEN" | "RESOLVED"): Promise<ActionState> {
  const user = await requireUser();
  if (!can(user, "warnings.manage")) return noPermission();

  const warning = await db.warning.findUnique({ where: { id: warningId }, include: { member: person } });
  if (!warning) return actionError("Eintrag nicht gefunden.");
  if (warning.status === status) return actionSuccess();

  await db.warning.update({
    where: { id: warning.id },
    data: { status, resolvedAt: status === "RESOLVED" ? new Date() : null },
  });
  await logActivity({
    userId: user.id,
    action: "warning.status",
    entityType: "WARNING",
    entityId: warning.id,
    summary: `${WARNING_TYPE_LABELS[warning.type]} von „${memberDisplayName(warning.member)}“ vom ${formatDate(warning.date)}: ${WARNING_STATUS_LABELS[status].toLowerCase()}`,
  });

  revalidateWarnings(warning.id);
  return actionSuccess(status === "RESOLVED" ? "Als erledigt markiert." : "Wieder geöffnet.");
}

export async function deleteWarningAction(warningId: string): Promise<ActionState> {
  const user = await requireUser();
  if (!can(user, "warnings.manage")) return noPermission();

  const warning = await db.warning.findUnique({ where: { id: warningId }, include: { member: person } });
  if (!warning) return actionError("Eintrag nicht gefunden.");

  await db.warning.delete({ where: { id: warning.id } });
  await logActivity({
    userId: user.id,
    action: "warning.delete",
    entityType: "WARNING",
    entityId: warning.id,
    summary: `${WARNING_TYPE_LABELS[warning.type]} von „${memberDisplayName(warning.member)}“ vom ${formatDate(warning.date)} gelöscht`,
  });

  revalidateWarnings();
  redirect("/verwarnungen");
}
