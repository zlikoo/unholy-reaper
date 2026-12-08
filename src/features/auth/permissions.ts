// Rechte nach Rang. Diese Datei ist auch im Browser nutzbar (Buttons ein-/ausblenden),
// geprüft wird aber immer zusätzlich auf dem Server.
//
// Lesen: Alle ab Prospect sehen Fahrzeuge, Rezepte, Mitglieder, Notfallkontakte und die
// Schließfächer, für die ihr Rang freigeschaltet ist. Die Preisliste erst ab Fullpatch, die Kasse
// nur Officers und Enforcer (nicht Fullpatch), das Waffenlager nur President, Vice, Sergeant at
// Arms und Enforcer. Hangarounds sind keine Mitglieder und sehen nur Dashboard, Schwarzes Brett
// (Aushänge "für alle") und Clubregeln. Admins sehen immer alles.
//
// Road Captain: Officer für Ausfahrten und Fahrzeuge.
// Enforcer: kein Vorstand. Fullpatch-Rechte plus Verwarnungen (Sicherheit, Disziplin,
//   Durchsetzung der Clubregeln, handelt auf Anweisung des Vorstands).
// Vice President: sieht alles, was der President sieht (auch Beiträge und alle Schließfächer).
// Unity: Admin des Servers, kein Club-Mitglied, kontrolliert das Tool. Sieht alles, was der President
//   sieht, ändert aber nichts (keine Buchungen, Zusagen oder Vorfälle).
//   Zahlt keine Beiträge, steht nicht in Notfallkontakten, Church-Anwesenheit und Auswahllisten.
//   Vergeben und bearbeiten dürfen den Rang nur President und Admins.
// Admin (IT): kein Rang, sondern ein Häkchen am Mitglied. Gibt alle Rechte, unabhängig vom
//   Club-Rang (z. B. Fullpatch + Admin). Admin-Konten bearbeiten und das Häkchen vergeben
//   dürfen nur Admins und der President.
import type { PostAudience } from "@/generated/prisma/enums";
import { Role } from "@/generated/prisma/enums";

const { PRESIDENT, VICE_PRESIDENT, SERGEANT_AT_ARMS, TREASURER, ROAD_CAPTAIN, ENFORCER, MEMBER, PROSPECT, HANGAROUND, UNITY } = Role;

const FULL_MEMBERS = [PRESIDENT, VICE_PRESIDENT, SERGEANT_AT_ARMS, TREASURER, ROAD_CAPTAIN, ENFORCER, MEMBER] as const;

/** Alle Ränge über Fullpatch: Officers und Enforcer. */
const ABOVE_FULLPATCH = [PRESIDENT, VICE_PRESIDENT, SERGEANT_AT_ARMS, TREASURER, ROAD_CAPTAIN, ENFORCER] as const;

/** Wer mit dem Waffenlager arbeitet: President, Vice, Sergeant at Arms und Enforcer (nicht Treasurer, Road Captain, Fullpatch). */
const ARMORY = [PRESIDENT, VICE_PRESIDENT, SERGEANT_AT_ARMS, ENFORCER] as const;

/** Wer handelt: Club-Rang plus Admin-Häkchen. */
export type Actor = { role: Role; isAdmin?: boolean | null };

export const PERMISSIONS = {
  /** Club-Interna lesen: Fahrzeuge, Rezepte, Schließfächer, Mitglieder, Notfallkontakte */
  "club.view": [...FULL_MEMBERS, PROSPECT, UNITY],
  /** Kasse lesen (Kontostand, Buchungen): Officers und Enforcer, nicht Fullpatch und Prospects */
  "treasury.view": [...ABOVE_FULLPATCH, UNITY],
  /** Waffenlager lesen: President, Vice, Sergeant at Arms, Enforcer (und Unity) */
  "weapons.view": [...ARMORY, UNITY],
  /** Preisliste und Bestellrechner sehen: ab Fullpatch, nicht für Prospects und Hangarounds */
  "prices.view": [...FULL_MEMBERS, UNITY],
  /** Fahrzeuge anlegen, bearbeiten, ein- und auslagern */
  "vehicles.edit": FULL_MEMBERS,
  /** Fahrzeuge löschen */
  "vehicles.delete": [PRESIDENT, VICE_PRESIDENT, SERGEANT_AT_ARMS, ROAD_CAPTAIN],
  /** Waffen ausgeben und als verloren melden */
  "weapons.edit": ARMORY,
  /** Einlagern: neue Posten anlegen, Posten bearbeiten (Menge, Fach), Rückgaben und Wiedergefundenes annehmen */
  "weapons.stock": ARMORY,
  /** Lagerposten löschen */
  "weapons.delete": [PRESIDENT, VICE_PRESIDENT, SERGEANT_AT_ARMS],
  /** Preisliste pflegen: Preise, Waffen-Details, Einträge und Kategorien (nur Vorstand; sehen dürfen alle) */
  "prices.manage": [PRESIDENT, VICE_PRESIDENT, SERGEANT_AT_ARMS, TREASURER],
  /** Rezepte (Moonshine, Hashmuffins, ...) anlegen, bearbeiten, löschen: alle außer Hangarounds */
  "recipes.manage": [...FULL_MEMBERS, PROSPECT],
  /** Funkkanäle (Primary, Secondary, Auto) sehen und ändern: alle außer Hangarounds */
  "radio.manage": [...FULL_MEMBERS, PROSPECT],
  /** Neue Schließfächer anlegen (eigener Rang muss Zugriff behalten): alle außer Hangarounds */
  "lockers.create": [...FULL_MEMBERS, PROSPECT],
  /** Schließfächer bearbeiten, löschen, Zugriff ändern (nur für Fächer, die man selbst sehen darf) */
  "lockers.manage": [PRESIDENT, VICE_PRESIDENT, SERGEANT_AT_ARMS],
  /** Bei Terminen am Schwarzen Brett zu- oder absagen (alle außer Unity) */
  "board.rsvp": [...FULL_MEMBERS, PROSPECT, HANGAROUND],
  /** Aushänge am Schwarzen Brett veröffentlichen und eigene bearbeiten */
  "board.post": FULL_MEMBERS,
  /** Alle Aushänge bearbeiten, löschen und anpinnen */
  "board.moderate": [PRESIDENT, VICE_PRESIDENT, SERGEANT_AT_ARMS, ROAD_CAPTAIN],
  /** Clubregeln und Hierarchie-Texte pflegen (Secretary dokumentiert Clubbeschlüsse) */
  "rules.manage": [PRESIDENT, VICE_PRESIDENT, TREASURER],
  /** Kassenbuchungen anlegen, übernehmen und löschen (Enforcer auch; Freigaben bleiben bei President und Treasurer) */
  "treasury.edit": [PRESIDENT, VICE_PRESIDENT, TREASURER, ENFORCER],
  /** Große Auszahlungen freigeben oder ablehnen */
  "treasury.approve": [PRESIDENT, TREASURER],
  /** Freigabegrenze ändern */
  "treasury.settings": [PRESIDENT, TREASURER],
  /** Beitragsliste sehen: wer bis wann bezahlt hat */
  "dues.view": [PRESIDENT, VICE_PRESIDENT, TREASURER, UNITY],
  /** Beiträge buchen, löschen, Wochenbeitrag ändern */
  "dues.manage": [PRESIDENT, TREASURER],
  /** Church-Protokolle lesen */
  "church.view": [...FULL_MEMBERS, UNITY],
  /** Church anlegen, Anwesenheit, Protokoll und Beschlüsse pflegen (Secretary dokumentiert) */
  "church.manage": [PRESIDENT, VICE_PRESIDENT, TREASURER],
  /** Verwarnungen und Strikes aller Mitglieder einsehen */
  "warnings.view": [PRESIDENT, VICE_PRESIDENT, SERGEANT_AT_ARMS, TREASURER, ROAD_CAPTAIN, ENFORCER, UNITY],
  /** Verwarnungen anlegen und bearbeiten (Sergeant at Arms untersucht Regelverstöße, Enforcer setzt sie durch) */
  "warnings.manage": [PRESIDENT, VICE_PRESIDENT, SERGEANT_AT_ARMS, ENFORCER],
  /** Spielhalle: mit freigeschaltetem Guthaben an der Slot-Maschine spielen (erst nach der Freigabe, siehe casino/access.ts) */
  "casino.play": [...FULL_MEMBERS, PROSPECT],
  /** Spielhalle: Sessions freischalten (Geld angenommen), Gewinne auszahlen, Statistik, Einstellungen */
  "casino.manage": [PRESIDENT, VICE_PRESIDENT, TREASURER],
  /** Akte lesen (Gruppen, Turfs, Kartei) */
  "intel.view": [...FULL_MEMBERS, UNITY],
  /** Vorfälle in der Akte melden und eigene bearbeiten */
  "intel.report": FULL_MEMBERS,
  /** Vertrauliche Einträge der Akte sehen (Personen, Orte, Vorfälle, Ankäufe) */
  "intel.confidential": [PRESIDENT, VICE_PRESIDENT, SERGEANT_AT_ARMS, ENFORCER, TREASURER, UNITY],
  /** Akte pflegen (Vorstand): Gruppen, Turfs, Karte, Mitglieder, Ankäufe; Vorfälle anderer bearbeiten */
  "intel.manage": [PRESIDENT, VICE_PRESIDENT, SERGEANT_AT_ARMS, ENFORCER, TREASURER],
  /** Teilen-Link der Notfallkontakte (z. B. für EMS) erstellen, erneuern und sperren */
  "emergency.share": [PRESIDENT, VICE_PRESIDENT, SERGEANT_AT_ARMS, TREASURER],
  /** Ränge vergeben und ändern */
  "members.manage": [PRESIDENT, VICE_PRESIDENT],
  /** Konten verwalten: anlegen, Passwort zurücksetzen, (de)aktivieren */
  "members.accounts": [PRESIDENT, VICE_PRESIDENT],
  /** Aktivitätslog einsehen: nur Admins (kein Rang hat das Recht, Admins haben ohnehin alle) */
  "log.view": [],
} as const satisfies Record<string, readonly Role[]>;

export type Permission = keyof typeof PERMISSIONS;

export function isAdmin(actor: Actor) {
  return Boolean(actor.isAdmin);
}

export function can(actor: Actor, permission: Permission) {
  if (isAdmin(actor)) return true;
  return (PERMISSIONS[permission] as readonly Role[]).includes(actor.role);
}

/**
 * Miete eines Schließfachs als bezahlt eintragen: nur der Besitzer selbst (jeder bezahlt sein eigenes Fach,
 * die Clubkasse bleibt außen vor). Admins dürfen es zum Korrigieren. Fächer ohne Besitzer: niemand.
 */
export function canPayLocker(actor: Actor & { id: string }, ownerId: string | null) {
  return isAdmin(actor) || (ownerId !== null && ownerId === actor.id);
}

/** President, Vice President, Unity und Admins sehen alle Schließfächer, unabhängig von deren Freigaben. */
export function seesAllLockers(actor: Actor) {
  return actor.role === PRESIDENT || actor.role === VICE_PRESIDENT || actor.role === UNITY || isAdmin(actor);
}

/** Officers des Clubs (für Aushänge "nur Officers"). */
export const OFFICER_ROLES: readonly Role[] = [PRESIDENT, VICE_PRESIDENT, SERGEANT_AT_ARMS, TREASURER, ROAD_CAPTAIN];

/** Ränge, die als Sponsor für Prospects und Hangarounds infrage kommen. */
export const SPONSOR_ROLES: readonly Role[] = FULL_MEMBERS;

export function isOfficer(role: Role) {
  return OFFICER_ROLES.includes(role);
}

/** Welche Aushänge jemand am Schwarzen Brett sieht. */
export function visibleAudiences(actor: Actor): PostAudience[] {
  if (isAdmin(actor) || isOfficer(actor.role) || actor.role === UNITY) return ["ALL", "PROSPECTS", "MEMBERS", "OFFICERS"];
  if (actor.role === HANGAROUND) return ["ALL"];
  if (actor.role === PROSPECT) return ["ALL", "PROSPECTS"];
  return ["ALL", "PROSPECTS", "MEMBERS"];
}

// ---------------------------------------------------------------- Mitgliederverwaltung

/** Admins und President verwalten "geschützte" Konten (President, Admins) und das Admin-Häkchen. */
function isTopLevel(actor: Actor) {
  return isAdmin(actor) || actor.role === PRESIDENT;
}

/** Welche Ränge jemand beim Anlegen oder Ändern vergeben darf. */
export function assignableRoles(editor: Actor, allRoles: readonly Role[]): Role[] {
  if (isTopLevel(editor)) return [...allRoles];
  if (editor.role === VICE_PRESIDENT) return allRoles.filter((r) => r !== PRESIDENT && r !== UNITY);
  return [];
}

/** Darf `editor` das Konto von `target` bearbeiten (Stammdaten, Passwort, Status)? */
export function canEditMember(editor: Actor, target: Actor) {
  if (isTopLevel(editor)) return true;
  // Der Vice kann President-, Unity- und Admin-Konten nicht bearbeiten (auch kein Passwort-Reset).
  if (editor.role === VICE_PRESIDENT) return target.role !== PRESIDENT && target.role !== UNITY && !isAdmin(target);
  return false;
}

/** Darf `editor` das Admin-Häkchen setzen oder entfernen? */
export function canGrantAdmin(editor: Actor) {
  return isTopLevel(editor);
}

/** Darf `editor` Ränge ändern? */
export function canChangeRanks(editor: Actor) {
  return can(editor, "members.manage");
}

/** Den eigenen Rang ändern dürfen nur Admins: Ihre Rechte hängen nicht am Rang, aussperren geht nicht. */
export function canChangeOwnRank(actor: Actor) {
  return isAdmin(actor);
}
