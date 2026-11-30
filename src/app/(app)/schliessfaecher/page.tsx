import type { Metadata } from "next";
import Link from "next/link";
import { CalendarCheck, KeyRound, MapPin, Plus, Tag } from "lucide-react";
import type { Prisma } from "@/generated/prisma/client";
import { Badge } from "@/components/ui/badge";
import { LinkButton } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FilterForm, FilterSelect, SearchInput } from "@/components/ui/filter-form";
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
import { compareRent, RENT_FILTERS, RENT_PERIOD_DAYS, rentStatus } from "@/features/lockers/rent";
import { db } from "@/lib/db";
import { textContains } from "@/lib/search";
import { getParam, pickEnum } from "@/lib/search-params";
import { ROLE_LABELS, ROLE_TONES, ROLES } from "@/lib/labels";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Schließfächer" };

const RENT_TONES = { ok: "green", soon: "amber", overdue: "red", unknown: "zinc" } as const;
const CONTENT_FILTERS = { belegt: "Mit Inhalt", leer: "Leer" } as const;

export default async function LockersPage({ searchParams }: PageProps<"/schliessfaecher">) {
  const user = await requireUser();
  if (!can(user, "club.view")) return <AccessDenied />;

  const params = await searchParams;
  const q = getParam(params, "q");
  const rentKey = pickEnum(getParam(params, "miete"), RENT_FILTERS.map((f) => f.key));
  const contentKey = pickEnum(getParam(params, "inhalt"), ["belegt", "leer"] as const);

  // Alle sichtbaren Fächer (für Zähler, Hinweise und die Verwendungs-Auswahl) …
  const visible = (
    await db.locker.findMany({
      where: lockerWhere(user),
      include: {
        access: true,
        weapons: { where: { status: "IN_STOCK" }, select: { name: true, quantity: true } },
      },
    })
  ).sort((a, b) => compareRent(a.paidAt, b.paidAt) || (a.number ?? "").localeCompare(b.number ?? "", "de", { numeric: true }));

  const purposes = [...new Set(visible.map((l) => l.purpose).filter((p): p is string => Boolean(p)))].sort((a, b) => a.localeCompare(b, "de"));
  const purpose = pickEnum(getParam(params, "verwendung"), purposes);

  // … und davon die Treffer der Suche und Filter.
  const searchWhere: Prisma.LockerWhereInput | null = q
    ? {
        AND: [
          lockerWhere(user),
          {
            OR: [
              { name: textContains(q) },
              { number: textContains(q) },
              { purpose: textContains(q) },
              { location: textContains(q) },
              { notes: textContains(q) },
            ],
          },
        ],
      }
    : null;
  const matchingIds = searchWhere ? new Set((await db.locker.findMany({ where: searchWhere, select: { id: true } })).map((l) => l.id)) : null;
  const rentState = RENT_FILTERS.find((f) => f.key === rentKey)?.state;
  const lockers = visible.filter(
    (l) =>
      (!matchingIds || matchingIds.has(l.id)) &&
      (!rentState || rentStatus(l.paidAt).state === rentState) &&
      (!purpose || l.purpose === purpose) &&
      (!contentKey || (contentKey === "belegt" ? l.weapons.length > 0 : l.weapons.length === 0)),
  );
  const filtered = Boolean(q || rentKey || purpose || contentKey);

  const states = visible.map((l) => rentStatus(l.paidAt).state);
  const countBy = (state: string) => states.filter((s) => s === state).length;
  const overdue = countBy("overdue");
  const soon = countBy("soon");
  const canPay = can(user, "lockers.pay");
  const filterHref = (key: string | null) => {
    const search = new URLSearchParams({ q, miete: key ?? "", verwendung: purpose ?? "", inhalt: contentKey ?? "" });
    for (const [k, v] of [...search.entries()]) if (!v) search.delete(k);
    const query = search.toString();
    return query ? `/schliessfaecher?${query}` : "/schliessfaecher";
  };

  return (
    <>
      <PageHeader
        title="Schließfächer"
        description={`Schließfachnummer, PIN und Miete. Jedes Fach muss alle ${RENT_PERIOD_DAYS} Tage bezahlt werden, sonst ist es nicht zugänglich. Du siehst nur die Fächer, die für deinen Rang freigegeben sind.`}
        actions={
          can(user, "lockers.create") && (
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

      {visible.length > 0 && (
        <>
          <div className="mb-4 flex flex-wrap gap-2" aria-label="Mietstatus">
            {RENT_FILTERS.filter((f) => f.state !== "unknown" || countBy("unknown") > 0).map((f) => {
              const active = rentKey === f.key;
              return (
                <Link key={f.key} href={filterHref(active ? null : f.key)} aria-current={active ? "true" : undefined} className="rounded">
                  <Badge tone={RENT_TONES[f.state]} className={cn("cursor-pointer", active ? "ring-2" : "opacity-80 hover:opacity-100")}>
                    {f.label}: {countBy(f.state)}
                  </Badge>
                </Link>
              );
            })}
          </div>
          <FilterForm action="/schliessfaecher" className="mb-5">
            <SearchInput defaultValue={q} placeholder="Name, Nummer, Verwendung, Standort" />
            <FilterSelect name="miete" label="Miete" defaultValue={rentKey} options={RENT_FILTERS.map((f) => ({ value: f.key, label: f.label }))} />
            {purposes.length > 0 && (
              <FilterSelect name="verwendung" label="Verwendung" defaultValue={purpose} options={purposes.map((p) => ({ value: p, label: p }))} />
            )}
            <FilterSelect
              name="inhalt"
              label="Inhalt"
              defaultValue={contentKey}
              options={Object.entries(CONTENT_FILTERS).map(([value, label]) => ({ value, label }))}
            />
            {filtered && (
              <Link href="/schliessfaecher" className="flex h-10 items-center px-2 text-xs text-ash hover:text-bone">
                Zurücksetzen
              </Link>
            )}
          </FilterForm>
        </>
      )}

      {visible.length === 0 ? (
        <EmptyState title="Keine Schließfächer sichtbar" icon={<KeyRound className="size-8" />}>
          Für deinen Rang ist kein Fach freigegeben.
        </EmptyState>
      ) : lockers.length === 0 ? (
        <EmptyState title="Keine Schließfächer gefunden" icon={<KeyRound className="size-8" />}>
          Passe die Suche oder die Filter an.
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
