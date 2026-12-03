/** Ecken eines Turfs: [x, y] zwischen 0 und 1, bezogen auf das quadratische Kartenbild. */
export type TurfPoint = [number, number];

export const MAX_TURF_POINTS = 200;

/** Prüft und rundet Ecken aus dem Browser. null bei ungültigen Daten. */
export function sanitizePoints(value: unknown): TurfPoint[] | null {
  if (!Array.isArray(value) || value.length < 3 || value.length > MAX_TURF_POINTS) return null;
  const points: TurfPoint[] = [];
  for (const p of value) {
    if (!Array.isArray(p) || p.length !== 2) return null;
    const [x, y] = p;
    if (typeof x !== "number" || typeof y !== "number" || !Number.isFinite(x) || !Number.isFinite(y)) return null;
    if (x < 0 || x > 1 || y < 0 || y > 1) return null;
    points.push([Math.round(x * 1e6) / 1e6, Math.round(y * 1e6) / 1e6]);
  }
  return points;
}

export function parsePoints(json: string): TurfPoint[] {
  try {
    return sanitizePoints(JSON.parse(json)) ?? [];
  } catch {
    return [];
  }
}
