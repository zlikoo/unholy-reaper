"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { actionError, actionSuccess, noPermission, validationError, type ActionState } from "@/lib/action-state";
import { formatMoney } from "@/lib/format";
import { isUniqueViolation } from "@/lib/prisma-errors";
import { formToObject } from "@/lib/validation";
import { collectChanges, describeChanges, logActivity } from "@/features/activity/log";
import { can } from "@/features/auth/permissions";
import { requireUser } from "@/features/auth/session";
import { priceCategorySchema, priceItemSchema } from "./schemas";

function revalidatePrices() {
  revalidatePath("/preisliste");
  revalidatePath("/preisliste/bearbeiten");
}

const money = (value: number | null) => (value === null ? "kein Preis" : formatMoney(value));
const legalLabel = (legal: boolean) => (legal ? "legal" : "illegal");

async function guard() {
  const user = await requireUser();
  return can(user, "prices.manage") ? user : null;
}

// ---------------------------------------------------------------- Einträge

export async function createPriceItemAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await guard();
  if (!user) return noPermission();

  const parsed = priceItemSchema.safeParse(formToObject(formData));
  if (!parsed.success) return validationError(parsed.error);
  const data = parsed.data;
  const category = await db.priceCategory.findUnique({ where: { id: data.categoryId } });
  if (!category) return actionError("Kategorie nicht gefunden.");

  const last = await db.priceItem.findFirst({ where: { categoryId: category.id }, orderBy: { sortOrder: "desc" } });
  // Das Häkchen gibt es nur in Kategorien mit Markierung legal/illegal
  const legal = category.showLegal ? data.legal : false;
  const item = await db.priceItem.create({ data: { ...data, legal, sortOrder: (last?.sortOrder ?? -1) + 1 } });
  await logActivity({
    userId: user.id,
    action: "price.create",
    entityType: "PRICES",
    entityId: item.id,
    summary: `„${item.name}“ in die Preisliste (${category.name}) aufgenommen: ${money(item.price)}${category.showLegal ? `, ${legalLabel(item.legal)}` : ""}`,
  });

  revalidatePrices();
  return actionSuccess(`„${item.name}“ hinzugefügt.`);
}

export async function updatePriceItemAction(itemId: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await guard();
  if (!user) return noPermission();

  const item = await db.priceItem.findUnique({ where: { id: itemId }, include: { category: true } });
  if (!item) return actionError("Eintrag nicht gefunden.");

  const parsed = priceItemSchema.safeParse(formToObject(formData));
  if (!parsed.success) return validationError(parsed.error);
  // Das Häkchen steht nur in Kategorien mit Markierung legal/illegal; sonst bleibt der alte Wert
  const data = { ...parsed.data, legal: item.category.showLegal ? parsed.data.legal : item.legal };

  let category = item.category;
  let sortOrder = item.sortOrder;
  if (data.categoryId !== item.categoryId) {
    const target = await db.priceCategory.findUnique({ where: { id: data.categoryId } });
    if (!target) return actionError("Kategorie nicht gefunden.");
    category = target;
    const last = await db.priceItem.findFirst({ where: { categoryId: target.id }, orderBy: { sortOrder: "desc" } });
    sortOrder = (last?.sortOrder ?? -1) + 1;
  }

  const changes = collectChanges({
    Name: [item.name, data.name],
    Preis: [money(item.price), money(data.price)],
    Munition: [item.ammo, data.ammo],
    Schuss: [item.rounds, data.rounds],
    Joule: [item.joule, data.joule],
    Reichweite: [item.range === null ? null : `${item.range} m`, data.range === null ? null : `${data.range} m`],
    Status: [legalLabel(item.legal), legalLabel(data.legal)],
    Kategorie: [item.category.name, category.name],
  });
  if (Object.keys(changes).length === 0) return actionSuccess("Keine Änderung.");

  await db.priceItem.update({ where: { id: item.id }, data: { ...data, sortOrder } });
  const onlyPrice = Object.keys(changes).length === 1 && changes.Preis;
  await logActivity({
    userId: user.id,
    action: onlyPrice ? "price.price" : "price.update",
    entityType: "PRICES",
    entityId: item.id,
    summary: onlyPrice
      ? `Preis von „${data.name}“ geändert: ${changes.Preis[0]} → ${changes.Preis[1]}`
      : `Preisliste „${data.name}“ bearbeitet: ${describeChanges(changes)}`,
    changes,
  });

  revalidatePrices();
  return actionSuccess("Gespeichert.");
}

export async function deletePriceItemAction(itemId: string): Promise<ActionState> {
  const user = await guard();
  if (!user) return noPermission();

  const item = await db.priceItem.findUnique({ where: { id: itemId }, include: { category: true } });
  if (!item) return actionError("Eintrag nicht gefunden.");

  await db.priceItem.delete({ where: { id: item.id } });
  await logActivity({
    userId: user.id,
    action: "price.delete",
    entityType: "PRICES",
    entityId: item.id,
    summary: `„${item.name}“ aus der Preisliste (${item.category.name}) entfernt`,
  });

  revalidatePrices();
  return actionSuccess("Entfernt.");
}

export async function movePriceItemAction(itemId: string, direction: "up" | "down"): Promise<ActionState> {
  const user = await guard();
  if (!user) return noPermission();

  const item = await db.priceItem.findUnique({ where: { id: itemId } });
  if (!item) return actionError("Eintrag nicht gefunden.");
  const neighbor = await db.priceItem.findFirst({
    where: { categoryId: item.categoryId, sortOrder: direction === "up" ? { lt: item.sortOrder } : { gt: item.sortOrder } },
    orderBy: { sortOrder: direction === "up" ? "desc" : "asc" },
  });
  if (!neighbor) return actionSuccess();
  await db.$transaction([
    db.priceItem.update({ where: { id: item.id }, data: { sortOrder: neighbor.sortOrder } }),
    db.priceItem.update({ where: { id: neighbor.id }, data: { sortOrder: item.sortOrder } }),
  ]);

  revalidatePrices();
  return actionSuccess();
}

// ---------------------------------------------------------------- Kategorien

export async function createPriceCategoryAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await guard();
  if (!user) return noPermission();

  const parsed = priceCategorySchema.safeParse(formToObject(formData));
  if (!parsed.success) return validationError(parsed.error);

  const last = await db.priceCategory.findFirst({ orderBy: { sortOrder: "desc" } });
  try {
    const category = await db.priceCategory.create({ data: { name: parsed.data.name, sortOrder: (last?.sortOrder ?? -1) + 1 } });
    await logActivity({
      userId: user.id,
      action: "price.category.create",
      entityType: "PRICES",
      entityId: category.id,
      summary: `Kategorie „${category.name}“ in der Preisliste angelegt`,
    });
  } catch (error) {
    if (isUniqueViolation(error)) return actionError("Diese Kategorie gibt es schon.", { name: ["Bereits vorhanden."] });
    throw error;
  }

  revalidatePrices();
  return actionSuccess("Kategorie angelegt.");
}

export async function renamePriceCategoryAction(categoryId: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await guard();
  if (!user) return noPermission();

  const category = await db.priceCategory.findUnique({ where: { id: categoryId } });
  if (!category) return actionError("Kategorie nicht gefunden.");
  const parsed = priceCategorySchema.safeParse(formToObject(formData));
  if (!parsed.success) return validationError(parsed.error);
  if (parsed.data.name === category.name) return actionSuccess("Keine Änderung.");

  try {
    await db.priceCategory.update({ where: { id: category.id }, data: { name: parsed.data.name } });
  } catch (error) {
    if (isUniqueViolation(error)) return actionError("Diese Kategorie gibt es schon.", { name: ["Bereits vorhanden."] });
    throw error;
  }
  await logActivity({
    userId: user.id,
    action: "price.category.rename",
    entityType: "PRICES",
    entityId: category.id,
    summary: `Kategorie „${category.name}“ umbenannt in „${parsed.data.name}“`,
  });

  revalidatePrices();
  return actionSuccess("Umbenannt.");
}

/** Markierung legal/illegal für eine Kategorie ein- oder ausschalten (z. B. nur Pistolen und Schrot). */
export async function togglePriceCategoryLegalAction(categoryId: string): Promise<ActionState> {
  const user = await guard();
  if (!user) return noPermission();

  const category = await db.priceCategory.findUnique({ where: { id: categoryId } });
  if (!category) return actionError("Kategorie nicht gefunden.");
  const showLegal = !category.showLegal;
  await db.priceCategory.update({ where: { id: category.id }, data: { showLegal } });
  await logActivity({
    userId: user.id,
    action: "price.category.legal",
    entityType: "PRICES",
    entityId: category.id,
    summary: `Kategorie „${category.name}“: Markierung legal/illegal ${showLegal ? "eingeschaltet" : "ausgeschaltet"}`,
  });

  revalidatePrices();
  return actionSuccess(showLegal ? "Markierung eingeschaltet." : "Markierung ausgeschaltet.");
}

export async function deletePriceCategoryAction(categoryId: string): Promise<ActionState> {
  const user = await guard();
  if (!user) return noPermission();

  const category = await db.priceCategory.findUnique({ where: { id: categoryId }, include: { _count: { select: { items: true } } } });
  if (!category) return actionError("Kategorie nicht gefunden.");
  if (category._count.items > 0) return actionError("Erst alle Einträge der Kategorie entfernen oder verschieben.");

  await db.priceCategory.delete({ where: { id: category.id } });
  await logActivity({
    userId: user.id,
    action: "price.category.delete",
    entityType: "PRICES",
    entityId: category.id,
    summary: `Kategorie „${category.name}“ aus der Preisliste gelöscht`,
  });

  revalidatePrices();
  return actionSuccess("Kategorie gelöscht.");
}

export async function movePriceCategoryAction(categoryId: string, direction: "up" | "down"): Promise<ActionState> {
  const user = await guard();
  if (!user) return noPermission();

  const category = await db.priceCategory.findUnique({ where: { id: categoryId } });
  if (!category) return actionError("Kategorie nicht gefunden.");
  const neighbor = await db.priceCategory.findFirst({
    where: { sortOrder: direction === "up" ? { lt: category.sortOrder } : { gt: category.sortOrder } },
    orderBy: { sortOrder: direction === "up" ? "desc" : "asc" },
  });
  if (!neighbor) return actionSuccess();
  await db.$transaction([
    db.priceCategory.update({ where: { id: category.id }, data: { sortOrder: neighbor.sortOrder } }),
    db.priceCategory.update({ where: { id: neighbor.id }, data: { sortOrder: category.sortOrder } }),
  ]);

  revalidatePrices();
  return actionSuccess();
}
