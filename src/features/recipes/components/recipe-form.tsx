import { ActionForm, Field, Input, SubmitButton, Textarea } from "@/components/ui/form";
import type { ActionState } from "@/lib/action-state";

export function RecipeForm({
  action,
  recipe,
  submitLabel,
}: {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
  recipe?: {
    name: string;
    output: number | null;
    outputUnit: string | null;
    salePrice: number | null;
    buyer: string | null;
    steps: string;
    notes: string | null;
  };
  submitLabel: string;
}) {
  const num = (v: number | null | undefined) => (v === null || v === undefined ? "" : String(v));
  return (
    <ActionForm action={action} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field name="name" label="Name">
          <Input name="name" defaultValue={recipe?.name} placeholder="z. B. Moonshine" maxLength={60} required />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field name="output" label="Ergibt (Menge)">
            <Input name="output" inputMode="numeric" defaultValue={num(recipe?.output)} placeholder="z. B. 10" />
          </Field>
          <Field name="outputUnit" label="Einheit" hint="Leer = Name">
            <Input name="outputUnit" defaultValue={recipe?.outputUnit ?? ""} placeholder="z. B. Flaschen" maxLength={30} />
          </Field>
        </div>
        <Field name="salePrice" label="Erlös pro Stück in $ (optional)">
          <Input name="salePrice" inputMode="numeric" defaultValue={num(recipe?.salePrice)} placeholder="z. B. 22" />
        </Field>
        <Field name="buyer" label="Abnehmer (optional)">
          <Input name="buyer" defaultValue={recipe?.buyer ?? ""} placeholder="z. B. Dealer 3057" maxLength={80} />
        </Field>
      </div>
      <Field
        name="steps"
        label="Schritte"
        hint="Je Zeile ein Schritt: „Schritt: Teil, Teil, 6x Teil“. Zeilen ohne Doppelpunkt erscheinen als Hinweis."
      >
        <Textarea
          name="steps"
          defaultValue={recipe?.steps}
          rows={8}
          maxLength={5000}
          required
          className="font-mono text-sm"
          placeholder={"Destille: Tapeziertisch, Glaskolben, Kupferkessel\nMaische: Mais, Wasserflasche\nGlasflaschen: Kupferkessel, 6x Pisswasser Bier"}
        />
      </Field>
      <Field name="notes" label="Hinweise (optional)">
        <Textarea name="notes" defaultValue={recipe?.notes ?? ""} rows={2} maxLength={2000} />
      </Field>
      <SubmitButton>{submitLabel}</SubmitButton>
    </ActionForm>
  );
}
