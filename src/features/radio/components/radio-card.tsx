import { Pencil, Radio } from "lucide-react";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { CopyButton } from "@/components/ui/copy-button";
import { ActionForm, Input, SubmitButton } from "@/components/ui/form";
import { formatDateTime, formatRelative } from "@/lib/format";
import { memberDisplayName } from "@/lib/labels";
import { updateRadioAction } from "../actions";
import { RADIO_CHANNELS, type RadioChannels } from "../channels";

/** Funkkanäle auf dem Dashboard: Primary, Secondary, Auto, mit letzter Änderung. */
export function RadioCard({
  channels,
  updatedAt,
  updatedBy,
  canEdit,
}: {
  channels: RadioChannels;
  updatedAt: Date | null;
  updatedBy: { name: string; roadName: string | null } | null;
  canEdit: boolean;
}) {
  const empty = RADIO_CHANNELS.every((c) => !channels[c.key]);
  return (
    <Card className="border-brass/40">
      <CardHeader title="Funk" actions={<Radio className="size-4 text-brass" aria-hidden />} />
      <ul className="divide-y divide-line/60">
        {RADIO_CHANNELS.map((c) => {
          const value = channels[c.key];
          return (
            <li key={c.key} className="flex items-center justify-between gap-3 px-5 py-2.5">
              <span className="font-display text-xs uppercase tracking-wider text-ash">{c.label}</span>
              <span className="flex items-center gap-1.5">
                <span className={value ? "font-mono text-lg text-bone" : "text-sm text-ash"} data-testid={`radio-${c.key}`}>
                  {value ?? "–"}
                </span>
                {value && <CopyButton value={value} label={`Funk ${c.label} ${value} kopieren`} />}
              </span>
            </li>
          );
        })}
      </ul>
      <CardBody className="space-y-3 border-t border-line py-3">
        <p className="text-xs text-ash" title={updatedAt ? formatDateTime(updatedAt) : undefined}>
          {updatedAt && !empty ? (
            <>
              Zuletzt geändert {formatRelative(updatedAt)} ({formatDateTime(updatedAt)})
              {updatedBy && <> von {memberDisplayName(updatedBy)}</>}
            </>
          ) : (
            "Noch keine Kanäle eingetragen."
          )}
        </p>
        {canEdit && (
          <details className="group">
            <summary className="inline-flex cursor-pointer list-none items-center gap-1.5 text-xs text-ash hover:text-bone">
              <Pencil className="size-3.5" aria-hidden /> Kanäle ändern
            </summary>
            <ActionForm action={updateRadioAction} className="mt-3 space-y-2">
              {RADIO_CHANNELS.map((c) => (
                <label key={c.key} className="flex items-center gap-3">
                  <span className="w-20 shrink-0 font-display text-xs uppercase tracking-wider text-ash">{c.label}</span>
                  <Input name={c.key} id={`radio-input-${c.key}`} defaultValue={channels[c.key] ?? ""} maxLength={20} autoComplete="off" className="h-9" />
                </label>
              ))}
              <SubmitButton size="sm">Speichern</SubmitButton>
            </ActionForm>
          </details>
        )}
      </CardBody>
    </Card>
  );
}
