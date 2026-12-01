import "server-only";
import { db } from "@/lib/db";
import { isUniqueViolation } from "@/lib/prisma-errors";
import { collectChanges, describeChanges, logActivity } from "@/features/activity/log";
import { RADIO_CHANNELS, type RadioChannels } from "./channels";
import { randomChannels } from "./random";

export const RADIO_KEY = "radio.channels";
/** Die Kanäle wechseln automatisch, wenn die letzte Änderung so lange her ist. */
export const RADIO_ROTATE_HOURS = 24;
const ROTATE_MS = RADIO_ROTATE_HOURS * 60 * 60 * 1000;

type Stored = RadioChannels & { updatedById: string | null; automatic: boolean };

function parse(value: string | undefined): Stored {
  try {
    const data = value ? (JSON.parse(value) as Partial<Record<keyof Stored, unknown>>) : {};
    const str = (v: unknown) => (typeof v === "string" && v.trim() !== "" ? v : null);
    return {
      primary: str(data.primary),
      secondary: str(data.secondary),
      auto: str(data.auto),
      updatedById: str(data.updatedById),
      automatic: data.automatic === true,
    };
  } catch {
    return { primary: null, secondary: null, auto: null, updatedById: null, automatic: false };
  }
}

export function serializeRadio(channels: RadioChannels, updatedById: string | null, automatic = false) {
  return JSON.stringify({ ...channels, updatedById, automatic });
}

export function radioChanges(before: RadioChannels, after: RadioChannels) {
  return collectChanges(Object.fromEntries(RADIO_CHANNELS.map((c) => [c.label, [before[c.key], after[c.key]]])));
}

/**
 * Wechselt die Kanäle automatisch, wenn sie älter als 24 Stunden sind (oder noch nie gesetzt wurden).
 * Nur ein Aufruf gewinnt, auch wenn mehrere gleichzeitig laden (Vergleich über den gespeicherten Wert).
 */
async function rotateIfDue(setting: { value: string; updatedAt: Date } | null) {
  if (setting && Date.now() - setting.updatedAt.getTime() < ROTATE_MS) return false;
  const before = parse(setting?.value);
  const channels = randomChannels(before);
  const value = serializeRadio(channels, null, true);
  if (setting) {
    // Nur wechseln, wenn noch der gelesene Stand gespeichert ist (sonst war jemand schneller)
    const result = await db.setting.updateMany({ where: { key: RADIO_KEY, value: setting.value }, data: { value } });
    if (result.count === 0) return false;
  } else {
    try {
      await db.setting.create({ data: { key: RADIO_KEY, value } });
    } catch (error) {
      if (isUniqueViolation(error)) return false;
      throw error;
    }
  }
  await logActivity({
    userId: null,
    action: "settings.radio.auto",
    entityType: "SETTINGS",
    summary: `Funk automatisch gewechselt (alle ${RADIO_ROTATE_HOURS} Stunden): ${describeChanges(radioChanges(before, channels))}`,
    changes: radioChanges(before, channels),
  });
  return true;
}

/** Aktuelle Funkkanäle mit Zeitpunkt und Person der letzten Änderung; `autoRotate` wechselt fällige Kanäle. */
export async function getRadio({ autoRotate = false } = {}) {
  let setting = await db.setting.findUnique({ where: { key: RADIO_KEY } });
  if (autoRotate && (await rotateIfDue(setting))) {
    setting = await db.setting.findUnique({ where: { key: RADIO_KEY } });
  }
  const stored = parse(setting?.value);
  const updatedBy = stored.updatedById
    ? await db.user.findUnique({ where: { id: stored.updatedById }, select: { name: true, roadName: true } })
    : null;
  const channels: RadioChannels = { primary: stored.primary, secondary: stored.secondary, auto: stored.auto };
  const updatedAt = setting?.updatedAt ?? null;
  return {
    channels,
    updatedAt,
    updatedBy,
    automatic: stored.automatic,
    nextRotation: updatedAt ? new Date(updatedAt.getTime() + ROTATE_MS) : null,
  };
}
