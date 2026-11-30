import { cn } from "@/lib/utils";

/**
 * Hintergründe (eigene Zeichnungen in public/):
 * - "app": ruhige Stadt bei Nacht im Stil der GTA-Plakate (Himmel mit Rasterpunkten, Hügel,
 *   Skyline, Palmen), dahinter blass der Reaper. Dunkel gehalten, damit nichts ablenkt.
 * - "full": Wüsten-Highway bei Sonnenuntergang für Login und Ersteinrichtung.
 */
export function SceneBackground({ variant = "app" }: { variant?: "app" | "full" }) {
  if (variant === "full") {
    return (
      <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute inset-0 bg-cover bg-bottom bg-no-repeat" style={{ backgroundImage: "url(/bg-highway.svg)" }} />
        <div className="absolute inset-0 bg-gradient-to-b from-black/70 via-black/10 to-black/30" />
      </div>
    );
  }
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="absolute inset-0 bg-cover bg-bottom bg-no-repeat" style={{ backgroundImage: "url(/bg-city-sky.svg)" }} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/logo.png"
        alt=""
        className={cn(
          "absolute bottom-[20vh] left-1/2 h-[44vh] w-auto max-w-[90vw] -translate-x-1/2 object-contain opacity-[0.07] grayscale",
          "sm:h-[52vh] lg:left-[calc(50%+8rem)]",
        )}
      />
      <div className="absolute inset-0 bg-cover bg-bottom bg-no-repeat" style={{ backgroundImage: "url(/bg-city-front.svg)" }} />
      <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-transparent to-transparent" />
    </div>
  );
}
