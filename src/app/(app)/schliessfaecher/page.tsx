import type { Metadata } from "next";
import Link from "next/link";
import { CalendarCheck, KeyRound, MapPin, Plus, Tag } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { LinkButton } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CopyButton } from "@/components/ui/copy-button";
import { ActionButton } from "@/components/ui/form";
import { AccessDenied, Alert, EmptyState } from "@/components/ui/misc";
import { PageHeader } from "@/components/ui/page-header";
import { can } from "@/features/auth/permissions";
import { requireUser } from "@/features/auth/session";
import { lockerWhere } from "@/features/lockers/access";
import { markLockerPaidAction } from "@/features/lockers/actions";
import { LockerSecrets } from "@/features/lockers/components/locker-secrets";
import { RentBadge } from "@/features/lockers/components/rent-badge";
import { compareRent, RENT_PERIOD_DAYS, rentStatus } from "@/features/lockers/rent";
import { db } from "@/lib/db";
import { ROLE_LABELS, ROLE_TONES, ROLES } from "@/lib/labels";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Schließfächer" };

export default async function LockersPage() {
  const user = await requireUser();
  if (!can(user, "club.view")) return <AccessDenied />;

  const lockers = (
    await db.locker.findMany({
      where: lockerWhere(user),
      include: {
        access: true,
        weapons: { where: { status: "IN_STOCK" }, select: { name: true, quantity: true } },
      },
    })
  ).sort((a, b) => compareRent(a.paidAt, b.paidAt) || (a.number ?? "").localeCompare(b.number ?? "", "de", { numeric: true }));

  const states = lockers.map((l) => rentStatus(l.paidAt).state);
  const overdue = states.filter((s) => s === "overdue").length;
  const soon = states.filter((s) => s === "soon").length;
  const canPay = can(user, "lockers.pay");

  return (
    <>
      <PageHeader
        title="Schließfächer"
        description={`Schließfachnummer, PIN und Miete. Jedes Fach muss alle ${RENT_PERIOD_DAYS} Tage bezahlt werden, sonst ist es nicht zugänglich. Du siehst nur die Fächer, die für deinen Rang freigegeben sind.`}
        actions={
          can(user, "lockers.manage") && (
            <LinkButton href="/schliessfaecher/neu">
              <Plus className="size-4" /> Fach anlegen
            </LinkButton>
          )
        }
      />

      {(overdue > 0 || soon > 0) && (
        <div className="mb-5">
          <Alert tone={overdue > 0 ? "error" : "info"}>
            {overdue > 0 && `${overdue} ${overdue === 1 ? "Fach ist" : "Fächer sind"} überfällig und nicht zugänglich. `}
            {soon > 0 && `${soon} ${soon === 1 ? "Fach wird" : "Fächer werden"} in den nächsten Tagen fällig.`}
          </Alert>
        </div>
      )}

      {lockers.length === 0 ? (
        <EmptyState title="Keine Schließfächer sichtbar" icon={<KeyRound className="size-8" />}>
          Für deinen Rang ist kein Fach freigegeben.
        </EmptyState>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {lockers.map((locker) => {
            const itemCount = locker.weapons.reduce((sum, w) => sum + w.quantity, 0);
            const roles = ROLES.filter((r) => locker.access.some((a) => a.role === r));
            const state = rentStatus(locker.paidAt).state;
            return (
              <Card key={locker.id} className={cn("flex flex-col", state === "overdue" && "border-blood/60")}>
                <div className="flex items-start justify-between gap-3 border-b border-line px-5 py-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-display text-xs uppercase tracking-[0.2em] text-brass">
                        {locker.number ? `Fach ${locker.number}` : "Schließfach"}
                      </p>
                      {locker.number && <CopyButton value={locker.number} label={`Schließfachnummer ${locker.number} kopieren`} />}
                    </div>
                    <Link href={`/schliessfaecher/${locker.id}`} className="block min-w-0">
                      <h2 className="truncate font-display text-lg uppercase tracking-wide text-bone hover:text-red-300">{locker.name}</h2>
                      {locker.location && (
                        <p className="mt-0.5 flex items-center gap-1.5 text-xs text-ash">
                          <MapPin className="size-3.5 shrink-0" aria-hidden /> {locker.location}
                        </p>
                      )}
                    </Link>
                  </div>
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-md border border-brass/40 bg-brass/10">
                    <KeyRound className="size-5 text-brass" aria-hidden />
                  </span>
                </div>
                <div className="flex flex-1 flex-col gap-4 px-5 py-4">
                  <div className="space-y-2">
                    {locker.purpose && (
                      <p className="flex items-center gap-2 text-sm text-bone">
                        <Tag className="size-3.5 shrink-0 text-ash" aria-hidden /> {locker.purpose}
                      </p>
                    )}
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
                  </div>
                  <LockerSecrets lockerId={locker.id} hasCode={Boolean(locker.codeEncrypted)} />
                  {locker.weapons.length > 0 && (
                    <div className="text-sm">
                      <p className="text-ash">
                        Inhalt: <span className="text-bone">{itemCount} Stück</span> in {locker.weapons.length} Posten
                      </p>
                      <p className="mt-1 line-clamp-2 text-xs text-ash">
                        {locker.weapons.map((w) => `${w.quantity}× ${w.name}`).join(", ")}
                      </p>
                    </div>
                  )}
                  <div className="mt-auto flex flex-wrap gap-1.5">
                    {roles.map((r) => (
                      <Badge key={r} tone={ROLE_TONES[r]}>
                        {ROLE_LABELS[r]}
                      </Badge>
                    ))}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </>
  );
}
