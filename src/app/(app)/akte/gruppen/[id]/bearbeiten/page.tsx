import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Trash2 } from "lucide-react";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { ActionButton } from "@/components/ui/form";
import { BackLink } from "@/components/ui/misc";
import { PageHeader } from "@/components/ui/page-header";
import { can } from "@/features/auth/permissions";
import { requireUser } from "@/features/auth/session";
import { deleteGroupAction, updateGroupAction } from "@/features/intel/actions";
import { GroupForm } from "@/features/intel/components/group-form";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "Gruppe bearbeiten" };

export default async function EditGroupPage({ params }: PageProps<"/akte/gruppen/[id]/bearbeiten">) {
  const user = await requireUser();
  const { id } = await params;
  // Lesen findet in der Akte statt; hier wird nur bearbeitet
  if (!can(user, "intel.manage")) redirect(`/akte/gruppen/${id}`);
  const group = await db.intelGroup.findUnique({ where: { id }, include: { _count: { select: { turfs: true } } } });
  if (!group) notFound();

  return (
    <>
      <PageHeader title={group.name} description="Gruppe bearbeiten" back={<BackLink href={`/akte/gruppen/${group.id}`}>Zur Kartei</BackLink>} />
      <div className="max-w-3xl space-y-6">
        <Card>
          <CardBody>
            <GroupForm action={updateGroupAction.bind(null, group.id)} group={group} submitLabel="Speichern" />
          </CardBody>
        </Card>
        <Card>
          <CardHeader
            title="Gruppe löschen"
            description={`Entfernt die Gruppe aus der Akte, zusammen mit ${group._count.turfs === 1 ? "ihrem Turf" : `ihren ${group._count.turfs} Turfs`}.`}
            actions={
              <ActionButton
                action={deleteGroupAction.bind(null, group.id)}
                confirmMessage={`„${group.name}“ und alle Turfs endgültig löschen?`}
                variant="danger"
              >
                <Trash2 className="size-3.5" /> Löschen
              </ActionButton>
            }
          />
        </Card>
      </div>
    </>
  );
}
