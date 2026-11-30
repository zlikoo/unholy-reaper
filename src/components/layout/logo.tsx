import { cn } from "@/lib/utils";

/**
 * Club-Patch aus public/logo.png (transparenter Hintergrund, 800 × 731 px).
 * Zum Austauschen einfach die Datei ersetzen.
 */
export function Logo({ className }: { className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src="/logo.png" alt="Unholy Reaper MC San Andreas" width={800} height={731} className={cn("h-auto object-contain", className)} />
  );
}
