import Link from "next/link";
import { CalendarCheck, CalendarClock, Church, Crosshair, Gavel, Motorbike, Users, Wallet } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { LinkButton } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Alert, Plate } from "@/components/ui/misc";
import { PageHeader } from "@/components/ui/page-header";
import { Stat } from "@/components/ui/stat";
import { can, visibleAudiences } from "@/features/auth/permissions";
import { requireUser, type SessionUser } from "@/features/auth/session";
import { PostCard } from "@/features/board/components/post-card";
import { RsvpButtons, RsvpCounts } from "@/features/board/components/rsvp-panel";
import { DuesBadge } from "@/features/dues/components/dues-badge";
import { getCoveredUntil, getDuesOverview, isDuesMember } from "@/features/dues/queries";
import { getDuesAmount } from "@/features/dues/settings";
import { RadioCard } from "@/features/radio/components/radio-card";
import { getRadio } from "@/features/radio/settings";
import { lockerWhere, weaponWhere } from "@/features/lockers/access";
import { markLockerPaidAction } from "@/features/lockers/actions";
import { RentBadge } from "@/features/lockers/components/rent-badge";
import { ActionButton } from "@/components/ui/form";
import { compareRent, rentStatus } from "@/features/lockers/rent";
import { getBalance } from "@/features/treasury/queries";
import { casinoAccess } from "@/features/casino/access";
import { countPendingCashouts } from "@/features/casino/queries";
import { getCasinoSettings } from "@/features/casino/settings";
import { db } from "@/lib/db";
import { formatDateTime, formatMoney, formatNumber } from "@/lib/format";
import { MEMBER_ROLES, POST_CATEGORY_LABELS, ROLE_LABELS, VEHICLE_STATUS_LABELS, VEHICLE_STATUS_TONES } from "@/lib/labels";

const author = { select: { name: true, roadName: true } } as const;

export default async function DashboardPage() {
  const user = await requireUser();
  const greeting = `Willkommen zurück, ${user.roadName ?? user.name}.`;

  if (!can(user, "club.view")) return <HangaroundDashboard user={user} greeting={greeting} />;

  const now = new Date();
  const audiences = visibleAudiences(user);
  const [balance, vehicleGroups, weaponGroups, memberGroups, pendingCount, posts, events, myWeapons, myVehicles, lockers] =
    await Promise.all([
      getBalance(),
      db.vehicle.groupBy({ by: ["status"], _count: true }),
      db.weapon.groupBy({ by: ["status", "kind"], where: weaponWhere(user), _sum: { quantity: true } }),
      db.user.groupBy({ by: ["role"], where: { active: true }, _count: true }),
      db.transaction.count({ where: { status: "PENDING" } }),
      db.post.findMany({
        where: { audience: { in: audiences } },
        include: { author, rsvps: { select: { memberId: true, status: true, member: { select: { name: true, roadName: true } } } } },
        orderBy: [{ pinned: "desc" }, { createdAt: "desc" }],
        take: 4,
      }),
      db.post.findMany({
        where: { audience: { in: audiences }, eventAt: { gte: now } },
        include: { rsvps: { select: { memberId: true, status: true } } },
        orderBy: { eventAt: "asc" },
        take: 4,
      }),
      db.weapon.findMany({ where: { holderId: user.id, status: "ISSUED" }, orderBy: { issuedAt: "desc" } }),
      db.vehicle.findMany({ where: { ownerId: user.id }, orderBy: { model: "asc" } }),
      // Nur eigene Fächer: jeder bezahlt sein Fach selbst.
      db.locker.findMany({
        where: { AND: [lockerWhere(user), { ownerId: user.id }] },
        select: { id: true, name: true, number: true, paidAt: true },
      }),
    ]);

  const owesDues = isDuesMember({ role: user.role, active: true });
  const canRsvp = can(user, "board.rsvp");
  const seesTreasury = can(user, "treasury.view");
  const seesWeapons = can(user, "weapons.view");
  const casino = casinoAccess(user, (await getCasinoSettings()).released);
  const [myCoveredUntil, weeklyAmount, duesRows, nextChurch, myOpenWarnings, radio, casinoCashouts] = await Promise.all([
    owesDues ? getCoveredUntil(user.id) : null,
    getDuesAmount(),
    can(user, "dues.view") ? getDuesOverview(now) : Promise.resolve([]),
    can(user, "church.view")
      ? db.meeting.findFirst({ where: { date: { gte: now } }, orderBy: { date: "asc" }, select: { id: true, title: true, date: true, location: true } })
      : null,
    db.warning.count({ where: { memberId: user.id, status: "OPEN" } }),
    getRadio({ autoRotate: true }),
    casino.manage ? countPendingCashouts() : 0,
  ]);
  const myPhone = (await db.user.findUnique({ where: { id: user.id }, select: { phone: true } }))?.phone ?? null;
  const duesBehind = duesRows.filter((r) => r.status.state === "overdue" || r.status.state === "never").length;

  const dueLockers = lockers
    .filter((l) => ["overdue", "soon"].includes(rentStatus(l.paidAt).state))
    .sort((a, b) => compareRent(a.paidAt, b.paidAt));
  const vehicleCount = vehicleGroups.reduce((sum, g) => sum + g._count, 0);
  const vehiclesBy = (status: string) => vehicleGroups.find((g) => g.status === status)?._count ?? 0;
  const weaponsBy = (status: string, kind?: string) =>
    weaponGroups.filter((g) => g.status === status && (!kind || g.kind === kind)).reduce((sum, g) => sum + (g._sum.quantity ?? 0), 0);
  const activeMembers = memberGroups.filter((g) => MEMBER_ROLES.includes(g.role)).reduce((sum, g) => sum + g._count, 0);
  const prospects = memberGroups.find((g) => g.role === "PROSPECT")?._count ?? 0;
  const hangarounds = memberGroups.find((g) => g.role === "HANGAROUND")?._count ?? 0;

  return (
    <>
      <PageHeader title="Dashboard" description={greeting} />

      {!myPhone && MEMBER_ROLES.includes(user.role) && (
        <div className="mb-5" data-testid="phone-missing">
          <Alert tone="info">
            Trag deine Telefonnummer ein, damit du in den Notfallkontakten stehst.{" "}
            <Link href="/profil#telefon" className="font-semibold underline underline-offset-4">
              Zum Profil
            </Link>
          </Alert>
        </div>
      )}

      {pendingCount > 0 && can(user, "treasury.approve") && (
        <div className="mb-5">
          <Alert tone="info">
            {pendingCount === 1 ? "Eine Auszahlung wartet" : `${pendingCount} Auszahlungen warten`} auf Freigabe.{" "}
            <Link href="/kasse" className="font-semibold underline underline-offset-4">
              Zur Kasse
            </Link>
          </Alert>
        </div>
      )}

      {casinoCashouts > 0 && (
        <div className="mb-5">
          <Alert tone="info">
            {casinoCashouts === 1 ? "Ein Spieler wartet" : `${casinoCashouts} Spieler warten`} in der Spielhalle auf die Auszahlung.{" "}
            <Link href="/spielhalle/verwaltung" className="font-semibold underline underline-offset-4">
              Zur Verwaltung
            </Link>
          </Alert>
        </div>
      )}

      {myOpenWarnings > 0 && (
        <div className="mb-5">
          <Alert tone="error">
            Du hast {myOpenWarnings === 1 ? "eine offene Verwarnung" : `${myOpenWarnings} offene Verwarnungen`}.{" "}
            <Link href="/profil" className="font-semibold underline underline-offset-4">
              Details im Profil
            </Link>
          </Alert>
        </div>
      )}

      {duesBehind > 0 && (
        <div className="mb-5">
          <Alert tone="info">
            {duesBehind === 1 ? "Ein Mitglied ist" : `${duesBehind} Mitglieder sind`} mit dem Clubbeitrag im Rückstand.{" "}
            <Link href="/beitraege" className="font-semibold underline underline-offset-4">
              Zu den Beiträgen
            </Link>
          </Alert>
        </div>
      )}

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {seesTreasury && (
          <Link href="/kasse" className="block rounded-lg focus-visible:outline-2 focus-visible:outline-blood-bright">
            <Stat
              label="Kontostand"
              value={formatMoney(balance)}
              accent
              icon={<Wallet className="size-5" />}
              sub={pendingCount > 0 ? `${pendingCount} offene Freigabe${pendingCount === 1 ? "" : "n"}` : "Clubkasse"}
              className="h-full"
            />
          </Link>
        )}
        <Link href="/fahrzeuge" className="block rounded-lg focus-visible:outline-2 focus-visible:outline-blood-bright">
          <Stat
            label="Fahrzeuge"
            value={vehicleCount}
            icon={<Motorbike className="size-5" />}
            sub={`${vehiclesBy("IN_GARAGE")} in Garage · ${vehiclesBy("ON_ROAD")} unterwegs · ${vehiclesBy("DAMAGED") + vehiclesBy("IMPOUNDED")} defekt/beschlagnahmt`}
            className="h-full"
          />
        </Link>
        {seesWeapons && (
          <Link href="/waffenlager" className="block rounded-lg focus-visible:outline-2 focus-visible:outline-blood-bright">
            <Stat
              label="Waffen im Lager"
              value={formatNumber(weaponsBy("IN_STOCK", "WEAPON"))}
              icon={<Crosshair className="size-5" />}
              sub={`${formatNumber(weaponsBy("IN_STOCK", "AMMO"))} Schuss Munition, ${formatNumber(weaponsBy("ISSUED"))} ausgegeben`}
              className="h-full"
            />
          </Link>
        )}
        <Link href="/mitglieder" className="block rounded-lg focus-visible:outline-2 focus-visible:outline-blood-bright">
          <Stat
            label="Mitglieder"
            value={activeMembers}
            icon={<Users className="size-5" />}
            sub={`aktiv, davon ${prospects} Prospect${prospects === 1 ? "" : "s"}${hangarounds > 0 ? ` · dazu ${hangarounds} Hangaround${hangarounds === 1 ? "" : "s"}` : ""}`}
            className="h-full"
          />
        </Link>
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <section aria-labelledby="board-heading">
            <div className="mb-3 flex items-baseline justify-between gap-3">
              <h2 id="board-heading" className="font-display text-xl font-medium text-bone">
                Schwarzes Brett
              </h2>
              <Link href="/schwarzes-brett" className="text-sm text-ash underline-offset-4 hover:text-bone hover:underline">
                Alle Aushänge
              </Link>
            </div>
            {posts.length === 0 ? (
              <p className="text-sm text-ash">Keine Aushänge.</p>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {posts.map((post) => (
                  <PostCard key={post.id} post={post} compact userId={user.id} now={now} canRsvp={canRsvp} />
                ))}
              </div>
            )}
          </section>
        </div>

        <div className="space-y-6">
          <RadioCard {...radio} canEdit={can(user, "radio.manage")} />

          {dueLockers.length > 0 && (
            <Card className="border-blood/40">
              <CardHeader
                title={dueLockers.length === 1 ? "Dein Schließfach ist fällig" : "Deine Schließfächer sind fällig"}
                description="Die Miete bezahlst du selbst und trägst sie hier ein."
                actions={
                  <Link
                    href={`/schliessfaecher?besitzer=${user.id}`}
                    className="text-sm text-ash underline-offset-4 hover:text-bone hover:underline"
                  >
                    Meine Fächer
                  </Link>
                }
              />
              <ul className="divide-y divide-line/60" data-testid="dashboard-lockers">
                {dueLockers.map((l) => (
                  <li key={l.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3">
                    <Link href={`/schliessfaecher/${l.id}`} className="text-sm text-bone hover:text-red-300">
                      {l.number ? `Fach ${l.number}` : "Fach"} · {l.name}
                    </Link>
                    <span className="flex flex-wrap items-center gap-2">
                      <RentBadge paidAt={l.paidAt} />
                      <ActionButton
                        action={markLockerPaidAction.bind(null, l.id)}
                        confirmMessage={`Miete für Fach ${l.number ?? l.name} heute bezahlt?`}
                        variant="ghost"
                      >
                        <CalendarCheck className="size-3.5" /> Heute bezahlt
                      </ActionButton>
                    </span>
                  </li>
                ))}
              </ul>
            </Card>
          )}

          {owesDues && (
            <Card>
              <CardHeader
                title="Mein Clubbeitrag"
                actions={
                  <Link href="/profil" className="text-sm text-ash underline-offset-4 hover:text-bone hover:underline">
                    Verlauf
                  </Link>
                }
              />
              <CardBody className="space-y-2">
                <DuesBadge coversUntil={myCoveredUntil} weeklyAmount={weeklyAmount} className="text-sm" />
                <p className="text-xs text-ash">{formatMoney(weeklyAmount)} pro Woche, zu zahlen beim Secretary/Treasurer.</p>
              </CardBody>
            </Card>
          )}

          <Card>
            <CardHeader title="Nächste Termine" />
            <ul className="divide-y divide-line/60">
              {nextChurch && (
                <li>
                  <Link href={`/church/${nextChurch.id}`} className="flex items-start gap-3 px-5 py-3 hover:bg-panel-2/40">
                    <Church className="mt-0.5 size-4 shrink-0 text-blood-bright" aria-hidden />
                    <div className="min-w-0">
                      <p className="text-sm text-bone">{nextChurch.title}</p>
                      <p className="text-xs text-ash">
                        {formatDateTime(nextChurch.date)}
                        {nextChurch.location && ` · ${nextChurch.location}`}
                      </p>
                    </div>
                  </Link>
                </li>
              )}
              {events.length === 0 && !nextChurch && <li className="px-5 py-3 text-sm text-ash">Keine Termine eingetragen.</li>}
              {events.map((event) => (
                <li key={event.id} className="flex items-start gap-3 px-5 py-3">
                  <CalendarClock className="mt-0.5 size-4 shrink-0 text-brass" aria-hidden />
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div>
                      <Link href="/schwarzes-brett" className="text-sm text-bone hover:text-red-300">
                        {event.title}
                      </Link>
                      <p className="text-xs text-ash">
                        {event.eventAt && formatDateTime(event.eventAt)} · {POST_CATEGORY_LABELS[event.category]}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <RsvpCounts rsvps={event.rsvps} />
                      {canRsvp && <RsvpButtons postId={event.id} mine={event.rsvps.find((r) => r.memberId === user.id)?.status ?? null} iconsOnly />}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </Card>

          <Card>
            <CardHeader title="Meine Ausrüstung" description={ROLE_LABELS[user.role]} />
            <div className="divide-y divide-line/60">
              {myWeapons.length === 0 && myVehicles.length === 0 && (
                <p className="px-5 py-3 text-sm text-ash">Dir ist nichts ausgegeben und kein Fahrzeug zugeordnet.</p>
              )}
              {myWeapons.map((w) =>
                seesWeapons ? (
                  <Link key={w.id} href={`/waffenlager/${w.id}`} className="flex items-center justify-between gap-2 px-5 py-2.5 text-sm hover:bg-panel-2/40">
                    <span className="text-bone">
                      {w.quantity}× {w.name}
                    </span>
                  </Link>
                ) : (
                  <p key={w.id} className="px-5 py-2.5 text-sm text-bone">
                    {w.quantity}× {w.name}
                  </p>
                ),
              )}
              {myVehicles.map((v) => (
                <Link key={v.id} href={`/fahrzeuge/${v.id}`} className="flex items-center justify-between gap-2 px-5 py-2.5 text-sm hover:bg-panel-2/40">
                  <span className="min-w-0 truncate text-bone">{v.model}</span>
                  <span className="flex shrink-0 items-center gap-2">
                    <Plate>{v.plate}</Plate>
                    <Badge tone={VEHICLE_STATUS_TONES[v.status]}>{VEHICLE_STATUS_LABELS[v.status]}</Badge>
                  </span>
                </Link>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}

async function HangaroundDashboard({ user, greeting }: { user: SessionUser; greeting: string }) {
  const now = new Date();
  const posts = await db.post.findMany({
    where: { audience: { in: visibleAudiences(user) } },
    include: { author, rsvps: { select: { memberId: true, status: true, member: { select: { name: true, roadName: true } } } } },
    orderBy: [{ pinned: "desc" }, { createdAt: "desc" }],
    take: 6,
  });

  return (
    <>
      <PageHeader title="Dashboard" description={greeting} />
      <div className="mb-6">
        <Alert tone="info">
          Als Hangaround siehst du das Schwarze Brett und die Clubregeln. Club-Interna sind für Mitglieder ab Prospect.
        </Alert>
      </div>
      <div className="grid gap-6 xl:grid-cols-3">
        <div className="grid gap-4 md:grid-cols-2 xl:col-span-2">
          {posts.length === 0 && <p className="text-sm text-ash">Keine Aushänge.</p>}
          {posts.map((post) => (
            <PostCard key={post.id} post={post} compact userId={user.id} now={now} />
          ))}
        </div>
        <Card className="self-start">
          <CardHeader title="Regeln für Hangarounds" />
          <CardBody className="space-y-3 text-sm text-ash">
            <p>Lies dir die Clubregeln und die Regeln für Hangarounds durch. Über die Aufnahme als Prospect entscheidet die Church.</p>
            <LinkButton href="/clubregeln#HANGAROUND" variant="secondary">
              <Gavel className="size-4" /> Zu den Clubregeln
            </LinkButton>
          </CardBody>
        </Card>
      </div>
    </>
  );
}
