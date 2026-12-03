"use client";

import { ActionForm, Checkbox, Field, Input, Select, SubmitButton, Textarea } from "@/components/ui/form";
import type { ActionState } from "@/lib/action-state";
import { toDateInputValue } from "@/lib/dates";
import {
  INTEL_DANGER_LABELS,
  INTEL_DANGERS,
  INTEL_INCIDENT_TYPE_LABELS,
  INTEL_INCIDENT_TYPES,
  INTEL_PERSON_STATUS_LABELS,
  INTEL_PERSON_STATUSES,
} from "@/lib/labels";

type Action = (state: ActionState, formData: FormData) => Promise<ActionState>;

const ROLES = ["Anführer", "Vize", "Member", "Prospect", "Dealer", "Schütze", "Fahrer", "Kontakt"];

export type PersonValues = {
  name: string;
  nickname: string | null;
  role: string | null;
  phone: string | null;
  vehicles: string | null;
  status: string;
  danger: string;
  imageUrl: string | null;
  notes: string | null;
  confidential: boolean;
};

export function PersonForm({ action, person, idPrefix }: { action: Action; person?: PersonValues; idPrefix: string }) {
  const id = (name: string) => `${idPrefix}-${name}`;
  return (
    <ActionForm action={action} className="space-y-4" resetOnSuccess={!person}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field name="name" htmlFor={id("name")} label="Name">
          <Input name="name" id={id("name")} defaultValue={person?.name} maxLength={80} required />
        </Field>
        <Field name="nickname" htmlFor={id("nickname")} label="Spitzname" hint="optional">
          <Input name="nickname" id={id("nickname")} defaultValue={person?.nickname ?? ""} maxLength={60} />
        </Field>
        <Field name="role" htmlFor={id("role")} label="Rolle" hint="optional">
          <Input name="role" id={id("role")} defaultValue={person?.role ?? ""} maxLength={60} list="intel-roles" />
        </Field>
        <Field name="phone" htmlFor={id("phone")} label="Telefon" hint="optional">
          <Input name="phone" id={id("phone")} defaultValue={person?.phone ?? ""} maxLength={40} inputMode="tel" />
        </Field>
        <Field name="status" htmlFor={id("status")} label="Status">
          <Select name="status" id={id("status")} defaultValue={person?.status ?? "ACTIVE"}>
            {INTEL_PERSON_STATUSES.map((s) => (
              <option key={s} value={s}>
                {INTEL_PERSON_STATUS_LABELS[s]}
              </option>
            ))}
          </Select>
        </Field>
        <Field name="danger" htmlFor={id("danger")} label="Gefahr">
          <Select name="danger" id={id("danger")} defaultValue={person?.danger ?? "MEDIUM"}>
            {INTEL_DANGERS.map((d) => (
              <option key={d} value={d}>
                {INTEL_DANGER_LABELS[d]}
              </option>
            ))}
          </Select>
        </Field>
        <Field name="imageUrl" htmlFor={id("imageUrl")} label="Foto (Link)" hint="Bild-Link, z. B. von Imgur. Ohne Foto erscheint „Unbekannt“." className="sm:col-span-2">
          <Input name="imageUrl" id={id("imageUrl")} defaultValue={person?.imageUrl ?? ""} type="url" placeholder="https://…" maxLength={500} />
        </Field>
        <Field name="vehicles" htmlFor={id("vehicles")} label="Fahrzeuge und Kennzeichen" hint="optional, z. B. schwarzer Buffalo, LS 4421" className="sm:col-span-2">
          <Input name="vehicles" id={id("vehicles")} defaultValue={person?.vehicles ?? ""} maxLength={300} />
        </Field>
      </div>
      <Field name="notes" htmlFor={id("notes")} label="Notizen" hint="optional">
        <Textarea name="notes" id={id("notes")} defaultValue={person?.notes ?? ""} rows={3} maxLength={2000} />
      </Field>
      <Checkbox name="confidential" id={id("confidential")} label="Vertraulich" description="Nur der Vorstand sieht diese Person." defaultChecked={person?.confidential} />
      <SubmitButton>{person ? "Speichern" : "Eintragen"}</SubmitButton>
      <datalist id="intel-roles">
        {ROLES.map((r) => (
          <option key={r} value={r} />
        ))}
      </datalist>
    </ActionForm>
  );
}

export type PurchaseValues = { date: Date; item: string; quantity: number; price: number; notes: string | null; confidential: boolean };

export function PurchaseForm({ action, purchase, items, idPrefix }: { action: Action; purchase?: PurchaseValues; items: string[]; idPrefix: string }) {
  const id = (name: string) => `${idPrefix}-${name}`;
  return (
    <ActionForm action={action} className="space-y-4" resetOnSuccess={!purchase}>
      <div className="grid gap-4 sm:grid-cols-4">
        <Field name="item" htmlFor={id("item")} label="Was" className="sm:col-span-2">
          <Input name="item" id={id("item")} defaultValue={purchase?.item} maxLength={80} required list="intel-items" placeholder="z. B. AMK 47, 45 ACP" />
        </Field>
        <Field name="quantity" htmlFor={id("quantity")} label="Menge">
          <Input name="quantity" id={id("quantity")} defaultValue={purchase?.quantity ?? 1} inputMode="numeric" required />
        </Field>
        <Field name="price" htmlFor={id("price")} label="Preis gesamt in $">
          <Input name="price" id={id("price")} defaultValue={purchase?.price} inputMode="numeric" required placeholder="z. B. 25.000" />
        </Field>
        <Field name="date" htmlFor={id("date")} label="Datum">
          <Input name="date" id={id("date")} type="date" defaultValue={toDateInputValue(purchase?.date ?? new Date())} required />
        </Field>
        <Field name="notes" htmlFor={id("notes")} label="Notiz" hint="optional" className="sm:col-span-3">
          <Input name="notes" id={id("notes")} defaultValue={purchase?.notes ?? ""} maxLength={300} />
        </Field>
      </div>
      <Checkbox name="confidential" id={id("confidential")} label="Vertraulich" description="Nur der Vorstand sieht diesen Ankauf." defaultChecked={purchase?.confidential} />
      <SubmitButton>{purchase ? "Speichern" : "Eintragen"}</SubmitButton>
      <datalist id="intel-items">
        {items.map((i) => (
          <option key={i} value={i} />
        ))}
      </datalist>
    </ActionForm>
  );
}

export type IncidentValues = {
  date: Date;
  type: string;
  title: string;
  description: string | null;
  involved: string | null;
  consequences: string | null;
  confidential: boolean;
};

export function IncidentForm({ action, incident, canConfidential, idPrefix }: { action: Action; incident?: IncidentValues; canConfidential: boolean; idPrefix: string }) {
  const id = (name: string) => `${idPrefix}-${name}`;
  return (
    <ActionForm action={action} className="space-y-4" resetOnSuccess={!incident}>
      <div className="grid gap-4 sm:grid-cols-4">
        <Field name="type" htmlFor={id("type")} label="Art">
          <Select name="type" id={id("type")} defaultValue={incident?.type === "RELATION" ? "OTHER" : (incident?.type ?? "BEEF")}>
            {INTEL_INCIDENT_TYPES.map((t) => (
              <option key={t} value={t}>
                {INTEL_INCIDENT_TYPE_LABELS[t]}
              </option>
            ))}
          </Select>
        </Field>
        <Field name="date" htmlFor={id("date")} label="Datum">
          <Input name="date" id={id("date")} type="date" defaultValue={toDateInputValue(incident?.date ?? new Date())} required />
        </Field>
        <Field name="title" htmlFor={id("title")} label="Was ist passiert" className="sm:col-span-2">
          <Input name="title" id={id("title")} defaultValue={incident?.title} maxLength={120} required placeholder="z. B. Schießerei an der Tanke in Davis" />
        </Field>
      </div>
      <Field name="description" htmlFor={id("description")} label="Ablauf" hint="optional">
        <Textarea name="description" id={id("description")} defaultValue={incident?.description ?? ""} rows={3} maxLength={3000} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field name="involved" htmlFor={id("involved")} label="Beteiligte" hint="optional, beide Seiten">
          <Input name="involved" id={id("involved")} defaultValue={incident?.involved ?? ""} maxLength={500} />
        </Field>
        <Field name="consequences" htmlFor={id("consequences")} label="Folgen" hint="optional">
          <Input name="consequences" id={id("consequences")} defaultValue={incident?.consequences ?? ""} maxLength={500} />
        </Field>
      </div>
      {canConfidential && (
        <Checkbox name="confidential" id={id("confidential")} label="Vertraulich" description="Nur der Vorstand sieht diesen Vorfall." defaultChecked={incident?.confidential} />
      )}
      <SubmitButton>{incident ? "Speichern" : "Melden"}</SubmitButton>
    </ActionForm>
  );
}
