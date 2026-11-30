import type { Metadata } from "next";
import { Card, CardBody } from "@/components/ui/card";
import { AccessDenied, BackLink } from "@/components/ui/misc";
import { PageHeader } from "@/components/ui/page-header";
import { can } from "@/features/auth/permissions";
import { requireUser } from "@/features/auth/session";
import { getMemberOptions } from "@/features/members/queries";
import { createWarningAction } from "@/features/warnings/actions";
import { WarningForm } from "@/features/warnings/components/warning-form";
import { getRuleTitles } from "@/features/warnings/queries";
import { ROLES } from "@/lib/labels";

export const metadata: Metadata = { title: "Verwarnung eintragen" };

export default async function NewWarningPage({ searchParams }: PageProps<"/verwarnungen/neu">) {
  const user = await requireUser();
  if (!can(user, "warnings.manage")) {
    return <AccessDenied message="Verwarnungen tragen Sergeant at Arms, Enforcer, Vice President und President ein." />;
  }
  const preselect = (await searchParams).mitglied;
  const [members, rules] = await Promise.all([getMemberOptions({ roles: ROLES }), getRuleTitles()]);
  const options = members.filter((m) => m.id !== user.id);
  const memberId = typeof preselect === "string" && options.some((m) => m.id === preselect) ? preselect : "";

  return (
    <>
      <PageHeader title="Verwarnung eintragen" back={<BackLink href="/verwarnungen">Alle Verwarnungen</BackLink>} />
      <Card className="max-w-4xl">
        <CardBody>
          <WarningForm
            action={createWarningAction}
            members={options}
            rules={rules}
            warning={memberId ? { memberId, type: "WARNING", date: new Date(), rule: null, incident: "", statement: null, sanction: null } : undefined}
            submitLabel="Eintragen"
          />
        </CardBody>
      </Card>
    </>
  );
}
