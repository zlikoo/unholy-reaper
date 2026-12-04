"use client";

import { useState } from "react";
import { Check, ClipboardCopy, RotateCcw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { copyText } from "@/lib/clipboard";
import { formatDate, formatMoney } from "@/lib/format";
import { cn } from "@/lib/utils";
import { itemDetails } from "../format";

type Item = {
  id: string;
  name: string;
  price: number | null;
  ammo: string | null;
  rounds: number | null;
  joule: number | null;
  range: number | null;
  legal: boolean;
};
type Category = { id: string; name: string; showLegal: boolean; items: Item[] };

/** Preisliste mit Mengen: rechnet die Bestellung je Kategorie und gesamt aus. */
export function PriceCalculator({ categories }: { categories: Category[] }) {
  const [qty, setQty] = useState<Record<string, number>>({});
  const [copied, setCopied] = useState(false);

  const lineTotal = (item: Item) => (qty[item.id] ?? 0) * (item.price ?? 0);
  const subtotal = (c: Category) => c.items.reduce((sum, item) => sum + lineTotal(item), 0);
  const total = categories.reduce((sum, c) => sum + subtotal(c), 0);
  const ordered = categories.flatMap((c) => c.items.filter((i) => (qty[i.id] ?? 0) > 0).map((i) => ({ category: c.name, item: i })));
  const withoutPrice = ordered.filter((o) => o.item.price === null).length;
  const pieces = ordered.reduce((sum, o) => sum + (qty[o.item.id] ?? 0), 0);

  function setQuantity(id: string, raw: string) {
    const value = Math.max(0, Math.min(9999, Math.floor(Number(raw) || 0)));
    setQty((current) => ({ ...current, [id]: value }));
    setCopied(false);
  }

  async function copyOrder() {
    const lines = [`Bestellung Unholy Reaper MC · ${formatDate(new Date())}`];
    for (const c of categories) {
      const items = c.items.filter((i) => (qty[i.id] ?? 0) > 0);
      if (items.length === 0) continue;
      lines.push("", `${c.name}:`);
      for (const i of items) {
        const n = qty[i.id];
        lines.push(i.price === null ? `  ${n}× ${i.name} (ohne Preis)` : `  ${n}× ${i.name} à ${formatMoney(i.price)} = ${formatMoney(n * i.price)}`);
      }
    }
    lines.push("", `Gesamt: ${formatMoney(total)}`);
    const text = lines.join("\n");
    await copyText(text);
    setCopied(true);
  }

  return (
    <>
      <div className="grid items-start gap-4 md:grid-cols-2 2xl:grid-cols-3">
        {categories.map((c) => (
          <Card key={c.id} className="flex flex-col overflow-hidden">
            <div className="flex items-center justify-between gap-2 border-b border-line bg-brass/10 px-4 py-2.5">
              <h2 className="font-display text-lg text-bone">{c.name}</h2>
              <span className={cn("font-display text-sm", subtotal(c) > 0 ? "text-brass" : "text-ash")}>{formatMoney(subtotal(c))}</span>
            </div>
            {c.items.length === 0 ? (
              <p className="px-4 py-3 text-sm text-ash">Noch keine Einträge.</p>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs font-medium text-ash">
                    <th className="px-4 py-2 font-medium">{c.name.toLowerCase() === "ammo" ? "Typ" : "Waffe"}</th>
                    <th className="px-2 py-2 text-right font-medium">Preis</th>
                    <th className="w-20 px-4 py-2 text-right font-medium">Menge</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line/50">
                  {c.items.map((item) => {
                    const details = itemDetails(item);
                    const n = qty[item.id] ?? 0;
                    return (
                      <tr key={item.id} className={cn(n > 0 && "bg-blood/10")}>
                        <td className="px-4 py-1.5">
                          <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                            <span className="text-bone">{item.name}</span>
                            {c.showLegal && (
                              <Badge tone={item.legal ? "green" : "red"} className="px-1 py-0 text-[0.65rem] uppercase tracking-wide">
                                <span data-testid="legal-badge">{item.legal ? "legal" : "illegal"}</span>
                              </Badge>
                            )}
                          </span>
                          {details && <span className="block text-xs text-ash">{details}</span>}
                        </td>
                        <td className="whitespace-nowrap px-2 py-1.5 text-right">
                          {item.price === null ? <span className="text-ash">–</span> : <span className="text-bone">{formatMoney(item.price)}</span>}
                        </td>
                        <td className="px-4 py-1.5 text-right">
                          <input
                            type="number"
                            inputMode="numeric"
                            min={0}
                            max={9999}
                            value={n === 0 ? "" : n}
                            placeholder="0"
                            onChange={(e) => setQuantity(item.id, e.target.value)}
                            aria-label={`Menge ${item.name}`}
                            className="h-8 w-16 rounded border border-line bg-ink px-2 text-right text-bone placeholder:text-ash/50 focus:border-blood-bright focus:outline-none"
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </Card>
        ))}
      </div>

      <div className="sticky bottom-0 z-10 -mx-4 mt-6 border-t border-line bg-ink/95 px-4 py-3 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-ash">Bestellung gesamt</p>
            <p className="font-display text-2xl text-bone" data-testid="order-total">
              {formatMoney(total)}
            </p>
            <p className="text-xs text-ash">
              {pieces} Stück in {ordered.length} Posten
              {withoutPrice > 0 && <span className="text-amber-200"> · {withoutPrice} ohne Preis (nicht mitgerechnet)</span>}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setQty({});
                setCopied(false);
              }}
              disabled={ordered.length === 0}
              className={buttonClasses("ghost", "md")}
            >
              <RotateCcw className="size-4" /> Leeren
            </button>
            <button type="button" onClick={copyOrder} disabled={ordered.length === 0} className={buttonClasses("primary", "md")}>
              {copied ? <Check className="size-4" /> : <ClipboardCopy className="size-4" />}
              {copied ? "Kopiert" : "Bestellung kopieren"}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
