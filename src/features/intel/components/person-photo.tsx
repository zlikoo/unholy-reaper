"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

export const UNKNOWN_PHOTO = "/fahndungsfoto-unbekannt.svg";

/** Foto einer Person (Link). Ohne Foto oder wenn der Link nicht lädt: Fahndungsfoto „Unbekannt“. */
export function PersonPhoto({ src, alt, className }: { src: string | null; alt: string; className?: string }) {
  const [failed, setFailed] = useState(false);
  const url = src && !failed ? src : UNKNOWN_PHOTO;
  return (
    <div className={cn("relative aspect-[3/4] overflow-hidden rounded-md border border-line bg-ink", className)}>
      {/* eslint-disable-next-line @next/next/no-img-element -- fremde Bild-Links, keine Optimierung */}
      <img
        src={url}
        alt={url === UNKNOWN_PHOTO ? `${alt} (kein Foto)` : alt}
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="size-full object-cover"
      />
    </div>
  );
}
