import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Settings2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { LinkButton } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Alert, EmptyState } from "@/components/ui/misc";
import { PageHeader } from "@/components/ui/page-header";
import { requireUser } from "@/features/auth/session";
import { casinoAccess } from "@/features/casino/access";
import { Paytable } from "@/features/casino/components/paytable";
import { SlotMachine, type SpinHistoryItem } from "@/features/casino/components/slot-machine";
import { countPendingCashouts, getCashierNames, getFreeBank, getOpenSession, getPlayerSummary } from "@/features/casino/queries";
import { getCasinoSettings } from "@/features/casino/settings";
import { MAX_MULTIPLIER, parseReels, type Reels } from "@/features/casino/slot";
import { db } from "@/lib/db";
import { formatDate, formatMoney, formatSignedMoney } from "@/lib/format";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Spielhalle" };

const DEFAULT_REELS: Reels = ["SKULL", "PATCH", "SKULL"];

export default async function CasinoPage() {
  const user = await requireUser();
  const settings = await getCasinoSettings();
  const access = casinoAccess(user, settings.released);
  // Vor der Freigabe soll niemand sonst merken, dass es die Seite gibt.
  if (!access.visible) notFound();

  const [session, summary, pendingCashouts, pastSessions, cashier] = await Promise.all([
    access.play ? getOpenSession(user.id) : null,
    getPlayerSummary(user.id),
    access.manage ? countPendingCashouts() : 0,
    db.casinoSession.findMany({
      where: { memberId: user.id, status: "CLOSED" },
      orderBy: { closedAt: "desc" },
      take: 5,
      select: { id: true, stake: true, payout: true, test: true, closedAt: true },
    }),
    getCashierNames(),
  ]);
  const [spins, freeBank] = await Promise.all([
    session ? db.casinoSpin.findMany({ where: { sessionId: session.id }, orderBy: { createdAt: "desc" }, take: 8 }) : [],
    session && !session.test ? getFreeBank() : null,
  ]);
  const history: SpinHistoryItem[] = spins.flatMap((s) => {
    const reels = parseReels(s.reels);
    return reels ? [{ id: s.id, reels, bet: s.bet, payout: s.payout + s.ladder, ladderSteps: s.ladderSteps }] : [];
  });
  // Gewinn, der noch auf der Risikoleiter steht (z. B. nach dem Neuladen der Seite)
  const ladderSpin = session?.ladderSpinId ? spins.find((s) => s.id === session.ladderSpinId) : undefined;
  const initialLadder = ladderSpin ? { base: ladderSpin.payout, value: ladderSpin.payout + ladderSpin.ladder, bet: ladderSpin.bet, steps: ladderSpin.ladderSteps } : null;
  const maxBet = freeBank === null ? null : Math.max(0, Math.floor(freeBank / (MAX_MULTIPLIER - 1)));

  return (
    <>
      <PageHeader
        title="Spielhalle"
        description={`Slot-Maschine gegen die Clubkasse. Einfach ${cashier.dative} das Geld geben, dann wird dein Guthaben freigeschaltet.`}
        actions={
          access.manage && (
            <LinkButton href="/spielhalle/verwaltung" variant="secondary">
              <Settings2 className="size-4" /> Verwaltung
              {pendingCashouts > 0 && <Badge tone="amber">{pendingCashouts}</Badge>}
            </LinkButton>
          )
        }
      />

      {!settings.released && (
        <div className="mb-5">
          <Alert tone="info">
            Testphase: Die Spielhalle siehst nur du als Treasurer (und Admins). Freigeben kannst du sie in der{" "}
            <Link href="/spielhalle/verwaltung" className="font-semibold underline underline-offset-4">
              Verwaltung
            </Link>
            .
          </Alert>
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-5">
        <Card className="xl:col-span-3">
          <CardHeader title="Slot-Maschine" description="Drei Walzen, eine Gewinnlinie. Das Ergebnis würfelt der Server." />
          <CardBody>
            {session?.status === "ACTIVE" ? (
              <SlotMachine
                initialBalance={session.balance}
                stake={session.stake}
                bets={settings.bets}
                maxBet={maxBet}
                test={session.test}
                initialReels={history[0]?.reels ?? DEFAULT_REELS}
                initialHistory={history}
                initialLadder={initialLadder}
              />
            ) : session?.status === "CASHOUT" ? (
              <EmptyState title={`Auszahlung von ${formatMoney(session.balance)} angefordert`}>
                {cashier.nominative} geben dir das Geld und tragen die Auszahlung hier ein. Danach kannst du wieder einsteigen.
              </EmptyState>
            ) : access.play ? (
              <EmptyState title="Kein Guthaben freigeschaltet">
                Gib {cashier.dative} das Geld, dann wird es hier freigeschaltet und du kannst loslegen.
              </EmptyState>
            ) : (
              <EmptyState title="Spielen ist für deinen Rang nicht vorgesehen" />
            )}
          </CardBody>
        </Card>

        <div className="space-y-6 xl:col-span-2">
          <Card>
            <CardHeader title="Deine Bilanz" description="Alle echten Sessions zusammen, ohne Testsessions." />
            <CardBody>
              {summary.sessions === 0 ? (
                <p className="text-sm text-ash">Noch nicht gespielt.</p>
              ) : (
                <dl className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <dt className="text-ash">Eingezahlt</dt>
                    <dd className="tabular-nums text-bone">{formatMoney(summary.staked)}</dd>
                  </div>
                  <div>
                    <dt className="text-ash">Ausgezahlt</dt>
                    <dd className="tabular-nums text-bone">{formatMoney(summary.paidOut)}</dd>
                  </div>
                  {summary.open > 0 && (
                    <div>
                      <dt className="text-ash">Noch offen</dt>
                      <dd className="tabular-nums text-bone">{formatMoney(summary.open)}</dd>
                    </div>
                  )}
                  <div className="col-span-2">
                    <dt className="text-ash">{summary.result >= 0 ? "Gewonnen" : "An den Club verloren"}</dt>
                    <dd
                      className={cn("font-display text-2xl tabular-nums", summary.result >= 0 ? "text-emerald-300" : "text-red-300")}
                      data-testid="casino-summary"
                    >
                      {formatMoney(Math.abs(summary.result))}
                    </dd>
                  </div>
                </dl>
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Gewinntabelle" />
            <Paytable />
          </Card>

          {pastSessions.length > 0 && (
            <Card>
              <CardHeader title="Deine letzten Sessions" />
              <ul className="divide-y divide-line/60">
                {pastSessions.map((s) => {
                  const net = (s.payout ?? 0) - s.stake;
                  return (
                    <li key={s.id}>
                      <Link href={`/spielhalle/${s.id}`} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm hover:bg-panel-2 sm:px-5">
                        <span className="text-ash">
                          {s.closedAt ? formatDate(s.closedAt) : "–"}
                          {s.test && " · Test"}
                        </span>
                        <span className="text-ash">
                          {formatMoney(s.stake)} → {formatMoney(s.payout ?? 0)}
                        </span>
                        <span className={cn("tabular-nums", net >= 0 ? "text-emerald-300" : "text-red-300")}>
                          {net === 0 ? "± 0 $" : formatSignedMoney(net)}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </Card>
          )}
        </div>
      </div>
    </>
  );
}
