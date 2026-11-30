import { cn } from "@/lib/utils";

/**
 * Hintergrund: Wüsten-Highway bei Sonnenuntergang (public/bg-highway.svg, eigene Zeichnung).
 * "app": gedämpft und oben abgedunkelt, damit Inhalte lesbar bleiben. "full": Login und Einrichtung.
 */
export function SceneBackground({ variant = "app" }: { variant?: "app" | "full" }) {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div
        className={cn("absolute inset-0 bg-cover bg-bottom bg-no-repeat", variant === "app" ? "opacity-80" : "opacity-100")}
        style={{ backgroundImage: "url(/bg-highway.svg)" }}
      />
      <div
        className={cn(
          "absolute inset-0",
          variant === "app" ? "bg-gradient-to-b from-black from-15% via-black/60 to-transparent" : "bg-gradient-to-b from-black/70 via-black/10 to-black/30",
        )}
      />
    </div>
  );
}
