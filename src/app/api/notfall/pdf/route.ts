import { can } from "@/features/auth/permissions";
import { getCurrentUser } from "@/features/auth/session";
import { getEmergencyContacts } from "@/features/members/emergency";
import { buildEmergencyPdf } from "@/features/members/emergency-pdf";
import { dayKey } from "@/lib/dates";

// Notfallkontakte als PDF zum Speichern oder Ausdrucken (gleiche Rechte wie die Seite).
export async function GET() {
  const user = await getCurrentUser();
  if (!user || !can(user, "club.view")) return new Response("Forbidden", { status: 403 });

  const now = new Date();
  const pdf = await buildEmergencyPdf(await getEmergencyContacts(), now);
  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="notfallkontakte-${dayKey(now)}.pdf"`,
      "Cache-Control": "private, no-store",
    },
  });
}
