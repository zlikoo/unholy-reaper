import { can } from "@/features/auth/permissions";
import { getCurrentUser } from "@/features/auth/session";
import { getPendingUpload } from "@/features/intel/map-settings";
import { db } from "@/lib/db";

// Nimmt beim Hochladen der Karte ein Paket Kacheln an (Felder "t-z-x-y" mit dem Bild).
// Gehört zu startMapUploadAction / finishMapUploadAction.

const MAX_TILE_BYTES = 512 * 1024;
const MAX_BATCH = 64;

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user || !can(user, "intel.manage")) return Response.json({ ok: false, error: "Keine Berechtigung." }, { status: 403 });

  const form = await req.formData();
  const version = Number.parseInt(String(form.get("version") ?? ""), 10);
  const pending = await getPendingUpload();
  if (!pending || pending.version !== version || pending.userId !== user.id) {
    return Response.json({ ok: false, error: "Der Upload ist abgelaufen. Bitte noch einmal starten." }, { status: 409 });
  }

  const tiles: { version: number; z: number; x: number; y: number; data: Uint8Array<ArrayBuffer> }[] = [];
  for (const [key, value] of form.entries()) {
    const m = /^t-(\d+)-(\d+)-(\d+)$/.exec(key);
    if (!m || typeof value === "string") continue;
    const [z, x, y] = m.slice(1).map(Number);
    if (z > pending.maxZoom || x >= 2 ** z || y >= 2 ** z) return Response.json({ ok: false, error: `Ungültige Kachel ${key}.` }, { status: 400 });
    if (value.size > MAX_TILE_BYTES) return Response.json({ ok: false, error: `Kachel ${key} ist zu groß.` }, { status: 400 });
    tiles.push({ version, z, x, y, data: new Uint8Array(await value.arrayBuffer()) });
  }
  if (tiles.length === 0 || tiles.length > MAX_BATCH) return Response.json({ ok: false, error: "Leeres oder zu großes Paket." }, { status: 400 });

  // Bei einem erneuten Versuch vorhandene Kacheln ersetzen
  await db.$transaction([
    db.mapTile.deleteMany({ where: { version, OR: tiles.map(({ z, x, y }) => ({ z, x, y })) } }),
    db.mapTile.createMany({ data: tiles }),
  ]);
  return Response.json({ ok: true, count: tiles.length });
}
