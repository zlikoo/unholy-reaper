import type { Metadata } from "next";
import { Card, CardBody } from "@/components/ui/card";
import { AccessDenied, BackLink } from "@/components/ui/misc";
import { PageHeader } from "@/components/ui/page-header";
import { can } from "@/features/auth/permissions";
import { requireUser } from "@/features/auth/session";
import { createRecipeAction } from "@/features/recipes/actions";
import { RecipeForm } from "@/features/recipes/components/recipe-form";

export const metadata: Metadata = { title: "Rezept anlegen" };

export default async function NewRecipePage() {
  const user = await requireUser();
  if (!can(user, "recipes.manage")) return <AccessDenied message="Rezepte pflegen Mitglieder ab Prospect." />;
  return (
    <>
      <PageHeader title="Rezept anlegen" back={<BackLink href="/rezepte">Alle Rezepte</BackLink>} />
      <Card className="max-w-3xl">
        <CardBody>
          <RecipeForm action={createRecipeAction} submitLabel="Anlegen" />
        </CardBody>
      </Card>
    </>
  );
}
