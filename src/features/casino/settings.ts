import "server-only";
import { db } from "@/lib/db";

export const CASINO_SETTINGS_KEY = "casino.settings";

export type CasinoSettings = {
  /** Für alle freigegeben? Vorher sieht nur der Treasurer (und Admins) die Spielhalle. */
  released: boolean;
  /** Einsatzstufen pro Dreh in $ */
  bets: number[];
  /** Höchstes Guthaben pro Session in $ (Summe aller Einzahlungen) */
  maxStake: number;
};

export const DEFAULT_CASINO_SETTINGS: CasinoSettings = {
  released: false,
  bets: [100, 250, 500, 1000],
  maxStake: 50_000,
};

export async function getCasinoSettings(): Promise<CasinoSettings> {
  const setting = await db.setting.findUnique({ where: { key: CASINO_SETTINGS_KEY } });
  if (!setting) return DEFAULT_CASINO_SETTINGS;
  try {
    const stored = JSON.parse(setting.value) as Partial<CasinoSettings>;
    const bets = Array.isArray(stored.bets) ? stored.bets.filter((b) => Number.isInteger(b) && b > 0).sort((a, b) => a - b) : [];
    return {
      released: stored.released === true,
      bets: bets.length > 0 ? bets : DEFAULT_CASINO_SETTINGS.bets,
      maxStake: Number.isInteger(stored.maxStake) && (stored.maxStake ?? 0) > 0 ? stored.maxStake! : DEFAULT_CASINO_SETTINGS.maxStake,
    };
  } catch {
    return DEFAULT_CASINO_SETTINGS;
  }
}

export async function saveCasinoSettings(settings: CasinoSettings) {
  const value = JSON.stringify(settings);
  await db.setting.upsert({ where: { key: CASINO_SETTINGS_KEY }, create: { key: CASINO_SETTINGS_KEY, value }, update: { value } });
}
