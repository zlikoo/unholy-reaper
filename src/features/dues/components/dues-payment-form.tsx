import { ActionForm, Checkbox, Field, Input, Select, SubmitButton, Textarea } from "@/components/ui/form";
import type { ActionState } from "@/lib/action-state";
import { toDateInputValue } from "@/lib/dates";
import { formatMoney } from "@/lib/format";
import type { MemberOption } from "@/features/members/queries";
import { MAX_DUES_WEEKS } from "../schemas";

export function DuesPaymentForm({
  action,
  members,
  weeklyAmount,
  memberId,
}: {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
  members: MemberOption[];
  weeklyAmount: number;
  /** Vorausgewähltes Mitglied (Detailseite) */
  memberId?: string;
}) {
  return (
    <ActionForm action={action} resetOnSuccess className="space-y-4">
      {memberId ? (
        <input type="hidden" name="memberId" value={memberId} />
      ) : (
        <Field name="memberId" label="Mitglied">
          <Select name="memberId" defaultValue="" required>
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
      )}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-1">
        <Field name="weeks" label="Wochen">
          <Select name="weeks" defaultValue="1">
            {Array.from({ length: MAX_DUES_WEEKS }, (_, i) => i + 1).map((w) => (
              <option key={w} value={w}>
                {w} {w === 1 ? "Woche" : "Wochen"} · {formatMoney(w * weeklyAmount)}
              </option>
            ))}
          </Select>
        </Field>
        <Field name="paidAt" label="Bezahlt am">
          <Input name="paidAt" type="date" defaultValue={toDateInputValue(new Date())} required />
        </Field>
      </div>
      <Field name="amount" label="Betrag in $" hint="Leer lassen = Wochen × Wochenbeitrag. Nur bei Sonderfällen ausfüllen.">
        <Input name="amount" inputMode="numeric" placeholder={`z. B. ${weeklyAmount}`} autoComplete="off" />
      </Field>
      <Field name="note" label="Notiz" hint="Optional.">
        <Textarea name="note" rows={2} maxLength={300} />
      </Field>
      <Checkbox
        name="startFresh"
        label="Offene Wochen erlassen"
        description="Der neue Zeitraum beginnt am Zahlungstag statt nach der letzten bezahlten Woche (z. B. nach einer Pause)."
      />
      <SubmitButton pendingText="Bucht …">Beitrag buchen</SubmitButton>
    </ActionForm>
  );
}
