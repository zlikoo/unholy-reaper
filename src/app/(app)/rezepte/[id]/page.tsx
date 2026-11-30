import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Trash2 } from "lucide-react";
import { Card, CardBody } from "@/components/ui/card";
import { ActionButton } from "@/components/ui/form";
import { AccessDenied, BackLink } from "@/components/ui/misc";
import { PageHeader } from "@/components/ui/page-header";
import { can } from "@/features/auth/permissions";
import { requireUser } from "@/features/auth/session";
import { deleteRecipeAction, updateRecipeAction } from "@/features/recipes/actions";
import { RecipeForm } from "@/features/recipes/components/recipe-form";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "Rezept bearbeiten" };

export default async function EditRecipePage({ params }: PageProps<"/rezepte/[id]">) {
  const user = await requireUser();
  if (!can(user, "recipes.manage")) return <AccessDenied message="Rezepte pflegen Mitglieder ab Prospect." />;
  const { id } = await params;
  const recipe = await db.recipe.findUnique({ where: { id } });
  if (!recipe) notFound();

  return (
    <>
      <PageHeader
        title={`${recipe.name} bearbeiten`}
        back={<BackLink href="/rezepte">Alle Rezepte</BackLink>}
        actions={
          <ActionButton action={deleteRecipeAction.bind(null, recipe.id)} confirmMessage={`Rezept „${recipe.name}“ löschen?`} variant="danger" size="md">
            <Trash2 className="size-4" /> Löschen
          </ActionButton>
        }
      />
      <Card className="max-w-3xl">
        <CardBody>
          <RecipeForm action={updateRecipeAction.bind(null, recipe.id)} recipe={recipe} submitLabel="Speichern" />
        </CardBody>
      </Card>
    </>
  );
}
