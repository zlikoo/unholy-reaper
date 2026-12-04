import type { Role } from "@/generated/prisma/enums";
import { ActionForm, Checkbox, Field, Input, Select, SubmitButton, Textarea } from "@/components/ui/form";
import type { ActionState } from "@/lib/action-state";
import { toDateInputValue } from "@/lib/dates";
import { formatDate } from "@/lib/format";
import { ROLE_LABELS, ROLES } from "@/lib/labels";

type LockerDefaults = {
  name: string;
  number: string | null;
  location: string | null;
  ownerId: string | null;
  paidAt: Date | null;
  notes: string | null;
  hasCode: boolean;
  roles: Role[];
};

export function LockerForm({
  action,
  locker,
  currentRole,
  members,
  defaultOwnerId,
  canSetPaid,
  submitLabel,
}: {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
  locker?: LockerDefaults;
  currentRole: Role;
  /** Mitglieder für die Besitzer-Auswahl */
  members: { id: string; label: string }[];
  /** Vorauswahl beim Anlegen (man selbst) */
  defaultOwnerId?: string;
  /** „Bezahlt am“ ändern dürfen nur der Besitzer selbst (und Admins). */
  canSetPaid: boolean;
  submitLabel: string;
}) {
  const selectable = ROLES.filter((r) => r !== "HANGAROUND");
  const defaultRoles = locker?.roles ?? ["PRESIDENT", "VICE_PRESIDENT", "SERGEANT_AT_ARMS", currentRole];

  return (
    <ActionForm action={action} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field name="name" label="Name" hint="Z. B. was drin ist oder wofür es da ist.">
          <Input name="name" defaultValue={locker?.name} placeholder="z. B. Moonshine / Maische" maxLength={60} required />
        </Field>
        <Field name="number" label="Schließfachnummer">
          <Input name="number" defaultValue={locker?.number ?? ""} placeholder="z. B. 84043155" maxLength={20} required />
        </Field>
        <Field name="ownerId" label="Besitzer" hint="Auf wen das Fach läuft. Nur er oder sie trägt die Miete ein.">
          <Select name="ownerId" defaultValue={locker ? (locker.ownerId ?? "") : (defaultOwnerId ?? "")}>
            <option value="">– noch keiner –</option>
            {members.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </Select>
        </Field>
        {canSetPaid ? (
          <Field name="paidAt" label="Bezahlt am" hint="Die Miete gilt 14 Tage. Leer lassen, wenn unbekannt.">
            <Input name="paidAt" type="date" defaultValue={locker?.paidAt ? toDateInputValue(locker.paidAt) : ""} />
          </Field>
        ) : (
          <div className="text-sm">
            <p className="mb-1.5 font-medium text-ash">Bezahlt am</p>
            <p className="flex h-10 items-center text-bone">{locker?.paidAt ? formatDate(locker.paidAt) : "–"}</p>
            <p className="mt-1 text-xs text-ash">Trägt der Besitzer selbst ein.</p>
          </div>
        )}
        <Field name="location" label="Standort" className="sm:col-span-2">
          <Input name="location" defaultValue={locker?.location ?? ""} placeholder="z. B. Clubhaus Sandy Shores, Keller" maxLength={120} />
        </Field>
        <Field
          name="code"
          label="PIN"
          hint={locker?.hasCode ? "Leer lassen = unverändert." : "Ziffern und/oder Buchstaben, z. B. 0000."}
        >
          <Input
            name="code"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            maxLength={20}
            placeholder={locker?.hasCode ? "••••" : ""}
            required={!locker?.hasCode}
          />
        </Field>
      </div>

      <Field name="roles" label="Wer darf das Fach sehen?" hint="President, Vice President und Admins sehen immer alle Fächer, der Besitzer immer sein eigenes. Hangarounds nie.">
        <div className="grid gap-2 rounded-md border border-line bg-ink/40 p-3 sm:grid-cols-2">
          {selectable.map((role) =>
            role === "PRESIDENT" || role === "VICE_PRESIDENT" ? (
              <Checkbox key={role} name="roles-display" label={ROLE_LABELS[role]} defaultChecked disabled description="immer" />
            ) : (
              <Checkbox key={role} name="roles" value={role} label={ROLE_LABELS[role]} defaultChecked={defaultRoles.includes(role)} />
            ),
          )}
        </div>
      </Field>

      <Field name="notes" label="Notizen">
        <Textarea name="notes" defaultValue={locker?.notes ?? ""} rows={3} maxLength={1000} />
      </Field>
      <SubmitButton>{submitLabel}</SubmitButton>
    </ActionForm>
  );
}
