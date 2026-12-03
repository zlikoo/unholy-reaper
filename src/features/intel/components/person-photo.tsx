"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export const UNKNOWN_PHOTO = "/fahndungsfoto-unbekannt.svg";

/** Foto einer Person (Link). Ohne Foto oder wenn der Link nicht lädt: Fahndungsfoto „Unbekannt“. */
export function PersonPhoto({ src, alt, className }: { src: string | null; alt: string; className?: string }) {
  const [failed, setFailed] = useState(false);
  const ref = useRef<HTMLImageElement>(null);
  const url = src && !failed ? src : UNKNOWN_PHOTO;

  // Schlug das Laden schon vor der Hydration fehl, kam onError nie an: hier nachholen
  useEffect(() => {
    const img = ref.current;
    if (img && img.complete && img.naturalWidth === 0 && url !== UNKNOWN_PHOTO) setFailed(true);
  }, [url]);

  return (
    <div className={cn("relative aspect-[3/4] overflow-hidden rounded-md border border-line bg-ink", className)}>
      {/* eslint-disable-next-line @next/next/no-img-element -- fremde Bild-Links, keine Optimierung */}
      <img
        ref={ref}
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
