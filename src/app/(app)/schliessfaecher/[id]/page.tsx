import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarCheck, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { CopyButton } from "@/components/ui/copy-button";
import { ActionButton } from "@/components/ui/form";
import { AccessDenied, BackLink, DetailItem } from "@/components/ui/misc";
import { PageHeader } from "@/components/ui/page-header";
import { can, canPayLocker } from "@/features/auth/permissions";
import { requireUser } from "@/features/auth/session";
import { lockerWhere } from "@/features/lockers/access";
import { deleteLockerAction, markLockerPaidAction, updateLockerAction } from "@/features/lockers/actions";
import { RentBadge } from "@/features/lockers/components/rent-badge";
import { RENT_PERIOD_DAYS } from "@/features/lockers/rent";
import { LockerForm } from "@/features/lockers/components/locker-form";
import { LockerSecrets } from "@/features/lockers/components/locker-secrets";
import { getMemberOptions } from "@/features/members/queries";
import { db } from "@/lib/db";
import { formatDate, formatDateTime, formatDaysAgo } from "@/lib/format";
import { memberDisplayName, ROLE_LABELS, ROLE_TONES, ROLES, WEAPON_MOVEMENT_LABELS } from "@/lib/labels";

export const metadata: Metadata = { title: "Schließfach" };

export default async function LockerPage({ params }: PageProps<"/schliessfaecher/[id]">) {
  const user = await requireUser();
  const seesWeapons = can(user, "weapons.view");
  if (!can(user, "club.view")) return <AccessDenied />;
  const { id } = await params;

  // Fächer ohne Zugriff verhalten sich wie nicht vorhanden.
  const locker = await db.locker.findFirst({
    where: { AND: [{ id }, lockerWhere(user)] },
    include: {
      access: true,
      owner: { select: { id: true, name: true, roadName: true } },
      weapons: { where: { status: "IN_STOCK" }, orderBy: { name: "asc" } },
      movements: {
        orderBy: { date: "desc" },
        take: 15,
        include: { member: { select: { name: true, roadName: true } }, performedBy: { select: { name: true, roadName: true } } },
      },
    },
  });
  if (!locker) notFound();

  const roles = ROLES.filter((r) => locker.access.some((a) => a.role === r));
  const canManage = can(user, "lockers.manage");
  const canPay = canPayLocker(user, locker.ownerId);

  return (
    <>
      <PageHeader
        title={locker.name}
        description={locker.number ? `Fach ${locker.number}${locker.location ? ` · ${locker.location}` : ""}` : (locker.location ?? undefined)}
        back={<BackLink href="/schliessfaecher">Alle Schließfächer</BackLink>}
      />

      <div className="grid gap-6 xl:grid-cols-2">
        <div className="space-y-6">
          <Card>
            <CardHeader title="Zugang" />
            <CardBody className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <RentBadge paidAt={locker.paidAt} />
                {canPay && (
                  <ActionButton
                    action={markLockerPaidAction.bind(null, locker.id)}
                    confirmMessage={`Miete für Fach ${locker.number ?? locker.name} heute bezahlt?`}
                    title={`Bezahlt am heute eintragen (gilt ${RENT_PERIOD_DAYS} Tage)`}
                  >
                    <CalendarCheck className="size-3.5" /> Heute bezahlt
                  </ActionButton>
                )}
              </div>
              {!canPay && (
                <p className="text-xs text-ash" data-testid="locker-pay-hint">
                  {locker.owner
                    ? `Die Miete bezahlt ${memberDisplayName(locker.owner)} selbst und trägt sie hier ein.`
                    : `Noch kein Besitzer eingetragen. Sobald einer eingetragen ist, trägt er oder sie die Miete selbst ein.`}
                </p>
              )}
              <LockerSecrets lockerId={locker.id} hasCode={Boolean(locker.codeEncrypted)} />
              <dl className="grid grid-cols-2 gap-4">
                <DetailItem label="Schließfachnummer">
                  {locker.number ? (
                    <span className="inline-flex flex-wrap items-center gap-2">
                      <span className="font-mono">{locker.number}</span>
                      <CopyButton value={locker.number} label={`Schließfachnummer ${locker.number} kopieren`} />
                    </span>
                  ) : (
                    "–"
                  )}
                </DetailItem>
                <DetailItem label="Besitzer">
                  {locker.owner ? (
                    <Link href={`/mitglieder/${locker.owner.id}`} className="hover:text-red-300">
                      {memberDisplayName(locker.owner)}
                    </Link>
                  ) : (
                    <span className="text-amber-300">Noch keiner</span>
                  )}
                </DetailItem>
                <DetailItem label="Bezahlt am">
                  {locker.paidAt ? (
                    <>
                      {formatDate(locker.paidAt)} <span className="text-xs text-ash">({formatDaysAgo(locker.paidAt)})</span>
                    </>
                  ) : (
                    "–"
                  )}
                </DetailItem>
                <DetailItem label="Standort">{locker.location ?? "–"}</DetailItem>
                <DetailItem label="Sichtbar für" className="col-span-2">
                  <span className="flex flex-wrap gap-1.5">
                    {roles.map((r) => (
                      <Badge key={r} tone={ROLE_TONES[r]}>
                        {ROLE_LABELS[r]}
                      </Badge>
                    ))}
                  </span>
                </DetailItem>
                <DetailItem label="Notizen" className="col-span-2">
                  <span className="whitespace-pre-line">{locker.notes ?? "–"}</span>
                </DetailItem>
              </dl>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Inhalt" description={`${locker.weapons.reduce((s, w) => s + w.quantity, 0)} Stück im Fach`} />
            <ul className="divide-y divide-line/60">
              {locker.weapons.length === 0 && <li className="px-5 py-3 text-sm text-ash">Das Fach ist leer.</li>}
              {locker.weapons.map((w) => (
                <li key={w.id}>
                  {seesWeapons ? (
                    <Link href={`/waffenlager/${w.id}`} className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-panel-2/40">
                      <span className="min-w-0 text-sm text-bone">{w.name}</span>
                      <span className="font-display text-lg text-bone">{w.quantity}×</span>
                    </Link>
                  ) : (
                    <div className="flex items-center justify-between gap-3 px-5 py-3">
                      <span className="min-w-0 text-sm text-bone">{w.name}</span>
                      <span className="font-display text-lg text-bone">{w.quantity}×</span>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </Card>

          <Card>
            <CardHeader title="Letzte Bewegungen" />
            <ul className="divide-y divide-line/60">
              {locker.movements.length === 0 && <li className="px-5 py-3 text-sm text-ash">Noch keine Bewegungen.</li>}
              {locker.movements.map((m) => (
                <li key={m.id} className="px-5 py-3 text-sm">
                  <p className="text-bone">
                    {WEAPON_MOVEMENT_LABELS[m.type]}: {m.quantity}× {m.weaponName}
                    {m.member && <span className="text-ash"> · {memberDisplayName(m.member)}</span>}
                  </p>
                  <p className="text-xs text-ash">
                    {formatDateTime(m.date)}
                    {m.performedBy && ` · von ${m.performedBy.roadName ?? m.performedBy.name}`}
                  </p>
                </li>
              ))}
            </ul>
          </Card>
        </div>

        {canManage && (
          <Card className="self-start">
            <CardHeader
              title="Bearbeiten"
              actions={
                <ActionButton
                  action={deleteLockerAction.bind(null, locker.id)}
                  confirmMessage={`Schließfach „${locker.name}“ löschen?`}
                  variant="danger"
                >
                  <Trash2 className="size-3.5" /> Löschen
                </ActionButton>
              }
            />
            <CardBody>
              <LockerForm
                action={updateLockerAction.bind(null, locker.id)}
                currentRole={user.role}
                members={await getMemberOptions({ include: [locker.ownerId] })}
                canSetPaid={canPay}
                locker={{
                  name: locker.name,
                  number: locker.number,
                  location: locker.location,
                  ownerId: locker.ownerId,
                  paidAt: locker.paidAt,
                  notes: locker.notes,
                  hasCode: Boolean(locker.codeEncrypted),
                  roles,
                }}
                submitLabel="Speichern"
              />
            </CardBody>
          </Card>
        )}
      </div>
    </>
  );
}
