import type { Metadata } from "next";
import Link from "next/link";
import { Church, MapPin, Plus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { LinkButton } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { AccessDenied, EmptyState } from "@/components/ui/misc";
import { PageHeader } from "@/components/ui/page-header";
import { can } from "@/features/auth/permissions";
import { requireUser } from "@/features/auth/session";
import { getAttendanceStats, getChurchMembers } from "@/features/church/queries";
import { resolutionPassed } from "@/features/church/result";
import { db } from "@/lib/db";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Church" };

const STATS_MEETINGS = 10;

export default async function ChurchPage() {
  const user = await requireUser();
  if (!can(user, "church.view")) return <AccessDenied message="Church-Protokolle sehen Mitglieder ab Fullpatch." />;

  const now = new Date();
  const [meetings, members, { meetingCount, stats }] = await Promise.all([
    db.meeting.findMany({
      orderBy: { date: "desc" },
      include: {
        attendance: { select: { status: true } },
        resolutions: { select: { majority: true, votesYes: true, votesNo: true } },
      },
    }),
    getChurchMembers(),
    getAttendanceStats(STATS_MEETINGS),
  ]);
  const upcoming = meetings.filter((m) => m.date > now).reverse();
  const past = meetings.filter((m) => m.date <= now);

  return (
    <>
      <PageHeader
        title="Church"
        description="Protokolle der Clubversammlungen mit Anwesenheit und Beschlüssen. Sichtbar für Mitglieder ab Fullpatch."
        actions={
          can(user, "church.manage") && (
            <LinkButton href="/church/neu">
              <Plus className="size-4" /> Church anlegen
            </LinkButton>
          )
        }
      />

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          {upcoming.length > 0 && (
            <Card className="border-brass/40">
              <CardHeader title="Geplant" />
              <ul className="divide-y divide-line/60">
                {upcoming.map((m) => (
                  <MeetingRow key={m.id} meeting={m} />
                ))}
              </ul>
            </Card>
          )}
          <Card>
            <CardHeader title="Protokolle" description={`${past.length} Church${past.length === 1 ? "" : "es"}`} />
            {past.length === 0 ? (
              <CardBody>
                <EmptyState title="Noch keine Protokolle" icon={<Church className="size-8" />} />
              </CardBody>
            ) : (
              <ul className="divide-y divide-line/60">
                {past.map((m) => (
                  <MeetingRow key={m.id} meeting={m} />
                ))}
              </ul>
            )}
          </Card>
        </div>

        <Card className="self-start">
          <CardHeader
            title="Anwesenheit"
            description={meetingCount > 0 ? `Letzte ${meetingCount} Church${meetingCount === 1 ? "" : "es"} mit Anwesenheitsliste` : "Noch keine Anwesenheit erfasst"}
          />
          <ul className="divide-y divide-line/60">
            {members.map((m) => {
              const s = stats.get(m.id);
              const rate = s && s.meetings > 0 ? Math.round((s.PRESENT / s.meetings) * 100) : null;
              return (
                <li key={m.id} className="flex items-center justify-between gap-3 px-5 py-2.5 text-sm">
                  <span className="min-w-0 truncate text-bone">{m.label}</span>
                  {s ? (
                    <span className="flex shrink-0 items-center gap-2 text-xs">
                      <span className="text-emerald-300" title="Anwesend">{s.PRESENT}</span>
                      <span className="text-amber-200" title="Entschuldigt">{s.EXCUSED}</span>
                      <span className="text-red-300" title="Gefehlt">{s.ABSENT}</span>
                      <span className={cn("w-11 text-right font-semibold", rate !== null && rate < 50 ? "text-red-300" : "text-bone")}>{rate}%</span>
                    </span>
                  ) : (
                    <span className="text-xs text-ash">–</span>
                  )}
                </li>
              );
            })}
          </ul>
          <CardBody className="border-t border-line text-xs text-ash">
            <span className="text-emerald-300">anwesend</span> · <span className="text-amber-200">entschuldigt</span> ·{" "}
            <span className="text-red-300">gefehlt</span> · Quote anwesend
          </CardBody>
        </Card>
      </div>
    </>
  );
}

function MeetingRow({
  meeting,
}: {
  meeting: {
    id: string;
    title: string;
    date: Date;
    location: string | null;
    attendance: { status: string }[];
    resolutions: { majority: "SIMPLE" | "TWO_THIRDS"; votesYes: number; votesNo: number }[];
  };
}) {
  const present = meeting.attendance.filter((a) => a.status === "PRESENT").length;
  const passed = meeting.resolutions.filter((r) => resolutionPassed(r)).length;
  return (
    <li>
      <Link href={`/church/${meeting.id}`} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 hover:bg-panel-2/40">
        <span className="min-w-0">
          <span className="block font-display text-base uppercase tracking-wide text-bone">{meeting.title}</span>
          <span className="flex flex-wrap items-center gap-x-2 text-xs text-ash">
            {formatDateTime(meeting.date)}
            {meeting.location && (
              <span className="inline-flex items-center gap-1">
                <MapPin className="size-3" aria-hidden /> {meeting.location}
              </span>
            )}
          </span>
        </span>
        <span className="flex flex-wrap gap-1.5">
          {meeting.attendance.length > 0 && (
            <Badge tone="green">
              {present}/{meeting.attendance.length} anwesend
            </Badge>
          )}
          {meeting.resolutions.length > 0 && (
            <Badge tone="brass">
              {meeting.resolutions.length} Beschl{meeting.resolutions.length === 1 ? "uss" : "üsse"}, {passed} angenommen
            </Badge>
          )}
        </span>
      </Link>
    </li>
  );
}
