import type { Metadata } from "next";
import { Card, CardBody } from "@/components/ui/card";
import { AccessDenied, BackLink } from "@/components/ui/misc";
import { PageHeader } from "@/components/ui/page-header";
import { can } from "@/features/auth/permissions";
import { requireUser } from "@/features/auth/session";
import { createGroupAction } from "@/features/intel/actions";
import { GroupForm } from "@/features/intel/components/group-form";

export const metadata: Metadata = { title: "Neue Gruppe" };

export default async function NewGroupPage() {
  const user = await requireUser();
  if (!can(user, "intel.manage")) {
    return <AccessDenied message="Gruppen anlegen dürfen Sergeant at Arms, Enforcer, Vice President und President." />;
  }
  return (
    <>
      <PageHeader
        title="Neue Gruppe"
        description="Danach kannst du in der Akte ihren Turf auf der Karte einzeichnen."
        back={<BackLink href="/akte">Zur Akte</BackLink>}
      />
      <Card className="max-w-3xl">
        <CardBody>
          <GroupForm action={createGroupAction} submitLabel="Anlegen" />
        </CardBody>
      </Card>
    </>
  );
}
