import type { Metadata } from "next";
import Link from "next/link";
import { CalendarCheck, KeyRound, MapPin, Plus, UserRound } from "lucide-react";
import type { Prisma } from "@/generated/prisma/client";
import { Badge } from "@/components/ui/badge";
import { LinkButton } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FilterForm, FilterSelect, SearchInput } from "@/components/ui/filter-form";
import { CopyButton } from "@/components/ui/copy-button";
import { ActionButton } from "@/components/ui/form";
import { AccessDenied, Alert, EmptyState } from "@/components/ui/misc";
import { PageHeader } from "@/components/ui/page-header";
import { can, canPayLocker } from "@/features/auth/permissions";
import { requireUser } from "@/features/auth/session";
import { lockerWhere } from "@/features/lockers/access";
import { markLockerPaidAction } from "@/features/lockers/actions";
import { LockerSecrets } from "@/features/lockers/components/locker-secrets";
import { RentBadge } from "@/features/lockers/components/rent-badge";
import { describeAccess } from "@/features/lockers/access-label";
import { compareRent, RENT_FILTERS, RENT_PERIOD_DAYS, rentStatus } from "@/features/lockers/rent";
import { db } from "@/lib/db";
import { textContains } from "@/lib/search";
import { getParam, pickEnum } from "@/lib/search-params";
import { memberDisplayName, ROLE_LABELS, ROLES } from "@/lib/labels";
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

  // Alle sichtbaren Fächer (für Zähler, Hinweise und die Besitzer-Auswahl) …
  const visible = (
    await db.locker.findMany({
      where: lockerWhere(user),
      include: {
        access: true,
        owner: { select: { id: true, name: true, roadName: true } },
        weapons: { where: { status: "IN_STOCK" }, select: { name: true, quantity: true } },
      },
    })
  ).sort((a, b) => compareRent(a.paidAt, b.paidAt) || (a.number ?? "").localeCompare(b.number ?? "", "de", { numeric: true }));

  // Besitzer-Filter: man selbst zuerst, dann alle anderen; „ohne“ für Fächer ohne Besitzer.
  const ownerMap = new Map(visible.flatMap((l) => (l.owner ? [[l.owner.id, memberDisplayName(l.owner)] as const] : [])));
  const ownerOptions = [
    ...(ownerMap.has(user.id) ? [{ value: user.id, label: "Meine Fächer" }] : []),
    ...[...ownerMap]
      .filter(([id]) => id !== user.id)
      .map(([value, label]) => ({ value, label }))
      .sort((a, b) => a.label.localeCompare(b.label, "de")),
    ...(visible.some((l) => !l.ownerId) ? [{ value: "ohne", label: "Ohne Besitzer" }] : []),
  ];
  const owner = pickEnum(getParam(params, "besitzer"), ownerOptions.map((o) => o.value));

  // … und davon die Treffer der Suche und Filter.
  const searchWhere: Prisma.LockerWhereInput | null = q
    ? {
        AND: [
          lockerWhere(user),
          {
            OR: [
              { name: textContains(q) },
              { number: textContains(q) },
              { owner: { is: { OR: [{ name: textContains(q) }, { roadName: textContains(q) }] } } },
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
      (!owner || (owner === "ohne" ? !l.ownerId : l.ownerId === owner)) &&
      (!contentKey || (contentKey === "belegt" ? l.weapons.length > 0 : l.weapons.length === 0)),
  );
  const filtered = Boolean(q || rentKey || owner || contentKey);

  const states = visible.map((l) => rentStatus(l.paidAt).state);
  const countBy = (state: string) => states.filter((s) => s === state).length;
  const overdue = countBy("overdue");
  const soon = countBy("soon");
  const filterHref = (key: string | null) => {
    const search = new URLSearchParams({ q, miete: key ?? "", besitzer: owner ?? "", inhalt: contentKey ?? "" });
    for (const [k, v] of [...search.entries()]) if (!v) search.delete(k);
    const query = search.toString();
    return query ? `/schliessfaecher?${query}` : "/schliessfaecher";
  };

  return (
    <>
      <PageHeader
        title="Schließfächer"
        description={`Schließfachnummer, PIN und Miete. Jedes Fach muss alle ${RENT_PERIOD_DAYS} Tage bezahlt werden, sonst ist es nicht zugänglich; das erledigt jeder für sein eigenes Fach selbst. Du siehst die Fächer, die für deinen Rang freigegeben sind, und deine eigenen.`}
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
            <SearchInput defaultValue={q} placeholder="Name, Nummer, Besitzer, Standort" />
            <FilterSelect name="miete" label="Miete" defaultValue={rentKey} options={RENT_FILTERS.map((f) => ({ value: f.key, label: f.label }))} />
            {ownerOptions.length > 0 && <FilterSelect name="besitzer" label="Besitzer" defaultValue={owner} options={ownerOptions} />}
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
                <div className="space-y-1.5 border-b border-line px-5 py-4">
                  <Link href={`/schliessfaecher/${locker.id}`} className="block min-w-0">
                    <h2 className="truncate font-display text-xl leading-tight text-bone hover:text-red-300">{locker.name}</h2>
                  </Link>
                  {locker.number && (
                    <p className="flex items-center gap-1 text-sm tabular-nums text-bone/80">
                      Fach {locker.number}
                      <CopyButton value={locker.number} label={`Schließfachnummer ${locker.number} kopieren`} />
                    </p>
                  )}
                  <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-ash">
                    <span className="inline-flex items-center gap-1.5" title="Besitzer" data-testid="locker-owner">
                      <UserRound className="size-3.5 shrink-0" aria-label="Besitzer" />
                      {locker.owner ? (
                        <span className={cn(locker.owner.id === user.id && "text-bone")}>
                          {memberDisplayName(locker.owner)}
                          {locker.owner.id === user.id && " (du)"}
                        </span>
                      ) : (
                        <span className="text-amber-300">Kein Besitzer</span>
                      )}
                    </span>
                    {locker.location && (
                      <span className="inline-flex items-center gap-1.5" title="Standort">
                        <MapPin className="size-3.5 shrink-0" aria-label="Standort" /> {locker.location}
                      </span>
                    )}
                  </p>
                </div>
                <div className="flex flex-1 flex-col gap-4 px-5 py-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <RentBadge paidAt={locker.paidAt} />
                    {canPayLocker(user, locker.ownerId) && (
                      <ActionButton
                        action={markLockerPaidAction.bind(null, locker.id)}
                        confirmMessage={`Miete für Fach ${locker.number ?? locker.name} heute bezahlt?`}
                        title={`Bezahlt am heute eintragen (gilt ${RENT_PERIOD_DAYS} Tage)`}
                        variant="ghost"
                      >
                        <CalendarCheck className="size-3.5" /> Heute bezahlt
                      </ActionButton>
                    )}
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
                  <p className="mt-auto text-xs text-ash" title={roles.map((r) => ROLE_LABELS[r]).join(", ")}>
                    Sichtbar für {describeAccess(roles)}
                  </p>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </>
  );
}
