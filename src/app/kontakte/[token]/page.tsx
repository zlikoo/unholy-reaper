import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FileDown } from "lucide-react";
import { Logo } from "@/components/layout/logo";
import { SceneBackground } from "@/components/layout/scene-background";
import { SiteFooter } from "@/components/layout/site-footer";
import { buttonClasses } from "@/components/ui/button";
import { EmergencyList } from "@/features/members/components/emergency-list";
import { getEmergencyContacts } from "@/features/members/emergency";
import { isValidShareToken } from "@/features/members/emergency-share";
import { formatDateTime } from "@/lib/format";

// Öffentliche Ansicht der Notfallkontakte über den Teilen-Link (ohne Login), z. B. für EMS.
// Ungültige oder gesperrte Links ergeben 404.

export const metadata: Metadata = { title: "Notfallkontakte", robots: { index: false, follow: false } };

export default async function SharedContactsPage({ params }: PageProps<"/kontakte/[token]">) {
  const { token } = await params;
  if (!(await isValidShareToken(token))) notFound();
  const members = await getEmergencyContacts();
  const withPhone = members.filter((m) => m.phone).length;

  return (
    <main className="flex min-h-screen flex-col">
      <SceneBackground variant="full" />
      <div className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6">
        <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center">
          <div className="flex min-w-0 flex-1 items-center gap-4">
            <Logo className="w-20 shrink-0 sm:w-28" />
            <div className="min-w-0">
              <h1 className="font-display text-3xl text-bone sm:text-4xl">Notfallkontakte</h1>
              <p className="mt-1 text-sm text-ash">Unholy Reaper MC · Stand {formatDateTime(new Date())}</p>
              <p className="text-sm text-ash">
                {withPhone} von {members.length} mit Nummer
              </p>
            </div>
          </div>
          <a
            href={`/kontakte/${token}/pdf`}
            download
            className={buttonClasses("secondary", "md", "w-full sm:w-auto")}
            data-testid="shared-pdf"
          >
            <FileDown className="size-4" aria-hidden /> Als PDF speichern
          </a>
        </header>
        <EmergencyList members={members} />
        <p className="mt-6 text-center text-xs text-ash/70">Vom Unholy Reaper MC geteilt. Die Liste ist immer aktuell.</p>
      </div>
      <SiteFooter />
    </main>
  );
}
