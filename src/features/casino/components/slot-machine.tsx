"use client";

import { useEffect, useRef, useState } from "react";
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
const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
/** Startet eine Uhr; der Rückgabewert wartet, bis seit dem Start mindestens ms vergangen sind. */
function startTimer() {
  const started = performance.now();
  return (ms: number) => sleep(Math.max(0, ms - (performance.now() - started)));
}

/** Wahlmöglichkeiten für Auto-Spin (Anzahl Drehs) */
const AUTO_COUNTS = [10, 25, 50, 100];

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
  // Auto-Spin: verbleibende Drehs (0 = aus). Der Ref steuert die Schleife, der State die Anzeige.
  const autoRef = useRef(0);
  const [autoLeft, setAutoLeft] = useState(0);
  const [autoTotal, setAutoTotal] = useState(0);
  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      autoRef.current = 0;
    };
  }, []);

  const busy = spinning.some(Boolean);
  const auto = autoLeft > 0;
  const locked = busy || auto;
  const canAfford = playable(bet, balance);
  const broke = !bets.some((b) => playable(b, balance));
  const highlight = result && result.payout > 0 && !busy ? winningReels(reels) : [false, false, false];

  /** Ein Dreh mit Einsatz b bei Guthaben money. Gibt das neue Guthaben und den Faktor zurück, bei Fehlern null. */
  async function spin(b: number, money: number): Promise<{ balance: number; multiplier: number } | null> {
    if (busyRef.current || !playable(b, money)) return null;
    busyRef.current = true;
    setError(null);
    setResult(null);
    setSpinId((n) => n + 1);
    setSpinning([true, true, true]);
    const reduced = reducedMotion();
    const minSpin = startTimer();

    let res: SpinResult;
    try {
      res = await spinAction(b);
    } catch {
      res = { ok: false, error: "Verbindung unterbrochen. Bitte noch einmal." };
    }
    if (!res.ok) {
      setSpinning([false, false, false]);
      setError(res.error);
      busyRef.current = false;
      return null;
    }

    // Walzen nacheinander anhalten
    const outcome = res;
    await (reduced ? sleep(0) : minSpin(650));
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
    return { balance: outcome.balance, multiplier: outcome.multiplier };
  }

  /** Dreht bis zu count-mal hintereinander mit dem gewählten Einsatz. */
  async function startAuto(count: number) {
    if (busyRef.current || autoRef.current > 0 || !canAfford) return;
    const b = bet;
    let money = balance;
    autoRef.current = count;
    setAutoTotal(count);
    setAutoLeft(count);
    while (autoRef.current > 0 && mountedRef.current) {
      const res = await spin(b, money);
      if (!res) break;
      money = res.balance;
      if (autoRef.current === 0) break; // zwischendurch gestoppt
      autoRef.current -= 1;
      setAutoLeft(autoRef.current);
      // Anhalten bei Jackpot oder wenn das Guthaben nicht mehr reicht
      if (res.multiplier === MAX_MULTIPLIER || !playable(b, money)) break;
      if (autoRef.current > 0) await sleep(reducedMotion() ? 300 : 900);
    }
    autoRef.current = 0;
    if (mountedRef.current) setAutoLeft(0);
  }

  function stopAuto() {
    autoRef.current = 0;
    setAutoLeft(0);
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
                  disabled={disabled || locked}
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

        {auto ? (
          <button
            type="button"
            onClick={stopAuto}
            className={buttonClasses("secondary", "md", "h-12 w-full text-base")}
            data-testid="casino-auto-stop"
          >
            Auto-Spin stoppen · Dreh {autoTotal - autoLeft + (busy ? 1 : 0)} von {autoTotal}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => spin(bet, balance)}
            disabled={busy || !canAfford}
            className={buttonClasses("primary", "md", "h-12 w-full text-base")}
            data-testid="casino-spin"
          >
            {busy ? "Läuft …" : `Drehen für ${formatMoney(bet)}`}
          </button>
        )}
        {!auto && (
          <div className="flex flex-wrap items-center gap-2" data-testid="casino-auto">
            <span className="text-sm font-medium text-ash">Auto-Spin</span>
            {AUTO_COUNTS.map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => startAuto(n)}
                disabled={busy || !canAfford}
                className="h-8 min-w-11 rounded-md border border-line px-2.5 text-sm tabular-nums text-ash transition-colors hover:border-ash/50 hover:text-bone disabled:cursor-not-allowed disabled:opacity-40"
              >
                {n}×
              </button>
            ))}
          </div>
        )}
        {auto && (
          <p className="text-center text-xs text-ash">Hält bei Jackpot an oder wenn das Guthaben nicht mehr reicht.</p>
        )}
        {broke && !busy && <p className="text-center text-sm text-ash">Dein Guthaben reicht für keinen Dreh mehr.</p>}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
        <p className="text-xs text-ash">
          {test ? "Testsession: nichts davon landet in der Kasse." : "Zum Aufhören: Auszahlung anfordern, dann bekommst du dein Guthaben ausgezahlt."}
        </p>
        {!locked && (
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
