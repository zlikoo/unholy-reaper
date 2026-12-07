import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CalendarClock, ChevronRight, Map as MapIcon, Pencil, ShoppingCart, Trash2, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { LinkButton } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Disclosure } from "@/components/ui/disclosure";
import { ActionButton } from "@/components/ui/form";
import { AccessDenied, BackLink } from "@/components/ui/misc";
import { PageHeader } from "@/components/ui/page-header";
import { Stat } from "@/components/ui/stat";
import { Table, TD, TH, TR } from "@/components/ui/table";
import { can } from "@/features/auth/permissions";
import { requireUser } from "@/features/auth/session";
import {
  deleteIncidentAction,
  deletePersonAction,
  deletePurchaseAction,
  saveIncidentAction,
  savePersonAction,
  savePurchaseAction,
} from "@/features/intel/actions";
import { IncidentForm, PersonForm, PurchaseForm } from "@/features/intel/components/kartei-forms";
import { PersonPhoto } from "@/features/intel/components/person-photo";
import { Swatch } from "@/features/intel/components/swatch";
import { db } from "@/lib/db";
import { formatDate, formatMoney, formatNumber } from "@/lib/format";
import {
  INTEL_DANGER_LABELS,
  INTEL_DANGER_TONES,
  INTEL_GROUP_KIND_LABELS,
  INTEL_INCIDENT_TYPE_LABELS,
  INTEL_INCIDENT_TYPE_TONES,
  INTEL_PERSON_STATUS_LABELS,
  INTEL_PERSON_STATUS_TONES,
  INTEL_RELATION_LABELS,
  INTEL_RELATION_TONES,
  INTEL_RINGS,
  intelRoleRank,
  MAP_PLACE_TYPE_LABELS,
  type MapPlaceTypeValue,
  type IntelDangerValue,
  type IntelGroupKindValue,
  type IntelIncidentTypeValue,
  type IntelPersonStatusValue,
  type IntelRelationValue,
} from "@/lib/labels";

export const metadata: Metadata = { title: "Kartei" };

const STATUS_ORDER: IntelPersonStatusValue[] = ["ACTIVE", "JAILED", "UNKNOWN", "DEAD"];
/** Auf dem Server haben Gangs und Clubs höchstens so viele Mitglieder */
const MAX_MEMBERS = 20;

export default async function KarteiPage({ params }: PageProps<"/akte/gruppen/[id]">) {
  const user = await requireUser();
  if (!can(user, "intel.view")) return <AccessDenied message="Die Akte sehen alle Vollmitglieder." />;
  const manage = can(user, "intel.manage");
  const { id } = await params;
  const canReport = can(user, "intel.report");
  // Vertrauliches sieht nur der Vorstand (und Unity)
  const visible = can(user, "intel.confidential") ? {} : { confidential: false };

  const group = await db.intelGroup.findUnique({
    where: { id },
    include: {
      persons: { where: visible },
      purchases: { where: visible, orderBy: [{ item: "asc" }] },
      incidents: {
        where: visible,
        orderBy: [{ date: "desc" }, { createdAt: "desc" }],
        include: { createdBy: { select: { name: true, roadName: true } } },
      },
      places: { where: visible, orderBy: { name: "asc" }, select: { id: true, type: true, name: true, notes: true, confidential: true } },
      _count: { select: { turfs: true } },
    },
  });
  if (!group) notFound();

  // Vorschläge für das Material: was schon bei irgendeiner Gruppe eingetragen ist
  const items = manage ? (await db.intelPurchase.findMany({ distinct: ["item"], select: { item: true }, orderBy: { item: "asc" } })).map((p) => p.item) : [];

  // Lebende zuerst, dann nach Rang (OG, Sec. OG, G … bzw. President, Vice …), dann nach Name
  const persons = [...group.persons].sort(
    (a, b) =>
      STATUS_ORDER.indexOf(a.status as IntelPersonStatusValue) - STATUS_ORDER.indexOf(b.status as IntelPersonStatusValue) ||
      intelRoleRank(a.role) - intelRoleRank(b.role) ||
      a.name.localeCompare(b.name, "de"),
  );
  const alive = persons.filter((p) => p.status !== "DEAD").length;
  const lastIncident = group.incidents[0]?.date ?? null;
  const rings = INTEL_RINGS.filter((r) => group[r.key]);
  const relation = group.relation as IntelRelationValue;

  return (
    <>
      <PageHeader
        title={group.name}
        description={`Kartei · ${INTEL_GROUP_KIND_LABELS[group.kind as IntelGroupKindValue]} · ${INTEL_RELATION_LABELS[relation]}`}
        back={<BackLink href={`/akte?gruppe=${group.id}`}>Zur Akte</BackLink>}
        actions={
          <>
            <LinkButton href={`/akte?gruppe=${group.id}`} variant="secondary">
              <MapIcon className="size-4" /> Auf Karte
            </LinkButton>
            {manage && (
              <LinkButton href={`/akte/gruppen/${group.id}/bearbeiten`} variant="secondary">
                <Pencil className="size-4" /> Bearbeiten
              </LinkButton>
            )}
          </>
        }
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat
          label="Mitglieder"
          value={`${alive} / ${MAX_MEMBERS}`}
          icon={<Users className="size-5" />}
          sub={persons.length > alive ? `dazu ${persons.length - alive} tot` : `höchstens ${MAX_MEMBERS} pro Gruppe`}
        />
        <Stat
          label="Kauft an"
          value={formatNumber(group.purchases.length)}
          icon={<ShoppingCart className="size-5" />}
          sub={group.purchases.length === 1 ? "Material" : "Materialien"}
        />
        <Stat
          label="Vorfälle"
          value={formatNumber(group.incidents.length)}
          icon={<CalendarClock className="size-5" />}
          sub={lastIncident ? `zuletzt ${formatDate(lastIncident)}` : "noch keine"}
        />
        <Stat label="Turfs" value={formatNumber(group._count.turfs)} icon={<MapIcon className="size-5" />} sub="auf der Karte" />
      </div>

      <div className="grid gap-6 xl:grid-cols-5">
        <div className="space-y-6 xl:col-span-3">
          {/* Mitglieder */}
          <Card>
            <CardHeader title="Mitglieder" description={manage ? "Wer zur Gruppe gehört. Ohne Foto-Link erscheint das Fahndungsfoto „Unbekannt“." : "Wer zur Gruppe gehört."} />
            <CardBody className="space-y-5">
              {manage && (
                <Disclosure summary="Mitglied eintragen">
                  {alive >= MAX_MEMBERS && (
                    <p className="mb-4 rounded-md border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-sm text-amber-200">
                      Die Gruppe hat schon {alive} Mitglieder eingetragen, auf dem Server sind höchstens {MAX_MEMBERS} möglich. Ist jemand raus? Dann
                      auf „tot“ setzen oder löschen.
                    </p>
                  )}
                  <PersonForm action={savePersonAction.bind(null, group.id, null)} idPrefix="new-person" kind={group.kind} />
                </Disclosure>
              )}
              {persons.length === 0 ? (
                <p className="text-sm text-ash">Noch keine Mitglieder eingetragen.</p>
              ) : (
                <ul className="divide-y divide-line/60 overflow-hidden rounded-md border border-line" data-testid="intel-persons">
                  {persons.map((p) => {
                    const status = p.status as IntelPersonStatusValue;
                    const danger = p.danger as IntelDangerValue;
                    return (
                      <li key={p.id} className={p.status === "DEAD" ? "opacity-60" : undefined}>
                        <details className="group/person">
                          <summary className="flex cursor-pointer list-none items-center gap-3 px-3 py-2 hover:bg-panel-2 [&::-webkit-details-marker]:hidden">
                            <PersonPhoto src={p.imageUrl} alt={p.name} className="w-10 shrink-0 rounded" />
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-sm font-medium text-bone">
                                {p.name}
                                {p.nickname && <span className="font-normal text-ash"> „{p.nickname}“</span>}
                              </span>
                              <span className="block truncate text-xs text-ash">
                                {[p.role, p.phone && `Tel. ${p.phone}`, p.vehicles].filter(Boolean).join(" · ") || "–"}
                              </span>
                            </span>
                            <span className="flex shrink-0 flex-wrap justify-end gap-1">
                              {p.confidential && <Badge tone="violet">vertraulich</Badge>}
                              {status !== "ACTIVE" && <Badge tone={INTEL_PERSON_STATUS_TONES[status]}>{INTEL_PERSON_STATUS_LABELS[status]}</Badge>}
                              {danger === "HIGH" && <Badge tone={INTEL_DANGER_TONES[danger]}>{INTEL_DANGER_LABELS[danger]}</Badge>}
                            </span>
                            <ChevronRight className="size-4 shrink-0 text-ash transition-transform group-open/person:rotate-90" aria-hidden />
                          </summary>
                          <div className="flex flex-col gap-4 border-t border-line/60 bg-panel-2/30 p-3 sm:flex-row">
                            <PersonPhoto src={p.imageUrl} alt={p.name} className="w-32 shrink-0" />
                            <div className="min-w-0 flex-1 space-y-2 text-sm">
                              <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
                                <dt className="text-ash">Rolle</dt>
                                <dd className="text-bone">{p.role ?? "–"}</dd>
                                <dt className="text-ash">Status</dt>
                                <dd className="text-bone">{INTEL_PERSON_STATUS_LABELS[status]}</dd>
                                <dt className="text-ash">Gefahr</dt>
                                <dd className="text-bone">{INTEL_DANGER_LABELS[danger]}</dd>
                                <dt className="text-ash">Telefon</dt>
                                <dd className="text-bone">{p.phone ?? "–"}</dd>
                                <dt className="text-ash">Fahrzeuge</dt>
                                <dd className="text-bone">{p.vehicles ?? "–"}</dd>
                              </dl>
                              {p.notes && <p className="whitespace-pre-line text-ash">{p.notes}</p>}
                              {manage && (
                                <div className="flex flex-wrap items-start justify-between gap-2 border-t border-line/60 pt-2">
                                  <Disclosure summary="Bearbeiten" className="min-w-0 flex-1">
                                    <PersonForm action={savePersonAction.bind(null, group.id, p.id)} person={p} idPrefix={`person-${p.id}`} kind={group.kind} />
                                  </Disclosure>
                                  <ActionButton action={deletePersonAction.bind(null, p.id)} confirmMessage={`${p.name} aus der Kartei entfernen?`} variant="ghost" title="Entfernen">
                                    <Trash2 className="size-3.5" />
                                  </ActionButton>
                                </div>
                              )}
                            </div>
                          </div>
                        </details>
                      </li>
                    );
                  })}
                </ul>
              )}
            </CardBody>
          </Card>

          {/* Ankauf */}
          <Card>
            <CardHeader
              title="Ankauf"
              description="Materialien, die die Gruppe ankauft, und was sie pro Stück zahlt."
              actions={
                <LinkButton href="/akte/ankauf" variant="ghost" size="sm">
                  Alle Ankaufspreise
                </LinkButton>
              }
            />
            {manage && (
              <CardBody className="border-b border-line">
                <Disclosure summary="Material eintragen">
                  <PurchaseForm action={savePurchaseAction.bind(null, group.id, null)} items={items} idPrefix="new-purchase" />
                </Disclosure>
              </CardBody>
            )}
            {group.purchases.length === 0 ? (
              <CardBody>
                <p className="text-sm text-ash">Noch nichts eingetragen.</p>
              </CardBody>
            ) : (
              <Table fit>
                <thead>
                  <tr>
                    <TH>Material</TH>
                    <TH className="text-right">zahlt pro Stück</TH>
                    <TH>Stand</TH>
                    {manage && <TH className="w-10" />}
                  </tr>
                </thead>
                <tbody data-testid="intel-purchases">
                  {group.purchases.map((p) => (
                    <TR key={p.id}>
                      <TD>
                        <span className="text-bone">{p.item}</span>
                        {p.confidential && (
                          <Badge tone="violet" className="ml-2">
                            vertraulich
                          </Badge>
                        )}
                        {p.notes && <span className="block text-xs text-ash">{p.notes}</span>}
                        {manage && (
                          <Disclosure summary="Bearbeiten" className="mt-1">
                            <PurchaseForm action={savePurchaseAction.bind(null, group.id, p.id)} purchase={p} items={items} idPrefix={`purchase-${p.id}`} />
                          </Disclosure>
                        )}
                      </TD>
                      <TD className="text-right font-medium tabular-nums text-bone">{formatMoney(p.price)}</TD>
                      <TD className="whitespace-nowrap text-ash">{formatDate(p.date)}</TD>
                      {manage && (
                        <TD className="text-right">
                          <ActionButton action={deletePurchaseAction.bind(null, p.id)} confirmMessage={`${p.item} aus dem Ankauf löschen?`} variant="ghost" title="Löschen">
                            <Trash2 className="size-3.5" />
                          </ActionButton>
                        </TD>
                      )}
                    </TR>
                  ))}
                </tbody>
              </Table>
            )}
          </Card>
        </div>

        <div className="space-y-6 xl:col-span-2">
          {/* Steckbrief */}
          <Card>
            <CardHeader title="Steckbrief" />
            <CardBody className="space-y-3 text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <Swatch color={group.color} color2={group.color2} className="size-5" />
                <Badge tone={INTEL_RELATION_TONES[relation]}>{INTEL_RELATION_LABELS[relation]}</Badge>
                {rings.length === 0 ? (
                  <span className="text-xs text-ash">in keinem Ring</span>
                ) : (
                  rings.map((r) => (
                    <Badge key={r.key} tone="brass">
                      {r.label}
                    </Badge>
                  ))
                )}
              </div>
              <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5">
                <dt className="text-ash">Anführer</dt>
                <dd className="text-bone">{group.leader ?? "–"}</dd>
                <dt className="text-ash">Gebiet</dt>
                <dd className="text-bone">{group.area ?? "–"}</dd>
              </dl>
              {group.notes && <p className="whitespace-pre-line text-ash">{group.notes}</p>}
              {group.places.length > 0 && (
                <div className="border-t border-line/60 pt-3">
                  <p className="mb-1.5 text-ash">Orte auf der Karte</p>
                  <ul className="space-y-1" data-testid="intel-places">
                    {group.places.map((pl) => (
                      <li key={pl.id} className="flex flex-wrap items-center gap-2">
                        <Badge tone="zinc">{MAP_PLACE_TYPE_LABELS[pl.type as MapPlaceTypeValue]}</Badge>
                        <span className="text-bone">{pl.name}</span>
                        {pl.confidential && <Badge tone="violet">vertraulich</Badge>}
                        {pl.notes && <span className="text-xs text-ash">{pl.notes}</span>}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </CardBody>
          </Card>

          {/* Vorfälle */}
          <Card>
            <CardHeader title="Vorfälle" description="Neueste zuerst. Änderungen am Verhältnis stehen automatisch hier." />
            {canReport && (
              <CardBody className="border-b border-line">
                <Disclosure summary="Vorfall melden">
                  <IncidentForm action={saveIncidentAction.bind(null, group.id, null)} canConfidential={manage} idPrefix="new-incident" />
                </Disclosure>
              </CardBody>
            )}
            {group.incidents.length === 0 ? (
              <CardBody>
                <p className="text-sm text-ash">Noch keine Vorfälle.</p>
              </CardBody>
            ) : (
              <ol className="divide-y divide-line/60" data-testid="intel-incidents">
                {group.incidents.map((i) => {
                  const type = i.type as IntelIncidentTypeValue;
                  const mine = i.createdById === user.id;
                  return (
                    <li key={i.id} className="space-y-1.5 px-4 py-3 text-sm sm:px-5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs tabular-nums text-ash">{formatDate(i.date)}</span>
                        <Badge tone={INTEL_INCIDENT_TYPE_TONES[type]}>{INTEL_INCIDENT_TYPE_LABELS[type]}</Badge>
                        {i.confidential && <Badge tone="violet">vertraulich</Badge>}
                      </div>
                      <p className="font-medium text-bone">{i.title}</p>
                      {i.description && <p className="whitespace-pre-line text-ash">{i.description}</p>}
                      {i.involved && (
                        <p className="text-xs text-ash">
                          <span className="text-bone">Beteiligte:</span> {i.involved}
                        </p>
                      )}
                      {i.consequences && (
                        <p className="text-xs text-ash">
                          <span className="text-bone">Folgen:</span> {i.consequences}
                        </p>
                      )}
                      <p className="text-xs text-ash/80">{i.createdBy ? `gemeldet von ${i.createdBy.roadName ?? i.createdBy.name}` : ""}</p>
                      {(manage || (mine && i.type !== "RELATION")) && (
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          {i.type === "RELATION" ? (
                            <span className="flex-1" />
                          ) : (
                            <Disclosure summary="Bearbeiten" className="min-w-0 flex-1">
                              <IncidentForm action={saveIncidentAction.bind(null, group.id, i.id)} incident={i} canConfidential={manage} idPrefix={`incident-${i.id}`} />
                            </Disclosure>
                          )}
                          <ActionButton action={deleteIncidentAction.bind(null, i.id)} confirmMessage="Vorfall löschen?" variant="ghost" title="Löschen">
                            <Trash2 className="size-3.5" />
                          </ActionButton>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ol>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}
