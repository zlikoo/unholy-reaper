import { Phone } from "lucide-react";
import { Card, CardHeader } from "@/components/ui/card";
import { CopyButton } from "@/components/ui/copy-button";
import { RankBadge } from "@/components/ui/rank-badge";
import { EMERGENCY_SECTIONS, type EmergencyContact } from "../emergency";

/** Notfallkontakte nach Abschnitten (Führung, Fullpatches, Prospects, Hangarounds). */
export function EmergencyList({ members, currentUserId }: { members: EmergencyContact[]; currentUserId?: string }) {
  return (
    <div className="grid gap-5 lg:grid-cols-2" data-testid="emergency-list">
      {EMERGENCY_SECTIONS.map((section) => {
        const rows = members.filter((m) => section.roles.includes(m.role));
        if (rows.length === 0) return null;
        return (
          <Card key={section.title} className="self-start">
            <CardHeader title={section.title} description={`${rows.length} ${rows.length === 1 ? "Person" : "Personen"}`} />
            <ul className="divide-y divide-line/60">
              {rows.map((m) => (
                <li key={m.id} className="flex items-center gap-3 px-5 py-3" data-testid="emergency-row">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm text-bone">
                      {m.name}
                      {m.roadName && <span className="text-brass"> „{m.roadName}“</span>}
                      {m.id === currentUserId && <span className="text-ash"> (du)</span>}
                    </p>
                    {section.showRank && (
                      <span className="mt-1 inline-block">
                        <RankBadge role={m.role} />
                      </span>
                    )}
                  </div>
                  {m.phone ? (
                    <span className="flex shrink-0 items-center gap-1">
                      <Phone className="size-3.5 text-ash" aria-hidden />
                      <span className="font-mono text-base tabular-nums text-bone sm:text-lg">{m.phone}</span>
                      <CopyButton value={m.phone} label={`Nummer von ${m.roadName ?? m.name} kopieren`} />
                    </span>
                  ) : (
                    <span className="shrink-0 text-xs text-ash/70">keine Nummer</span>
                  )}
                </li>
              ))}
            </ul>
          </Card>
        );
      })}
    </div>
  );
}
