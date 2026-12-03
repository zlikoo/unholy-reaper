import { can } from "@/features/auth/permissions";
import { getCurrentUser } from "@/features/auth/session";
import { db } from "@/lib/db";

// Eine Kachel der Karte. Die URL enthält die Version, die Antwort darf also dauerhaft im Browser bleiben.

function contentType(bytes: Uint8Array) {
  if (bytes[0] === 0x89 && bytes[1] === 0x50) return "image/png";
  if (bytes[0] === 0xff && bytes[1] === 0xd8) return "image/jpeg";
  return "image/webp";
}

export async function GET(_req: Request, ctx: RouteContext<"/api/akte/kacheln/[v]/[z]/[x]/[y]">) {
  const user = await getCurrentUser();
  if (!user || !can(user, "intel.view")) return new Response("Forbidden", { status: 403 });
  const { v, z, x, y } = await ctx.params;
  const [version, zoom, tx, ty] = [v, z, x, y].map((n) => Number.parseInt(n, 10));
  if (![version, zoom, tx, ty].every((n) => Number.isInteger(n) && n >= 0)) return new Response("Bad Request", { status: 400 });

  const tile = await db.mapTile.findUnique({ where: { version_z_x_y: { version, z: zoom, x: tx, y: ty } } });
  if (!tile) return new Response("Not Found", { status: 404 });
  const bytes = new Uint8Array(tile.data);
  return new Response(bytes, {
    headers: { "Content-Type": contentType(bytes), "Cache-Control": "private, max-age=31536000, immutable" },
  });
}
