"use client";

import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { buttonClasses } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { saveTurfAction } from "../actions";
import type { TurfPoint } from "../points";

export type MapInfoProps = { version: number; side: number; maxZoom: number };
export type MapTurf = { id: string; name: string | null; points: TurfPoint[] };
export type MapGroup = { id: string; name: string; color: string; color2: string | null; relationLabel: string; turfs: MapTurf[] };
/** Auftrag zum Einzeichnen: neuer Turf (ohne turfId) oder Ecken eines vorhandenen ändern. */
export type DrawRequest = { groupId: string; groupName: string; color: string; turfId?: string; name?: string | null; points?: TurfPoint[]; nonce: number };
export type FocusRequest = { groupId: string; turfId?: string; nonce: number };

/** Ab dieser Zoomstufe stehen die Namen auf den Turfs. */
const LABEL_ZOOM = 3;
const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
const patternId = (groupId: string) => `turf-stripes-${groupId}`;

export default function TurfMap({
  info,
  groups,
  selectedId,
  onSelect,
  focus,
  draw,
  onDrawEnd,
}: {
  info: MapInfoProps;
  groups: MapGroup[];
  selectedId: string | null;
  onSelect: (groupId: string | null) => void;
  focus: FocusRequest | null;
  draw: DrawRequest | null;
  onDrawEnd: () => void;
}) {
  const { version, side, maxZoom } = info;
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const turfLayerRef = useRef<L.LayerGroup | null>(null);
  const drawLayerRef = useRef<L.LayerGroup | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const rendererRef = useRef<L.SVG | null>(null);
  const onSelectRef = useRef(onSelect);
  // Für die Startansicht: die Turfs beim ersten Anzeigen
  const initialTurfsRef = useRef(groups.flatMap((g) => g.turfs.map((t) => t.points)));
  const drawingRef = useRef(false);

  const [points, setPoints] = useState<TurfPoint[]>([]);
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, startSaving] = useTransition();
  const pointsRef = useRef<TurfPoint[]>([]);
  const editing = Boolean(draw?.turfId);

  useEffect(() => {
    onSelectRef.current = onSelect;
  }, [onSelect]);
  useEffect(() => {
    pointsRef.current = points;
  }, [points]);

  // ------------------------------------------------------------ Karte anlegen
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const map = L.map(el, {
      crs: L.CRS.Simple,
      minZoom: 0,
      maxZoom: maxZoom + 1,
      // Nur ganze Zoomstufen: dann liegen die Kacheln pixelgenau, ohne helle Fugen (vor allem auf dem iPhone)
      zoomSnap: 1,
      zoomDelta: 1,
      wheelPxPerZoomLevel: 120,
      attributionControl: false,
      zoomControl: false,
      maxBoundsViscosity: 0.7,
    });
    const bounds = L.latLngBounds(map.unproject([0, side], maxZoom), map.unproject([side, 0], maxZoom));
    L.tileLayer(`/api/akte/kacheln/${version}/{z}/{x}/{y}`, {
      tileSize: 256,
      noWrap: true,
      bounds,
      minZoom: 0,
      maxZoom: maxZoom + 1,
      maxNativeZoom: maxZoom,
      keepBuffer: 3,
    }).addTo(map);
    map.setMaxBounds(bounds.pad(0.15));
    // Start: alle eingezeichneten Turfs, ohne Turfs die ganze Insel (ohne den Meeresrand ringsum)
    const turfPoints = initialTurfsRef.current.flat();
    if (turfPoints.length >= 3) {
      map.fitBounds(L.latLngBounds(turfPoints.map((p) => map.unproject([p[0] * side, p[1] * side], maxZoom))), { padding: [40, 40], maxZoom: maxZoom - 2 });
    } else {
      map.fitBounds(L.latLngBounds(map.unproject([side * 0.14, side * 0.97], maxZoom), map.unproject([side * 0.86, side * 0.03], maxZoom)));
    }
    L.control.zoom({ position: "bottomright", zoomInTitle: "Hineinzoomen", zoomOutTitle: "Herauszoomen" }).addTo(map);

    // Eigener SVG-Renderer, damit gestreifte Füllungen (zwei Farben) als <pattern> möglich sind
    const renderer = L.svg({ padding: 0.5 });
    map.addLayer(renderer);
    rendererRef.current = renderer;
    svgRef.current = (renderer as unknown as { _container?: SVGSVGElement })._container ?? null;
    turfLayerRef.current = L.layerGroup().addTo(map);
    drawLayerRef.current = L.layerGroup().addTo(map);

    const updateLabels = () => el.classList.toggle("intel-labels-off", map.getZoom() < LABEL_ZOOM);
    map.on("zoomend", updateLabels);
    updateLabels();
    map.on("click", () => {
      if (!drawingRef.current) onSelectRef.current(null);
    });
    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
      svgRef.current = null;
    };
  }, [version, side, maxZoom]);

  const toLatLng = (map: L.Map, p: TurfPoint) => map.unproject([p[0] * side, p[1] * side], maxZoom);
  const toPoint = (map: L.Map, ll: L.LatLng): TurfPoint => {
    const px = map.project(ll, maxZoom);
    return [clamp01(px.x / side), clamp01(px.y / side)];
  };

  // ------------------------------------------------------------ Turfs zeichnen
  useEffect(() => {
    const map = mapRef.current;
    const layer = turfLayerRef.current;
    if (!map || !layer) return;
    layer.clearLayers();

    // Streifenmuster für Gruppen mit zwei Farben
    const svg = svgRef.current;
    if (svg) {
      let defs = svg.querySelector("defs");
      if (!defs) {
        defs = document.createElementNS("http://www.w3.org/2000/svg", "defs");
        svg.prepend(defs);
      }
      defs.innerHTML = groups
        .filter((g) => g.color2)
        .map(
          (g) =>
            `<pattern id="${patternId(g.id)}" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="7" height="14" fill="${g.color}"/><rect x="7" width="7" height="14" fill="${g.color2}"/></pattern>`,
        )
        .join("");
    }

    for (const group of groups) {
      const active = selectedId === group.id;
      const dimmed = selectedId !== null && !active;
      for (const turf of group.turfs) {
        if (draw?.turfId === turf.id) continue; // wird gerade bearbeitet
        const polygon = L.polygon(
          turf.points.map((p) => toLatLng(map, p)),
          {
            color: group.color,
            weight: active ? 3 : 2,
            opacity: dimmed ? 0.45 : 0.95,
            fillColor: group.color2 ? `url(#${patternId(group.id)})` : group.color,
            fillOpacity: active ? 0.55 : dimmed ? 0.15 : 0.35,
            interactive: !draw,
            renderer: rendererRef.current ?? undefined,
          },
        );
        polygon.bindTooltip(turf.name ? `${group.name} · ${turf.name}` : group.name, {
          permanent: true,
          direction: "center",
          className: cn("turf-label", dimmed && "turf-label-dim"),
        });
        polygon.on("click", (e) => {
          L.DomEvent.stopPropagation(e);
          onSelectRef.current(group.id);
        });
        polygon.addTo(layer);
      }
    }
    // toLatLng hängt nur von side/maxZoom ab
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [groups, selectedId, draw, version]);

  // ------------------------------------------------------------ Hinzoomen
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !focus) return;
    const group = groups.find((g) => g.id === focus.groupId);
    const turfs = group?.turfs.filter((t) => !focus.turfId || t.id === focus.turfId) ?? [];
    const latlngs = turfs.flatMap((t) => t.points.map((p) => toLatLng(map, p)));
    if (latlngs.length > 0) map.flyToBounds(L.latLngBounds(latlngs), { padding: [48, 48], maxZoom: maxZoom - 1, duration: 0.6 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focus?.nonce]);

  // ------------------------------------------------------------ Einzeichnen
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    drawingRef.current = Boolean(draw);
    if (!draw) return;
    /* eslint-disable react-hooks/set-state-in-effect -- neuer Zeichenauftrag setzt den Zustand zurück */
    setPoints(draw.points ?? []);
    setName(draw.name ?? "");
    setError(null);
    /* eslint-enable react-hooks/set-state-in-effect */
    map.doubleClickZoom.disable();
    const container = containerRef.current;
    container?.classList.add("intel-drawing");
    // Oben links liegt das Zeichen-Panel: dort Platz lassen, damit keine Ecke darunter verschwindet
    if (draw.points?.length)
      map.flyToBounds(L.latLngBounds(draw.points.map((p) => toLatLng(map, p))), {
        paddingTopLeft: [60, 210],
        paddingBottomRight: [70, 50],
        maxZoom: maxZoom,
        duration: 0.5,
      });

    const onClick = (e: L.LeafletMouseEvent) => {
      const p = toPoint(map, e.latlng);
      setPoints((prev) => (draw.turfId && prev.length >= 3 ? insertIntoNearestEdge(prev, p) : [...prev, p]));
    };
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ["INPUT", "TEXTAREA"].includes(target.tagName)) return;
      if (e.key === "Escape") onDrawEnd();
      if ((e.key === "z" && (e.ctrlKey || e.metaKey)) || e.key === "Backspace") {
        e.preventDefault();
        setPoints((prev) => prev.slice(0, -1));
      }
    };
    map.on("click", onClick);
    window.addEventListener("keydown", onKey);
    return () => {
      map.off("click", onClick);
      window.removeEventListener("keydown", onKey);
      map.doubleClickZoom.enable();
      container?.classList.remove("intel-drawing");
      drawLayerRef.current?.clearLayers();
      drawingRef.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draw?.nonce]);

  // Ecken und Vorschau anzeigen
  useEffect(() => {
    const map = mapRef.current;
    const layer = drawLayerRef.current;
    if (!map || !layer) return;
    layer.clearLayers();
    if (!draw) return;
    const latlngs = points.map((p) => toLatLng(map, p));
    const style = { color: draw.color, weight: 2.5, dashArray: "6 5", fillColor: draw.color, fillOpacity: 0.25, interactive: false };
    const shape = latlngs.length >= 3 ? L.polygon(latlngs, style) : L.polyline(latlngs, style);
    shape.addTo(layer);

    latlngs.forEach((ll, i) => {
      const marker = L.marker(ll, {
        draggable: true,
        keyboard: false,
        icon: L.divIcon({ className: cn("turf-vertex", i === 0 && "turf-vertex-first"), iconSize: [14, 14] }),
      });
      marker.on("drag", () => {
        const next = latlngs.slice();
        next[i] = marker.getLatLng();
        shape.setLatLngs(next);
      });
      marker.on("dragend", () => {
        const p = toPoint(map, marker.getLatLng());
        setPoints((prev) => prev.map((q, j) => (j === i ? p : q)));
      });
      // Rechtsklick (oder langes Drücken) entfernt die Ecke
      marker.on("contextmenu", (e) => {
        L.DomEvent.preventDefault(e.originalEvent);
        setPoints((prev) => (prev.length > 3 || !draw.turfId ? prev.filter((_, j) => j !== i) : prev));
      });
      marker.on("click", (e) => L.DomEvent.stopPropagation(e));
      marker.addTo(layer);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [points, draw?.nonce]);

  function save() {
    if (!draw) return;
    setError(null);
    startSaving(async () => {
      const result = await saveTurfAction({ id: draw.turfId, groupId: draw.groupId, name, points: pointsRef.current });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      onDrawEnd();
      router.refresh();
    });
  }

  return (
    <div className="relative h-full w-full">
      <div ref={containerRef} className="intel-map absolute inset-0" data-testid="intel-map" />
      {draw && (
        <div className="absolute left-3 right-3 top-3 z-[1000] max-w-md rounded-lg border border-line bg-panel/95 p-3 text-sm sm:right-auto" data-testid="draw-panel">
          <p className="font-medium text-bone">
            {editing ? "Turf ändern" : "Turf einzeichnen"}: {draw.groupName}
          </p>
          <p className="mt-0.5 text-xs leading-relaxed text-ash">
            {editing
              ? "Ecken ziehen zum Verschieben. Ein Klick auf die Karte fügt an der nächsten Kante eine Ecke ein, Rechtsklick auf eine Ecke entfernt sie."
              : "Die Ecken des Gebiets nacheinander auf der Karte anklicken. Ecken lassen sich danach noch verschieben. Esc bricht ab."}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={60}
              placeholder="Name, optional (z. B. Grove Street)"
              className="h-9 min-w-0 flex-1 rounded-md border border-line bg-ink px-2.5 text-sm text-bone placeholder:text-ash/60 focus:border-blood-bright focus:outline-none"
              aria-label="Name des Turfs"
            />
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span className="text-xs text-ash" data-testid="draw-count">
              {points.length} {points.length === 1 ? "Ecke" : "Ecken"}
            </span>
            {!editing && (
              <button type="button" className={buttonClasses("ghost", "sm")} onClick={() => setPoints((p) => p.slice(0, -1))} disabled={points.length === 0}>
                Letzte Ecke weg
              </button>
            )}
            <span className="flex-1" />
            <button type="button" className={buttonClasses("secondary", "sm")} onClick={onDrawEnd} disabled={saving}>
              Abbrechen
            </button>
            <button type="button" className={buttonClasses("primary", "sm")} onClick={save} disabled={saving || points.length < 3}>
              {saving ? "Speichert …" : "Speichern"}
            </button>
          </div>
          {error && <p className="mt-2 text-xs text-red-300">{error}</p>}
        </div>
      )}
    </div>
  );
}

/** Fügt eine Ecke in die Kante ein, die dem Klick am nächsten liegt (Kartenkoordinaten sind quadratisch). */
function insertIntoNearestEdge(points: TurfPoint[], p: TurfPoint): TurfPoint[] {
  const px = (q: TurfPoint) => ({ x: q[0], y: q[1] });
  const c = px(p);
  let best = 0;
  let bestDist = Number.POSITIVE_INFINITY;
  for (let i = 0; i < points.length; i++) {
    const a = px(points[i]);
    const b = px(points[(i + 1) % points.length]);
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = dx * dx + dy * dy || 1;
    const t = Math.max(0, Math.min(1, ((c.x - a.x) * dx + (c.y - a.y) * dy) / len));
    const d = (a.x + t * dx - c.x) ** 2 + (a.y + t * dy - c.y) ** 2;
    if (d < bestDist) {
      bestDist = d;
      best = i;
    }
  }
  return [...points.slice(0, best + 1), p, ...points.slice(best + 1)];
}
