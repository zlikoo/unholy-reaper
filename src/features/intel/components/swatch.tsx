import { cn } from "@/lib/utils";

/** Farbfeld einer Gruppe; mit zweiter Farbe gestreift wie ihr Turf auf der Karte. */
export function Swatch({ color, color2, className }: { color: string; color2: string | null; className?: string }) {
  return (
    <span
      className={cn("inline-block size-3.5 shrink-0 rounded-[3px] ring-1 ring-black/40", className)}
      style={{ background: color2 ? `repeating-linear-gradient(45deg, ${color} 0 4px, ${color2} 4px 8px)` : color }}
      aria-hidden
    />
  );
}
