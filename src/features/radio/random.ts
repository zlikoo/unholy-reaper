import "server-only";
import { randomInt } from "node:crypto";
import { RADIO_CHANNELS, type RadioChannels } from "./channels";

/** Neue Kanäle liegen hier; darunter sind auf vielen Servern Polizei und Rettungsdienst. */
const MIN_CHANNEL = 20;
const MAX_CHANNEL = 499;

/** Format des bisherigen Werts übernehmen: "112.4" bleibt mit einer Nachkommastelle, "5" bleibt ganzzahlig. */
function formatOf(previous: string | null, fallbackDecimals: number) {
  const value = previous?.trim() ?? "";
  const decimal = /^\d+([.,])(\d+)$/.exec(value);
  if (decimal) return { decimals: Math.min(decimal[2].length, 3), separator: decimal[1] };
  if (/^\d+$/.test(value)) return { decimals: 0, separator: "." };
  return { decimals: fallbackDecimals, separator: "." };
}

/** Zufällige neue Kanäle, alle verschieden und anders als vorher. */
export function randomChannels(previous: RadioChannels): RadioChannels {
  const used = new Set<string>(Object.values(previous).filter((v): v is string => Boolean(v)));
  const result = {} as RadioChannels;
  for (const { key } of RADIO_CHANNELS) {
    const { decimals, separator } = formatOf(previous[key], key === "auto" ? 0 : 1);
    let value = "";
    for (let attempt = 0; attempt < 100; attempt++) {
      value = String(randomInt(MIN_CHANNEL, MAX_CHANNEL + 1));
      if (decimals > 0) value += separator + String(randomInt(0, 10 ** decimals)).padStart(decimals, "0");
      if (!used.has(value)) break;
    }
    used.add(value);
    result[key] = value;
  }
  return result;
}
