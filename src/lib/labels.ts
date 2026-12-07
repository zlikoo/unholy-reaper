// Deutsche Bezeichnungen für alle Enum-Werte. Darf auch in Client-Komponenten genutzt werden.
import {
  AttendanceStatus,
  MajorityType,
  PostAudience,
  PostCategory,
  Role,
  RsvpStatus,
  RuleSection,
  TransactionCategory,
  TransactionStatus,
  TransactionType,
  VehicleStatus,
  VehicleType,
  WarningStatus,
  WarningType,
  WeaponKind,
  WeaponMovementType,
  WeaponStatus,
} from "@/generated/prisma/enums";

export type BadgeTone = "red" | "green" | "amber" | "zinc" | "brass" | "blue" | "bone" | "violet";

/** Ränge in absteigender Reihenfolge. */
export const ROLES: Role[] = [
  Role.PRESIDENT,
  Role.VICE_PRESIDENT,
  Role.SERGEANT_AT_ARMS,
  Role.TREASURER,
  Role.ROAD_CAPTAIN,
  Role.ENFORCER,
  Role.MEMBER,
  Role.PROSPECT,
  Role.HANGAROUND,
  Role.UNITY,
];

/** Club-Mitglieder ab Prospect: ohne Hangarounds und ohne Unity (Server-Team, nur lesend). */
export const MEMBER_ROLES: Role[] = ROLES.filter((r) => r !== Role.HANGAROUND && r !== Role.UNITY);

export const ROLE_LABELS: Record<Role, string> = {
  PRESIDENT: "President",
  VICE_PRESIDENT: "Vice President",
  SERGEANT_AT_ARMS: "Sergeant at Arms",
  TREASURER: "Secretary / Treasurer",
  ROAD_CAPTAIN: "Road Captain",
  ENFORCER: "Enforcer",
  MEMBER: "Fullpatch",
  PROSPECT: "Prospect",
  HANGAROUND: "Hangaround",
  UNITY: "Unity",
};

export const ROLE_TONES: Record<Role, BadgeTone> = {
  PRESIDENT: "red",
  VICE_PRESIDENT: "red",
  SERGEANT_AT_ARMS: "brass",
  TREASURER: "brass",
  ROAD_CAPTAIN: "brass",
  ENFORCER: "brass",
  MEMBER: "bone",
  PROSPECT: "blue",
  HANGAROUND: "zinc",
  UNITY: "violet",
};

export const VEHICLE_TYPES: VehicleType[] = [VehicleType.MOTORCYCLE, VehicleType.CAR, VehicleType.OTHER];

export const VEHICLE_TYPE_LABELS: Record<VehicleType, string> = {
  MOTORCYCLE: "Motorrad",
  CAR: "Auto",
  OTHER: "Sonstiges",
};

export const VEHICLE_STATUSES: VehicleStatus[] = [
  VehicleStatus.IN_GARAGE,
  VehicleStatus.ON_ROAD,
  VehicleStatus.DAMAGED,
  VehicleStatus.IMPOUNDED,
];

export const VEHICLE_STATUS_LABELS: Record<VehicleStatus, string> = {
  IN_GARAGE: "In Garage",
  ON_ROAD: "Unterwegs",
  DAMAGED: "Defekt",
  IMPOUNDED: "Beschlagnahmt",
};

export const VEHICLE_STATUS_TONES: Record<VehicleStatus, BadgeTone> = {
  IN_GARAGE: "green",
  ON_ROAD: "blue",
  DAMAGED: "amber",
  IMPOUNDED: "red",
};

export const TRANSACTION_TYPE_LABELS: Record<TransactionType, string> = {
  DEPOSIT: "Einzahlung",
  WITHDRAWAL: "Auszahlung",
};

export const TRANSACTION_CATEGORIES: TransactionCategory[] = [
  TransactionCategory.DONATION,
  TransactionCategory.SALE,
  TransactionCategory.WEAPONS,
  TransactionCategory.VEHICLES,
  TransactionCategory.DUES,
  TransactionCategory.CASINO,
  TransactionCategory.OTHER,
];

export const TRANSACTION_CATEGORY_LABELS: Record<TransactionCategory, string> = {
  DONATION: "Spende",
  SALE: "Verkauf",
  WEAPONS: "Waffen",
  VEHICLES: "Fahrzeuge",
  DUES: "Mitgliedsbeitrag",
  CASINO: "Spielhalle",
  OTHER: "Sonstiges",
};

export const TRANSACTION_STATUS_LABELS: Record<TransactionStatus, string> = {
  APPROVED: "Gebucht",
  PENDING: "Wartet auf Freigabe",
  REJECTED: "Abgelehnt",
};

export const TRANSACTION_STATUS_TONES: Record<TransactionStatus, BadgeTone> = {
  APPROVED: "green",
  PENDING: "amber",
  REJECTED: "zinc",
};

export const WEAPON_KINDS: WeaponKind[] = [WeaponKind.WEAPON, WeaponKind.AMMO, WeaponKind.GEAR];

export const WEAPON_KIND_LABELS: Record<WeaponKind, string> = {
  WEAPON: "Waffe",
  AMMO: "Munition",
  GEAR: "Ausrüstung",
};

/** Überschriften der Abschnitte im Lagerbestand */
export const WEAPON_KIND_SECTIONS: Record<WeaponKind, string> = {
  WEAPON: "Waffen",
  AMMO: "Munition",
  GEAR: "Ausrüstung",
};

export const WEAPON_STATUSES: WeaponStatus[] = [WeaponStatus.IN_STOCK, WeaponStatus.ISSUED, WeaponStatus.LOST];

export const WEAPON_STATUS_LABELS: Record<WeaponStatus, string> = {
  IN_STOCK: "Im Lager",
  ISSUED: "Ausgegeben",
  LOST: "Verloren",
};

export const WEAPON_STATUS_TONES: Record<WeaponStatus, BadgeTone> = {
  IN_STOCK: "green",
  ISSUED: "brass",
  LOST: "red",
};

export const WEAPON_MOVEMENT_LABELS: Record<WeaponMovementType, string> = {
  STOCK_IN: "Eingelagert",
  ISSUE: "Ausgegeben",
  RETURN: "Zurückgegeben",
  LOST: "Als verloren gemeldet",
  FOUND: "Wiedergefunden",
};

export const POST_CATEGORIES: PostCategory[] = [
  PostCategory.INFO,
  PostCategory.IMPORTANT,
  PostCategory.EVENT,
  PostCategory.RIDE,
  PostCategory.OTHER,
];

export const POST_CATEGORY_LABELS: Record<PostCategory, string> = {
  INFO: "Info",
  IMPORTANT: "Wichtig",
  EVENT: "Termin",
  RIDE: "Ausfahrt",
  OTHER: "Sonstiges",
};

export const POST_CATEGORY_TONES: Record<PostCategory, BadgeTone> = {
  INFO: "zinc",
  IMPORTANT: "red",
  EVENT: "brass",
  RIDE: "blue",
  OTHER: "zinc",
};

export const POST_AUDIENCES: PostAudience[] = [
  PostAudience.ALL,
  PostAudience.PROSPECTS,
  PostAudience.MEMBERS,
  PostAudience.OFFICERS,
];

export const POST_AUDIENCE_LABELS: Record<PostAudience, string> = {
  ALL: "Alle (inkl. Hangarounds)",
  PROSPECTS: "Ab Prospect",
  MEMBERS: "Ab Fullpatch",
  OFFICERS: "Nur Officers",
};

export const RULE_SECTIONS: RuleSection[] = [
  RuleSection.CLUB_RULES,
  RuleSection.HIERARCHY,
  RuleSection.HANGAROUND,
  RuleSection.PROSPECT,
];

export const RULE_SECTION_LABELS: Record<RuleSection, string> = {
  CLUB_RULES: "Clubregeln",
  HIERARCHY: "Hierarchie des Clubs",
  HANGAROUND: "Regeln für Hangarounds",
  PROSPECT: "Regeln für Prospects",
};

export const LOG_ENTITIES = ["TRANSACTION", "DUES", "VEHICLE", "WEAPON", "PRICES", "RECIPES", "LOCKER", "MEMBER", "CHURCH", "WARNING", "INTEL", "CASINO", "POST", "RULES", "SETTINGS"] as const;
export type LogEntity = (typeof LOG_ENTITIES)[number];

export const LOG_ENTITY_LABELS: Record<LogEntity, string> = {
  TRANSACTION: "Kasse",
  DUES: "Beiträge",
  VEHICLE: "Fahrzeuge",
  WEAPON: "Waffenlager",
  PRICES: "Preisliste",
  RECIPES: "Rezepte",
  LOCKER: "Schließfächer",
  MEMBER: "Mitglieder",
  CHURCH: "Church",
  WARNING: "Verwarnungen",
  INTEL: "Akte",
  CASINO: "Spielhalle",
  POST: "Schwarzes Brett",
  RULES: "Clubregeln",
  SETTINGS: "Einstellungen",
};

export const ATTENDANCE_STATUSES: AttendanceStatus[] = [AttendanceStatus.PRESENT, AttendanceStatus.EXCUSED, AttendanceStatus.ABSENT];

export const ATTENDANCE_LABELS: Record<AttendanceStatus, string> = {
  PRESENT: "Anwesend",
  EXCUSED: "Entschuldigt",
  ABSENT: "Gefehlt",
};

export const ATTENDANCE_TONES: Record<AttendanceStatus, BadgeTone> = {
  PRESENT: "green",
  EXCUSED: "amber",
  ABSENT: "red",
};

export const MAJORITY_LABELS: Record<MajorityType, string> = {
  SIMPLE: "Einfache Mehrheit",
  TWO_THIRDS: "Zweidrittelmehrheit",
};

export const WARNING_TYPES: WarningType[] = [WarningType.WARNING, WarningType.STRIKE];

export const WARNING_TYPE_LABELS: Record<WarningType, string> = {
  WARNING: "Verwarnung",
  STRIKE: "Strike",
};

export const WARNING_TYPE_TONES: Record<WarningType, BadgeTone> = {
  WARNING: "amber",
  STRIKE: "red",
};

export const WARNING_STATUS_LABELS: Record<WarningStatus, string> = {
  OPEN: "Offen",
  RESOLVED: "Erledigt",
};

export const WARNING_STATUS_TONES: Record<WarningStatus, BadgeTone> = {
  OPEN: "bone",
  RESOLVED: "zinc",
};

export const RSVP_STATUSES: RsvpStatus[] = [RsvpStatus.YES, RsvpStatus.MAYBE, RsvpStatus.NO];

export const RSVP_LABELS: Record<RsvpStatus, string> = {
  YES: "Bin dabei",
  MAYBE: "Vielleicht",
  NO: "Kann nicht",
};

/** Kurzform für Zähler, z. B. "5 dabei". */
export const RSVP_SHORT: Record<RsvpStatus, string> = {
  YES: "dabei",
  MAYBE: "vielleicht",
  NO: "abgesagt",
};

/** Anzeigename eines Mitglieds: Name "Road Name" */
export function memberDisplayName(member: { name: string; roadName?: string | null }) {
  return member.roadName ? `${member.name} „${member.roadName}“` : member.name;
}

export const CASINO_SESSION_STATUS_LABELS: Record<"ACTIVE" | "CASHOUT" | "CLOSED", string> = {
  ACTIVE: "Läuft",
  CASHOUT: "Wartet auf Auszahlung",
  CLOSED: "Abgeschlossen",
};

export const CASINO_SESSION_STATUS_TONES: Record<"ACTIVE" | "CASHOUT" | "CLOSED", BadgeTone> = {
  ACTIVE: "green",
  CASHOUT: "amber",
  CLOSED: "zinc",
};

// ---------------------------------------------------------------- Akte

export const INTEL_GROUP_KINDS = ["GANG", "MC", "MAFIA", "CARTEL", "COMPANY", "AUTHORITY", "OTHER"] as const;
export type IntelGroupKindValue = (typeof INTEL_GROUP_KINDS)[number];
export const INTEL_GROUP_KIND_LABELS: Record<IntelGroupKindValue, string> = {
  GANG: "Gang",
  MC: "MC",
  MAFIA: "Mafia",
  CARTEL: "Kartell",
  COMPANY: "Firma",
  AUTHORITY: "Behörde",
  OTHER: "Sonstige",
};

/** Reihenfolge in der Liste: feindlich zuerst, der eigene Club zuletzt */
export const INTEL_RELATIONS = ["HOSTILE", "TENSE", "NEUTRAL", "FRIENDLY", "ALLIED", "OWN"] as const;
export type IntelRelationValue = (typeof INTEL_RELATIONS)[number];
export const INTEL_RELATION_LABELS: Record<IntelRelationValue, string> = {
  HOSTILE: "feindlich",
  TENSE: "angespannt",
  NEUTRAL: "neutral",
  FRIENDLY: "freundlich",
  ALLIED: "verbündet",
  OWN: "eigenes Gebiet",
};
export const INTEL_RELATION_TONES: Record<IntelRelationValue, BadgeTone> = {
  HOSTILE: "red",
  TENSE: "amber",
  NEUTRAL: "zinc",
  FRIENDLY: "blue",
  ALLIED: "green",
  OWN: "brass",
};

export const INTEL_RINGS = [
  { key: "ringWeapons", label: "Waffenring", short: "Waffen" },
  { key: "ringDrugs", label: "Drogenring", short: "Drogen" },
  { key: "ringFence", label: "Hehlerring", short: "Hehler" },
] as const;
export type IntelRingKey = (typeof INTEL_RINGS)[number]["key"];

export const INTEL_PERSON_STATUSES = ["ACTIVE", "JAILED", "DEAD", "UNKNOWN"] as const;
export type IntelPersonStatusValue = (typeof INTEL_PERSON_STATUSES)[number];
export const INTEL_PERSON_STATUS_LABELS: Record<IntelPersonStatusValue, string> = {
  ACTIVE: "aktiv",
  JAILED: "im Knast",
  DEAD: "tot",
  UNKNOWN: "unbekannt",
};
export const INTEL_PERSON_STATUS_TONES: Record<IntelPersonStatusValue, BadgeTone> = {
  ACTIVE: "green",
  JAILED: "amber",
  DEAD: "zinc",
  UNKNOWN: "zinc",
};

export const INTEL_DANGERS = ["LOW", "MEDIUM", "HIGH"] as const;
export type IntelDangerValue = (typeof INTEL_DANGERS)[number];
export const INTEL_DANGER_LABELS: Record<IntelDangerValue, string> = { LOW: "harmlos", MEDIUM: "Vorsicht", HIGH: "gefährlich" };
export const INTEL_DANGER_TONES: Record<IntelDangerValue, BadgeTone> = { LOW: "zinc", MEDIUM: "amber", HIGH: "red" };

/** Vorfall-Arten zum Auswählen (RELATION entsteht automatisch beim Ändern des Verhältnisses) */
export const INTEL_INCIDENT_TYPES = ["SHOOTING", "ROBBERY", "BEEF", "MEETING", "DEAL", "OTHER"] as const;
export type IntelIncidentTypeValue = (typeof INTEL_INCIDENT_TYPES)[number] | "RELATION";
export const INTEL_INCIDENT_TYPE_LABELS: Record<IntelIncidentTypeValue, string> = {
  SHOOTING: "Schießerei",
  ROBBERY: "Überfall",
  BEEF: "Beef",
  MEETING: "Treffen",
  DEAL: "Deal",
  RELATION: "Verhältnis",
  OTHER: "Sonstiges",
};
export const INTEL_INCIDENT_TYPE_TONES: Record<IntelIncidentTypeValue, BadgeTone> = {
  SHOOTING: "red",
  ROBBERY: "red",
  BEEF: "amber",
  MEETING: "blue",
  DEAL: "green",
  RELATION: "violet",
  OTHER: "zinc",
};

/** Vorschläge für die Rolle eines Mitglieds, je nach Art der Gruppe, in Rangfolge */
export const INTEL_ROLE_SUGGESTIONS: Record<"GANG" | "MC" | "OTHER", string[]> = {
  GANG: ["OG", "Sec. OG", "G", "Member", "Runner", "Dealer", "Kontakt"],
  MC: ["President", "Vice President", "Sergeant at Arms", "Road Captain", "Enforcer", "Fullpatch", "Prospect", "Hangaround", "Kontakt"],
  OTHER: ["Anführer", "Vize", "Member", "Runner", "Dealer", "Kontakt"],
};

export function intelRoleSuggestions(kind: string) {
  return kind === "GANG" ? INTEL_ROLE_SUGGESTIONS.GANG : kind === "MC" ? INTEL_ROLE_SUGGESTIONS.MC : INTEL_ROLE_SUGGESTIONS.OTHER;
}

/** Rang einer Rolle zum Sortieren (kleiner = weiter oben); unbekannte Rollen zuletzt */
const ROLE_RANK = ["og", "president", "präsident", "anführer", "boss", "sec. og", "vice president", "vize", "sergeant at arms", "road captain", "enforcer", "g", "fullpatch", "member", "prospect", "runner", "hangaround"];
export function intelRoleRank(role: string | null) {
  const i = role ? ROLE_RANK.indexOf(role.trim().toLowerCase()) : -1;
  return i === -1 ? ROLE_RANK.length : i;
}

/** Orte auf der Karte (Pins) */
export const MAP_PLACE_TYPES = ["DEALER", "STASH", "MEETING", "OTHER"] as const;
export type MapPlaceTypeValue = (typeof MAP_PLACE_TYPES)[number];
export const MAP_PLACE_TYPE_LABELS: Record<MapPlaceTypeValue, string> = {
  DEALER: "Dealer",
  STASH: "Versteck",
  MEETING: "Treffpunkt",
  OTHER: "Sonstiges",
};
/** Farbe des Pins, wenn er keiner Gruppe gehört (sonst Farbe der Gruppe) */
export const MAP_PLACE_TYPE_COLORS: Record<MapPlaceTypeValue, string> = {
  DEALER: "#10b981",
  STASH: "#f59e0b",
  MEETING: "#38bdf8",
  OTHER: "#a1a1aa",
};
