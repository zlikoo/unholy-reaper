"use client";

import { useState, useTransition } from "react";
import { Copy, Eye, EyeOff, KeyRound } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import { copyText } from "@/lib/clipboard";
import { revealLockerSecretsAction, type RevealResult } from "../actions";

/** Zeigt die PIN erst nach Klick. Jeder Abruf wird im Log vermerkt. */
export function LockerSecrets({ lockerId, hasCode }: { lockerId: string; hasCode: boolean }) {
  const [result, setResult] = useState<RevealResult | null>(null);
  const [copied, setCopied] = useState(false);
  const [pending, startTransition] = useTransition();

  if (!hasCode) return <p className="text-sm text-ash">Keine PIN hinterlegt.</p>;

  if (result?.ok) {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-2 rounded-md border border-line bg-ink/70 px-3 py-1.5">
          <span className="font-display text-[10px] uppercase tracking-wider text-ash">PIN</span>
          <span className="font-mono text-lg tracking-[0.2em] text-bone">{result.code ?? "–"}</span>
          {result.code && (
            <button
              type="button"
              onClick={async () => {
                await copyText(result.code ?? "");
                setCopied(true);
                setTimeout(() => setCopied(false), 1500);
              }}
              className="rounded p-1 text-ash hover:bg-panel-2 hover:text-bone"
              aria-label="PIN kopieren"
              title="Kopieren"
            >
              {copied ? <span className="text-xs text-emerald-300">Kopiert</span> : <Copy className="size-4" />}
            </button>
          )}
        </div>
        <button type="button" onClick={() => setResult(null)} className={buttonClasses("ghost", "sm")}>
          <EyeOff className="size-3.5" /> Verbergen
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <span className="inline-flex items-center gap-2 text-sm text-ash">
        <KeyRound className="size-4 text-brass" aria-hidden />
        <span className="font-mono tracking-[0.3em]">••••</span>
      </span>
      <button
        type="button"
        disabled={pending}
        onClick={() => startTransition(async () => setResult(await revealLockerSecretsAction(lockerId)))}
        className={buttonClasses("secondary", "sm")}
        title="Der Abruf wird im Log vermerkt"
      >
        <Eye className="size-3.5" /> {pending ? "Lade …" : "PIN anzeigen"}
      </button>
      {result && !result.ok && <p className="w-full text-xs text-red-300">{result.error}</p>}
    </div>
  );
}
