import type { Metadata } from "next";
import { Card, CardBody } from "@/components/ui/card";
import { AccessDenied, BackLink } from "@/components/ui/misc";
import { PageHeader } from "@/components/ui/page-header";
import { can } from "@/features/auth/permissions";
import { requireUser } from "@/features/auth/session";
import { createMeetingAction } from "@/features/church/actions";
import { MeetingForm } from "@/features/church/components/meeting-form";
import { toDateTimeInputValue } from "@/lib/dates";

export const metadata: Metadata = { title: "Church anlegen" };

export default async function NewMeetingPage() {
  const user = await requireUser();
  if (!can(user, "church.manage")) return <AccessDenied message="Churches legen President, Vice President und Secretary/Treasurer an." />;

  return (
    <>
      <PageHeader
        title="Church anlegen"
        description="Danach trägst du Anwesenheit und Beschlüsse ein."
        back={<BackLink href="/church">Alle Churches</BackLink>}
      />
      <Card>
        <CardBody>
          <MeetingForm
            action={createMeetingAction}
            values={{ title: "Church", date: toDateTimeInputValue(new Date()), location: "", minutes: "" }}
            submitLabel="Anlegen"
          />
        </CardBody>
      </Card>
    </>
  );
}
