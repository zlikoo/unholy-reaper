"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { actionError, actionSuccess, noPermission, validationError, type ActionState } from "@/lib/action-state";
import { formatDate } from "@/lib/format";
import { ROLE_LABELS, ROLES } from "@/lib/labels";
import { isUniqueViolation } from "@/lib/prisma-errors";
import { formToObject } from "@/lib/validation";
import { collectChanges, describeChanges, logActivity } from "@/features/activity/log";
import { hashPassword } from "@/features/auth/password";
import {
  assignableRoles,
  can,
  canChangeOwnRank,
  canChangeRanks,
  canEditMember,
  canGrantAdmin,
  SPONSOR_ROLES,
} from "@/features/auth/permissions";
import { destroyAllSessionsOf, requireUser } from "@/features/auth/session";
import { createMemberSchema, kickSchema, memberSchema, phoneSchema, resetPasswordSchema } from "./schemas";

/** Prüft den Sponsor: muss existieren, mindestens Fullpatch sein und darf nicht das Mitglied selbst sein. */
async function checkSponsor(sponsorId: string | null, memberId?: string) {
  if (!sponsorId) return { ok: true as const, label: null };
  if (sponsorId === memberId) return { ok: false as const, error: "Niemand kann sein eigener Sponsor sein." };
  const sponsor = await db.user.findUnique({ where: { id: sponsorId }, select: { name: true, roadName: true, role: true } });
  if (!sponsor || !SPONSOR_ROLES.includes(sponsor.role)) {
    return { ok: false as const, error: "Sponsor muss ein Fullpatch oder Officer sein." };
  }
  return { ok: true as const, label: sponsor.roadName ?? sponsor.name };
}

async function sponsorLabel(sponsorId: string | null) {
  if (!sponsorId) return null;
  const sponsor = await db.user.findUnique({ where: { id: sponsorId }, select: { name: true, roadName: true } });
  return sponsor ? (sponsor.roadName ?? sponsor.name) : null;
}

export async function createMemberAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  if (!can(user, "members.accounts")) return noPermission();

  const parsed = createMemberSchema.safeParse(formToObject(formData));
  if (!parsed.success) return validationError(parsed.error);
  const data = parsed.data;

  if (!assignableRoles(user, ROLES).includes(data.role)) {
    return actionError(`Den Rang ${ROLE_LABELS[data.role]} darfst du nicht vergeben.`, { role: ["Nicht erlaubt."] });
  }
  if (data.isAdmin && !canGrantAdmin(user)) {
    return actionError("Admin-Rechte vergeben nur Admins und der President.", { isAdmin: ["Nicht erlaubt."] });
  }
  if (await db.user.findUnique({ where: { username: data.username } })) {
    return actionError("Dieser Benutzername ist schon vergeben.", { username: ["Bereits vergeben."] });
  }
  const sponsorCheck = await checkSponsor(data.sponsorId);
  if (!sponsorCheck.ok) return actionError(sponsorCheck.error, { sponsorId: [sponsorCheck.error] });

  const taken = () => actionError("Dieser Benutzername ist schon vergeben.", { username: ["Bereits vergeben."] });
  const member = await db.user.create({
    data: {
      username: data.username,
      name: data.name,
      roadName: data.roadName,
      phone: data.phone,
      role: data.role,
      joinedAt: data.joinedAt,
      notes: data.notes,
      sponsorId: data.sponsorId,
      active: data.active,
      isAdmin: data.isAdmin,
      passwordHash: await hashPassword(data.password),
    },
  }).catch((error: unknown) => {
    if (isUniqueViolation(error)) return null;
    throw error;
  });
  if (!member) return taken();

  await logActivity({
    userId: user.id,
    action: "member.create",
    entityType: "MEMBER",
    entityId: member.id,
    summary: `Mitglied „${member.name}“ als ${ROLE_LABELS[member.role]}${member.isAdmin ? " mit Admin-Rechten" : ""} aufgenommen`,
  });

  revalidatePath("/mitglieder");
  redirect(`/mitglieder/${member.id}`);
}

export async function updateMemberAction(memberId: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  if (!can(user, "members.accounts")) return noPermission();

  const member = await db.user.findUnique({ where: { id: memberId } });
  if (!member) return actionError("Mitglied nicht gefunden.");

  const parsed = memberSchema.safeParse(formToObject(formData));
  if (!parsed.success) return validationError(parsed.error);
  const data = parsed.data;

  const isSelf = member.id === user.id;
  if (!canEditMember(user, member)) {
    return actionError(`Das Konto eines ${ROLE_LABELS[member.role]} kannst du nicht bearbeiten.`);
  }
  if (data.role !== member.role && !canChangeRanks(user)) {
    return actionError("Ränge ändern nur President und Vice President.", { role: ["Nicht erlaubt."] });
  }
  if (data.role !== member.role && !assignableRoles(user, ROLES).includes(data.role)) {
    return actionError(`Den Rang ${ROLE_LABELS[data.role]} darfst du nicht vergeben.`, { role: ["Nicht erlaubt."] });
  }
  if (isSelf && data.role !== member.role && !canChangeOwnRank(user)) {
    return actionError("Du kannst deinen eigenen Rang nicht ändern.", { role: ["Eigener Rang ist gesperrt."] });
  }
  // Das Admin-Häkchen zählt nur, wenn der Bearbeiter es vergeben darf; sonst bleibt es unverändert.
  const isAdminValue = canGrantAdmin(user) ? data.isAdmin : member.isAdmin;
  if (isSelf && member.isAdmin && !isAdminValue) {
    return actionError("Du kannst dir die Admin-Rechte nicht selbst entziehen.", { isAdmin: ["Nicht möglich."] });
  }
  if (isSelf && !data.active) {
    return actionError("Du kannst dich nicht selbst deaktivieren.", { active: ["Nicht möglich."] });
  }
  if (data.username !== member.username && (await db.user.findUnique({ where: { username: data.username } }))) {
    return actionError("Dieser Benutzername ist schon vergeben.", { username: ["Bereits vergeben."] });
  }
  const sponsorCheck = await checkSponsor(data.sponsorId, member.id);
  if (!sponsorCheck.ok) return actionError(sponsorCheck.error, { sponsorId: [sponsorCheck.error] });

  try {
    // Wieder aktiv setzen hebt einen Kick auf.
    const unkick = data.active && member.kickedAt ? { kickedAt: null, kickedReason: null } : {};
    await db.user.update({ where: { id: member.id }, data: { ...data, isAdmin: isAdminValue, ...unkick } });
  } catch (error) {
    if (isUniqueViolation(error)) return actionError("Dieser Benutzername ist schon vergeben.", { username: ["Bereits vergeben."] });
    throw error;
  }

  const changes = collectChanges({
    Benutzername: [member.username, data.username],
    Name: [member.name, data.name],
    "Road Name": [member.roadName, data.roadName],
    Telefon: [member.phone, data.phone],
    Rang: [ROLE_LABELS[member.role], ROLE_LABELS[data.role]],
    Beitritt: [formatDate(member.joinedAt), formatDate(data.joinedAt)],
    Status: [member.kickedAt ? "gekickt" : member.active ? "aktiv" : "inaktiv", data.active ? "aktiv" : member.kickedAt ? "gekickt" : "inaktiv"],
    Admin: [member.isAdmin ? "ja" : "nein", isAdminValue ? "ja" : "nein"],
    Sponsor: [await sponsorLabel(member.sponsorId), sponsorCheck.label],
    Notizen: [member.notes, data.notes],
  });

  if (Object.keys(changes).length > 0) {
    let summary = `Mitglied „${data.name}“ bearbeitet: ${describeChanges(changes)}`;
    if (changes.Rang) summary = `Rang von „${data.name}“ geändert: ${changes.Rang[0]} → ${changes.Rang[1]}`;
    if (changes.Status && Object.keys(changes).length === 1) {
      summary = `Mitglied „${data.name}“ ${data.active ? "reaktiviert" : "deaktiviert"}`;
    }
    if (changes.Admin) {
      const adminText = `Admin-Rechte ${isAdminValue ? "vergeben an" : "entzogen von"} „${data.name}“`;
      summary = changes.Rang ? `${adminText}; ${summary}` : adminText;
    }
    await logActivity({
      userId: user.id,
      action: changes.Admin ? "member.admin" : changes.Rang ? "member.role" : "member.update",
      entityType: "MEMBER",
      entityId: member.id,
      summary,
      changes,
    });
  }

  // Deaktivierte Mitglieder sofort abmelden.
  if (!data.active && member.active) await destroyAllSessionsOf(member.id);

  revalidatePath("/mitglieder");
  revalidatePath(`/mitglieder/${member.id}`);
  revalidatePath("/notfall");
  return actionSuccess("Änderungen gespeichert.");
}

/** Eigene Telefonnummer für die Notfallkontakte eintragen oder ändern. */
export async function updateOwnPhoneAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  const parsed = phoneSchema.safeParse(formToObject(formData));
  if (!parsed.success) return validationError(parsed.error);
  const { phone } = parsed.data;

  const member = await db.user.findUniqueOrThrow({ where: { id: user.id }, select: { name: true, phone: true } });
  if (member.phone === phone) return actionSuccess("Nummer gespeichert.");
  await db.user.update({ where: { id: user.id }, data: { phone } });
  await logActivity({
    userId: user.id,
    action: "member.phone",
    entityType: "MEMBER",
    entityId: user.id,
    summary: phone ? `${member.name} hat die eigene Telefonnummer ${member.phone ? "geändert" : "eingetragen"}` : `${member.name} hat die eigene Telefonnummer entfernt`,
    changes: { Telefon: [member.phone ?? "–", phone ?? "–"] },
  });

  revalidatePath("/profil");
  revalidatePath("/notfall");
  revalidatePath(`/mitglieder/${user.id}`);
  revalidatePath("/");
  return actionSuccess(phone ? "Nummer gespeichert." : "Nummer entfernt.");
}

export async function resetMemberPasswordAction(
  memberId: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  if (!can(user, "members.accounts")) return noPermission();

  const member = await db.user.findUnique({ where: { id: memberId } });
  if (!member) return actionError("Mitglied nicht gefunden.");
  if (!canEditMember(user, member)) {
    return actionError(`Das Passwort eines ${ROLE_LABELS[member.role]} kannst du nicht zurücksetzen.`);
  }

  const parsed = resetPasswordSchema.safeParse(formToObject(formData));
  if (!parsed.success) return validationError(parsed.error);

  await db.user.update({ where: { id: member.id }, data: { passwordHash: await hashPassword(parsed.data.password) } });
  await destroyAllSessionsOf(member.id, member.id === user.id);
  await logActivity({
    userId: user.id,
    action: "member.password",
    entityType: "MEMBER",
    entityId: member.id,
    summary: `Passwort von „${member.name}“ zurückgesetzt`,
  });

  return actionSuccess("Neues Passwort gesetzt. Das Mitglied wurde auf allen Geräten abgemeldet.");
}

/**
 * Mitglied aus dem Club werfen: Konto wird deaktiviert und auf allen Geräten abgemeldet, Admin-Rechte entfallen.
 * Datum und Grund bleiben am Mitglied stehen; Kasse, Log und Verwarnungen bleiben unverändert.
 * Rückgängig: in „Bearbeiten“ wieder auf aktiv setzen.
 */
export async function kickMemberAction(memberId: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  if (!can(user, "members.accounts")) return noPermission();

  const member = await db.user.findUnique({ where: { id: memberId } });
  if (!member) return actionError("Mitglied nicht gefunden.");
  if (member.id === user.id) return actionError("Du kannst dich nicht selbst kicken.");
  if (!canEditMember(user, member)) return actionError(`Einen ${ROLE_LABELS[member.role]} kannst du nicht kicken.`);
  if (member.kickedAt) return actionError("Das Mitglied ist schon gekickt.");

  const parsed = kickSchema.safeParse(formToObject(formData));
  if (!parsed.success) return validationError(parsed.error);
  const { reason } = parsed.data;

  await db.user.update({
    where: { id: member.id },
    data: { active: false, isAdmin: false, kickedAt: new Date(), kickedReason: reason },
  });
  await destroyAllSessionsOf(member.id);
  await logActivity({
    userId: user.id,
    action: "member.kick",
    entityType: "MEMBER",
    entityId: member.id,
    summary: `Mitglied „${member.name}“ aus dem Club geworfen${member.isAdmin ? " (Admin-Rechte entzogen)" : ""}${reason ? `: ${reason}` : ""}`,
  });

  revalidatePath("/mitglieder");
  revalidatePath(`/mitglieder/${member.id}`);
  revalidatePath("/notfall");
  revalidatePath("/");
  return actionSuccess(`${member.roadName ?? member.name} ist gekickt und wurde abgemeldet.`);
}
