import type { Metadata } from "next";
import { Card, CardBody } from "@/components/ui/card";
import { AccessDenied, BackLink } from "@/components/ui/misc";
import { PageHeader } from "@/components/ui/page-header";
import { can } from "@/features/auth/permissions";
import { requireUser } from "@/features/auth/session";
import { importTransactionsAction } from "@/features/treasury/actions";
import { ImportForm } from "@/features/treasury/components/import-form";
import { getBalance } from "@/features/treasury/queries";

export const metadata: Metadata = { title: "Buchungen übernehmen" };

export default async function ImportTransactionsPage() {
  const user = await requireUser();
  if (!can(user, "treasury.edit")) {
    return <AccessDenied message="Buchen dürfen President, Vice President, Secretary/Treasurer und Enforcer." />;
  }
  const balance = await getBalance();

  return (
    <>
      <PageHeader
        title="Buchungen übernehmen"
        description="Mehrere Buchungen auf einmal eintragen, z. B. aus der alten Excel-Kasse. Die Übernahme steht im Log."
        back={<BackLink href="/kasse">Zur Kasse</BackLink>}
      />
      <Card className="max-w-4xl">
        <CardBody>
          <ImportForm action={importTransactionsAction} balance={balance} />
        </CardBody>
      </Card>
    </>
  );
}
