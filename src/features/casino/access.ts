import { type Actor, can, isAdmin } from "@/features/auth/permissions";

export type CasinoAccess = {
  /** Spielhalle in der Navigation zeigen */
  visible: boolean;
  /** Mit freigeschaltetem Guthaben spielen */
  play: boolean;
  /** Sessions freischalten, auszahlen, Statistik und Einstellungen */
  manage: boolean;
};

/**
 * Hauptschalter: Solange das hier `false` ist, ist die Spielhalle für alle ausgeblendet,
 * auch für Treasurer und Admins (kein Menüpunkt, Seiten liefern 404, Aktionen sind gesperrt).
 * Guthaben, Sessions und Einstellungen bleiben in der Datenbank. Zum Einschalten auf `true` setzen.
 */
export const CASINO_ENABLED = false;

const NO_ACCESS: CasinoAccess = { visible: false, play: false, manage: false };

/**
 * Vor der Freigabe sieht nur der Treasurer (und Admins) die Spielhalle, zum Testen.
 * Danach spielen alle ab Prospect; Treasurer, President und Vice verwalten.
 */
export function casinoAccess(actor: Actor, released: boolean): CasinoAccess {
  if (!CASINO_ENABLED) return NO_ACCESS;
  if (!released) {
    const insider = actor.role === "TREASURER" || isAdmin(actor);
    return { visible: insider, play: insider, manage: insider };
  }
  const play = can(actor, "casino.play");
  const manage = can(actor, "casino.manage");
  return { visible: play || manage, play, manage };
}
