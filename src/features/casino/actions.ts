"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { actionError, actionSuccess, noPermission, validationError, type ActionState } from "@/lib/action-state";
import { formatMoney, formatSignedMoney } from "@/lib/format";
import { memberDisplayName } from "@/lib/labels";
import { formToObject } from "@/lib/validation";
import { logActivity } from "@/features/activity/log";
import { isAdmin } from "@/features/auth/permissions";
import { requireUser, type SessionUser } from "@/features/auth/session";
import { getBalance } from "@/features/treasury/queries";
import { casinoAccess } from "./access";
import { getCashierNames, getFreeBank, getOpenSession } from "./queries";
import { casinoSettingsSchema, openSessionSchema } from "./schemas";
import { getCasinoSettings, saveCasinoSettings } from "./settings";
import { canClimb, MAX_MULTIPLIER, multiplierFor, type Reels } from "./slot";
import { drawLadder, drawReels } from "./spin";

function revalidateCasino(sessionId?: string) {
  revalidatePath("/spielhalle");
  revalidatePath("/spielhalle/verwaltung");
  if (sessionId) revalidatePath(`/spielhalle/${sessionId}`);
  revalidatePath("/kasse");
  revalidatePath("/");
}

async function loadAccess(user: SessionUser) {
  const settings = await getCasinoSettings();
  return { settings, access: casinoAccess(user, settings.released) };
}

// ---------------------------------------------------------------- Verwaltung

/**
 * Session freischalten, nachdem das Mitglied das Geld bezahlt hat. Läuft schon eine
 * Session, wird sie aufgeladen. Echte Sessions buchen den Betrag als Einzahlung in die Kasse.
 */
export async function openSessionAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  const { settings, access } = await loadAccess(user);
  if (!access.manage) return noPermission();

  const parsed = openSessionSchema.safeParse(formToObject(formData));
  if (!parsed.success) return validationError(parsed.error);
  // Vor der Freigabe gibt es nur Testsessions, damit nichts in der Kasse landet.
  const test = settings.released ? parsed.data.test : true;
  const { amount } = parsed.data;

  const member = await db.user.findUnique({
    where: { id: parsed.data.memberId },
    select: {
      id: true,
      name: true,
      roadName: true,
      role: true,
      isAdmin: true,
      active: true,
    },
  });
  if (!member || !member.active)
    return actionError("Mitglied nicht gefunden.", {
      memberId: ["Bitte ein aktives Mitglied wählen."],
    });
  const label = memberDisplayName(member);
  if (!casinoAccess(member, settings.released).play) {
    return actionError(`${label} darf ${settings.released ? "nicht" : "vor der Freigabe noch nicht"} in der Spielhalle spielen.`, {
      memberId: ["Hangarounds und (vor der Freigabe) alle außer dem Treasurer spielen nicht."],
    });
  }
  // Echte Sessions für sich selbst schalten nur Admins frei; alle anderen brauchen jemand zweiten.
  const self = member.id === user.id;
  if (!test && self && !isAdmin(user)) {
    return actionError("Eine echte Session für dich selbst muss jemand anderes freischalten. Zum Ausprobieren gibt es die Testsession.");
  }
  const minBet = settings.bets[0];
  if (amount < minBet) return actionError(`Mindestens ${formatMoney(minBet)}, sonst reicht es für keinen Dreh.`, { amount: ["Zu wenig."] });

  const existing = await getOpenSession(member.id);
  if (existing?.status === "CASHOUT") {
    return actionError(`${label} wartet noch auf die Auszahlung der letzten Session. Erst auszahlen, dann neu freischalten.`);
  }
  if (existing && existing.test !== test) {
    return actionError(`Für ${label} läuft schon eine ${existing.test ? "Testsession" : "echte Session"}. Die erst beenden.`);
  }
  const stakeAfter = (existing?.stake ?? 0) + amount;
  if (stakeAfter > settings.maxStake) {
    return actionError(
      `Höchstens ${formatMoney(settings.maxStake)} pro Session${existing ? ` (bisher eingezahlt: ${formatMoney(existing.stake)})` : ""}.`,
      { amount: ["Zu viel."] },
    );
  }

  const session = await db.$transaction(async (tx) => {
    const s = existing
      ? await tx.casinoSession.update({
          where: { id: existing.id },
          data: {
            stake: { increment: amount },
            balance: { increment: amount },
          },
        })
      : await tx.casinoSession.create({
          data: {
            memberId: member.id,
            test,
            stake: amount,
            balance: amount,
            openedById: user.id,
          },
        });
    if (!test) {
      await tx.transaction.create({
        data: {
          type: "DEPOSIT",
          status: "APPROVED",
          category: "CASINO",
          amount,
          date: new Date(),
          description: `Spielhalle: Guthaben ${existing ? "aufgeladen" : "freigeschaltet"} für ${label}`,
          memberId: member.id,
          createdById: user.id,
          casinoSessionId: s.id,
        },
      });
    }
    // Testsessions kommen nicht ins Log (vor der Freigabe soll niemand sonst etwas sehen)
    if (!test)
      await logActivity(
        {
          userId: user.id,
          action: existing ? "casino.topup" : "casino.open",
          entityType: "CASINO",
          entityId: s.id,
          summary: `Spielhalle: ${formatMoney(amount)} für „${label}“ ${existing ? "aufgeladen" : "freigeschaltet"}${self ? " (selbst, als Admin)" : ""}`,
        },
        tx,
      );
    return s;
  });

  revalidateCasino(session.id);
  return actionSuccess(
    `${formatMoney(amount)} für ${label} ${existing ? "aufgeladen" : "freigeschaltet"}${test ? " (Testsession, keine Buchung in der Kasse)" : ", als Einzahlung in der Kasse gebucht"}.`,
  );
}

/**
 * Session abschließen und auszahlen: bucht das Guthaben als Auszahlung aus der Kasse
 * (bei echten Sessions). Geht für offene Auszahlungen und für laufende Sessions.
 */
export async function payoutSessionAction(sessionId: string): Promise<ActionState> {
  const user = await requireUser();
  const { access } = await loadAccess(user);
  if (!access.manage) return noPermission();

  const session = await db.casinoSession.findUnique({
    where: { id: sessionId },
    include: { member: { select: { name: true, roadName: true } } },
  });
  if (!session || session.status === "CLOSED") return actionError("Die Session ist schon abgeschlossen.");
  // Die eigene echte Session zahlen nur Admins selbst aus; alle anderen brauchen jemand zweiten.
  const self = session.memberId === user.id;
  if (!session.test && self && !isAdmin(user)) {
    return actionError("Deine eigene Auszahlung muss jemand anderes buchen.");
  }
  const label = memberDisplayName(session.member);
  const amount = session.balance;
  if (!session.test && amount > 0) {
    const balance = await getBalance();
    if (balance < amount)
      return actionError(`In der Kasse sind nur ${formatMoney(balance)}. Für die Auszahlung fehlen ${formatMoney(amount - balance)}.`);
  }

  const closed = await db.$transaction(async (tx) => {
    // Nur abschließen, wenn sich Guthaben und Status seit dem Laden nicht geändert haben
    const { count } = await tx.casinoSession.updateMany({
      where: {
        id: session.id,
        status: { in: ["ACTIVE", "CASHOUT"] },
        balance: amount,
      },
      data: {
        status: "CLOSED",
        payout: amount,
        ladderSpinId: null,
        closedById: user.id,
        closedAt: new Date(),
      },
    });
    if (count === 0) return false;
    if (!session.test && amount > 0) {
      await tx.transaction.create({
        data: {
          type: "WITHDRAWAL",
          status: "APPROVED",
          category: "CASINO",
          amount,
          date: new Date(),
          description: `Spielhalle: Auszahlung an ${label} (eingezahlt ${formatMoney(session.stake)}, Ergebnis ${formatSignedMoney(amount - session.stake)})`,
          memberId: session.memberId,
          createdById: user.id,
          casinoSessionId: session.id,
        },
      });
    }
    if (!session.test)
      await logActivity(
        {
          userId: user.id,
          action: "casino.payout",
          entityType: "CASINO",
          entityId: session.id,
          summary: `Spielhalle: ${formatMoney(amount)} an „${label}“ ausgezahlt${self ? " (selbst, als Admin)" : ""}, Ergebnis ${formatSignedMoney(amount - session.stake)}`,
        },
        tx,
      );
    return true;
  });
  if (!closed) return actionError("Die Session hat sich gerade geändert (z. B. ein Dreh). Bitte die Seite neu laden.");

  revalidateCasino(session.id);
  return actionSuccess(
    amount > 0
      ? `${formatMoney(amount)} an ${label} ausgezahlt${session.test ? " (Testsession, keine Buchung)" : " und aus der Kasse gebucht"}.`
      : `Session von ${label} abgeschlossen.`,
  );
}

export async function updateCasinoSettingsAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  const { settings, access } = await loadAccess(user);
  if (!access.manage) return noPermission();

  const parsed = casinoSettingsSchema.safeParse(formToObject(formData));
  if (!parsed.success) return validationError(parsed.error);
  const { bets, maxStake } = parsed.data;
  if (bets[0] > maxStake) return actionError("Der kleinste Einsatz ist größer als das höchste Guthaben.", { bets: ["Zu groß."] });

  await saveCasinoSettings({ ...settings, bets, maxStake });
  if (settings.released)
    await logActivity({
      userId: user.id,
      action: "casino.settings",
      entityType: "CASINO",
      summary: `Spielhalle: Einsätze ${bets.map(formatMoney).join(" / ")}, höchstens ${formatMoney(maxStake)} pro Session`,
    });
  revalidateCasino();
  return actionSuccess("Einstellungen gespeichert.");
}

/** Für alle freigeben oder wieder nur für den Treasurer. */
export async function setCasinoReleasedAction(released: boolean): Promise<ActionState> {
  const user = await requireUser();
  const { settings, access } = await loadAccess(user);
  if (!access.manage) return noPermission();
  if (settings.released === released) return actionSuccess("Keine Änderung.");

  await saveCasinoSettings({ ...settings, released });
  await logActivity({
    userId: user.id,
    action: released ? "casino.release" : "casino.hide",
    entityType: "CASINO",
    summary: released ? "Spielhalle für alle freigegeben" : "Spielhalle wieder nur für den Treasurer sichtbar",
  });
  revalidatePath("/", "layout");
  return actionSuccess(
    released ? "Die Spielhalle ist jetzt für alle ab Prospect sichtbar." : "Die Spielhalle sieht jetzt wieder nur der Treasurer.",
  );
}

// ---------------------------------------------------------------- Spieler

export type SpinResult =
  | {
      ok: true;
      reels: Reels;
      bet: number;
      multiplier: number;
      payout: number;
      balance: number;
      /** Gewinn steht auf der Risikoleiter */
      ladder: boolean;
    }
  | { ok: false; error: string };

/** Ein Dreh mit der laufenden Session des angemeldeten Mitglieds. Das Ergebnis würfelt der Server. */
export async function spinAction(bet: number): Promise<SpinResult> {
  const user = await requireUser();
  const { settings, access } = await loadAccess(user);
  if (!access.play) return { ok: false, error: "Dafür fehlt dir die Berechtigung." };
  if (!Number.isInteger(bet) || !settings.bets.includes(bet)) return { ok: false, error: "Diesen Einsatz gibt es nicht." };

  const session = await getOpenSession(user.id);
  if (!session)
    return {
      ok: false,
      error: "Du hast gerade kein Guthaben.",
    };
  if (session.status !== "ACTIVE") return { ok: false, error: "Deine Session wartet auf die Auszahlung." };
  if (session.balance < bet)
    return {
      ok: false,
      error: `Dein Guthaben (${formatMoney(session.balance)}) reicht nicht für diesen Einsatz.`,
    };
  if (!session.test) {
    const free = await getFreeBank();
    if (bet * (MAX_MULTIPLIER - 1) > free) {
      return {
        ok: false,
        error: "Die Clubkasse kann den Höchstgewinn für diesen Einsatz gerade nicht abdecken. Nimm einen kleineren Einsatz.",
      };
    }
  }

  const reels = drawReels();
  const multiplier = multiplierFor(reels);
  const payout = bet * multiplier;
  const balance = session.balance - bet + payout;

  const done = await db.$transaction(async (tx) => {
    // Schutz gegen Doppelklicks: nur weiter, wenn das Guthaben noch das geladene ist
    // Ein neuer Dreh nimmt einen Gewinn auf der Leiter automatisch an
    const { count } = await tx.casinoSession.updateMany({
      where: { id: session.id, status: "ACTIVE", balance: session.balance },
      data: { balance, ladderSpinId: null },
    });
    if (count === 0) return false;
    const spin = await tx.casinoSpin.create({
      data: {
        sessionId: session.id,
        bet,
        reels: reels.join(","),
        payout,
        balanceAfter: balance,
      },
    });
    if (payout > 0) await tx.casinoSession.update({ where: { id: session.id }, data: { ladderSpinId: spin.id } });
    return true;
  });
  if (!done)
    return {
      ok: false,
      error: "Da lief gerade schon ein Dreh. Bitte noch einmal.",
    };

  return { ok: true, reels, bet, multiplier, payout, balance, ladder: payout > 0 && canClimb(payout, bet) };
}

export type LadderResult =
  | {
      ok: true;
      /** Eine Stufe höher (sonst ist der Gewinn weg) */
      won: boolean;
      /** Gewinn auf der Leiter nach dem Drücken, 0 = verloren */
      value: number;
      /** So oft wurde die Leiter für diesen Gewinn gedrückt */
      steps: number;
      balance: number;
      /** Leiter vorbei: verloren oder oberste Stufe erreicht (Gewinn wird automatisch angenommen) */
      done: boolean;
    }
  | { ok: false; error: string };

/**
 * Risikoleiter: den Gewinn des letzten Drehs riskieren. 50:50, ob er sich verdoppelt oder weg ist.
 * Der Gewinn steckt schon im Guthaben; das Drücken bucht nur den Unterschied.
 */
export async function riskLadderAction(): Promise<LadderResult> {
  const user = await requireUser();
  const { access } = await loadAccess(user);
  if (!access.play) return { ok: false, error: "Dafür fehlt dir die Berechtigung." };

  const session = await getOpenSession(user.id);
  if (!session || session.status !== "ACTIVE") return { ok: false, error: "Du hast gerade keine laufende Session." };
  if (!session.ladderSpinId) return { ok: false, error: "Gerade steht kein Gewinn auf der Leiter." };
  const spin = await db.casinoSpin.findUnique({ where: { id: session.ladderSpinId } });
  if (!spin || spin.sessionId !== session.id) return { ok: false, error: "Gerade steht kein Gewinn auf der Leiter." };

  const value = spin.payout + spin.ladder;
  if (!canClimb(value, spin.bet)) return { ok: false, error: "Die oberste Stufe ist schon erreicht." };
  if (session.balance < value) return { ok: false, error: "Gerade steht kein Gewinn auf der Leiter." };
  if (!session.test) {
    // Gewinnt der Spieler, schuldet ihm die Kasse value mehr
    const free = await getFreeBank();
    if (value > free) return { ok: false, error: "Die Clubkasse kann die nächste Stufe gerade nicht abdecken. Nimm den Gewinn." };
  }

  const won = drawLadder();
  const next = won ? value * 2 : 0;
  const balance = session.balance - value + next;
  const done = !won || !canClimb(next, spin.bet);

  const ok = await db.$transaction(async (tx) => {
    // Schutz gegen Doppelklicks und parallele Drehs
    const { count } = await tx.casinoSession.updateMany({
      where: { id: session.id, status: "ACTIVE", balance: session.balance, ladderSpinId: spin.id },
      data: { balance, ladderSpinId: done ? null : spin.id },
    });
    if (count === 0) return false;
    await tx.casinoSpin.update({
      where: { id: spin.id },
      data: { ladder: { increment: next - value }, ladderSteps: { increment: 1 }, balanceAfter: balance },
    });
    return true;
  });
  if (!ok) return { ok: false, error: "Da lief gerade schon etwas. Bitte noch einmal." };

  return { ok: true, won, value: next, steps: spin.ladderSteps + 1, balance, done };
}

/** Gewinn von der Leiter nehmen (er steckt schon im Guthaben, die Leiter verschwindet nur). */
export async function collectLadderAction(): Promise<{ ok: boolean }> {
  const user = await requireUser();
  const { access } = await loadAccess(user);
  if (!access.play) return { ok: false };
  const session = await getOpenSession(user.id);
  if (!session?.ladderSpinId) return { ok: true };
  await db.casinoSession.updateMany({ where: { id: session.id, ladderSpinId: session.ladderSpinId }, data: { ladderSpinId: null } });
  return { ok: true };
}

/** Spieler beendet seine Session. Testsessions und leere Sessions enden sofort, sonst wartet sie auf die Auszahlung. */
export async function requestCashoutAction(): Promise<ActionState> {
  const user = await requireUser();
  const { access } = await loadAccess(user);
  if (!access.play) return noPermission();

  const session = await getOpenSession(user.id);
  if (!session || session.status !== "ACTIVE") return actionError("Du hast keine laufende Session.");

  const closeNow = session.test || session.balance === 0;
  const { count } = await db.casinoSession.updateMany({
    where: { id: session.id, status: "ACTIVE", balance: session.balance },
    data: closeNow
      ? {
          status: "CLOSED",
          payout: session.balance,
          ladderSpinId: null,
          closedAt: new Date(),
          closedById: user.id,
        }
      : { status: "CASHOUT", cashoutAt: new Date(), ladderSpinId: null },
  });
  if (count === 0) return actionError("Da lief gerade noch ein Dreh. Bitte noch einmal.");

  if (!session.test)
    await logActivity({
      userId: user.id,
      action: closeNow ? "casino.close" : "casino.cashout",
      entityType: "CASINO",
      entityId: session.id,
      summary: closeNow
        ? `Spielhalle: Session beendet mit ${formatMoney(session.balance)}`
        : `Spielhalle: Auszahlung von ${formatMoney(session.balance)} angefordert`,
    });
  revalidateCasino(session.id);
  if (session.test) return actionSuccess(`Testsession beendet. Endstand: ${formatMoney(session.balance)}.`);
  if (session.balance === 0) return actionSuccess("Session beendet. Diesmal war kein Glück dabei.");
  return actionSuccess(
    `Auszahlung von ${formatMoney(session.balance)} angefordert. ${(await getCashierNames()).nominative} zahlen dir das aus.`,
  );
}
