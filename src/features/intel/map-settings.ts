import "server-only";
import { db } from "@/lib/db";

export const MAP_KEY = "intel.map";
export const MAP_PENDING_KEY = "intel.map.pending";
export const TILE_SIZE = 256;

/** Hochgeladene Karte: quadratisch auf `side` Pixel aufgefüllt, Kacheln von Zoom 0 bis `maxZoom`. */
export type MapInfo = {
  version: number;
  side: number;
  maxZoom: number;
  /** Bildformat der Kacheln, z. B. image/webp */
  format: string;
  width: number;
  height: number;
  uploadedAt: string;
  uploadedBy: string | null;
};

export type PendingUpload = Omit<MapInfo, "format" | "uploadedAt" | "uploadedBy"> & { startedAt: string; userId: string };

async function readJson<T>(key: string): Promise<T | null> {
  const setting = await db.setting.findUnique({ where: { key } });
  if (!setting) return null;
  try {
    return JSON.parse(setting.value) as T;
  } catch {
    return null;
  }
}

export function getMapInfo() {
  return readJson<MapInfo>(MAP_KEY);
}

export function getPendingUpload() {
  return readJson<PendingUpload>(MAP_PENDING_KEY);
}

export async function writeSetting(key: string, value: unknown) {
  const json = JSON.stringify(value);
  await db.setting.upsert({ where: { key }, create: { key, value: json }, update: { value: json } });
}

/** Anzahl Kacheln einer vollständigen Pyramide bis `maxZoom` (1 + 4 + 16 + …). */
export function expectedTiles(maxZoom: number) {
  let n = 0;
  for (let z = 0; z <= maxZoom; z++) n += 4 ** z;
  return n;
}
