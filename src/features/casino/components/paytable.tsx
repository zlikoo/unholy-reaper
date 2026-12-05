import { formatNumber } from "@/lib/format";
import { HIT_RATE, JACKPOT_EVERY, LADDER_MAX_MULTIPLIER, PAYOUT_RATE, PAYTABLE } from "../slot";
import { SlotSymbolIcon } from "./slot-symbol";

const percent = (value: number, digits = 0) =>
  new Intl.NumberFormat("de-DE", { style: "percent", minimumFractionDigits: digits, maximumFractionDigits: digits }).format(value);

/** Gewinntabelle mit Quote. Gewinne verstehen sich inklusive Einsatz. */
export function Paytable() {
  return (
    <div>
      <ul className="divide-y divide-line/60">
        {PAYTABLE.map((row) => (
          <li key={row.label} className="flex items-center gap-3 px-4 py-2 sm:px-5">
            <span className="flex shrink-0 gap-1">
              {row.symbols.map((s, i) =>
                s ? (
                  <SlotSymbolIcon key={i} symbol={s} size={22} />
                ) : (
                  <span key={i} className="inline-flex size-[22px] items-center justify-center text-xs text-ash/60">
                    ·
                  </span>
                ),
              )}
            </span>
            <span className="min-w-0 flex-1 text-sm text-ash">{row.label}</span>
            <span className="font-display text-base tabular-nums text-bone">{row.multiplier}×</span>
          </li>
        ))}
      </ul>
      <p className="border-t border-line px-4 py-3 text-xs leading-relaxed text-ash sm:px-5">
        Gewinne inklusive Einsatz: 10× heißt bei 500 $ Einsatz 5.000 $ zurück. Im Schnitt zahlt die Maschine {percent(PAYOUT_RATE)} der
        Einsätze zurück, der Rest geht an den Club. Etwa {percent(HIT_RATE)} der Drehs gewinnen, der Jackpot fällt rechnerisch einmal in{" "}
        {formatNumber(JACKPOT_EVERY)} Drehs.
      </p>
      <p className="border-t border-line px-4 py-3 text-xs leading-relaxed text-ash sm:px-5">
        <span className="text-bone">Risikoleiter:</span> Nach jedem Gewinn kannst du die Leiter drücken. 50:50, ob sich der Gewinn
        verdoppelt oder ganz weg ist, bis höchstens {LADDER_MAX_MULTIPLIER}× Einsatz. Aussteigen geht jederzeit. An der Quote ändert das
        nichts.
      </p>
    </div>
  );
}
