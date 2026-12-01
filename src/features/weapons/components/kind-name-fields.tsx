"use client";

import { useState } from "react";
import type { WeaponKind } from "@/generated/prisma/enums";
import { Field, Input } from "@/components/ui/form";
import { WEAPON_KIND_LABELS, WEAPON_KINDS } from "@/lib/labels";
import { cn } from "@/lib/utils";
import { guessWeaponKind } from "../kind";

export type NameSuggestions = Record<WeaponKind, string[]>;

const PLACEHOLDERS: Record<WeaponKind, string> = {
  WEAPON: "z. B. Pistole .50",
  AMMO: "z. B. 45 ACP",
  GEAR: "z. B. Molotov",
};

const HINTS: Partial<Record<WeaponKind, string>> = {
  AMMO: "Variante wählen oder eintippen, z. B. 45 ACP, 556 NATO, 65 Schrot.",
  GEAR: "Z. B. Molotov, Rauchgranate, Nagelband, Schutzweste. Neues einfach eintragen, es steht beim nächsten Mal als Vorschlag da.",
};

/**
 * Art (Waffe, Munition, Ausrüstung) als drei Knöpfe und die Bezeichnung mit Vorschlägen
 * passend zur Art (z. B. 25 ACP, 556 NATO, 65 Schrot). Tippt man "45 ACP", springt die Art
 * auf Munition, solange man sie nicht selbst gewählt hat.
 */
export function KindNameFields({ suggestions, defaultKind = "WEAPON", defaultName = "" }: { suggestions: NameSuggestions; defaultKind?: WeaponKind; defaultName?: string }) {
  const [kind, setKind] = useState<WeaponKind>(defaultKind);
  const [chosen, setChosen] = useState(false);
  const listId = `weapon-names-${kind}`;

  return (
    <>
      <fieldset className="space-y-1.5">
        <legend className="mb-1.5 block text-sm font-medium text-ash">Art</legend>
        <div className="grid grid-cols-3 gap-2" role="radiogroup">
          {WEAPON_KINDS.map((k) => (
            <label
              key={k}
              className={cn(
                "flex h-10 cursor-pointer items-center justify-center rounded-md border text-sm font-medium transition-colors",
                "has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-blood-bright",
                kind === k ? "border-blood-bright bg-blood/20 text-bone" : "border-line text-ash hover:border-ash/50 hover:text-bone",
              )}
            >
              <input
                type="radio"
                name="kind"
                value={k}
                checked={kind === k}
                onChange={() => {
                  setKind(k);
                  setChosen(true);
                }}
                className="sr-only"
              />
              {WEAPON_KIND_LABELS[k]}
            </label>
          ))}
        </div>
      </fieldset>
      <Field name="name" label="Bezeichnung" hint={HINTS[kind]}>
        <Input
          name="name"
          defaultValue={defaultName}
          list={listId}
          placeholder={PLACEHOLDERS[kind]}
          maxLength={80}
          autoComplete="off"
          required
          onChange={(e) => {
            if (chosen) return;
            // Erst die bekannten Namen (Preisliste, Lager), dann die Regel (ACP, NATO, Schrot …)
            const typed = e.target.value.trim().toLowerCase();
            const known = WEAPON_KINDS.find((k) => suggestions[k].some((n) => n.toLowerCase() === typed));
            setKind(known ?? guessWeaponKind(e.target.value) ?? "WEAPON");
          }}
        />
      </Field>
      {WEAPON_KINDS.map((k) => (
        <datalist key={k} id={`weapon-names-${k}`}>
          {suggestions[k].map((name) => (
            <option key={name} value={name} />
          ))}
        </datalist>
      ))}
    </>
  );
}
