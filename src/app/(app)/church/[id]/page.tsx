import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MapPin, Pencil, Trash2 } from "lucide-react";
import type { AttendanceStatus } from "@/generated/prisma/enums";
import { Badge } from "@/components/ui/badge";
import { LinkButton } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { ActionButton } from "@/components/ui/form";
import { AccessDenied, BackLink } from "@/components/ui/misc";
import { PageHeader } from "@/components/ui/page-header";
import { RichText } from "@/components/ui/rich-text";
import { can } from "@/features/auth/permissions";
import { requireUser } from "@/features/auth/session";
import { addResolutionAction, deleteMeetingAction, deleteResolutionAction, saveAttendanceAction } from "@/features/church/actions";
import { AttendanceForm } from "@/features/church/components/attendance-form";
import { ResolutionForm } from "@/features/church/components/resolution-form";
import { ResolutionItem } from "@/features/church/components/resolution-item";
import { getChurchMembers } from "@/features/church/queries";
import { db } from "@/lib/db";
import { formatDateTime } from "@/lib/format";
import { ATTENDANCE_LABELS, ATTENDANCE_STATUSES, ATTENDANCE_TONES, memberDisplayName, ROLES } from "@/lib/labels";

export const metadata: Metadata = { title: "Church" };

export default async function MeetingPage({ params }: PageProps<"/church/[id]">) {
  const user = await requireUser();
  if (!can(user, "church.view")) return <AccessDenied message="Church-Protokolle sehen Mitglieder ab Fullpatch." />;
  const { id } = await params;

  const meeting = await db.meeting.findUnique({
    where: { id },
    include: {
      createdBy: { select: { name: true, roadName: true } },
      attendance: { include: { member: { select: { id: true, name: true, roadName: true, role: true } } } },
      resolutions: { orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] },
    },
  });
  if (!meeting) notFound();

  const canManage = can(user, "church.manage");
  const attendanceMap = new Map<string, AttendanceStatus>(meeting.attendance.map((a) => [a.memberId, a.status]));
  const present = meeting.attendance.filter((a) => a.status === "PRESENT").length;
  const members = canManage ? await getChurchMembers(meeting.attendance.map((a) => a.memberId)) : [];
  const byStatus = (status: AttendanceStatus) =>
    meeting.attendance
      .filter((a) => a.status === status)
      .sort((a, b) => ROLES.indexOf(a.member.role) - ROLES.indexOf(b.member.role) || a.member.name.localeCompare(b.member.name, "de"));

  return (
    <>
      <PageHeader
        title={meeting.title}
        description={
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span>{formatDateTime(meeting.date)}</span>
            {meeting.location && (
              <span className="inline-flex items-center gap-1">
                <MapPin className="size-3.5" aria-hidden /> {meeting.location}
              </span>
            )}
            {meeting.createdBy && <span>Protokoll: {memberDisplayName(meeting.createdBy)}</span>}
          </span>
        }
        back={<BackLink href="/church">Alle Churches</BackLink>}
        actions={
          canManage && (
            <div className="flex flex-wrap items-start gap-2">
              <LinkButton href={`/church/${meeting.id}/bearbeiten`} variant="secondary">
                <Pencil className="size-4" /> Bearbeiten
              </LinkButton>
              <ActionButton
                action={deleteMeetingAction.bind(null, meeting.id)}
                confirmMessage={`${meeting.title} mit Anwesenheit und allen Beschlüssen löschen?`}
                variant="danger"
                size="md"
              >
                <Trash2 className="size-4" /> Löschen
              </ActionButton>
            </div>
          )
        }
      />

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <Card>
            <CardHeader title="Beschlüsse" description={meeting.resolutions.length === 0 ? "Keine Beschlüsse eingetragen." : undefined} />
            {meeting.resolutions.length > 0 && (
              <ul className="divide-y divide-line/60">
                {meeting.resolutions.map((r) => (
                  <li key={r.id} className="px-5 py-3">
                    <ResolutionItem
                      resolution={r}
                      actions={
                        canManage && (
                          <ActionButton
                            action={deleteResolutionAction.bind(null, r.id)}
                            confirmMessage={`Beschluss „${r.title}“ löschen?`}
                            variant="ghost"
                            title="Beschluss löschen"
                          >
                            <Trash2 className="size-3.5" />
                            <span className="sr-only">Löschen</span>
                          </ActionButton>
                        )
                      }
                    />
                  </li>
                ))}
              </ul>
            )}
            {canManage && (
              <CardBody className="border-t border-line">
                <p className="mb-3 font-display text-sm uppercase tracking-wider text-ash">Beschluss eintragen</p>
                <ResolutionForm action={addResolutionAction.bind(null, meeting.id)} present={present} />
              </CardBody>
            )}
          </Card>

          <Card>
            <CardHeader title="Protokoll" />
            <CardBody>{meeting.minutes ? <RichText text={meeting.minutes} /> : <p className="text-sm text-ash">Kein Protokolltext.</p>}</CardBody>
          </Card>
        </div>

        <Card className="self-start">
          <CardHeader
            title="Anwesenheit"
            description={meeting.attendance.length > 0 ? `${present} von ${meeting.attendance.length} anwesend` : "Noch nicht erfasst"}
          />
          <CardBody>
            {canManage ? (
              <AttendanceForm action={saveAttendanceAction.bind(null, meeting.id)} members={members} attendance={attendanceMap} />
            ) : (
              <div className="space-y-4">
                {ATTENDANCE_STATUSES.map((status) => {
                  const list = byStatus(status);
                  if (list.length === 0) return null;
                  return (
                    <div key={status}>
                      <p className="mb-1.5">
                        <Badge tone={ATTENDANCE_TONES[status]}>
                          {ATTENDANCE_LABELS[status]} ({list.length})
                        </Badge>
                      </p>
                      <p className="text-sm text-bone">{list.map((a) => memberDisplayName(a.member)).join(", ")}</p>
                    </div>
                  );
                })}
                {meeting.attendance.length === 0 && <p className="text-sm text-ash">Keine Anwesenheitsliste.</p>}
              </div>
            )}
          </CardBody>
        </Card>
      </div>
    </>
  );
}
