import { Phone } from "lucide-react";
import { Card, CardHeader } from "@/components/ui/card";
import { CopyButton } from "@/components/ui/copy-button";
import type { EmergencyContact } from "../emergency";

/** Notfallkontakte als eine Liste: Name und Nummer, nach Namen sortiert. */
export function EmergencyList({ members, currentUserId }: { members: EmergencyContact[]; currentUserId?: string }) {
  return (
    <Card className="max-w-3xl" data-testid="emergency-list">
      <CardHeader title="Kontakte" description={`${members.length} ${members.length === 1 ? "Person" : "Personen"}`} />
      {members.length === 0 ? (
        <p className="px-5 py-4 text-sm text-ash">Noch keine Mitglieder eingetragen.</p>
      ) : (
        <ul className="divide-y divide-line/60">
          {members.map((m) => (
            <li key={m.id} className="flex items-center gap-3 px-5 py-3" data-testid="emergency-row">
              <p className="min-w-0 flex-1 truncate text-sm text-bone sm:text-base">
                {m.name}
                {m.id === currentUserId && <span className="text-ash"> (du)</span>}
              </p>
              {m.phone ? (
                <span className="flex shrink-0 items-center gap-1">
                  <Phone className="size-3.5 text-ash" aria-hidden />
                  <span className="font-mono text-base tabular-nums text-bone sm:text-lg">{m.phone}</span>
                  <CopyButton value={m.phone} label={`Nummer von ${m.name} kopieren`} />
                </span>
              ) : (
                <span className="shrink-0 text-xs text-ash/70">keine Nummer</span>
              )}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
