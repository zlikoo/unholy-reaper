import { ActionForm, Field, Input, SubmitButton, Textarea } from "@/components/ui/form";
import type { ActionState } from "@/lib/action-state";
import { toDateTimeInputValue } from "@/lib/dates";

export function MeetingForm({
  action,
  meeting,
  submitLabel,
}: {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
  meeting?: { title: string; date: Date; location: string | null; minutes: string | null };
  submitLabel: string;
}) {
  return (
    <ActionForm action={action} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <Field name="title" label="Titel">
          <Input name="title" defaultValue={meeting?.title ?? "Church"} maxLength={80} required />
        </Field>
        <Field name="date" label="Datum und Uhrzeit">
          <Input name="date" type="datetime-local" defaultValue={toDateTimeInputValue(meeting?.date ?? new Date())} required />
        </Field>
        <Field name="location" label="Ort (optional)">
          <Input name="location" defaultValue={meeting?.location ?? ""} maxLength={120} placeholder="z. B. Clubhaus Sandy Shores" />
        </Field>
      </div>
      <Field
        name="minutes"
        label="Protokoll (optional)"
        hint="Themen, Diskussion, Aufgaben. Listen mit „- “ oder „1. “ am Zeilenanfang, **fett** mit zwei Sternchen. Beschlüsse mit Abstimmung trägst du danach einzeln ein."
      >
        <Textarea name="minutes" defaultValue={meeting?.minutes ?? ""} rows={12} maxLength={20000} />
      </Field>
      <SubmitButton>{submitLabel}</SubmitButton>
    </ActionForm>
  );
}
