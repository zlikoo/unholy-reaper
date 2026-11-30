"use client";

import { useMemo, useState } from "react";
import type { TransactionCategory } from "@/generated/prisma/enums";
import { Badge } from "@/components/ui/badge";
import { ActionForm, Field, Input, Select, SubmitButton, Textarea } from "@/components/ui/form";
import type { ActionState } from "@/lib/action-state";
import { toDateInputValue } from "@/lib/dates";
import { formatMoney } from "@/lib/format";
import { TRANSACTION_CATEGORY_LABELS } from "@/lib/labels";
import { cn } from "@/lib/utils";
import { parseImport } from "../import";
import { MANUAL_TRANSACTION_CATEGORIES } from "../schemas";

export function ImportForm({ action, balance }: { action: (state: ActionState, formData: FormData) => Promise<ActionState>; balance: number }) {
  const [text, setText] = useState("");
  const [category, setCategory] = useState<TransactionCategory>("OTHER");
  const [auto, setAuto] = useState(true);
  const result = useMemo(() => parseImport(text, category, auto), [text, category, auto]);
  const income = result.rows.filter((r) => r.type === "DEPOSIT").reduce((sum, r) => sum + r.amount, 0);
  const expenses = result.rows.filter((r) => r.type === "WITHDRAWAL").reduce((sum, r) => sum + r.amount, 0);
  const after = balance + income - expenses;

  return (
    <ActionForm
      action={action}
      className="space-y-5"
      confirmMessage={`${result.rows.length} Buchungen übernehmen? Einnahmen ${formatMoney(income)}, Ausgaben ${formatMoney(expenses)}.`}
    >
      <Field
        name="text"
        label="Tabelle"
        hint="In Excel die Spalten Verwendung, Einnahmen und Ausgaben markieren, kopieren und hier einfügen. Oder je Zeile: Verwendung;Einnahme;Ausgabe. Zeilen ohne Betrag werden übersprungen."
      >
        <Textarea
          name="text"
          rows={10}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={"Spende;52811;\nBeschaffung Hustler;;32000"}
          className="font-mono text-xs"
          required
        />
      </Field>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field name="date" label="Datum für alle Buchungen" hint="Die alte Tabelle hat keine Daten.">
          <Input name="date" type="date" defaultValue={toDateInputValue(new Date())} required />
        </Field>
        <Field name="category" label="Kategorie" hint="Für Zeilen ohne erkannte Kategorie.">
          <Select name="category" value={category} onChange={(e) => setCategory(e.target.value as TransactionCategory)}>
            {MANUAL_TRANSACTION_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {TRANSACTION_CATEGORY_LABELS[c]}
              </option>
            ))}
          </Select>
        </Field>
        <div className="sm:pt-6">
          <label className="flex cursor-pointer items-start gap-3 text-sm">
            <input
              type="checkbox"
              name="autoCategory"
              checked={auto}
              onChange={(e) => setAuto(e.target.checked)}
              className="mt-0.5 size-4 shrink-0 rounded border-line bg-ink accent-blood"
            />
            <span>
              <span className="text-bone">Kategorie erkennen</span>
              <span className="block text-xs text-ash">z. B. „Spende“, „Tuning“, „Munition“</span>
            </span>
          </label>
        </div>
      </div>

      {text.trim() !== "" && (
        <div className="space-y-3 rounded-md border border-line bg-ink/40 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-display text-sm uppercase tracking-wider text-ash">Vorschau</p>
            <p className="text-sm">
              <span className="text-emerald-300">+ {formatMoney(income)}</span>
              <span className="text-ash"> · </span>
              <span className="text-red-300">− {formatMoney(expenses)}</span>
              <span className="text-ash"> · Kasse danach </span>
              <span className={cn("font-semibold", after < 0 ? "text-red-300" : "text-bone")}>{formatMoney(after)}</span>
            </p>
          </div>
          {result.errors.length > 0 && (
            <ul className="space-y-1 text-sm text-red-300">
              {result.errors.map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
          )}
          {result.rows.length > 0 && (
            <div className="max-h-96 overflow-y-auto scrollbar-thin">
              <table className="w-full text-sm">
                <tbody className="divide-y divide-line/60">
                  {result.rows.map((r, i) => (
                    <tr key={`${r.line}-${i}`}>
                      <td className="py-1.5 pr-3 text-bone">{r.description}</td>
                      <td className="py-1.5 pr-3">
                        <Badge>{TRANSACTION_CATEGORY_LABELS[r.category]}</Badge>
                      </td>
                      <td className={cn("whitespace-nowrap py-1.5 text-right", r.type === "DEPOSIT" ? "text-emerald-300" : "text-red-300")}>
                        {r.type === "DEPOSIT" ? "+" : "−"} {formatMoney(r.amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p className="text-xs text-ash">
            {result.rows.length} Buchung{result.rows.length === 1 ? "" : "en"}
            {result.skipped > 0 && `, ${result.skipped} Zeile${result.skipped === 1 ? "" : "n"} ohne Betrag übersprungen`}. Die Buchungen gelten
            sofort als gebucht (keine Freigabe), weil sie schon passiert sind.
          </p>
        </div>
      )}

      <SubmitButton pendingText="Übernimmt …">{result.rows.length > 0 ? `${result.rows.length} Buchungen übernehmen` : "Übernehmen"}</SubmitButton>
    </ActionForm>
  );
}
