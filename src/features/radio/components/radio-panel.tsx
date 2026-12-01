"use client";

import { useState, useTransition } from "react";
import { Pencil, RefreshCw, X } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import { CopyButton } from "@/components/ui/copy-button";
import { initialActionState } from "@/lib/action-state";
import { inputBaseClasses } from "@/components/ui/styles";
import { cn } from "@/lib/utils";
import { rotateRadioAction, updateRadioAction } from "../actions";
import { RADIO_CHANNELS, type RadioChannels } from "../channels";

export function RadioPanel({
  channels,
  updated,
  canEdit,
}: {
  channels: RadioChannels;
  updated: { text: string; exact: string; next: string | null; nextExact?: string } | null;
  canEdit: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function rotate() {
    if (!window.confirm("Funk aufgeflogen? Primary, Secondary und Auto werden sofort neu erzeugt.")) return;
    startTransition(async () => {
      const result = await rotateRadioAction();
      setError(result.status === "error" ? (result.message ?? "Fehler") : null);
      setEditing(false);
    });
  }

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(async () => {
      const result = await updateRadioAction(initialActionState, formData);
      if (result.status === "error") {
        setError(Object.values(result.fieldErrors ?? {}).flat()[0] ?? result.message ?? "Fehler");
      } else {
        setError(null);
        setEditing(false);
      }
    });
  }

  return (
    <form onSubmit={submit}>
      <div className="flex items-center gap-2 border-b border-line px-4 py-3 sm:px-5">
        <h2 className="font-display text-base font-semibold text-bone">Funk</h2>
        {canEdit && (
          <button
            type="button"
            onClick={() => {
              setEditing((v) => !v);
              setError(null);
            }}
            className="rounded p-1 text-ash transition-colors hover:bg-panel-2 hover:text-bone"
            aria-label={editing ? "Bearbeiten abbrechen" : "Funkkanäle bearbeiten"}
            title={editing ? "Abbrechen" : "Bearbeiten"}
          >
            {editing ? <X className="size-3.5" /> : <Pencil className="size-3.5" />}
          </button>
        )}
        {canEdit && !editing && (
          <button
            type="button"
            onClick={rotate}
            disabled={pending}
            className="ml-auto inline-flex items-center gap-1.5 rounded px-2 py-1 text-xs text-ash transition-colors hover:bg-panel-2 hover:text-bone disabled:opacity-50"
            aria-label="Funk aufgeflogen: neue Kanäle erzeugen"
            title="Funk aufgeflogen? Neue Kanäle erzeugen"
          >
            <RefreshCw className={cn("size-3.5", pending && "animate-spin motion-reduce:animate-none")} aria-hidden />
            Aufgeflogen
          </button>
        )}
      </div>

      <ul className="divide-y divide-line/60">
        {RADIO_CHANNELS.map((c) => {
          const value = channels[c.key];
          return (
            <li key={c.key} className="flex h-12 items-center justify-between gap-3 px-4 sm:px-5">
              <label htmlFor={`radio-input-${c.key}`} className="text-xs font-medium text-ash">
                {c.label}
              </label>
              {editing ? (
                <input
                  id={`radio-input-${c.key}`}
                  name={c.key}
                  defaultValue={value ?? ""}
                  maxLength={3}
                  inputMode="numeric"
                  pattern="[1-9][0-9]{2}"
                  title="Dreistellige Zahl (100 bis 999)"
                  autoComplete="off"
                  className={cn(inputBaseClasses, "h-8 w-32 text-right font-mono")}
                />
              ) : (
                <span className="flex items-center gap-1">
                  <span className={value ? "font-mono text-lg text-bone" : "text-sm text-ash"} data-testid={`radio-${c.key}`}>
                    {value ?? "–"}
                  </span>
                  {value && <CopyButton value={value} label={`Funk ${c.label} ${value} kopieren`} />}
                </span>
              )}
            </li>
          );
        })}
      </ul>

      <div className="border-t border-line px-4 py-2.5 sm:px-5">
        {editing ? (
          <div className="flex flex-wrap items-center justify-between gap-2">
            {error ? <span className="text-xs text-red-300">{error}</span> : <span />}
            <button type="submit" disabled={pending} className={buttonClasses("primary", "sm")}>
              {pending ? "Speichert …" : "Speichern"}
            </button>
          </div>
        ) : (
          <div className="space-y-0.5 text-xs text-ash">
            <p title={updated?.exact}>{updated ? updated.text : "Noch keine Kanäle eingetragen."}</p>
            {updated?.next && <p title={updated.nextExact}>{updated.next}</p>}
            {error && <p className="text-red-300">{error}</p>}
          </div>
        )}
      </div>
    </form>
  );
}
