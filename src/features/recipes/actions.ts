"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { actionError, noPermission, validationError, type ActionState } from "@/lib/action-state";
import { formatMoney } from "@/lib/format";
import { isUniqueViolation } from "@/lib/prisma-errors";
import { formToObject } from "@/lib/validation";
import { collectChanges, describeChanges, logActivity } from "@/features/activity/log";
import { can } from "@/features/auth/permissions";
import { requireUser } from "@/features/auth/session";
import { recipeSchema } from "./schemas";

const taken = () => actionError("Ein Rezept mit diesem Namen gibt es schon.", { name: ["Bereits vorhanden."] });

export async function createRecipeAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  if (!can(user, "recipes.manage")) return noPermission();

  const parsed = recipeSchema.safeParse(formToObject(formData));
  if (!parsed.success) return validationError(parsed.error);

  const last = await db.recipe.findFirst({ orderBy: { sortOrder: "desc" } });
  let recipe;
  try {
    recipe = await db.recipe.create({ data: { ...parsed.data, sortOrder: (last?.sortOrder ?? -1) + 1 } });
  } catch (error) {
    if (isUniqueViolation(error)) return taken();
    throw error;
  }
  await logActivity({ userId: user.id, action: "recipe.create", entityType: "RECIPES", entityId: recipe.id, summary: `Rezept „${recipe.name}“ angelegt` });

  revalidatePath("/rezepte");
  redirect(`/rezepte#${recipe.id}`);
}

export async function updateRecipeAction(recipeId: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  if (!can(user, "recipes.manage")) return noPermission();

  const recipe = await db.recipe.findUnique({ where: { id: recipeId } });
  if (!recipe) return actionError("Rezept nicht gefunden.");
  const parsed = recipeSchema.safeParse(formToObject(formData));
  if (!parsed.success) return validationError(parsed.error);
  const data = parsed.data;

  try {
    await db.recipe.update({ where: { id: recipe.id }, data });
  } catch (error) {
    if (isUniqueViolation(error)) return taken();
    throw error;
  }
  const money = (v: number | null) => (v === null ? null : formatMoney(v));
  const changes = collectChanges({
    Name: [recipe.name, data.name],
    Menge: [recipe.output, data.output],
    Einheit: [recipe.outputUnit, data.outputUnit],
    "Erlös pro Stück": [money(recipe.salePrice), money(data.salePrice)],
    Abnehmer: [recipe.buyer, data.buyer],
    Schritte: [recipe.steps, data.steps],
    Hinweise: [recipe.notes, data.notes],
  });
  if (Object.keys(changes).length > 0) {
    await logActivity({
      userId: user.id,
      action: "recipe.update",
      entityType: "RECIPES",
      entityId: recipe.id,
      summary: `Rezept „${data.name}“ bearbeitet: ${describeChanges(changes)}`,
      changes,
    });
  }

  revalidatePath("/rezepte");
  redirect(`/rezepte#${recipe.id}`);
}

export async function deleteRecipeAction(recipeId: string): Promise<ActionState> {
  const user = await requireUser();
  if (!can(user, "recipes.manage")) return noPermission();

  const recipe = await db.recipe.findUnique({ where: { id: recipeId } });
  if (!recipe) return actionError("Rezept nicht gefunden.");
  await db.recipe.delete({ where: { id: recipe.id } });
  await logActivity({ userId: user.id, action: "recipe.delete", entityType: "RECIPES", entityId: recipe.id, summary: `Rezept „${recipe.name}“ gelöscht` });

  revalidatePath("/rezepte");
  redirect("/rezepte");
}
