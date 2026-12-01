import { Beer, Motorbike, Skull, Spade } from "lucide-react";
import { cn } from "@/lib/utils";
import { SYMBOL_LABELS, type SlotSymbol } from "../slot";

/** Ein Walzensymbol. `size` ist die Kantenlänge in Pixeln. */
export function SlotSymbolIcon({ symbol, size = 48, className }: { symbol: SlotSymbol; size?: number; className?: string }) {
  const icon = { width: size, height: size, strokeWidth: 1.75, "aria-hidden": true } as const;
  return (
    <span className={cn("inline-flex items-center justify-center", className)} style={{ width: size, height: size }} title={SYMBOL_LABELS[symbol]}>
      {symbol === "PATCH" && (
        // eslint-disable-next-line @next/next/no-img-element -- statisches Logo, kein Optimieren nötig
        <img src="/logo.png" alt="" width={800} height={731} className="h-full w-full object-contain" />
      )}
      {symbol === "SKULL" && <Skull {...icon} className="text-bone" />}
      {symbol === "THIRTEEN" && (
        <span className="font-brand leading-none text-brass" style={{ fontSize: size * 0.72 }}>
          13
        </span>
      )}
      {symbol === "BIKE" && <Motorbike {...icon} className="text-blood-bright" />}
      {symbol === "BEER" && <Beer {...icon} className="text-amber-300" />}
      {symbol === "SPADE" && <Spade {...icon} className="text-zinc-300" />}
      <span className="sr-only">{SYMBOL_LABELS[symbol]}</span>
    </span>
  );
}
