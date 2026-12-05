// Die Slot-Maschine der Spielhalle: drei Walzen, eine Gewinnlinie.
// Diese Datei ist auch im Browser nutzbar (Gewinntabelle, Animation); ausgewürfelt wird
// aber nur auf dem Server (siehe spin.ts).

export const SYMBOLS = ["PATCH", "SKULL", "THIRTEEN", "BIKE", "BEER", "SPADE"] as const;
export type SlotSymbol = (typeof SYMBOLS)[number];

export const SYMBOL_LABELS: Record<SlotSymbol, string> = {
  PATCH: "Patch",
  SKULL: "Totenkopf",
  THIRTEEN: "13",
  BIKE: "Bike",
  BEER: "Bier",
  SPADE: "Pik",
};

/**
 * Gewichte je Symbol, gleich auf allen drei Walzen (zusammen 63). Zusammen mit der
 * Gewinntabelle ergibt das eine Auszahlungsquote von 90,00 % (siehe PAYOUT_RATE).
 * Wer hier oder an der Tabelle etwas ändert, ändert die Quote.
 */
export const WEIGHTS: Record<SlotSymbol, number> = {
  PATCH: 6,
  SKULL: 9,
  THIRTEEN: 9,
  BIKE: 10,
  BEER: 12,
  SPADE: 17,
};

/** Drei gleiche Symbole: Vielfaches des Einsatzes (inklusive Einsatz). */
export const THREE_OF_A_KIND: Record<SlotSymbol, number> = {
  PATCH: 50,
  SKULL: 25,
  THIRTEEN: 12,
  BIKE: 10,
  BEER: 5,
  SPADE: 3,
};
/** Zwei Patches irgendwo auf der Linie */
export const TWO_PATCHES = 6;
/** Ein Patch irgendwo auf der Linie */
export const ONE_PATCH = 2;

export const MAX_MULTIPLIER = Math.max(...Object.values(THREE_OF_A_KIND), TWO_PATCHES, ONE_PATCH);

export type Reels = [SlotSymbol, SlotSymbol, SlotSymbol];

/** Vielfaches des Einsatzes für ein Ergebnis, 0 = verloren. */
export function multiplierFor(reels: readonly SlotSymbol[]): number {
  const [a, b, c] = reels;
  if (a === b && b === c) return THREE_OF_A_KIND[a];
  const patches = reels.filter((s) => s === "PATCH").length;
  if (patches === 2) return TWO_PATCHES;
  if (patches === 1) return ONE_PATCH;
  return 0;
}

/** Welche Walzen zum Gewinn beitragen (für die Hervorhebung). */
export function winningReels(reels: readonly SlotSymbol[]): boolean[] {
  const [a, b, c] = reels;
  if (a === b && b === c) return [true, true, true];
  return reels.map((s) => s === "PATCH");
}

export function isSlotSymbol(value: string): value is SlotSymbol {
  return (SYMBOLS as readonly string[]).includes(value);
}

export function parseReels(value: string): Reels | null {
  const parts = value.split(",");
  if (parts.length !== 3 || !parts.every(isSlotSymbol)) return null;
  return parts as Reels;
}

/** Exakte Auszahlungsquote und Trefferquote über alle 63³ Kombinationen. */
function computeRates() {
  const total = SYMBOLS.reduce((sum, s) => sum + WEIGHTS[s], 0) ** 3;
  let returned = 0;
  let hits = 0;
  let jackpots = 0;
  for (const a of SYMBOLS)
    for (const b of SYMBOLS)
      for (const c of SYMBOLS) {
        const weight = WEIGHTS[a] * WEIGHTS[b] * WEIGHTS[c];
        const m = multiplierFor([a, b, c]);
        returned += weight * m;
        if (m > 0) hits += weight;
        if (a === "PATCH" && b === "PATCH" && c === "PATCH") jackpots += weight;
      }
  return { payoutRate: returned / total, hitRate: hits / total, jackpotEvery: Math.round(total / jackpots) };
}

const rates = computeRates();
/** Anteil der Einsätze, der im Schnitt zurückgezahlt wird (0,9 = 90 %) */
export const PAYOUT_RATE = rates.payoutRate;
/** Anteil der Drehs mit Gewinn */
export const HIT_RATE = rates.hitRate;
/** Im Schnitt einmal Jackpot (3 Patches) in so vielen Drehs */
export const JACKPOT_EVERY = rates.jackpotEvery;

/** Gewinntabelle zum Anzeigen, höchster Gewinn zuerst. */
export type PaytableRow = { symbols: (SlotSymbol | null)[]; label: string; multiplier: number };
const paytableRows: PaytableRow[] = [
  ...SYMBOLS.map((s): PaytableRow => ({ symbols: [s, s, s], label: `3 × ${SYMBOL_LABELS[s]}`, multiplier: THREE_OF_A_KIND[s] })),
  { symbols: ["PATCH", "PATCH", null], label: "2 × Patch, egal wo", multiplier: TWO_PATCHES },
  { symbols: ["PATCH", null, null], label: "1 × Patch, egal wo", multiplier: ONE_PATCH },
];
export const PAYTABLE = paytableRows.sort((x, y) => y.multiplier - x.multiplier);

// ---------------------------------------------------------------- Risikoleiter
// Nach einem Gewinn kann man „Leiter drücken“: 50:50, ob sich der Gewinn verdoppelt oder ganz weg ist.
// Weil die Chance fair ist, bleibt die Auszahlungsquote der Maschine im Schnitt bei PAYOUT_RATE.

/** Chance, beim Drücken eine Stufe höher zu kommen */
export const LADDER_CHANCE = 0.5;
/** Höchste Stufe der Leiter als Vielfaches des Einsatzes (schützt die Clubkasse) */
export const LADDER_MAX_MULTIPLIER = 100;

/** Stufen der Leiter ab dem ursprünglichen Gewinn, jede doppelt so hoch, bis zur obersten Stufe. */
export function ladderRungs(base: number, bet: number): number[] {
  const rungs: number[] = [];
  if (base <= 0) return rungs;
  for (let value = base; value <= bet * LADDER_MAX_MULTIPLIER; value *= 2) rungs.push(value);
  return rungs;
}

/** Ob es über value noch eine Stufe gibt. */
export function canClimb(value: number, bet: number) {
  return value > 0 && value * 2 <= bet * LADDER_MAX_MULTIPLIER;
}
