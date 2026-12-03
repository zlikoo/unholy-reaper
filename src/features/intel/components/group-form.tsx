"use client";

import { useState } from "react";
import { ActionForm, Checkbox, Field, Input, Select, SubmitButton, Textarea } from "@/components/ui/form";
import type { ActionState } from "@/lib/action-state";
import { INTEL_GROUP_KIND_LABELS, INTEL_GROUP_KINDS, INTEL_RELATION_LABELS, INTEL_RELATIONS, INTEL_RINGS } from "@/lib/labels";
import { Swatch } from "./swatch";

type Action = (state: ActionState, formData: FormData) => Promise<ActionState>;
export type GroupFormValues = {
  name: string;
  kind: string;
  relation: string;
  color: string;
  color2: string | null;
  leader: string | null;
  area: string | null;
  notes: string | null;
  ringWeapons: boolean;
  ringDrugs: boolean;
  ringFence: boolean;
};

const colorInput =
  "h-10 w-16 cursor-pointer rounded-md border border-line bg-ink p-1 [&::-webkit-color-swatch-wrapper]:p-0 [&::-webkit-color-swatch]:rounded [&::-webkit-color-swatch]:border-0";

export function GroupForm({ action, group, submitLabel }: { action: Action; group?: GroupFormValues; submitLabel: string }) {
  const [color, setColor] = useState(group?.color ?? "#9333ea");
  const [useColor2, setUseColor2] = useState(Boolean(group?.color2));
  const [color2, setColor2] = useState(group?.color2 ?? "#2563eb");

  return (
    <ActionForm action={action} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field name="name" label="Name">
          <Input name="name" defaultValue={group?.name} maxLength={60} required placeholder="z. B. 36th, Grove, Lost Souls MC" />
        </Field>
        <Field name="kind" label="Art">
          <Select name="kind" defaultValue={group?.kind ?? "GANG"}>
            {INTEL_GROUP_KINDS.map((k) => (
              <option key={k} value={k}>
                {INTEL_GROUP_KIND_LABELS[k]}
              </option>
            ))}
          </Select>
        </Field>
        <Field name="relation" label="Verhältnis zu uns">
          <Select name="relation" defaultValue={group?.relation ?? "NEUTRAL"}>
            {INTEL_RELATIONS.map((r) => (
              <option key={r} value={r}>
                {INTEL_RELATION_LABELS[r]}
              </option>
            ))}
          </Select>
        </Field>
        <fieldset className="space-y-1.5">
          <legend className="mb-1.5 text-sm font-medium text-ash">Farbe auf der Karte</legend>
          <div className="flex flex-wrap items-center gap-3">
            <input type="color" name="color" value={color} onChange={(e) => setColor(e.target.value)} className={colorInput} aria-label="Farbe" />
            <label className="flex items-center gap-2 text-sm text-bone">
              <input
                type="checkbox"
                name="useColor2"
                checked={useColor2}
                onChange={(e) => setUseColor2(e.target.checked)}
                className="size-4 rounded border-line bg-ink accent-blood"
              />
              Zweite Farbe
            </label>
            {useColor2 && (
              <input type="color" name="color2" value={color2} onChange={(e) => setColor2(e.target.value)} className={colorInput} aria-label="Zweite Farbe" />
            )}
            <span className="flex items-center gap-2 text-xs text-ash">
              <Swatch color={color} color2={useColor2 ? color2 : null} className="size-6" />
              {useColor2 ? "Turf wird gestreift" : "Vorschau"}
            </span>
          </div>
        </fieldset>
        {group && (
          <Field name="relationReason" label="Grund, falls du das Verhältnis änderst" hint="Steht dann im Verlauf der Kartei.">
            <Input name="relationReason" maxLength={300} placeholder="z. B. Überfall an der Tanke" />
          </Field>
        )}
        <fieldset className={group ? "" : "sm:col-span-2"}>
          <legend className="mb-1.5 text-sm font-medium text-ash">Ringe</legend>
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            {INTEL_RINGS.map((r) => (
              <Checkbox key={r.key} name={r.key} label={r.label} defaultChecked={group?.[r.key]} />
            ))}
          </div>
        </fieldset>
        <Field name="leader" label="Anführer" hint="optional">
          <Input name="leader" defaultValue={group?.leader ?? ""} maxLength={80} />
        </Field>
        <Field name="area" label="Gebiet in Worten" hint="optional, z. B. Davis, Rancho">
          <Input name="area" defaultValue={group?.area ?? ""} maxLength={160} />
        </Field>
      </div>
      <Field name="notes" label="Notizen" hint="Erkennungsmerkmale, Fahrzeuge, Treffpunkte, Vorgeschichte …">
        <Textarea name="notes" defaultValue={group?.notes ?? ""} rows={5} maxLength={4000} />
      </Field>
      <SubmitButton>{submitLabel}</SubmitButton>
    </ActionForm>
  );
}
