import type { Metadata } from "next";
import Link from "next/link";
import { CircleCheck, Plus, ShieldAlert, TriangleAlert } from "lucide-react";
import type { Prisma } from "@/generated/prisma/client";
import { LinkButton } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { FilterForm, FilterSelect } from "@/components/ui/filter-form";
import { AccessDenied, EmptyState } from "@/components/ui/misc";
import { PageHeader } from "@/components/ui/page-header";
import { Stat } from "@/components/ui/stat";
import { can } from "@/features/auth/permissions";
import { requireUser } from "@/features/auth/session";
import { openCountText, WarningBadges } from "@/features/warnings/components/warning-badges";
import { getOpenCounts } from "@/features/warnings/queries";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { memberDisplayName } from "@/lib/labels";
import { getParam, pickEnum } from "@/lib/search-params";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Verwarnungen" };

const STATUS_FILTER = { offen: "OPEN", erledigt: "RESOLVED" } as const;
const TYPE_FILTER = { verwarnung: "WARNING", strike: "STRIKE" } as const;

export default async function WarningsPage({ searchParams }: PageProps<"/verwarnungen">) {
  const user = await requireUser();
  if (!can(user, "warnings.view")) {
    return <AccessDenied message="Verwarnungen sehen nur Officers und der Enforcer. Deine eigenen findest du im Profil." />;
  }

  const params = await searchParams;
  const statusKey = pickEnum(getParam(params, "status"), ["offen", "erledigt"] as const);
  const typeKey = pickEnum(getParam(params, "art"), ["verwarnung", "strike"] as const);
  const members = await db.user.findMany({
    where: { OR: [{ active: true }, { warnings: { some: {} } }] },
    select: { id: true, name: true, roadName: true },
    orderBy: { name: "asc" },
  });
  const memberId = pickEnum(getParam(params, "mitglied"), members.map((m) => m.id));

  const where: Prisma.WarningWhereInput = {
    ...(statusKey ? { status: STATUS_FILTER[statusKey] } : {}),
    ...(typeKey ? { type: TYPE_FILTER[typeKey] } : {}),
    ...(memberId ? { memberId } : {}),
  };
  const [warnings, openCounts, totals] = await Promise.all([
    db.warning.findMany({
      where,
      include: { member: { select: { id: true, name: true, roadName: true } }, createdBy: { select: { name: true, roadName: true } } },
      orderBy: [{ status: "asc" }, { date: "desc" }, { createdAt: "desc" }],
    }),
    getOpenCounts(),
    db.warning.groupBy({ by: ["type", "status"], _count: true }),
  ]);
  const total = (type: "WARNING" | "STRIKE", status: "OPEN" | "RESOLVED") =>
    totals.find((t) => t.type === type && t.status === status)?._count ?? 0;
  const membersWithOpen = members
    .filter((m) => openCounts.has(m.id))
    .map((m) => ({ ...m, counts: openCounts.get(m.id)! }))
    .sort((a, b) => b.counts.STRIKE - a.counts.STRIKE || b.counts.WARNING - a.counts.WARNING);
  const filtered = Boolean(statusKey || typeKey || memberId);

  return (
    <>
      <PageHeader
        title="Verwarnungen"
        description="Regelverstöße mit Vorfall, Stellungnahme und Konsequenz. Sichtbar für Officers und Enforcer; jedes Mitglied sieht seine eigenen Einträge im Profil."
        actions={
          can(user, "warnings.manage") && (
            <LinkButton href="/verwarnungen/neu">
              <Plus className="size-4" /> Eintragen
            </LinkButton>
          )
        }
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <Stat label="Strikes offen" value={total("STRIKE", "OPEN")} accent icon={<ShieldAlert className="size-5" />} />
        <Stat label="Verwarnungen offen" value={total("WARNING", "OPEN")} icon={<TriangleAlert className="size-5" />} />
        <Stat
          label="Erledigt"
          value={total("STRIKE", "RESOLVED") + total("WARNING", "RESOLVED")}
          icon={<CircleCheck className="size-5" />}
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader title="Einträge" description={`${warnings.length} Eintr${warnings.length === 1 ? "ag" : "äge"}${filtered ? " (gefiltert)" : ""}`} />
          <div className="border-b border-line px-4 py-3 sm:px-5">
            <FilterForm action="/verwarnungen">
              <FilterSelect
                name="status"
                label="Status"
                defaultValue={statusKey}
                options={[
                  { value: "offen", label: "Offen" },
                  { value: "erledigt", label: "Erledigt" },
                ]}
              />
              <FilterSelect
                name="art"
                label="Art"
                defaultValue={typeKey}
                options={[
                  { value: "verwarnung", label: "Verwarnung" },
                  { value: "strike", label: "Strike" },
                ]}
              />
              <FilterSelect
                name="mitglied"
                label="Mitglied"
                defaultValue={memberId}
                options={members.map((m) => ({ value: m.id, label: memberDisplayName(m) }))}
              />
            </FilterForm>
          </div>
          {warnings.length === 0 ? (
            <CardBody>
              <EmptyState title="Keine Einträge" icon={<ShieldAlert className="size-8" />} />
            </CardBody>
          ) : (
            <ul className="divide-y divide-line/60">
              {warnings.map((w) => (
                <li key={w.id}>
                  <Link
                    href={`/verwarnungen/${w.id}`}
                    className={cn("block space-y-1.5 px-5 py-3 hover:bg-panel-2/40", w.status === "RESOLVED" && "opacity-70")}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-bone">{memberDisplayName(w.member)}</span>
                      <WarningBadges type={w.type} status={w.status} />
                    </div>
                    <p className="line-clamp-2 text-sm text-bone/85">{w.incident}</p>
                    <p className="text-xs text-ash">
                      {formatDate(w.date)}
                      {w.rule && ` · ${w.rule}`}
                      {w.sanction && ` · Konsequenz: ${w.sanction}`}
                      {w.createdBy && ` · eingetragen von ${w.createdBy.roadName ?? w.createdBy.name}`}
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="self-start">
          <CardHeader title="Offen je Mitglied" />
          {membersWithOpen.length === 0 ? (
            <CardBody className="text-sm text-ash">Keine offenen Einträge.</CardBody>
          ) : (
            <ul className="divide-y divide-line/60">
              {membersWithOpen.map((m) => (
                <li key={m.id}>
                  <Link
                    href={`/verwarnungen?mitglied=${m.id}&status=offen`}
                    className="flex items-center justify-between gap-2 px-5 py-2.5 text-sm hover:bg-panel-2/40"
                  >
                    <span className="min-w-0 truncate text-bone">{memberDisplayName(m)}</span>
                    <span className={cn("shrink-0 text-xs", m.counts.STRIKE > 0 ? "text-red-300" : "text-amber-200")}>
                      {openCountText(m.counts)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}
