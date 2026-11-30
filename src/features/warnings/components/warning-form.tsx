import type { WarningType } from "@/generated/prisma/enums";
import { ActionForm, Field, Input, Select, SubmitButton, Textarea } from "@/components/ui/form";
import type { ActionState } from "@/lib/action-state";
import { toDateInputValue } from "@/lib/dates";
import { WARNING_TYPE_LABELS, WARNING_TYPES } from "@/lib/labels";
import type { MemberOption } from "@/features/members/queries";

export function WarningForm({
  action,
  members,
  rules,
  warning,
  submitLabel,
}: {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
  members: MemberOption[];
  rules: string[];
  warning?: {
    memberId: string;
    type: WarningType;
    date: Date;
    rule: string | null;
    incident: string;
    statement: string | null;
    sanction: string | null;
  };
  submitLabel: string;
}) {
  return (
    <ActionForm action={action} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <Field name="memberId" label="Mitglied">
          <Select name="memberId" defaultValue={warning?.memberId ?? ""} required>
            <option value="" disabled>
              Mitglied wählen …
            </option>
            {members.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </Select>
        </Field>
        <Field name="type" label="Art" hint="Strike = schwerer Verstoß.">
          <Select name="type" defaultValue={warning?.type ?? "WARNING"}>
            {WARNING_TYPES.map((t) => (
              <option key={t} value={t}>
                {WARNING_TYPE_LABELS[t]}
              </option>
            ))}
          </Select>
        </Field>
        <Field name="date" label="Datum des Vorfalls">
          <Input name="date" type="date" defaultValue={toDateInputValue(warning?.date ?? new Date())} required />
        </Field>
      </div>
      <Field name="rule" label="Verstoß gegen (optional)" hint="Regel aus der Liste wählen oder frei eintragen.">
        <Input name="rule" list="rule-titles" defaultValue={warning?.rule ?? ""} maxLength={160} autoComplete="off" />
      </Field>
      <datalist id="rule-titles">
        {rules.map((r) => (
          <option key={r} value={r} />
        ))}
      </datalist>
      <Field name="incident" label="Was ist passiert?">
        <Textarea name="incident" defaultValue={warning?.incident} rows={4} maxLength={3000} required />
      </Field>
      <Field name="statement" label="Stellungnahme des Mitglieds (optional)">
        <Textarea name="statement" defaultValue={warning?.statement ?? ""} rows={3} maxLength={3000} />
      </Field>
      <Field name="sanction" label="Konsequenz (optional)" hint="Empfehlung des Sergeant at Arms oder Entscheidung der Church.">
        <Textarea name="sanction" defaultValue={warning?.sanction ?? ""} rows={2} maxLength={1000} />
      </Field>
      <SubmitButton>{submitLabel}</SubmitButton>
    </ActionForm>
  );
}
