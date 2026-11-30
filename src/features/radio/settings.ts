import "server-only";
import { db } from "@/lib/db";
import type { RadioChannels } from "./channels";

export const RADIO_KEY = "radio.channels";

type Stored = RadioChannels & { updatedById?: string | null };

function parse(value: string | undefined): Stored {
  try {
    const data = value ? (JSON.parse(value) as Partial<Stored>) : {};
    const str = (v: unknown) => (typeof v === "string" && v.trim() !== "" ? v : null);
    return { primary: str(data.primary), secondary: str(data.secondary), auto: str(data.auto), updatedById: str(data.updatedById) };
  } catch {
    return { primary: null, secondary: null, auto: null, updatedById: null };
  }
}

/** Aktuelle Funkkanäle mit Zeitpunkt und Person der letzten Änderung. */
export async function getRadio() {
  const setting = await db.setting.findUnique({ where: { key: RADIO_KEY } });
  const stored = parse(setting?.value);
  const updatedBy = stored.updatedById
    ? await db.user.findUnique({ where: { id: stored.updatedById }, select: { name: true, roadName: true } })
    : null;
  const channels: RadioChannels = { primary: stored.primary, secondary: stored.secondary, auto: stored.auto };
  return { channels, updatedAt: setting?.updatedAt ?? null, updatedBy };
}
