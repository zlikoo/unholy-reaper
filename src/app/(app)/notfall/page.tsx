import type { Metadata } from "next";
import Link from "next/link";
import { FileDown, Phone } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { CopyButton } from "@/components/ui/copy-button";
import { CopyTextButton } from "@/components/ui/copy-text-button";
import { AccessDenied, Alert } from "@/components/ui/misc";
import { PageHeader } from "@/components/ui/page-header";
import { RankBadge } from "@/components/ui/rank-badge";
import { can } from "@/features/auth/permissions";
import { requireUser } from "@/features/auth/session";
import { EMERGENCY_SECTIONS, getEmergencyContacts } from "@/features/members/emergency";
import { formatDate } from "@/lib/format";
import { memberDisplayName, ROLE_LABELS } from "@/lib/labels";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Notfallkontakte" };

export default async function EmergencyContactsPage() {
  const user = await requireUser();
  if (!can(user, "club.view")) return <AccessDenied />;

  const members = await getEmergencyContacts();

  const withPhone = members.filter((m) => m.phone);
  const myPhone = members.find((m) => m.id === user.id)?.phone ?? null;
  // Zum Einfügen in Discord oder die Notizen im Handy
  const listText = [
    `Unholy Reaper MC – Notfallkontakte (Stand ${formatDate(new Date())})`,
    ...withPhone.map((m) => `${ROLE_LABELS[m.role]}: ${memberDisplayName(m)} – ${m.phone}`),
  ].join("\n");

  return (
    <>
      <PageHeader
        title="Notfallkontakte"
        description="Alle aktiven Mitglieder mit ihrer Telefonnummer, die Führung zuerst. Die eigene Nummer trägt jeder im Profil ein."
        actions={
          <>
            {/* Normaler Link (kein next/link): die Route liefert eine Datei zum Herunterladen */}
            <a href="/api/notfall/pdf" download className={buttonClasses("secondary", "md")} data-testid="emergency-pdf">
              <FileDown className="size-4" aria-hidden /> Als PDF speichern
            </a>
            {withPhone.length > 0 && <CopyTextButton value={listText}>Liste kopieren</CopyTextButton>}
          </>
        }
      />

      {!myPhone && (
        <div className="mb-5">
          <Alert tone="info">
            Du hast noch keine Nummer eingetragen.{" "}
            <Link href="/profil#telefon" className="font-semibold underline underline-offset-4">
              Jetzt im Profil eintragen
            </Link>
          </Alert>
        </div>
      )}

      <p className="mb-4 text-sm text-ash" data-testid="emergency-count">
        {withPhone.length} von {members.length} Mitgliedern haben eine Nummer eingetragen.
      </p>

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
                        {m.id === user.id && <span className="text-ash"> (du)</span>}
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
                        <span className={cn("font-mono text-base tabular-nums text-bone sm:text-lg")}>{m.phone}</span>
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
    </>
  );
}
