import "server-only";
import { randomInt } from "node:crypto";
import { type Reels, type SlotSymbol, SYMBOLS, WEIGHTS } from "./slot";

const TOTAL_WEIGHT = SYMBOLS.reduce((sum, s) => sum + WEIGHTS[s], 0);

function drawSymbol(): SlotSymbol {
  let roll = randomInt(TOTAL_WEIGHT);
  for (const symbol of SYMBOLS) {
    roll -= WEIGHTS[symbol];
    if (roll < 0) return symbol;
  }
  return SYMBOLS[SYMBOLS.length - 1];
}

/** Drei unabhängige Walzen, gewürfelt mit dem kryptografischen Zufallsgenerator. */
export function drawReels(): Reels {
  return [drawSymbol(), drawSymbol(), drawSymbol()];
}

/** Risikoleiter: true = eine Stufe höher, false = Gewinn weg (50:50, kryptografischer Zufall). */
export function drawLadder(): boolean {
  return randomInt(2) === 1;
}
