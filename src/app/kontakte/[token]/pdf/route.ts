import { getEmergencyContacts } from "@/features/members/emergency";
import { buildEmergencyPdf } from "@/features/members/emergency-pdf";
import { isValidShareToken } from "@/features/members/emergency-share";
import { dayKey } from "@/lib/dates";

// PDF über den Teilen-Link (ohne Login). Ungültige oder gesperrte Links ergeben 404.
export async function GET(_req: Request, ctx: RouteContext<"/kontakte/[token]/pdf">) {
  const { token } = await ctx.params;
  if (!(await isValidShareToken(token))) return new Response("Not Found", { status: 404 });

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
