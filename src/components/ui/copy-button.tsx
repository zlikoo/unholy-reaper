"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { copyText } from "@/lib/clipboard";
import { cn } from "@/lib/utils";

/** Kopier-Symbol: kopiert einen Wert und zeigt kurz einen Haken. */
export function CopyButton({ value, label, className }: { value: string; label: string; className?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        await copyText(value);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      }}
      title={copied ? "Kopiert" : label}
      aria-label={label}
      className={cn(
        "inline-flex items-center justify-center rounded p-1 transition-colors",
        copied ? "text-emerald-300" : "text-ash hover:bg-panel-2 hover:text-bone",
        className,
      )}
    >
      {copied ? <Check className="size-3.5" aria-hidden /> : <Copy className="size-3.5" aria-hidden />}
    </button>
  );
}
