"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { ChevronDown, ChevronRight, Pencil, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import type { BadgeTone } from "@/lib/labels";
import { cn } from "@/lib/utils";
import { deleteTurfAction } from "../actions";
import { Swatch } from "./swatch";
import type { DrawRequest, FocusRequest, MapGroup, MapInfoProps, MapPlace } from "./turf-map";

const TurfMap = dynamic(() => import("./turf-map"), {
  ssr: false,
  loading: () => <div className="flex h-full items-center justify-center text-sm text-ash">Karte lädt …</div>,
});

export type BoardGroup = MapGroup & {
  kind: string;
  kindLabel: string;
  relation: string;
  relationTone: BadgeTone;
  leader: string | null;
  area: string | null;
  notes: string | null;
  ringWeapons: boolean;
  ringDrugs: boolean;
  ringFence: boolean;
  personCount: number;
  /** Für die Suche: Mitglieder mit Spitzname, Telefon und Fahrzeugen/Kennzeichen */
  persons: { name: string; nickname: string | null; phone: string | null; vehicles: string | null }[];
};

const FILTERS = [
  { key: "all", label: "Alle" },
  { key: "gangs", label: "Gangs" },
  { key: "mcs", label: "MCs" },
  { key: "hostile", label: "Feindlich" },
  { key: "ringWeapons", label: "Waffenring" },
  { key: "ringDrugs", label: "Drogenring" },
  { key: "ringFence", label: "Hehlerring" },
] as const;
type FilterKey = (typeof FILTERS)[number]["key"];

function matchesFilter(g: BoardGroup, filter: FilterKey) {
  if (filter === "gangs") return ["GANG", "MAFIA", "CARTEL"].includes(g.kind);
  if (filter === "mcs") return g.kind === "MC";
  if (filter === "hostile") return g.relation === "HOSTILE" || g.relation === "TENSE";
  if (filter === "ringWeapons" || filter === "ringDrugs" || filter === "ringFence") return g[filter];
  return true;
}

const ringNames = (g: BoardGroup) => [g.ringWeapons && "Waffen", g.ringDrugs && "Drogen", g.ringFence && "Hehler"].filter(Boolean) as string[];

/** Treffer in den Mitgliedern (Name, Spitzname, Telefon, Kennzeichen) für die Suche */
function personHit(g: BoardGroup, q: string) {
  if (!q) return null;
  const p = g.persons.find((x) => [x.name, x.nickname, x.phone, x.vehicles].some((v) => v?.toLowerCase().includes(q)));
  if (!p) return null;
  const extra = [p.phone, p.vehicles].find((v) => v?.toLowerCase().includes(q));
  return `${p.name}${p.nickname ? ` „${p.nickname}“` : ""}${extra ? ` (${extra})` : ""}`;
}

export function IntelBoard({
  groups,
  map,
  canEdit,
  initialSelected,
  places,
}: {
  groups: BoardGroup[];
  map: MapInfoProps | null;
  canEdit: boolean;
  initialSelected: string | null;
  places: MapPlace[];
}) {
  const router = useRouter();
  const [selectedId, setSelectedId] = useState<string | null>(initialSelected);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<FilterKey>("all");
  const [focus, setFocus] = useState<FocusRequest | null>(initialSelected ? { groupId: initialSelected, nonce: 1 } : null);
  const [draw, setDraw] = useState<DrawRequest | null>(null);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const itemRefs = useRef(new Map<string, HTMLLIElement>());
  const nonce = useRef(1);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return groups.filter(
      (g) =>
        matchesFilter(g, filter) &&
        (!q || [g.name, g.leader, g.area, g.notes, ...g.turfs.map((t) => t.name)].some((v) => v?.toLowerCase().includes(q)) || personHit(g, q) !== null),
    );
  }, [groups, query, filter]);

  useEffect(() => {
    if (selectedId) itemRefs.current.get(selectedId)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [selectedId]);

  const next = () => ++nonce.current;
  const toggle = (groupId: string, open: boolean) => (open ? setSelectedId(null) : showOnMap(groupId));
  const showOnMap = (groupId: string, turfId?: string) => {
    setSelectedId(groupId);
    setFocus({ groupId, turfId, nonce: next() });
  };
  const startDraw = (group: BoardGroup, turf?: BoardGroup["turfs"][number]) => {
    setSelectedId(group.id);
    setDraw({ groupId: group.id, groupName: group.name, color: group.color, turfId: turf?.id, name: turf?.name, points: turf?.points, nonce: next() });
  };
  const removeTurf = (turfId: string, label: string) => {
    if (!window.confirm(`Turf „${label}“ löschen?`)) return;
    setError(null);
    startTransition(async () => {
      const result = await deleteTurfAction(turfId);
      if (!result.ok) setError(result.error);
      else router.refresh();
    });
  };

  return (
    <div className="grid gap-4 lg:h-[calc(100dvh-12rem)] lg:min-h-[560px] lg:grid-cols-[minmax(300px,380px)_1fr]">
      {/* Liste */}
      <div className="flex min-h-0 flex-col overflow-hidden rounded-lg border border-line bg-panel">
        <div className="space-y-2.5 border-b border-line p-3">
          <label className="relative block">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-ash" aria-hidden />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Gruppe, Person, Telefon oder Kennzeichen …"
              className="h-9 w-full rounded-md border border-line bg-ink pl-8 pr-2.5 text-sm text-bone placeholder:text-ash/60 focus:border-blood-bright focus:outline-none"
              aria-label="Suchen"
            />
          </label>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter">
            {FILTERS.map((f) => (
              <button
                key={f.key}
                type="button"
                onClick={() => setFilter(f.key)}
                aria-pressed={filter === f.key}
                className={cn(
                  "rounded-md border px-2.5 py-1 text-xs transition-colors",
                  filter === f.key ? "border-blood-bright bg-blood/20 text-bone" : "border-line text-ash hover:text-bone",
                )}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
        {error && <p className="border-b border-line px-3 py-2 text-xs text-red-300">{error}</p>}
        <ul className="min-h-0 flex-1 divide-y divide-line/60 overflow-y-auto" data-testid="intel-groups">
          {visible.length === 0 && <li className="px-4 py-6 text-center text-sm text-ash">{groups.length === 0 ? "Noch keine Gruppen in der Akte." : "Nichts gefunden."}</li>}
          {visible.map((g) => {
            const open = selectedId === g.id;
            const hit = personHit(g, query.trim().toLowerCase());
            const ringsText = ringNames(g);
            return (
              <li
                key={g.id}
                ref={(el) => {
                  if (el) itemRefs.current.set(g.id, el);
                  else itemRefs.current.delete(g.id);
                }}
                className={cn(open && "bg-panel-2")}
              >
                {/* Ganze Zeile klappt auf; der Name ist der Knopf dafür (Tastatur), der Stift daneben ein eigener Link */}
                <div className="flex w-full cursor-pointer items-center gap-2.5 px-3 py-2.5" onClick={() => toggle(g.id, open)}>
                  {open ? <ChevronDown className="size-4 shrink-0 text-ash" aria-hidden /> : <ChevronRight className="size-4 shrink-0 text-ash" aria-hidden />}
                  <Swatch color={g.color} color2={g.color2} />
                  <span className="min-w-0 flex-1">
                    <span className="flex min-w-0 items-center gap-1.5">
                      <button
                        type="button"
                        className="truncate text-left text-sm font-medium text-bone"
                        aria-expanded={open}
                        onClick={(e) => {
                          e.stopPropagation();
                          toggle(g.id, open);
                        }}
                      >
                        {g.name}
                      </button>
                      {canEdit && (
                        <Link
                          href={`/akte/gruppen/${g.id}/bearbeiten`}
                          onClick={(e) => e.stopPropagation()}
                          className="shrink-0 rounded p-0.5 text-ash hover:text-bone"
                          title="Gruppe bearbeiten"
                          aria-label={`${g.name} bearbeiten`}
                        >
                          <Pencil className="size-3.5" aria-hidden />
                        </Link>
                      )}
                    </span>
                    <span className="block text-xs text-ash">
                      {g.kindLabel} · {g.turfs.length === 0 ? "kein Turf" : `${g.turfs.length} ${g.turfs.length === 1 ? "Turf" : "Turfs"}`}
                      {ringsText.length > 0 && <span className="text-brass"> · {ringsText.join(", ")}</span>}
                    </span>
                    {hit && <span className="block truncate text-xs text-bone">Treffer: {hit}</span>}
                  </span>
                  <Badge tone={g.relationTone}>{g.relationLabel}</Badge>
                </div>
                {open && (
                  <div className="space-y-3 px-3 pb-3 pl-[2.6rem] text-sm">
                    {(g.leader || g.area) && (
                      <dl className="space-y-0.5 text-ash">
                        {g.leader && (
                          <div>
                            <dt className="inline text-bone">Anführer: </dt>
                            <dd className="inline">{g.leader}</dd>
                          </div>
                        )}
                        {g.area && (
                          <div>
                            <dt className="inline text-bone">Gebiet: </dt>
                            <dd className="inline">{g.area}</dd>
                          </div>
                        )}
                      </dl>
                    )}
                    {g.notes && <p className="line-clamp-6 whitespace-pre-line text-ash">{g.notes}</p>}
                    {g.turfs.length > 0 && (
                      <ul className="space-y-1">
                        {g.turfs.map((t, i) => {
                          const label = t.name ?? `Turf ${i + 1}`;
                          return (
                            <li key={t.id} className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                              <button type="button" className="text-bone hover:text-red-300" onClick={() => showOnMap(g.id, t.id)}>
                                {label}
                              </button>
                              {canEdit && map && (
                                <>
                                  <button type="button" className="text-ash hover:text-bone" onClick={() => startDraw(g, t)} disabled={Boolean(draw)}>
                                    Ecken ändern
                                  </button>
                                  <button type="button" className="text-ash hover:text-red-300" onClick={() => removeTurf(t.id, label)} disabled={pending}>
                                    Löschen
                                  </button>
                                </>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                    )}
                    <div className="flex flex-wrap gap-1.5">
                      <Link href={`/akte/gruppen/${g.id}`} className={buttonClasses("primary", "sm")}>
                        Kartei{g.personCount > 0 ? ` (${g.personCount})` : ""}
                      </Link>
                      <button type="button" className={buttonClasses("secondary", "sm")} onClick={() => showOnMap(g.id)} disabled={g.turfs.length === 0 || !map}>
                        Auf Karte
                      </button>
                      {canEdit && (
                        <>
                          <button type="button" className={buttonClasses("secondary", "sm")} onClick={() => startDraw(g)} disabled={!map || Boolean(draw)}>
                            Turf zeichnen
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </div>

      {/* Karte */}
      {/* isolate: Leaflet arbeitet mit z-index bis 1000; so bleibt die Karte unter Menü und Kopfzeile */}
      <div className="relative isolate order-first h-[62vh] min-h-[380px] overflow-hidden rounded-lg border border-line bg-[#152832] lg:order-none lg:h-auto">
        {map ? (
          <TurfMap
            info={map}
            groups={groups}
            selectedId={selectedId}
            onSelect={setSelectedId}
            focus={focus}
            draw={draw}
            onDrawEnd={() => setDraw(null)}
            places={places}
            canEdit={canEdit}
          />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
            <p className="font-display text-lg text-bone">Noch keine Karte hochgeladen</p>
            <p className="max-w-sm text-sm text-ash">
              {canEdit ? "Lade einmal die Server-Karte hoch, dann können hier Turfs eingezeichnet werden." : "Sobald der Vorstand die Karte hochlädt, siehst du hier die Turfs."}
            </p>
            {canEdit && (
              <Link href="/akte/karte" className={buttonClasses("primary", "sm")}>
                Karte hochladen
              </Link>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
