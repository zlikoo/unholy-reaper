import type { MajorityType } from "@/generated/prisma/enums";

/**
 * Ergebnis eines Beschlusses. Enthaltungen zählen nicht als abgegebene Stimme.
 * - Einfache Mehrheit: mehr Ja- als Nein-Stimmen.
 * - Zweidrittelmehrheit: mindestens zwei Drittel der abgegebenen Stimmen sind Ja.
 */
export function resolutionPassed({ majority, votesYes, votesNo }: { majority: MajorityType; votesYes: number; votesNo: number }) {
  if (votesYes === 0) return false;
  if (majority === "TWO_THIRDS") return votesYes * 3 >= (votesYes + votesNo) * 2;
  return votesYes > votesNo;
}
