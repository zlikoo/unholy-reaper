"use client";

import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useRouter } from "next/navigation";
import { MapPin, Package, Pill, Users } from "lucide-react";
import { createElement, useEffect, useRef, useState, useTransition } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { buttonClasses } from "@/components/ui/button";
import { MAP_PLACE_TYPE_COLORS, MAP_PLACE_TYPE_LABELS, MAP_PLACE_TYPES, type MapPlaceTypeValue } from "@/lib/labels";
import { cn } from "@/lib/utils";
import { deletePlaceAction, savePlaceAction, saveTurfAction } from "../actions";
import type { TurfPoint } from "../points";

export type MapInfoProps = { version: number; side: number; maxZoom: number };
export type MapTurf = { id: string; name: string | null; points: TurfPoint[] };
export type MapGroup = { id: string; name: string; color: string; color2: string | null; relationLabel: string; turfs: MapTurf[] };
/** Auftrag zum Einzeichnen: neuer Turf (ohne turfId) oder Ecken eines vorhandenen ändern. */
export type DrawRequest = { groupId: string; groupName: string; color: string; turfId?: string; name?: string | null; points?: TurfPoint[]; nonce: number };
export type FocusRequest = { groupId: string; turfId?: string; nonce: number };
/** Ort (Pin) auf der Karte */
export type MapPlace = { id: string; type: MapPlaceTypeValue; name: string; x: number; y: number; groupId: string | null; notes: string | null; confidential: boolean };
type PlaceDraft = Omit<MapPlace, "id"> & { id?: string };

// Symbole der Pins als SVG (einmal beim Laden erzeugt)
const PLACE_ICONS: Record<MapPlaceTypeValue, string> = Object.fromEntries(
  ([["DEALER", Pill], ["STASH", Package], ["MEETING", Users], ["OTHER", MapPin]] as const).map(([type, Icon]) => [
    type,
    renderToStaticMarkup(createElement(Icon, { size: 15, strokeWidth: 2.25, color: "#fff", "aria-hidden": true })),
  ]),
) as Record<MapPlaceTypeValue, string>;

function placeIcon(type: MapPlaceTypeValue, color: string, active = false) {
  return L.divIcon({
    className: "",
    html: `<div class="place-pin${active ? " place-pin-active" : ""}" style="background:${color}">${PLACE_ICONS[type]}</div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  });
}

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
  places,
  canEdit,
}: {
  info: MapInfoProps;
  groups: MapGroup[];
  selectedId: string | null;
  onSelect: (groupId: string | null) => void;
  focus: FocusRequest | null;
  draw: DrawRequest | null;
  onDrawEnd: () => void;
  places: MapPlace[];
  canEdit: boolean;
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
  const placeLayerRef = useRef<L.LayerGroup | null>(null);

  // Ebenen ein-/ausblenden, Orte setzen und ansehen
  const [showTurfs, setShowTurfs] = useState(true);
  const [showPlaces, setShowPlaces] = useState(true);
  const [placing, setPlacing] = useState(false);
  const [placeDraft, setPlaceDraft] = useState<PlaceDraft | null>(null);
  const [viewPlace, setViewPlace] = useState<MapPlace | null>(null);
  const [placeError, setPlaceError] = useState<string | null>(null);
  const [placeSaving, startPlaceSaving] = useTransition();
  const busyRef = useRef(false);
  const placeColor = (type: MapPlaceTypeValue, groupId: string | null) => groups.find((g) => g.id === groupId)?.color ?? MAP_PLACE_TYPE_COLORS[type];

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
    placeLayerRef.current = L.layerGroup().addTo(map);
    drawLayerRef.current = L.layerGroup().addTo(map);

    const updateLabels = () => el.classList.toggle("intel-labels-off", map.getZoom() < LABEL_ZOOM);
    map.on("zoomend", updateLabels);
    updateLabels();
    map.on("click", () => {
      if (!drawingRef.current && !busyRef.current) onSelectRef.current(null);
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
    if (!showTurfs) return;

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
  }, [groups, selectedId, draw, version, showTurfs]);

  // ------------------------------------------------------------ Orte (Pins)
  useEffect(() => {
    busyRef.current = placing || placeDraft !== null;
  }, [placing, placeDraft]);

  useEffect(() => {
    const map = mapRef.current;
    const layer = placeLayerRef.current;
    if (!map || !layer) return;
    layer.clearLayers();
    if (!showPlaces && !placeDraft) return;
    for (const place of showPlaces ? places : []) {
      if (placeDraft?.id === place.id) continue; // wird gerade bearbeitet
      const marker = L.marker(toLatLng(map, [place.x, place.y]), {
        icon: placeIcon(place.type, placeColor(place.type, place.groupId), viewPlace?.id === place.id),
        keyboard: false,
        interactive: !draw && !placing,
        title: `${MAP_PLACE_TYPE_LABELS[place.type]}: ${place.name}`,
      });
      marker.bindTooltip(`${MAP_PLACE_TYPE_LABELS[place.type]}: ${place.name}`, { direction: "top", offset: [0, -12], className: "place-tooltip" });
      marker.on("click", (e) => {
        L.DomEvent.stopPropagation(e);
        if (placeDraft) return;
        setPlaceError(null);
        if (canEdit) setPlaceDraft({ ...place });
        else setViewPlace(place);
      });
      marker.addTo(layer);
    }
    // Ort, der gerade gesetzt oder bearbeitet wird: verschiebbar
    if (placeDraft) {
      const marker = L.marker(toLatLng(map, [placeDraft.x, placeDraft.y]), {
        icon: placeIcon(placeDraft.type, placeColor(placeDraft.type, placeDraft.groupId), true),
        draggable: true,
        keyboard: false,
      });
      marker.on("dragend", () => {
        const [x, y] = toPoint(map, marker.getLatLng());
        setPlaceDraft((d) => (d ? { ...d, x, y } : d));
      });
      marker.on("click", (e) => L.DomEvent.stopPropagation(e));
      marker.addTo(layer);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [places, groups, showPlaces, placeDraft, viewPlace, draw, placing, version]);

  // Ort setzen: nächster Klick auf die Karte
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !placing) return;
    const container = containerRef.current;
    container?.classList.add("intel-drawing");
    const onClick = (e: L.LeafletMouseEvent) => {
      const [x, y] = toPoint(map, e.latlng);
      setPlaceDraft({ type: "DEALER", name: "", x, y, groupId: selectedId, notes: null, confidential: false });
      setPlacing(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPlacing(false);
    };
    map.once("click", onClick);
    window.addEventListener("keydown", onKey);
    return () => {
      map.off("click", onClick);
      window.removeEventListener("keydown", onKey);
      container?.classList.remove("intel-drawing");
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [placing]);

  function savePlace() {
    if (!placeDraft) return;
    setPlaceError(null);
    startPlaceSaving(async () => {
      const result = await savePlaceAction(placeDraft);
      if (!result.ok) {
        setPlaceError(result.error);
        return;
      }
      setPlaceDraft(null);
      router.refresh();
    });
  }

  function removePlace() {
    if (!placeDraft?.id || !window.confirm(`„${placeDraft.name}“ von der Karte löschen?`)) return;
    const id = placeDraft.id;
    startPlaceSaving(async () => {
      const result = await deletePlaceAction(id);
      if (!result.ok) {
        setPlaceError(result.error);
        return;
      }
      setPlaceDraft(null);
      router.refresh();
    });
  }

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
      {!draw && (
        <div className="absolute right-3 top-3 z-[1000] flex flex-wrap justify-end gap-1.5">
          {[
            { label: "Turfs", on: showTurfs, toggle: () => setShowTurfs((v) => !v) },
            { label: "Orte", on: showPlaces, toggle: () => setShowPlaces((v) => !v) },
          ].map((t) => (
            <button
              key={t.label}
              type="button"
              onClick={t.toggle}
              aria-pressed={t.on}
              className={cn(
                "rounded-md border border-line bg-coal/90 px-2.5 py-1 text-xs",
                t.on ? "text-bone" : "text-ash line-through decoration-ash/60",
              )}
            >
              {t.label}
            </button>
          ))}
          {canEdit && !placeDraft && (
            <button
              type="button"
              onClick={() => {
                setViewPlace(null);
                setShowPlaces(true);
                setPlacing((v) => !v);
              }}
              className={cn("rounded-md border px-2.5 py-1 text-xs", placing ? "border-blood-bright bg-blood/30 text-bone" : "border-line bg-coal/90 text-bone")}
              data-testid="place-add"
            >
              {placing ? "Klick auf die Karte … (Esc)" : "Ort setzen"}
            </button>
          )}
        </div>
      )}
      {placeDraft && !draw && (
        <div className="absolute left-3 right-3 top-12 z-[1000] max-w-sm rounded-lg border border-line bg-panel/95 p-3 text-sm sm:right-auto sm:top-3" data-testid="place-panel">
          <p className="font-medium text-bone">{placeDraft.id ? "Ort bearbeiten" : "Neuer Ort"}</p>
          <p className="mt-0.5 text-xs text-ash">Den Pin kannst du auf der Karte an die richtige Stelle ziehen.</p>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <select
              value={placeDraft.type}
              onChange={(e) => setPlaceDraft({ ...placeDraft, type: e.target.value as MapPlaceTypeValue })}
              className="h-9 rounded-md border border-line bg-ink px-2 text-sm text-bone"
              aria-label="Art des Orts"
            >
              {MAP_PLACE_TYPES.map((t) => (
                <option key={t} value={t}>
                  {MAP_PLACE_TYPE_LABELS[t]}
                </option>
              ))}
            </select>
            <select
              value={placeDraft.groupId ?? ""}
              onChange={(e) => setPlaceDraft({ ...placeDraft, groupId: e.target.value || null })}
              className="h-9 rounded-md border border-line bg-ink px-2 text-sm text-bone"
              aria-label="Gruppe"
            >
              <option value="">keine Gruppe</option>
              {groups.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
            <input
              value={placeDraft.name}
              onChange={(e) => setPlaceDraft({ ...placeDraft, name: e.target.value })}
              maxLength={60}
              placeholder="Name, z. B. Dealer am Strand"
              className="col-span-2 h-9 rounded-md border border-line bg-ink px-2.5 text-sm text-bone placeholder:text-ash/60 focus:border-blood-bright focus:outline-none"
              aria-label="Name des Orts"
            />
            <input
              value={placeDraft.notes ?? ""}
              onChange={(e) => setPlaceDraft({ ...placeDraft, notes: e.target.value })}
              maxLength={300}
              placeholder="Notiz, optional (z. B. nur nachts)"
              className="col-span-2 h-9 rounded-md border border-line bg-ink px-2.5 text-sm text-bone placeholder:text-ash/60 focus:border-blood-bright focus:outline-none"
              aria-label="Notiz"
            />
            <label className="col-span-2 flex items-center gap-2 text-xs text-bone">
              <input
                type="checkbox"
                checked={placeDraft.confidential}
                onChange={(e) => setPlaceDraft({ ...placeDraft, confidential: e.target.checked })}
                className="size-4 rounded border-line bg-ink accent-blood"
              />
              Vertraulich (nur der Vorstand sieht den Ort)
            </label>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            {placeDraft.id && (
              <button type="button" className={buttonClasses("ghost", "sm", "text-red-300")} onClick={removePlace} disabled={placeSaving}>
                Löschen
              </button>
            )}
            <span className="flex-1" />
            <button type="button" className={buttonClasses("secondary", "sm")} onClick={() => setPlaceDraft(null)} disabled={placeSaving}>
              Abbrechen
            </button>
            <button type="button" className={buttonClasses("primary", "sm")} onClick={savePlace} disabled={placeSaving || !placeDraft.name.trim()}>
              {placeSaving ? "Speichert …" : "Speichern"}
            </button>
          </div>
          {placeError && <p className="mt-2 text-xs text-red-300">{placeError}</p>}
        </div>
      )}
      {viewPlace && !placeDraft && (
        <div className="absolute left-3 right-3 top-12 z-[1000] max-w-sm rounded-lg border border-line bg-panel/95 p-3 text-sm sm:right-auto sm:top-3" data-testid="place-view">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs text-ash">{MAP_PLACE_TYPE_LABELS[viewPlace.type]}</p>
              <p className="font-medium text-bone">{viewPlace.name}</p>
            </div>
            <button type="button" className="text-xs text-ash hover:text-bone" onClick={() => setViewPlace(null)}>
              Schließen
            </button>
          </div>
          {viewPlace.groupId && <p className="mt-1 text-xs text-ash">Gruppe: {groups.find((g) => g.id === viewPlace.groupId)?.name ?? "–"}</p>}
          {viewPlace.notes && <p className="mt-1 whitespace-pre-line text-xs text-ash">{viewPlace.notes}</p>}
        </div>
      )}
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
