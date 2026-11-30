"use client";

import { useState } from "react";
import { Car, Motorbike, Truck } from "lucide-react";
import type { VehicleType } from "@/generated/prisma/enums";
import { cn } from "@/lib/utils";
import { findCatalogEntry } from "../catalog";

const ICONS = { MOTORCYCLE: Motorbike, CAR: Car, OTHER: Truck } as const;

/**
 * Fahrzeugfoto: eigenes Foto (URL), sonst ein Beispielbild aus dem Modellkatalog,
 * sonst ein Symbol. Lädt ein Bild nicht, greift die nächste Stufe.
 */
export function VehicleImage({ src, type, alt, className }: { src: string | null; type: VehicleType; alt: string; className?: string }) {
  const [failed, setFailed] = useState<string[]>([]);
  const Icon = ICONS[type];
  const example = findCatalogEntry(alt)?.image ?? null;

  const candidates = [src, example].filter((url): url is string => Boolean(url) && !failed.includes(url as string));
  const url = candidates[0];

  if (!url) {
    return (
      <div className={cn("flex items-center justify-center bg-gradient-to-br from-panel-2 to-ink", className)}>
        <Icon className="size-12 text-line" strokeWidth={1.25} aria-hidden />
      </div>
    );
  }
  const isExample = url === example && url !== src;
  return (
    <div className={cn("relative overflow-hidden bg-ink", className)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={url}
        alt={isExample ? `${alt} (Beispielbild)` : alt}
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => setFailed((list) => [...list, url])}
        className="size-full object-cover"
      />
      {isExample && (
        <span className="absolute bottom-2 right-2 rounded bg-ink/80 px-1.5 py-0.5 font-display text-[10px] uppercase tracking-wider text-ash backdrop-blur">
          Beispielbild
        </span>
      )}
    </div>
  );
}
