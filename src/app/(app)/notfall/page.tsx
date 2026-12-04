import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { ExternalLink, FileDown, Link2, RefreshCw, Trash2 } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { CopyTextButton } from "@/components/ui/copy-text-button";
import { ActionButton } from "@/components/ui/form";
import { AccessDenied, Alert } from "@/components/ui/misc";
import { PageHeader } from "@/components/ui/page-header";
import { can } from "@/features/auth/permissions";
import { requireUser } from "@/features/auth/session";
import { EmergencyList } from "@/features/members/components/emergency-list";
import { getEmergencyContacts } from "@/features/members/emergency";
import { createShareLinkAction, deleteShareLinkAction } from "@/features/members/emergency-actions";
import { getShareLink } from "@/features/members/emergency-share";
import { formatDate, formatDateTime } from "@/lib/format";

export const metadata: Metadata = { title: "Notfallkontakte" };

export default async function EmergencyContactsPage() {
  const user = await requireUser();
  if (!can(user, "club.view")) return <AccessDenied />;

  const members = await getEmergencyContacts();

  const withPhone = members.filter((m) => m.phone);
  // Teilen-Link (z. B. für EMS): nur der Vorstand sieht und verwaltet ihn
  const canShare = can(user, "emergency.share");
  const share = canShare ? await getShareLink() : null;
  const h = await headers();
  const origin = `${h.get("x-forwarded-proto") ?? "http"}://${h.get("x-forwarded-host") ?? h.get("host")}`;
  const shareUrl = share ? `${origin}/kontakte/${share.token}` : null;
  // Hangarounds stehen nicht in der Liste (betrifft hier nur Admins mit Hangaround-Rang)
  const inList = members.some((m) => m.id === user.id);
  const myPhone = members.find((m) => m.id === user.id)?.phone ?? null;
  // Zum Einfügen in Discord oder die Notizen im Handy
  const listText = [
    `Unholy Reaper MC – Notfallkontakte (Stand ${formatDate(new Date())})`,
    ...withPhone.map((m) => `${m.name} – ${m.phone}`),
  ].join("\n");

  return (
    <>
      <PageHeader
        title="Notfallkontakte"
        description="Alle aktiven Mitglieder ab Prospect mit Name und Telefonnummer, nach Namen sortiert. Die eigene Nummer trägt jeder im Profil ein."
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

      {inList && !myPhone && (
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

      {canShare && (
        <Card className="mb-5" data-testid="share-card">
          <CardHeader
            title="Link für EMS"
            description="Mit diesem Link sieht jeder die Liste ohne Login, immer aktuell und mit PDF. Einfach in TeamSpeak posten."
          />
          <CardBody className="space-y-3">
            {share && shareUrl ? (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <code className="min-w-0 flex-1 break-all rounded-md border border-line bg-ink/60 px-3 py-2 text-sm text-bone" data-testid="share-url">
                    {shareUrl}
                  </code>
                  <CopyTextButton value={shareUrl}>Link kopieren</CopyTextButton>
                </div>
                <p className="text-xs text-ash">
                  Erstellt {formatDateTime(share.createdAt)}
                  {share.createdBy && ` von ${share.createdBy}`}. Wer den Link hat, sieht Namen und Nummern. Neu erzeugen oder sperren
                  macht den alten Link sofort ungültig.
                </p>
                <div className="flex flex-wrap items-start gap-2">
                  <a href={shareUrl} target="_blank" rel="noreferrer" className={buttonClasses("ghost", "sm")}>
                    <ExternalLink className="size-3.5" aria-hidden /> Öffnen
                  </a>
                  <ActionButton
                    action={createShareLinkAction}
                    confirmMessage="Neuen Link erzeugen? Der alte funktioniert danach nicht mehr."
                  >
                    <RefreshCw className="size-3.5" aria-hidden /> Neuen Link erzeugen
                  </ActionButton>
                  <ActionButton
                    action={deleteShareLinkAction}
                    confirmMessage="Link sperren? Danach kommt niemand mehr ohne Login an die Liste."
                    variant="danger"
                  >
                    <Trash2 className="size-3.5" aria-hidden /> Link sperren
                  </ActionButton>
                </div>
              </>
            ) : (
              <ActionButton action={createShareLinkAction} variant="primary">
                <Link2 className="size-3.5" aria-hidden /> Link erstellen
              </ActionButton>
            )}
          </CardBody>
        </Card>
      )}

      <EmergencyList members={members} currentUserId={user.id} />
    </>
  );
}
