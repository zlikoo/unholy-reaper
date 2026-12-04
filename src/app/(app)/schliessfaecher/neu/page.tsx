import type { Metadata } from "next";
import { Card, CardBody } from "@/components/ui/card";
import { AccessDenied, BackLink } from "@/components/ui/misc";
import { PageHeader } from "@/components/ui/page-header";
import { can } from "@/features/auth/permissions";
import { requireUser } from "@/features/auth/session";
import { createLockerAction } from "@/features/lockers/actions";
import { LockerForm } from "@/features/lockers/components/locker-form";
import { getMemberOptions } from "@/features/members/queries";

export const metadata: Metadata = { title: "Schließfach anlegen" };

export default async function NewLockerPage() {
  const user = await requireUser();
  if (!can(user, "lockers.create")) {
    return <AccessDenied message="Schließfächer anlegen dürfen Mitglieder ab Prospect." />;
  }
  return (
    <>
      <PageHeader title="Schließfach anlegen" back={<BackLink href="/schliessfaecher">Alle Schließfächer</BackLink>} />
      <Card className="max-w-3xl">
        <CardBody>
          <LockerForm
            action={createLockerAction}
            currentRole={user.role}
            members={await getMemberOptions({ include: [user.id] })}
            defaultOwnerId={user.id}
            canSetPaid
            submitLabel="Anlegen"
          />
        </CardBody>
      </Card>
    </>
  );
}
