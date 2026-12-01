import "server-only";
import type { WeaponKind } from "@/generated/prisma/enums";
import { db } from "@/lib/db";
import { guessWeaponKind } from "./kind";

/** Sortiert Munition nach Familie (ACP, NATO, Schrot, Rest) und Kaliber, sonst alphabetisch. */
export function compareWeaponNames(kind: WeaponKind, a: string, b: string) {
  if (kind === "AMMO") {
    const family = (n: string) => (/acp/i.test(n) ? 0 : /nato/i.test(n) ? 1 : /schrot/i.test(n) ? 2 : 3);
    const caliber = (n: string) => Number.parseFloat(n.replace(",", ".")) || Number.POSITIVE_INFINITY;
    return family(a) - family(b) || caliber(a) - caliber(b) || a.localeCompare(b, "de");
  }
  return a.localeCompare(b, "de");
}

/** Vorschläge für die Bezeichnung: Einträge der Preisliste und schon verwendete Namen, je Art. */
export async function getWeaponNameSuggestions(): Promise<Record<WeaponKind, string[]>> {
  const [items, used] = await Promise.all([
    db.priceItem.findMany({ select: { name: true, category: { select: { name: true } } } }),
    db.weapon.findMany({ distinct: ["name"], select: { name: true, kind: true } }),
  ]);
  const sets: Record<WeaponKind, Set<string>> = { WEAPON: new Set(), AMMO: new Set(), GEAR: new Set() };
  for (const item of items) {
    const kind: WeaponKind = /ammo|munition/i.test(item.category.name) ? "AMMO" : (guessWeaponKind(item.name) ?? "WEAPON");
    sets[kind].add(item.name);
  }
  for (const w of used) sets[w.kind].add(w.name);
  const sorted = (kind: WeaponKind) => [...sets[kind]].sort((a, b) => compareWeaponNames(kind, a, b));
  return { WEAPON: sorted("WEAPON"), AMMO: sorted("AMMO"), GEAR: sorted("GEAR") };
}
