import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { ActionButton } from "@/components/ui/form";
import { BackLink, DetailItem } from "@/components/ui/misc";
import { PageHeader } from "@/components/ui/page-header";
import { Table, TD, TH, TR } from "@/components/ui/table";
import { isAdmin } from "@/features/auth/permissions";
import { requireUser } from "@/features/auth/session";
import { casinoAccess } from "@/features/casino/access";
import { payoutSessionAction } from "@/features/casino/actions";
import { SlotSymbolIcon } from "@/features/casino/components/slot-symbol";
import { getCasinoSettings } from "@/features/casino/settings";
import { parseReels } from "@/features/casino/slot";
import { db } from "@/lib/db";
import { formatDateTime, formatMoney, formatNumber, formatSignedMoney } from "@/lib/format";
import { CASINO_SESSION_STATUS_LABELS, CASINO_SESSION_STATUS_TONES, memberDisplayName } from "@/lib/labels";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Session" };

const person = { select: { id: true, name: true, roadName: true } } as const;

export default async function CasinoSessionPage({ params }: PageProps<"/spielhalle/[id]">) {
  const user = await requireUser();
  const settings = await getCasinoSettings();
  const access = casinoAccess(user, settings.released);
  const { id } = await params;
  if (!access.visible) notFound();

  const session = await db.casinoSession.findUnique({
    where: { id },
    include: {
      member: person,
      openedBy: person,
      closedBy: person,
      transactions: { orderBy: { date: "asc" }, select: { id: true, type: true, amount: true, date: true, description: true } },
      _count: { select: { spins: true } },
    },
  });
  // Eigene Sessions sieht jeder Spieler, alle anderen nur die Verwaltung
  if (!session || (!access.manage && session.memberId !== user.id)) notFound();

  const [spins, totals] = await Promise.all([
    db.casinoSpin.findMany({ where: { sessionId: session.id }, orderBy: { createdAt: "desc" }, take: 200 }),
    db.casinoSpin.aggregate({ where: { sessionId: session.id }, _sum: { bet: true, payout: true, ladder: true } }),
  ]);
  const current = session.status === "CLOSED" ? (session.payout ?? 0) : session.balance;
  const net = current - session.stake;
  const label = memberDisplayName(session.member);

  return (
    <>
      <PageHeader
        title={`Session von ${session.member.roadName ?? session.member.name}`}
        description={`Freigeschaltet ${formatDateTime(session.createdAt)}${session.openedBy ? ` von ${session.openedBy.roadName ?? session.openedBy.name}` : ""}`}
        back={<BackLink href={access.manage ? "/spielhalle/verwaltung" : "/spielhalle"}>{access.manage ? "Zur Verwaltung" : "Zur Spielhalle"}</BackLink>}
        actions={
          <div className="flex items-center gap-2">
            {session.test && <Badge tone="violet">Testsession</Badge>}
            <Badge tone={CASINO_SESSION_STATUS_TONES[session.status]}>{CASINO_SESSION_STATUS_LABELS[session.status]}</Badge>
          </div>
        }
      />

      <div className="grid gap-6 xl:grid-cols-5">
        <div className="space-y-6 xl:col-span-2">
          <Card>
            <CardHeader title="Überblick" />
            <CardBody>
              <dl className="grid grid-cols-2 gap-4">
                <DetailItem label="Mitglied">
                  <Link href={`/mitglieder/${session.member.id}`} className="hover:text-red-300">
                    {label}
                  </Link>
                </DetailItem>
                <DetailItem label="Drehs">{formatNumber(session._count.spins)}</DetailItem>
                <DetailItem label="Eingezahlt">{formatMoney(session.stake)}</DetailItem>
                <DetailItem label={session.status === "CLOSED" ? "Ausgezahlt" : "Guthaben"}>{formatMoney(current)}</DetailItem>
                <DetailItem label="Eingesetzt">{formatMoney(totals._sum.bet ?? 0)}</DetailItem>
                <DetailItem label="Gewinne">{formatMoney((totals._sum.payout ?? 0) + (totals._sum.ladder ?? 0))}</DetailItem>
                <DetailItem label="Ergebnis für den Spieler" className="col-span-2">
                  <span className={cn("font-display text-2xl tabular-nums", net >= 0 ? "text-emerald-300" : "text-red-300")}>
                    {net === 0 ? "± 0 $" : formatSignedMoney(net)}
                  </span>
                </DetailItem>
                {session.closedAt && (
                  <DetailItem label="Abgeschlossen" className="col-span-2">
                    {formatDateTime(session.closedAt)}
                    {session.closedBy && ` von ${session.closedBy.roadName ?? session.closedBy.name}`}
                  </DetailItem>
                )}
              </dl>
              {access.manage && session.status !== "CLOSED" && (session.memberId !== user.id || isAdmin(user)) && (
                <div className="mt-5 border-t border-line pt-4">
                  <ActionButton
                    action={payoutSessionAction.bind(null, session.id)}
                    confirmMessage={`${formatMoney(session.balance)} an ${label} ausgezahlt?${session.test ? "" : " Das bucht die Auszahlung aus der Kasse."}`}
                    variant="primary"
                    size="md"
                  >
                    {formatMoney(session.balance)} ausgezahlt, Session schließen
                  </ActionButton>
                </div>
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Kasse" description={session.test ? "Testsession: keine Buchungen." : "Buchungen dieser Session"} />
            {session.transactions.length === 0 ? (
              <CardBody>
                <p className="text-sm text-ash">Keine Buchungen.</p>
              </CardBody>
            ) : (
              <ul className="divide-y divide-line/60">
                {session.transactions.map((t) => (
                  <li key={t.id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm sm:px-5">
                    <span className="min-w-0">
                      <span className="block text-bone">{t.description}</span>
                      <span className="text-xs text-ash">{formatDateTime(t.date)}</span>
                    </span>
                    <span className={cn("shrink-0 tabular-nums", t.type === "DEPOSIT" ? "text-emerald-300" : "text-red-300")}>
                      {formatSignedMoney(t.type === "DEPOSIT" ? t.amount : -t.amount)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <Card className="xl:col-span-3">
          <CardHeader title="Drehs" description={session._count.spins > spins.length ? `Die letzten ${spins.length} von ${formatNumber(session._count.spins)}` : "Neueste zuerst"} />
          {spins.length === 0 ? (
            <CardBody>
              <p className="text-sm text-ash">Noch nicht gedreht.</p>
            </CardBody>
          ) : (
            <Table fit>
              <thead>
                <tr>
                  <TH>Zeit</TH>
                  <TH>Walzen</TH>
                  <TH className="text-right">Einsatz</TH>
                  <TH className="text-right">Gewinn</TH>
                  <TH className="text-right">Guthaben</TH>
                </tr>
              </thead>
              <tbody>
                {spins.map((s) => {
                  const reels = parseReels(s.reels);
                  return (
                    <TR key={s.id}>
                      <TD className="whitespace-nowrap text-ash">{formatDateTime(s.createdAt)}</TD>
                      <TD>
                        <span className="flex gap-1">{reels?.map((r, k) => <SlotSymbolIcon key={k} symbol={r} size={20} />)}</span>
                      </TD>
                      <TD className="text-right tabular-nums">{formatMoney(s.bet)}</TD>
                      <TD className={cn("text-right tabular-nums", s.payout + s.ladder > 0 ? "text-brass" : "text-ash")}>
                        {s.payout + s.ladder > 0 ? formatMoney(s.payout + s.ladder) : "–"}
                        {s.ladderSteps > 0 && (
                          <span className="block text-xs text-ash" data-testid="spin-ladder">
                            {s.ladder < 0 ? `${formatMoney(s.payout)} auf der Leiter verloren` : `Leiter ${s.ladderSteps}× von ${formatMoney(s.payout)}`}
                          </span>
                        )}
                      </TD>
                      <TD className="text-right tabular-nums">{formatMoney(s.balanceAfter)}</TD>
                    </TR>
                  );
                })}
              </tbody>
            </Table>
          )}
        </Card>
      </div>
    </>
  );
}
