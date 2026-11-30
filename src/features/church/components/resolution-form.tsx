import { ActionForm, Field, Input, Select, SubmitButton, Textarea } from "@/components/ui/form";
import type { ActionState } from "@/lib/action-state";
import { MAJORITY_LABELS } from "@/lib/labels";

export function ResolutionForm({ action, present }: { action: (state: ActionState, formData: FormData) => Promise<ActionState>; present: number }) {
  return (
    <ActionForm action={action} resetOnSuccess className="space-y-4">
      <Field name="title" label="Beschluss">
        <Input name="title" maxLength={160} placeholder="z. B. Rookie wird Prospect" required />
      </Field>
      <Field name="description" label="Details (optional)">
        <Textarea name="description" rows={2} maxLength={2000} />
      </Field>
      <Field name="majority" label="Erforderliche Mehrheit" hint="Einfach: mehr Ja als Nein. Zweidrittel: mindestens zwei Drittel der Ja- und Nein-Stimmen sind Ja. Enthaltungen zählen nie mit.">
        <Select name="majority" defaultValue="SIMPLE">
          <option value="SIMPLE">{MAJORITY_LABELS.SIMPLE}</option>
          <option value="TWO_THIRDS">{MAJORITY_LABELS.TWO_THIRDS}</option>
        </Select>
      </Field>
      <div className="grid grid-cols-3 gap-3">
        <Field name="votesYes" label="Ja">
          <Input name="votesYes" type="number" min={0} max={500} inputMode="numeric" defaultValue={0} />
        </Field>
        <Field name="votesNo" label="Nein">
          <Input name="votesNo" type="number" min={0} max={500} inputMode="numeric" defaultValue={0} />
        </Field>
        <Field name="votesAbstain" label="Enthaltung">
          <Input name="votesAbstain" type="number" min={0} max={500} inputMode="numeric" defaultValue={0} />
        </Field>
      </div>
      {present > 0 && <p className="text-xs text-ash">Laut Anwesenheitsliste sind {present} Mitglieder anwesend.</p>}
      <SubmitButton>Beschluss eintragen</SubmitButton>
    </ActionForm>
  );
}
