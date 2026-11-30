import { cn } from "@/lib/utils";

/** Hinweis unten auf jeder Seite: fiktive Seite für das Roleplay-Projekt Unity Life. */
export function SiteFooter({ className }: { className?: string }) {
  return (
    <footer className={cn("border-t border-line/60 bg-black/75 px-4 py-4 text-center text-xs text-ash", className)}>
      Fiktive Seite für das GTA-Roleplay-Projekt <span className="font-semibold text-ash">Unity Life</span>. Alle Personen, Daten und
      Beträge sind ausgedacht und gehören zum Spiel.
    </footer>
  );
}
