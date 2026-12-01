import type { WeaponKind } from "@/generated/prisma/enums";

// Gleiche Regeln wie in der Migration. Munition: ACP, NATO, Schrot (nicht Schrotflinte) usw.
const AMMO = /munition|ammo|patrone|magazin|acp|nato|kaliber|schrot(?!flinte)/i;
// Ausrüstung: Molotovs, Granaten, Westen, Nagelbänder, Dietriche und andere Geräte
const GEAR = new RegExp(
  [
    "molotov|granate|grenade(?!\\s*launcher)|rohrbombe|pipe\\s*bomb|haftbombe|klebebombe|sticky\\s*bomb|bz.?gas|tränengas|tear\\s*gas",
    "leuchtfackel|flare(?!\\s*gun)|weste|armou?r|kevlar|fallschirm|parachute",
    "gerät|nagelb|spike|laptop|tablet|dietrich|lockpick|bohrer|drill|thermit|tracker|peilsender|störsender|jammer|fernglas|nachtsicht|kabelbinder|handschelle",
  ].join("|"),
  "i",
);

/** Vorschlag für die Art anhand des Namens, z. B. "45 ACP" → Munition, "Molotov" → Ausrüstung. */
export function guessWeaponKind(name: string): WeaponKind | null {
  if (AMMO.test(name)) return "AMMO";
  if (GEAR.test(name)) return "GEAR";
  return null;
}
