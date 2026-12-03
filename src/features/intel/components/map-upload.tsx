"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { buttonClasses } from "@/components/ui/button";
import { Alert } from "@/components/ui/misc";
import { finishMapUploadAction, startMapUploadAction } from "../actions";

const TILE = 256;
/** Pakete klein halten (Vercel nimmt höchstens 4,5 MB pro Anfrage an) */
const BATCH_TILES = 32;
const BATCH_BYTES = 2_500_000;

type Progress = { done: number; total: number; phase: string };

/** Halbiert ein Bild mit Glättung (für die kleineren Zoomstufen). */
async function halve(src: ImageBitmap): Promise<ImageBitmap> {
  const w = Math.max(1, Math.round(src.width / 2));
  const h = Math.max(1, Math.round(src.height / 2));
  const canvas = new OffscreenCanvas(w, h);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Der Browser kann das Bild nicht verkleinern.");
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(src, 0, 0, w, h);
  return createImageBitmap(canvas);
}

/**
 * Zerlegt die Karte im Browser in Kacheln (256 × 256, Zoomstufe 0 bis maxZoom) und lädt sie in
 * Paketen hoch. So muss der Server kein riesiges Bild verarbeiten.
 */
export function MapUpload() {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [progress, setProgress] = useState<Progress | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const busy = useRef(false);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [running]);

  async function upload() {
    if (!file || busy.current) return;
    busy.current = true;
    setRunning(true);
    setError(null);
    setDone(false);
    try {
      setProgress({ done: 0, total: 1, phase: "Bild wird gelesen …" });
      const full = await createImageBitmap(file);
      const start = await startMapUploadAction({ width: full.width, height: full.height });
      if (!start.ok) throw new Error(start.error);
      const { version, side, maxZoom } = start;
      let total = 0;
      for (let z = 0; z <= maxZoom; z++) total += 4 ** z;

      // Farbe für den Rand: Pixel oben links (offenes Meer)
      const probe = new OffscreenCanvas(1, 1).getContext("2d");
      if (!probe) throw new Error("Der Browser unterstützt kein Canvas.");
      probe.drawImage(full, 2, 2, 1, 1, 0, 0, 1, 1);
      const [r, g, b] = probe.getImageData(0, 0, 1, 1).data;
      const background = `rgb(${r}, ${g}, ${b})`;

      const tile = new OffscreenCanvas(TILE, TILE);
      const ctx = tile.getContext("2d");
      if (!ctx) throw new Error("Der Browser unterstützt kein Canvas.");
      let format = "image/webp";
      let sent = 0;
      let batch = new FormData();
      let count = 0;
      let bytes = 0;
      const flush = async () => {
        if (count === 0) return;
        batch.set("version", String(version));
        let lastError = "";
        for (let attempt = 0; attempt < 3; attempt++) {
          const res = await fetch("/api/akte/kacheln", { method: "POST", body: batch }).catch(() => null);
          const json = (await res?.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
          if (res?.ok && json?.ok) {
            sent += count;
            setProgress({ done: sent, total, phase: "Kacheln werden hochgeladen …" });
            batch = new FormData();
            count = 0;
            bytes = 0;
            return;
          }
          lastError = json?.error ?? `Fehler ${res?.status ?? "Verbindung"}`;
          if (res && res.status < 500 && res.status !== 429) break;
          await new Promise((resolve) => setTimeout(resolve, 800 * (attempt + 1)));
        }
        throw new Error(lastError);
      };

      // Von der größten Stufe abwärts, jede Stufe ist das halbierte Bild der vorigen
      let level = full;
      for (let z = maxZoom; z >= 0; z--) {
        if (z < maxZoom) {
          const smaller = await halve(level);
          if (level !== full) level.close();
          level = smaller;
        }
        const scale = 2 ** (z - maxZoom);
        const offX = ((side - full.width) / 2) * scale;
        const offY = ((side - full.height) / 2) * scale;
        const n = 2 ** z;
        for (let ty = 0; ty < n; ty++) {
          for (let tx = 0; tx < n; tx++) {
            ctx.fillStyle = background;
            ctx.fillRect(0, 0, TILE, TILE);
            // Ausschnitt des Bildes, der in diese Kachel fällt
            const sx = tx * TILE - offX;
            const sy = ty * TILE - offY;
            const x0 = Math.max(0, sx);
            const y0 = Math.max(0, sy);
            const x1 = Math.min(level.width, sx + TILE);
            const y1 = Math.min(level.height, sy + TILE);
            if (x1 > x0 && y1 > y0) ctx.drawImage(level, x0, y0, x1 - x0, y1 - y0, x0 - sx, y0 - sy, x1 - x0, y1 - y0);
            const blob = await tile.convertToBlob({ type: "image/webp", quality: 0.82 });
            if (blob.type !== "image/webp") format = blob.type;
            batch.append(`t-${z}-${tx}-${ty}`, blob);
            count++;
            bytes += blob.size;
            if (count >= BATCH_TILES || bytes >= BATCH_BYTES) await flush();
          }
        }
      }
      await flush();
      if (level !== full) level.close();
      full.close();

      setProgress({ done: total, total, phase: "Wird abgeschlossen …" });
      const finish = await finishMapUploadAction(version, format);
      if (!finish.ok) throw new Error(finish.error);
      setDone(true);
      setProgress(null);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Das Hochladen ist fehlgeschlagen.");
      setProgress(null);
    } finally {
      busy.current = false;
      setRunning(false);
    }
  }

  const percent = progress ? Math.round((progress.done / Math.max(1, progress.total)) * 100) : 0;

  return (
    <div className="space-y-4">
      {error && <Alert tone="error">{error}</Alert>}
      {done && (
        <Alert tone="success">
          Fertig, die neue Karte ist aktiv.{" "}
          <Link href="/akte" className="font-semibold underline underline-offset-4">
            Zur Akte
          </Link>
        </Alert>
      )}
      <label className="block space-y-1.5">
        <span className="text-sm font-medium text-ash">Kartenbild (PNG, JPG oder WebP)</span>
        <input
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          disabled={running}
          className="block w-full text-sm text-ash file:mr-3 file:rounded-md file:border-0 file:bg-panel-2 file:px-3 file:py-2 file:text-sm file:text-bone hover:file:bg-line"
          data-testid="map-file"
        />
      </label>
      {progress && (
        <div className="space-y-1.5" aria-live="polite">
          <div className="h-2 overflow-hidden rounded bg-panel-2">
            <div className="h-full bg-blood-bright transition-[width]" style={{ width: `${percent}%` }} />
          </div>
          <p className="text-xs text-ash">
            {progress.phase} {progress.total > 1 && `${progress.done} von ${progress.total} Kacheln (${percent} %)`}
          </p>
        </div>
      )}
      <button type="button" className={buttonClasses("primary")} onClick={upload} disabled={!file || running} data-testid="map-upload">
        {running ? "Lädt hoch …" : "Hochladen"}
      </button>
      {running && <p className="text-xs text-ash">Bitte die Seite offen lassen, bis der Upload fertig ist.</p>}
    </div>
  );
}
