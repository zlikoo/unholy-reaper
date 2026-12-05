import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import type { CasinoSessionStatus } from "@/generated/prisma/enums";
import { db } from "@/lib/db";
import { getBalance } from "@/features/treasury/queries";

type Client = typeof db | Prisma.TransactionClient;

const OPEN: { in: CasinoSessionStatus[] } = { in: ["ACTIVE", "CASHOUT"] };

/** Laufende oder auf Auszahlung wartende Session eines Mitglieds */
export function getOpenSession(memberId: string, client: Client = db) {
  return client.casinoSession.findFirst({ where: { memberId, status: OPEN }, orderBy: { createdAt: "desc" } });
}

/**
 * Was die Kasse für Gewinne noch abdecken kann: Kontostand minus die Guthaben aller
 * offenen (echten) Sessions, denn die gehören schon den Spielern.
 */
export async function getFreeBank(client: Client = db) {
  const [balance, open] = await Promise.all([
    getBalance(client),
    client.casinoSession.aggregate({ where: { test: false, status: OPEN }, _sum: { balance: true } }),
  ]);
  return balance - (open._sum.balance ?? 0);
}

/** Bilanz eines Spielers über alle echten Sessions: positiv = gewonnen, negativ = an den Club verloren. */
export async function getPlayerSummary(memberId: string) {
  const sessions = await db.casinoSession.findMany({
    where: { memberId, test: false },
    select: { stake: true, balance: true, payout: true, status: true },
  });
  const staked = sessions.reduce((sum, s) => sum + s.stake, 0);
  const paidOut = sessions.reduce((sum, s) => sum + (s.status === "CLOSED" ? (s.payout ?? 0) : 0), 0);
  const open = sessions.reduce((sum, s) => sum + (s.status === "CLOSED" ? 0 : s.balance), 0);
  return { sessions: sessions.length, staked, paidOut, open, result: paidOut + open - staked };
}

/** Kennzahlen für die Verwaltung (ohne Testsessions). */
export async function getCasinoStats() {
  const [spins, open, cashouts, kasse] = await Promise.all([
    db.casinoSpin.aggregate({ where: { session: { test: false } }, _count: true, _sum: { bet: true, payout: true, ladder: true } }),
    db.casinoSession.aggregate({ where: { test: false, status: OPEN }, _count: { _all: true }, _sum: { balance: true } }),
    db.casinoSession.count({ where: { status: "CASHOUT" } }),
    db.transaction.groupBy({ by: ["type"], where: { category: "CASINO", status: "APPROVED" }, _sum: { amount: true } }),
  ]);
  const wagered = spins._sum.bet ?? 0;
  // Gewinne inklusive Risikoleiter (dort kann auch etwas verloren gehen)
  const won = (spins._sum.payout ?? 0) + (spins._sum.ladder ?? 0);
  return {
    spins: spins._count,
    wagered,
    won,
    /** Gewinn des Clubs aus allen Drehs */
    house: wagered - won,
    /** Tatsächliche Auszahlungsquote, null ohne Drehs */
    rate: wagered > 0 ? won / wagered : null,
    openSessions: open._count._all,
    openBalance: open._sum.balance ?? 0,
    cashouts,
    deposits: kasse.find((k) => k.type === "DEPOSIT")?._sum.amount ?? 0,
    withdrawals: kasse.find((k) => k.type === "WITHDRAWAL")?._sum.amount ?? 0,
  };
}

/** Anzahl Spieler, die auf ihre Auszahlung warten (für den Hinweis im Dashboard). */
export function countPendingCashouts() {
  return db.casinoSession.count({ where: { status: "CASHOUT" } });
}

/**
 * Wem man das Geld gibt, für die Texte der Spielhalle: der Vorname des Treasurers plus der Pres,
 * z. B. "Gib Ignacio oder dem Pres das Geld". Ohne Treasurer: "dem Treasurer oder dem Pres".
 */
export async function getCashierNames() {
  const treasurer = await db.user.findFirst({
    where: { role: "TREASURER", active: true },
    orderBy: { joinedAt: "asc" },
    select: { name: true },
  });
  const first = treasurer?.name.trim().split(/\s+/)[0];
  return {
    /** "Gib … das Geld" */
    dative: first ? `${first} oder dem Pres` : "dem Treasurer oder dem Pres",
    /** "… zahlen dir das aus" */
    nominative: first ? `${first} oder der Pres` : "Der Treasurer oder der Pres",
  };
}
