"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { actionError, actionSuccess, noPermission, validationError, type ActionState } from "@/lib/action-state";
import { addCalendarDays } from "@/lib/dates";
import { formatDate, formatMoney } from "@/lib/format";
import { memberDisplayName } from "@/lib/labels";
import { formToObject } from "@/lib/validation";
import { logActivity } from "@/features/activity/log";
import { can } from "@/features/auth/permissions";
import { requireUser, type SessionUser } from "@/features/auth/session";
import { getBalance } from "@/features/treasury/queries";
import { getCoveredUntil, isDuesMember } from "./queries";
import { duesAmountSchema, duesPaymentSchema } from "./schemas";
import { DUES_AMOUNT_KEY, getDuesAmount } from "./settings";
import { DUES_PERIOD_DAYS } from "./status";

function revalidateDues(memberId?: string) {
  revalidatePath("/beitraege");
  if (memberId) revalidatePath(`/beitraege/${memberId}`);
  revalidatePath("/kasse");
  revalidatePath("/profil");
  revalidatePath("/");
}

const weeksText = (weeks: number) => `${weeks} ${weeks === 1 ? "Woche" : "Wochen"}`;

type PaymentInput = {
  memberId: string;
  weeks: number;
  amount?: number;
  paidAt: Date;
  startFresh: boolean;
  note: string | null;
};

/**
 * Erfasst einen Beitrag: verlängert den bezahlten Zeitraum um `weeks` Wochen (offene Wochen
 * werden zuerst abgedeckt) und bucht die Einzahlung in der Kasse.
 */
async function recordPayment(user: SessionUser, input: PaymentInput) {
  const member = await db.user.findUnique({
    where: { id: input.memberId },
    select: { id: true, name: true, roadName: true, role: true, active: true },
  });
  if (!member) return { error: "Mitglied nicht gefunden." };
  if (!isDuesMember(member)) return { error: "Für dieses Mitglied werden keine Beiträge geführt (inaktiv oder Hangaround)." };

  const weeklyAmount = await getDuesAmount();
  const amount = input.amount ?? input.weeks * weeklyAmount;
  const paidDay = addCalendarDays(input.paidAt, 0);

  return db.$transaction(async (tx) => {
    const coveredUntil = await getCoveredUntil(member.id, tx);
    // Ohne frühere Zahlung oder bei "neu starten" beginnt der Zeitraum am Zahlungstag,
    // sonst schließt er lückenlos an den letzten an (Rückstand wird nachgezahlt).
    const coversFrom = !coveredUntil || (input.startFresh && coveredUntil < paidDay) ? paidDay : coveredUntil;
    const coversUntil = addCalendarDays(coversFrom, input.weeks * DUES_PERIOD_DAYS);
    const label = memberDisplayName(member);

    const transaction = await tx.transaction.create({
      data: {
        type: "DEPOSIT",
        status: "APPROVED",
        category: "DUES",
        amount,
        date: input.paidAt,
        description: `Clubbeitrag ${weeksText(input.weeks)} (bis ${formatDate(coversUntil)})`,
        memberId: member.id,
        createdById: user.id,
      },
    });
    const payment = await tx.duesPayment.create({
      data: {
        memberId: member.id,
        weeks: input.weeks,
        amount,
        paidAt: input.paidAt,
        coversFrom,
        coversUntil,
        transactionId: transaction.id,
        recordedById: user.id,
        note: input.note,
      },
    });
    await logActivity(
      {
        userId: user.id,
        action: "dues.record",
        entityType: "DUES",
        entityId: member.id,
        summary: `Clubbeitrag von „${label}“ erfasst: ${weeksText(input.weeks)}, ${formatMoney(amount)}, bezahlt bis ${formatDate(coversUntil)}`,
      },
      tx,
    );
    return { payment, label };
  });
}

export async function recordDuesPaymentAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  if (!can(user, "dues.manage")) return noPermission();

  const parsed = duesPaymentSchema.safeParse(formToObject(formData));
  if (!parsed.success) return validationError(parsed.error);
  if (parsed.data.paidAt.getTime() > Date.now() + 86_400_000) {
    return actionError("Das Zahlungsdatum liegt in der Zukunft.", { paidAt: ["Bitte ein vergangenes Datum wählen."] });
  }

  const result = await recordPayment(user, parsed.data);
  if ("error" in result) return actionError(result.error ?? "Fehler", { memberId: [result.error ?? "Ungültig."] });

  revalidateDues(parsed.data.memberId);
  return actionSuccess(
    `Beitrag von ${result.label} erfasst: ${weeksText(result.payment.weeks)}, ${formatMoney(result.payment.amount)}. Bezahlt bis ${formatDate(result.payment.coversUntil)}.`,
  );
}

/** Schnellerfassung aus der Liste: eine Woche, heute, Standardbetrag. */
export async function recordOneWeekAction(memberId: string): Promise<ActionState> {
  const user = await requireUser();
  if (!can(user, "dues.manage")) return noPermission();

  const result = await recordPayment(user, { memberId, weeks: 1, paidAt: new Date(), startFresh: false, note: null });
  if ("error" in result) return actionError(result.error ?? "Fehler");

  revalidateDues(memberId);
  return actionSuccess(`Bezahlt bis ${formatDate(result.payment.coversUntil)}.`);
}

/** Löscht die letzte Zahlung eines Mitglieds samt Kassenbuchung (z. B. bei einem Tippfehler). */
export async function deleteDuesPaymentAction(paymentId: string): Promise<ActionState> {
  const user = await requireUser();
  if (!can(user, "dues.manage")) return noPermission();

  const result = await db.$transaction(async (tx) => {
    const payment = await tx.duesPayment.findUnique({
      where: { id: paymentId },
      include: { member: { select: { name: true, roadName: true } } },
    });
    if (!payment) return { error: "Zahlung nicht gefunden." };
    const latest = await tx.duesPayment.findFirst({
      where: { memberId: payment.memberId },
      orderBy: [{ coversUntil: "desc" }, { createdAt: "desc" }],
      select: { id: true },
    });
    if (latest?.id !== payment.id) {
      return { error: "Nur die letzte Zahlung eines Mitglieds kann gelöscht werden, sonst entstehen Lücken im Zeitraum." };
    }
    if (payment.transactionId) {
      const transaction = await tx.transaction.findUnique({ where: { id: payment.transactionId } });
      if (transaction?.status === "APPROVED") {
        const balance = await getBalance(tx);
        if (balance - transaction.amount < 0) {
          return { error: `Löschen nicht möglich: Der Kontostand würde auf ${formatMoney(balance - transaction.amount)} fallen.` };
        }
      }
      if (transaction) await tx.transaction.delete({ where: { id: transaction.id } });
    }
    await tx.duesPayment.delete({ where: { id: payment.id } });
    await logActivity(
      {
        userId: user.id,
        action: "dues.delete",
        entityType: "DUES",
        entityId: payment.memberId,
        summary: `Clubbeitrag von „${memberDisplayName(payment.member)}“ gelöscht: ${weeksText(payment.weeks)}, ${formatMoney(payment.amount)} (bis ${formatDate(payment.coversUntil)})`,
      },
      tx,
    );
    return { memberId: payment.memberId };
  });

  if ("error" in result) return actionError(result.error ?? "Fehler");
  revalidateDues(result.memberId);
  return actionSuccess("Zahlung gelöscht.");
}

export async function updateDuesAmountAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  if (!can(user, "dues.manage")) return noPermission();

  const parsed = duesAmountSchema.safeParse(formToObject(formData));
  if (!parsed.success) return validationError(parsed.error);

  const previous = await getDuesAmount();
  const amount = parsed.data.amount;
  if (amount === previous) return actionSuccess("Keine Änderung.");

  await db.setting.upsert({
    where: { key: DUES_AMOUNT_KEY },
    create: { key: DUES_AMOUNT_KEY, value: String(amount) },
    update: { value: String(amount) },
  });
  await logActivity({
    userId: user.id,
    action: "dues.amount",
    entityType: "DUES",
    summary: `Wochenbeitrag geändert: ${formatMoney(previous)} → ${formatMoney(amount)}`,
    changes: { Wochenbeitrag: [formatMoney(previous), formatMoney(amount)] },
  });

  revalidateDues();
  return actionSuccess(`Wochenbeitrag auf ${formatMoney(amount)} gesetzt.`);
}
