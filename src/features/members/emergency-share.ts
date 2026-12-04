import "server-only";
import { randomBytes, timingSafeEqual } from "node:crypto";
import { db } from "@/lib/db";
import { decryptSecret, encryptSecret } from "@/lib/crypto";

// Teilen-Link für die Notfallkontakte (z. B. für EMS): Wer den Link hat, sieht die Liste ohne Login.
// Es gibt immer höchstens einen gültigen Link. Neu erzeugen macht den alten ungültig.
// Der Schlüssel liegt verschlüsselt in den Einstellungen, damit der Vorstand den Link später wieder anzeigen kann.

const SETTING_KEY = "emergency.share";

type Stored = { token: string; createdAt: string; createdById: string | null };

export type ShareLink = { token: string; createdAt: Date; createdBy: string | null };

async function readStored(): Promise<{ token: string; createdAt: Date; createdById: string | null } | null> {
  const setting = await db.setting.findUnique({ where: { key: SETTING_KEY } });
  if (!setting) return null;
  try {
    const stored = JSON.parse(setting.value) as Stored;
    const token = decryptSecret(stored.token);
    return token ? { token, createdAt: new Date(stored.createdAt), createdById: stored.createdById } : null;
  } catch {
    return null;
  }
}

/** Aktueller Link (für den Vorstand), mit Namen von dem, der ihn erzeugt hat. */
export async function getShareLink(): Promise<ShareLink | null> {
  const stored = await readStored();
  if (!stored) return null;
  const by = stored.createdById
    ? await db.user.findUnique({ where: { id: stored.createdById }, select: { name: true, roadName: true } })
    : null;
  return { token: stored.token, createdAt: stored.createdAt, createdBy: by ? (by.roadName ?? by.name) : null };
}

/** Neuen Link erzeugen; ein alter Link ist danach ungültig. */
export async function createShareToken(createdById: string) {
  const token = randomBytes(18).toString("base64url");
  const value = JSON.stringify({ token: encryptSecret(token), createdAt: new Date().toISOString(), createdById } satisfies Stored);
  await db.setting.upsert({ where: { key: SETTING_KEY }, create: { key: SETTING_KEY, value }, update: { value } });
  return token;
}

export async function deleteShareToken() {
  await db.setting.deleteMany({ where: { key: SETTING_KEY } });
}

/** Prüft einen Schlüssel aus der URL (zeitkonstanter Vergleich). */
export async function isValidShareToken(token: string) {
  if (!/^[A-Za-z0-9_-]{20,64}$/.test(token)) return false;
  const stored = await readStored();
  if (!stored) return false;
  const a = Buffer.from(token);
  const b = Buffer.from(stored.token);
  return a.length === b.length && timingSafeEqual(a, b);
}
