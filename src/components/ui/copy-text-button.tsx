"use client";

import { useState, type ReactNode } from "react";
import { Check, Copy } from "lucide-react";
import { copyText } from "@/lib/clipboard";
import { buttonClasses } from "./button";

/** Knopf mit Beschriftung, der einen (längeren) Text kopiert, z. B. eine ganze Liste. */
export function CopyTextButton({ value, children }: { value: string; children: ReactNode }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        await copyText(value);
        setCopied(true);
        setTimeout(() => setCopied(false), 1800);
      }}
      className={buttonClasses("secondary", "md")}
    >
      {copied ? <Check className="size-4 text-emerald-300" aria-hidden /> : <Copy className="size-4" aria-hidden />}
      {copied ? "Kopiert" : children}
    </button>
  );
}
