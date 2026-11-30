import type { Metadata } from "next";
import { FlaskConical, Plus } from "lucide-react";
import { LinkButton } from "@/components/ui/button";
import { AccessDenied, EmptyState } from "@/components/ui/misc";
import { PageHeader } from "@/components/ui/page-header";
import { can } from "@/features/auth/permissions";
import { requireUser } from "@/features/auth/session";
import { RecipeCard } from "@/features/recipes/components/recipe-card";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "Rezepte" };

export default async function RecipesPage() {
  const user = await requireUser();
  if (!can(user, "club.view")) return <AccessDenied message="Rezepte sehen Mitglieder ab Prospect." />;

  const recipes = await db.recipe.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }] });
  const canEdit = can(user, "recipes.manage");

  return (
    <>
      <PageHeader
        title="Rezepte"
        description="Was man wofür braucht und was dabei herauskommt."
        actions={
          canEdit && (
            <LinkButton href="/rezepte/neu">
              <Plus className="size-4" /> Rezept
            </LinkButton>
          )
        }
      />
      {recipes.length === 0 ? (
        <EmptyState title="Noch keine Rezepte" icon={<FlaskConical className="size-8" />} />
      ) : (
        <div className="grid items-start gap-4 lg:grid-cols-2">
          {recipes.map((recipe) => (
            <RecipeCard key={recipe.id} recipe={recipe} canEdit={canEdit} />
          ))}
        </div>
      )}
    </>
  );
}
