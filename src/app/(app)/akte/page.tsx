import type { Metadata } from "next";
import { Map as MapIcon, Plus, ShoppingCart } from "lucide-react";
import { LinkButton } from "@/components/ui/button";
import { AccessDenied } from "@/components/ui/misc";
import { PageHeader } from "@/components/ui/page-header";
import { can } from "@/features/auth/permissions";
import { requireUser } from "@/features/auth/session";
import { type BoardGroup, IntelBoard } from "@/features/intel/components/intel-board";
import { getMapInfo } from "@/features/intel/map-settings";
import { parsePoints } from "@/features/intel/points";
import { db } from "@/lib/db";
import {
  INTEL_GROUP_KIND_LABELS,
  INTEL_RELATION_LABELS,
  INTEL_RELATION_TONES,
  INTEL_RELATIONS,
  type IntelGroupKindValue,
  type IntelRelationValue,
  type MapPlaceTypeValue,
} from "@/lib/labels";
import { getParam } from "@/lib/search-params";

export const metadata: Metadata = { title: "Akte" };

export default async function IntelPage({ searchParams }: PageProps<"/akte">) {
  const user = await requireUser();
  if (!can(user, "intel.view")) return <AccessDenied message="Die Akte sehen alle Vollmitglieder." />;
  const canEdit = can(user, "intel.manage");
  const seesConfidential = can(user, "intel.confidential");
  const params = await searchParams;

  const [rows, map, placeRows] = await Promise.all([
    db.intelGroup.findMany({
      include: {
        turfs: { orderBy: { createdAt: "asc" }, select: { id: true, name: true, points: true } },
        // Vertrauliche Personen nur für den Vorstand (auch nicht in der Suche)
        persons: { where: seesConfidential ? {} : { confidential: false }, select: { name: true, nickname: true, phone: true, vehicles: true } },
      },
      orderBy: { name: "asc" },
    }),
    getMapInfo(),
    // Vertrauliche Orte (z. B. eigene Verstecke) nur für den Vorstand
    db.mapPlace.findMany({
      where: seesConfidential ? {} : { confidential: false },
      select: { id: true, type: true, name: true, x: true, y: true, groupId: true, notes: true, confidential: true },
      orderBy: { createdAt: "asc" },
    }),
  ]);
  const places = placeRows.map((p) => ({ ...p, type: p.type as MapPlaceTypeValue }));
  const groups: BoardGroup[] = rows
    .map((g) => ({
      id: g.id,
      name: g.name,
      kind: g.kind,
      kindLabel: INTEL_GROUP_KIND_LABELS[g.kind as IntelGroupKindValue],
      relation: g.relation,
      relationLabel: INTEL_RELATION_LABELS[g.relation as IntelRelationValue],
      relationTone: INTEL_RELATION_TONES[g.relation as IntelRelationValue],
      color: g.color,
      color2: g.color2,
      leader: g.leader,
      area: g.area,
      notes: g.notes,
      ringWeapons: g.ringWeapons,
      ringDrugs: g.ringDrugs,
      ringFence: g.ringFence,
      personCount: g.persons.length,
      persons: g.persons,
      turfs: g.turfs.map((t) => ({ id: t.id, name: t.name, points: parsePoints(t.points) })).filter((t) => t.points.length >= 3),
    }))
    .sort(
      (a, b) =>
        INTEL_RELATIONS.indexOf(a.relation as IntelRelationValue) - INTEL_RELATIONS.indexOf(b.relation as IntelRelationValue) ||
        a.name.localeCompare(b.name, "de"),
    );
  const wanted = getParam(params, "gruppe");
  const initialSelected = wanted && groups.some((g) => g.id === wanted) ? wanted : null;

  return (
    <>
      <PageHeader
        title="Akte"
        description="Gangs und Clubs, ihre Turfs und was über sie bekannt ist."
        actions={
          <>
            <LinkButton href="/akte/ankauf" variant="secondary">
              <ShoppingCart className="size-4" /> Ankaufspreise
            </LinkButton>
            {canEdit && (
              <>
                <LinkButton href="/akte/karte" variant="secondary">
                  <MapIcon className="size-4" /> Karte
                </LinkButton>
                <LinkButton href="/akte/gruppen/neu">
                  <Plus className="size-4" /> Gruppe
                </LinkButton>
              </>
            )}
          </>
        }
      />
      <IntelBoard
        groups={groups}
        map={map ? { version: map.version, side: map.side, maxZoom: map.maxZoom } : null}
        canEdit={canEdit}
        initialSelected={initialSelected}
        places={places}
      />
    </>
  );
}
