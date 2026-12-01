import "server-only";
import { randomInt } from "node:crypto";
import { RADIO_CHANNELS, type RadioChannels } from "./channels";

/** Kanäle sind dreistellige ganze Zahlen (100 bis 999). */
export const MIN_CHANNEL = 100;
export const MAX_CHANNEL = 999;

/** Zufällige neue Kanäle, alle verschieden und anders als vorher. */
export function randomChannels(previous: RadioChannels): RadioChannels {
  const used = new Set<string>(Object.values(previous).filter((v): v is string => Boolean(v)));
  const result = {} as RadioChannels;
  for (const { key } of RADIO_CHANNELS) {
    let value = "";
    do {
      value = String(randomInt(MIN_CHANNEL, MAX_CHANNEL + 1));
    } while (used.has(value));
    used.add(value);
    result[key] = value;
  }
  return result;
}
