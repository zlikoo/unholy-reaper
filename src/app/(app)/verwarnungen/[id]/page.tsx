import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CircleCheck, RotateCcw, Trash2 } from "lucide-react";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { ActionButton } from "@/components/ui/form";
import { AccessDenied, BackLink, DetailItem } from "@/components/ui/misc";
import { PageHeader } from "@/components/ui/page-header";
import { can } from "@/features/auth/permissions";
import { requireUser } from "@/features/auth/session";
import { getMemberOptions } from "@/features/members/queries";
import { deleteWarningAction, setWarningStatusAction, updateWarningAction } from "@/features/warnings/actions";
import { WarningBadges } from "@/features/warnings/components/warning-badges";
import { WarningForm } from "@/features/warnings/components/warning-form";
import { getRuleTitles } from "@/features/warnings/queries";
import { db } from "@/lib/db";
import { formatDate, formatDateTime } from "@/lib/format";
import { memberDisplayName, ROLES, WARNING_TYPE_LABELS } from "@/lib/labels";

export const metadata: Metadata = { title: "Verwarnung" };

export default async function WarningPage({ params }: PageProps<"/verwarnungen/[id]">) {
  const user = await requireUser();
  if (!can(user, "warnings.view")) return <AccessDenied />;
  const { id } = await params;

  const warning = await db.warning.findUnique({
    where: { id },
    include: {
      member: { select: { id: true, name: true, roadName: true } },
      createdBy: { select: { name: true, roadName: true } },
    },
  });
  if (!warning) notFound();

  const canManage = can(user, "warnings.manage");
  const [members, rules] = canManage
    ? await Promise.all([getMemberOptions({ roles: ROLES, include: [warning.memberId] }), getRuleTitles()])
    : [[], []];
  const typeLabel = WARNING_TYPE_LABELS[warning.type];

  return (
    <>
      <PageHeader
        title={`${typeLabel}: ${warning.member.roadName ?? warning.member.name}`}
        description={`Vorfall vom ${formatDate(warning.date)}`}
        back={<BackLink href="/verwarnungen">Alle Verwarnungen</BackLink>}
        actions={
          canManage && (
            <div className="flex flex-wrap items-start gap-2">
              {warning.status === "OPEN" ? (
                <ActionButton action={setWarningStatusAction.bind(null, warning.id, "RESOLVED")} variant="primary" size="md">
                  <CircleCheck className="size-4" /> Erledigt
                </ActionButton>
              ) : (
                <ActionButton action={setWarningStatusAction.bind(null, warning.id, "OPEN")} size="md">
                  <RotateCcw className="size-4" /> Wieder öffnen
                </ActionButton>
              )}
              <ActionButton
                action={deleteWarningAction.bind(null, warning.id)}
                confirmMessage={`${typeLabel} von ${memberDisplayName(warning.member)} endgültig löschen?`}
                variant="danger"
                size="md"
              >
                <Trash2 className="size-4" /> Löschen
              </ActionButton>
            </div>
          )
        }
      />

      <div className={canManage ? "grid gap-6 xl:grid-cols-5" : "max-w-3xl"}>
        <Card className="self-start xl:col-span-2">
          <CardHeader title="Eintrag" actions={<WarningBadges type={warning.type} status={warning.status} />} />
          <CardBody>
            <dl className="grid grid-cols-2 gap-4">
              <DetailItem label="Mitglied">
                <Link href={`/mitglieder/${warning.member.id}`} className="hover:text-red-300">
                  {memberDisplayName(warning.member)}
                </Link>
              </DetailItem>
              <DetailItem label="Datum">{formatDate(warning.date)}</DetailItem>
              <DetailItem label="Verstoß gegen" className="col-span-2">
                {warning.rule ?? "–"}
              </DetailItem>
              <DetailItem label="Vorfall" className="col-span-2">
                <span className="whitespace-pre-line">{warning.incident}</span>
              </DetailItem>
              <DetailItem label="Stellungnahme" className="col-span-2">
                <span className="whitespace-pre-line">{warning.statement ?? "–"}</span>
              </DetailItem>
              <DetailItem label="Konsequenz" className="col-span-2">
                <span className="whitespace-pre-line">{warning.sanction ?? "–"}</span>
              </DetailItem>
              <DetailItem label="Eingetragen">
                {warning.createdBy ? memberDisplayName(warning.createdBy) : "–"}
                <span className="block text-xs text-ash">{formatDateTime(warning.createdAt)}</span>
              </DetailItem>
              {warning.resolvedAt && <DetailItem label="Erledigt am">{formatDateTime(warning.resolvedAt)}</DetailItem>}
            </dl>
          </CardBody>
        </Card>

        {canManage && (
          <Card className="xl:col-span-3">
            <CardHeader title="Bearbeiten" description="Jede Änderung wird protokolliert." />
            <CardBody>
              <WarningForm
                action={updateWarningAction.bind(null, warning.id)}
                members={members.filter((m) => m.id !== user.id)}
                rules={rules}
                warning={warning}
                submitLabel="Speichern"
              />
            </CardBody>
          </Card>
        )}
      </div>
    </>
  );
}
