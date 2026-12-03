"use client";

import { useRef, useState } from "react";
import { buttonClasses } from "@/components/ui/button";
import { ActionButton } from "@/components/ui/form";
import { formatMoney, formatSignedMoney } from "@/lib/format";
import { cn } from "@/lib/utils";
import { requestCashoutAction, spinAction, type SpinResult } from "../actions";
import { MAX_MULTIPLIER, type Reels, type SlotSymbol, winningReels } from "../slot";
import { SlotSymbolIcon } from "./slot-symbol";

export type SpinHistoryItem = { id: string; reels: Reels; bet: number; payout: number };

// Feste Bildstreifen für die Dreh-Animation (das Ergebnis kommt vom Server)
const STRIPS: SlotSymbol[][] = [
  ["SPADE", "BEER", "SKULL", "BIKE", "PATCH", "THIRTEEN", "BEER", "SPADE", "SKULL", "BIKE"],
  ["BIKE", "SPADE", "THIRTEEN", "BEER", "SKULL", "PATCH", "SPADE", "BIKE", "BEER", "THIRTEEN"],
  ["THIRTEEN", "SKULL", "SPADE", "PATCH", "BEER", "BIKE", "SKULL", "SPADE", "THIRTEEN", "BEER"],
];

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export function SlotMachine({
  initialBalance,
  stake,
  bets,
  maxBet,
  test,
  initialReels,
  initialHistory,
}: {
  initialBalance: number;
  /** Eingezahlt in dieser Session (für die Bilanz) */
  stake: number;
  bets: number[];
  /** Höchster Einsatz, den die Kasse gerade abdeckt (null = unbegrenzt, z. B. Testsession) */
  maxBet: number | null;
  test: boolean;
  initialReels: Reels;
  initialHistory: SpinHistoryItem[];
}) {
  const [balance, setBalance] = useState(initialBalance);
  const playable = (b: number, money: number) => b <= money && (maxBet === null || b <= maxBet);
  const [bet, setBet] = useState(() => bets.find((b) => playable(b, initialBalance)) ?? bets[0]);
  const [reels, setReels] = useState<Reels>(initialReels);
  const [spinning, setSpinning] = useState([false, false, false]);
  const [spinId, setSpinId] = useState(0);
  const [result, setResult] = useState<{ bet: number; payout: number; multiplier: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState(initialHistory);
  const busyRef = useRef(false);

  const busy = spinning.some(Boolean);
  const canAfford = playable(bet, balance);
  const broke = !bets.some((b) => playable(b, balance));
  const highlight = result && result.payout > 0 && !busy ? winningReels(reels) : [false, false, false];

  async function spin() {
    if (busyRef.current || !canAfford) return;
    busyRef.current = true;
    setError(null);
    setResult(null);
    setSpinId((n) => n + 1);
    setSpinning([true, true, true]);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const started = performance.now();

    let res: SpinResult;
    try {
      res = await spinAction(bet);
    } catch {
      res = { ok: false, error: "Verbindung unterbrochen. Bitte noch einmal." };
    }
    if (!res.ok) {
      setSpinning([false, false, false]);
      setError(res.error);
      busyRef.current = false;
      return;
    }

    // Walzen nacheinander anhalten
    const outcome = res;
    await sleep(reduced ? 0 : Math.max(0, 650 - (performance.now() - started)));
    for (let i = 0; i < 3; i++) {
      if (i > 0 && !reduced) await sleep(280);
      setReels((prev) => {
        const next = [...prev] as Reels;
        next[i] = outcome.reels[i];
        return next;
      });
      setSpinning((prev) => prev.map((v, j) => (j === i ? false : v)));
    }

    setBalance(outcome.balance);
    setResult({ bet: outcome.bet, payout: outcome.payout, multiplier: outcome.multiplier });
    setHistory((h) => [{ id: `${Date.now()}`, reels: outcome.reels, bet: outcome.bet, payout: outcome.payout }, ...h].slice(0, 8));
    if (!playable(outcome.bet, outcome.balance)) {
      const fallback = [...bets].reverse().find((b) => playable(b, outcome.balance));
      if (fallback) setBet(fallback);
    }
    busyRef.current = false;
  }

  const sessionResult = balance - stake;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-ash">Guthaben{test && " (Testsession)"}</p>
          <p className="font-display text-4xl tabular-nums text-bone" data-testid="casino-balance">
            {formatMoney(balance)}
          </p>
        </div>
        <div className="text-right">
          <p className="text-sm text-ash">Bilanz dieser Session</p>
          <p className={cn("font-display text-xl tabular-nums", sessionResult >= 0 ? "text-emerald-300" : "text-red-300")}>
            {sessionResult === 0 ? formatMoney(0) : formatSignedMoney(sessionResult)}
          </p>
        </div>
      </div>

      {/* Walzen */}
      <div className="rounded-lg border border-line bg-coal p-3 sm:p-4">
        <div className="grid grid-cols-3 gap-2 sm:gap-3">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className={cn(
                "relative h-28 overflow-hidden rounded-md border bg-ink transition-colors sm:h-32",
                highlight[i] ? "border-brass bg-brass/10" : "border-line",
              )}
              data-testid={`reel-${i}`}
              data-symbol={spinning[i] ? "" : reels[i]}
            >
              {spinning[i] ? (
                <div className="motion-safe:animate-reel-spin">
                  {[...STRIPS[i], ...STRIPS[i]].map((s, k) => (
                    <div key={k} className="flex h-28 items-center justify-center opacity-60 blur-[1px] sm:h-32">
                      <SlotSymbolIcon symbol={s} size={56} />
                    </div>
                  ))}
                </div>
              ) : (
                <div key={`${i}-${spinId}`} className="flex h-full items-center justify-center motion-safe:animate-reel-stop">
                  <SlotSymbolIcon symbol={reels[i]} size={68} />
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="mt-3 min-h-14 text-center" aria-live="polite" data-testid="casino-result">
          {busy ? (
            <p className="pt-3 text-sm text-ash">Die Walzen laufen …</p>
          ) : error ? (
            <p className="pt-3 text-sm text-red-300">{error}</p>
          ) : result ? (
            result.payout > 0 ? (
              <div>
                {result.multiplier === MAX_MULTIPLIER && <p className="font-brand text-2xl text-brass">Jackpot!</p>}
                <p className="font-display text-3xl tabular-nums text-brass">{formatSignedMoney(result.payout - result.bet)}</p>
                <p className="text-xs text-ash">
                  {result.multiplier}× Einsatz, {formatMoney(result.payout)} zurück
                </p>
              </div>
            ) : (
              <div>
                <p className="font-display text-2xl text-ash">Kein Gewinn</p>
                <p className="text-xs text-ash">{formatSignedMoney(-result.bet)}</p>
              </div>
            )
          ) : (
            <p className="pt-3 text-sm text-ash">Einsatz wählen und drehen.</p>
          )}
        </div>
      </div>

      {/* Einsatz und Drehen */}
      <div className="space-y-3">
        <div>
          <p className="mb-1.5 text-sm font-medium text-ash">Einsatz</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" role="radiogroup" aria-label="Einsatz">
            {bets.map((b) => {
              const disabled = !playable(b, balance);
              return (
                <button
                  key={b}
                  type="button"
                  role="radio"
                  aria-checked={bet === b}
                  disabled={disabled || busy}
                  onClick={() => setBet(b)}
                  className={cn(
                    "h-10 rounded-md border text-sm font-medium tabular-nums transition-colors disabled:cursor-not-allowed disabled:opacity-40",
                    bet === b ? "border-blood-bright bg-blood/20 text-bone" : "border-line text-ash hover:border-ash/50 hover:text-bone",
                  )}
                >
                  {formatMoney(b)}
                </button>
              );
            })}
          </div>
          {maxBet !== null && bets.some((b) => b > maxBet) && (
            <p className="mt-1.5 text-xs text-ash">Höhere Einsätze kann die Clubkasse gerade nicht abdecken.</p>
          )}
        </div>

        <button
          type="button"
          onClick={spin}
          disabled={busy || !canAfford}
          className={buttonClasses("primary", "md", "h-12 w-full text-base")}
          data-testid="casino-spin"
        >
          {busy ? "Läuft …" : `Drehen für ${formatMoney(bet)}`}
        </button>
        {broke && !busy && <p className="text-center text-sm text-ash">Dein Guthaben reicht für keinen Dreh mehr.</p>}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
        <p className="text-xs text-ash">
          {test ? "Testsession: nichts davon landet in der Kasse." : "Zum Aufhören: Auszahlung anfordern, dann bekommst du dein Guthaben ausgezahlt."}
        </p>
        {!busy && (
          <ActionButton
            action={requestCashoutAction}
            confirmMessage={
              test
                ? "Testsession beenden?"
                : balance > 0
                  ? `Session beenden und ${formatMoney(balance)} auszahlen lassen?`
                  : "Session beenden?"
            }
            variant={broke ? "primary" : "secondary"}
          >
            {test ? "Testsession beenden" : balance > 0 ? "Auszahlen lassen" : "Session beenden"}
          </ActionButton>
        )}
      </div>

      {history.length > 0 && (
        <div>
          <p className="mb-1.5 text-sm font-medium text-ash">Letzte Drehs</p>
          <ul className="divide-y divide-line/60 rounded-md border border-line" data-testid="casino-history">
            {history.map((h) => (
              <li key={h.id} className="flex items-center gap-3 px-3 py-1.5">
                <span className="flex gap-1">
                  {h.reels.map((s, k) => (
                    <SlotSymbolIcon key={k} symbol={s} size={20} />
                  ))}
                </span>
                <span className="flex-1 text-xs text-ash">Einsatz {formatMoney(h.bet)}</span>
                <span className={cn("text-sm tabular-nums", h.payout > h.bet ? "text-brass" : h.payout === h.bet ? "text-ash" : "text-ash/70")}>
                  {h.payout === h.bet ? "± 0 $" : formatSignedMoney(h.payout - h.bet)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
