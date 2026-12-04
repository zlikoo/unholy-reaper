import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE } from "@/lib/session-cookie";

// Schnelle Vorprüfung: Ohne Session-Cookie geht es direkt zum Login.
// Die eigentliche Prüfung (gültige Sitzung, aktives Konto, Rang) passiert
// serverseitig in jeder Seite und jeder Server Action.

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const hasSession = request.cookies.has(SESSION_COOKIE);

  // /api/cron/… ruft Vercel ohne Sitzung auf, die Route prüft selbst CRON_SECRET.
  // /kontakte/<Schlüssel> ist der Teilen-Link der Notfallkontakte; die Seite prüft den Schlüssel selbst.
  const isPublic =
    pathname === "/login" || pathname === "/setup" || pathname.startsWith("/api/cron/") || pathname.startsWith("/kontakte/");
  if (!hasSession && !isPublic) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  return NextResponse.next();
}

export const config = {
  // Statische Dateien, Bilder und das Logo nicht prüfen.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|logo.png|.*\\.(?:png|jpg|jpeg|svg|webp|ico)$).*)"],
};
