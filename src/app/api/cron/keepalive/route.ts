import { timingSafeEqual } from "node:crypto";
import { db } from "@/lib/db";

// Täglicher Aufruf durch Vercel (siehe "crons" in vercel.json). Supabase pausiert kostenlose
// Projekte nach etwa einer Woche ohne Datenbankzugriffe; eine kleine Abfrage am Tag verhindert das.
// Ist CRON_SECRET gesetzt, schickt Vercel es als "Authorization: Bearer …" mit, andere Aufrufe
// werden abgewiesen.

function authorized(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return true;
  const given = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

export async function GET(request: Request) {
  if (!authorized(request)) return new Response("Unauthorized", { status: 401 });
  await db.user.count();
  return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
}
