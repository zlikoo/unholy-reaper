import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Coins, Landmark, Percent, Wallet } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { ActionButton, ActionForm, Checkbox, Field, Input, Select, SubmitButton } from "@/components/ui/form";
import { Alert, BackLink, EmptyState } from "@/components/ui/misc";
import { PageHeader } from "@/components/ui/page-header";
import { Stat } from "@/components/ui/stat";
import { isAdmin } from "@/features/auth/permissions";
import { requireUser } from "@/features/auth/session";
import { casinoAccess } from "@/features/casino/access";
import { openSessionAction, payoutSessionAction, setCasinoReleasedAction, updateCasinoSettingsAction } from "@/features/casino/actions";
import { getCasinoStats, getFreeBank } from "@/features/casino/queries";
import { getCasinoSettings } from "@/features/casino/settings";
import { MAX_MULTIPLIER, PAYOUT_RATE } from "@/features/casino/slot";
import { getMemberOptions } from "@/features/members/queries";
import { getBalance } from "@/features/treasury/queries";
import { db } from "@/lib/db";
import { formatDateTime, formatMoney, formatNumber, formatSignedMoney } from "@/lib/format";
import { CASINO_SESSION_STATUS_LABELS, CASINO_SESSION_STATUS_TONES, memberDisplayName } from "@/lib/labels";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Spielhalle verwalten" };

const percent = (value: number) => new Intl.NumberFormat("de-DE", { style: "percent", maximumFractionDigits: 1 }).format(value);
const person = { select: { name: true, roadName: true } } as const;

export default async function CasinoAdminPage() {
  const user = await requireUser();
  const settings = await getCasinoSettings();
  const access = casinoAccess(user, settings.released);
  if (!access.manage) notFound();

  const [stats, balance, freeBank, openSessions, closedSessions, members] = await Promise.all([
    getCasinoStats(),
    getBalance(),
    getFreeBank(),
    db.casinoSession.findMany({
      where: { status: { in: ["CASHOUT", "ACTIVE"] } },
      include: { member: person, _count: { select: { spins: true } } },
      orderBy: [{ status: "asc" }, { cashoutAt: "asc" }, { createdAt: "asc" }],
    }),
    db.casinoSession.findMany({
      where: { status: "CLOSED" },
      include: { member: person, closedBy: person },
      orderBy: { closedAt: "desc" },
      take: 15,
    }),
    // Vor der Freigabe spielen nur Treasurer (und man selbst als Admin)
    // Man selbst steht immer in der Liste (Admins schalten sich auch echte Sessions frei)
    settings.released
      ? getMemberOptions({ roles: ["PRESIDENT", "VICE_PRESIDENT", "SERGEANT_AT_ARMS", "TREASURER", "ROAD_CAPTAIN", "ENFORCER", "MEMBER", "PROSPECT"], include: [user.id] })
      : getMemberOptions({ roles: ["TREASURER"], include: [user.id] }),
  ]);
  const cashouts = openSessions.filter((s) => s.status === "CASHOUT");
  const running = openSessions.filter((s) => s.status === "ACTIVE");
  // Die eigene echte Session zahlt jemand anderes aus (Vier-Augen-Prinzip), außer bei Admins.
  const ownReal = (s: { memberId: string; test: boolean }) => !s.test && s.memberId === user.id && !isAdmin(user);
  const coveredBet = Math.max(0, Math.floor(freeBank / (MAX_MULTIPLIER - 1)));

  return (
    <>
      <PageHeader
        title="Spielhalle verwalten"
        description="Guthaben freischalten, sobald du das Geld bekommen hast, und Gewinne auszahlen. Echte Sessions werden automatisch in der Kasse gebucht (Kategorie Spielhalle)."
        back={<BackLink href="/spielhalle">Zur Spielhalle</BackLink>}
      />

      {!settings.released && (
        <Card className="mb-6 border-brass/40">
          <CardBody className="flex flex-wrap items-center justify-between gap-4">
            <div className="max-w-2xl text-sm">
              <p className="font-medium text-bone">Testphase</p>
              <p className="text-ash">
                Die Spielhalle siehst nur du als Treasurer (und Admins). Bis zur Freigabe gibt es nur Testsessions ohne Buchung in der Kasse. Nach
                der Freigabe sehen sie alle ab Prospect; freischalten und auszahlen dürfen dann Treasurer, President und Vice.
              </p>
            </div>
            <ActionButton
              action={setCasinoReleasedAction.bind(null, true)}
              confirmMessage="Spielhalle jetzt für alle ab Prospect freigeben?"
              variant="primary"
              size="md"
            >
              Für alle freigeben
            </ActionButton>
          </CardBody>
        </Card>
      )}

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat
          label="Gewinn des Clubs"
          value={stats.house === 0 ? formatMoney(0) : formatSignedMoney(stats.house)}
          accent
          icon={<Landmark className="size-5" />}
          sub="Einsätze minus Gewinne, ohne Tests"
        />
        <Stat label="Eingesetzt" value={formatMoney(stats.wagered)} icon={<Coins className="size-5" />} sub={`${formatNumber(stats.spins)} Drehs`} />
        <Stat
          label="Tatsächliche Quote"
          value={stats.rate === null ? "–" : percent(stats.rate)}
          icon={<Percent className="size-5" />}
          sub={`Ziel ${percent(PAYOUT_RATE)}, schwankt bei wenigen Drehs`}
        />
        <Stat
          label="Offene Guthaben"
          value={formatMoney(stats.openBalance)}
          icon={<Wallet className="size-5" />}
          sub={`${stats.openSessions} ${stats.openSessions === 1 ? "Session" : "Sessions"}, gehören den Spielern`}
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-5">
        <div className="space-y-6 xl:col-span-3">
          <Card>
            <CardHeader title="Offene Auszahlungen" description="Spieler haben aufgehört. Geld geben, dann hier eintragen." />
            {cashouts.length === 0 ? (
              <CardBody>
                <p className="text-sm text-ash">Niemand wartet.</p>
              </CardBody>
            ) : (
              <ul className="divide-y divide-line/60" data-testid="casino-cashouts">
                {cashouts.map((s) => (
                  <SessionRow key={s.id} session={s} spins={s._count.spins}>
                    {ownReal(s) ? (
                      <OwnPayoutHint />
                    ) : (
                      <ActionButton
                        action={payoutSessionAction.bind(null, s.id)}
                        confirmMessage={`${formatMoney(s.balance)} an ${memberDisplayName(s.member)} ausgezahlt?${s.test ? "" : " Das bucht die Auszahlung aus der Kasse."}`}
                        variant="primary"
                      >
                        {formatMoney(s.balance)} ausgezahlt
                      </ActionButton>
                    )}
                  </SessionRow>
                ))}
              </ul>
            )}
          </Card>

          <Card>
            <CardHeader title="Laufende Sessions" description="Wer gerade Guthaben hat. Beenden zahlt das aktuelle Guthaben aus." />
            {running.length === 0 ? (
              <CardBody>
                <p className="text-sm text-ash">Gerade spielt niemand.</p>
              </CardBody>
            ) : (
              <ul className="divide-y divide-line/60" data-testid="casino-running">
                {running.map((s) => (
                  <SessionRow key={s.id} session={s} spins={s._count.spins}>
                    {ownReal(s) ? (
                      <OwnPayoutHint />
                    ) : (
                      <ActionButton
                        action={payoutSessionAction.bind(null, s.id)}
                        confirmMessage={`Session von ${memberDisplayName(s.member)} beenden und ${formatMoney(s.balance)} auszahlen?${s.test ? "" : " Das bucht die Auszahlung aus der Kasse."}`}
                      >
                        Beenden und auszahlen
                      </ActionButton>
                    )}
                  </SessionRow>
                ))}
              </ul>
            )}
          </Card>

          <Card>
            <CardHeader title="Abgeschlossen" description="Die letzten 15 Sessions." />
            {closedSessions.length === 0 ? (
              <CardBody>
                <EmptyState title="Noch keine abgeschlossenen Sessions" />
              </CardBody>
            ) : (
              <ul className="divide-y divide-line/60">
                {closedSessions.map((s) => {
                  const forClub = s.stake - (s.payout ?? 0);
                  return (
                    <li key={s.id}>
                      <Link href={`/spielhalle/${s.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2.5 text-sm hover:bg-panel-2 sm:px-5">
                        <span className="min-w-0 flex-1 text-bone">
                          {memberDisplayName(s.member)}
                          {s.test && (
                            <Badge tone="violet" className="ml-2">
                              Test
                            </Badge>
                          )}
                        </span>
                        <span className="text-ash">
                          {formatMoney(s.stake)} → {formatMoney(s.payout ?? 0)}
                        </span>
                        <span className={cn("w-28 text-right tabular-nums", forClub >= 0 ? "text-emerald-300" : "text-red-300")} title="Für den Club">
                          {forClub === 0 ? "± 0 $" : formatSignedMoney(forClub)}
                        </span>
                        <span className="w-full text-xs text-ash sm:w-auto">{s.closedAt ? formatDateTime(s.closedAt) : ""}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        </div>

        <div className="space-y-6 xl:col-span-2">
          <Card>
            <CardHeader title="Guthaben freischalten" description="Erst wenn du das Geld bekommen hast. Läuft schon eine Session, wird sie aufgeladen." />
            <CardBody>
              <ActionForm action={openSessionAction} className="space-y-4" resetOnSuccess>
                <Field name="memberId" label="Mitglied">
                  <Select name="memberId" defaultValue="" required>
                    <option value="" disabled>
                      Mitglied wählen …
                    </option>
                    {members.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.label}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field name="amount" label="Betrag in $" hint={`Höchstens ${formatMoney(settings.maxStake)} pro Session.`}>
                  <Input name="amount" inputMode="numeric" placeholder="z. B. 5.000" required />
                </Field>
                {settings.released ? (
                  <Checkbox name="test" label="Testsession" description="Zum Ausprobieren: keine Buchung in der Kasse, zählt nicht in der Statistik." />
                ) : (
                  <p className="text-xs text-ash">Bis zur Freigabe sind alle Sessions Testsessions.</p>
                )}
                <SubmitButton pendingText="Schaltet frei …">Freischalten</SubmitButton>
              </ActionForm>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Kasse" />
            <CardBody className="space-y-3 text-sm">
              <dl className="grid grid-cols-2 gap-3">
                <div>
                  <dt className="text-ash">Kontostand</dt>
                  <dd className="tabular-nums text-bone">{formatMoney(balance)}</dd>
                </div>
                <div>
                  <dt className="text-ash">Für Gewinne frei</dt>
                  <dd className="tabular-nums text-bone" data-testid="casino-free-bank">
                    {formatMoney(freeBank)}
                  </dd>
                </div>
                <div>
                  <dt className="text-ash">Eingezahlt (Spielhalle)</dt>
                  <dd className="tabular-nums text-bone">{formatMoney(stats.deposits)}</dd>
                </div>
                <div>
                  <dt className="text-ash">Ausgezahlt (Spielhalle)</dt>
                  <dd className="tabular-nums text-bone">{formatMoney(stats.withdrawals)}</dd>
                </div>
              </dl>
              <p className="text-xs leading-relaxed text-ash">
                Ein Dreh ist nur erlaubt, wenn die Kasse den Höchstgewinn ({MAX_MULTIPLIER}× Einsatz) zahlen könnte. Gerade abgedeckt: Einsätze
                bis {formatMoney(coveredBet)}.
              </p>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Einstellungen" description={`Die Quote (${percent(PAYOUT_RATE)}) steht fest in der Gewinntabelle.`} />
            <CardBody>
              <ActionForm action={updateCasinoSettingsAction} className="space-y-4">
                <Field name="bets" label="Einsätze pro Dreh in $" hint="Bis zu 6 Stufen, getrennt mit Komma.">
                  <Input name="bets" defaultValue={settings.bets.map((b) => formatNumber(b)).join(", ")} required />
                </Field>
                <Field name="maxStake" label="Höchstes Guthaben pro Session in $">
                  <Input name="maxStake" inputMode="numeric" defaultValue={formatNumber(settings.maxStake)} required />
                </Field>
                <SubmitButton variant="secondary">Speichern</SubmitButton>
              </ActionForm>
            </CardBody>
          </Card>

          {settings.released && (
            <Card>
              <CardHeader title="Sichtbarkeit" />
              <CardBody className="flex flex-wrap items-center justify-between gap-3 text-sm">
                <p className="text-ash">Freigegeben für alle ab Prospect.</p>
                <ActionButton
                  action={setCasinoReleasedAction.bind(null, false)}
                  confirmMessage="Spielhalle wieder verstecken? Dann sieht sie nur noch der Treasurer. Laufende Sessions bleiben erhalten."
                >
                  Wieder verstecken
                </ActionButton>
              </CardBody>
            </Card>
          )}

          {!settings.released && (
            <Alert tone="info">Sobald du freigibst, erscheint „Spielhalle“ für alle ab Prospect in der Navigation.</Alert>
          )}
        </div>
      </div>
    </>
  );
}

function OwnPayoutHint() {
  return <span className="text-xs text-ash">Deine Auszahlung bucht jemand anderes.</span>;
}

function SessionRow({
  session,
  spins,
  children,
}: {
  session: {
    id: string;
    test: boolean;
    stake: number;
    balance: number;
    status: "ACTIVE" | "CASHOUT" | "CLOSED";
    createdAt: Date;
    cashoutAt: Date | null;
    member: { name: string; roadName: string | null };
  };
  spins: number;
  children: React.ReactNode;
}) {
  const net = session.balance - session.stake;
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 sm:px-5">
      <div className="min-w-0 flex-1">
        <Link href={`/spielhalle/${session.id}`} className="text-sm text-bone hover:text-red-300">
          {memberDisplayName(session.member)}
        </Link>
        <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-ash">
          <Badge tone={CASINO_SESSION_STATUS_TONES[session.status]}>{CASINO_SESSION_STATUS_LABELS[session.status]}</Badge>
          {session.test && <Badge tone="violet">Test</Badge>}
          <span>
            eingezahlt {formatMoney(session.stake)} · {formatNumber(spins)} Drehs ·{" "}
            <span className={net >= 0 ? "text-emerald-300" : "text-red-300"}>{net === 0 ? "± 0 $" : formatSignedMoney(net)}</span>
          </span>
          <span>seit {formatDateTime(session.cashoutAt ?? session.createdAt)}</span>
        </div>
      </div>
      {children}
    </li>
  );
}
