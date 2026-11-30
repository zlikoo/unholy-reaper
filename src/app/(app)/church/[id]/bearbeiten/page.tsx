import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Card, CardBody } from "@/components/ui/card";
import { AccessDenied, BackLink } from "@/components/ui/misc";
import { PageHeader } from "@/components/ui/page-header";
import { can } from "@/features/auth/permissions";
import { requireUser } from "@/features/auth/session";
import { updateMeetingAction } from "@/features/church/actions";
import { MeetingForm } from "@/features/church/components/meeting-form";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "Church bearbeiten" };

export default async function EditMeetingPage({ params }: PageProps<"/church/[id]/bearbeiten">) {
  const user = await requireUser();
  if (!can(user, "church.manage")) return <AccessDenied />;
  const { id } = await params;
  const meeting = await db.meeting.findUnique({ where: { id } });
  if (!meeting) notFound();

  return (
    <>
      <PageHeader title="Church bearbeiten" back={<BackLink href={`/church/${meeting.id}`}>Zurück zum Protokoll</BackLink>} />
      <Card className="max-w-4xl">
        <CardBody>
          <MeetingForm action={updateMeetingAction.bind(null, meeting.id)} meeting={meeting} submitLabel="Speichern" />
        </CardBody>
      </Card>
    </>
  );
}
