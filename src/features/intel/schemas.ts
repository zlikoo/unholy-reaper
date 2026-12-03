import { z } from "zod";
import { INTEL_GROUP_KINDS, INTEL_RELATIONS } from "@/lib/labels";
import { INTEL_DANGERS, INTEL_INCIDENT_TYPES, INTEL_PERSON_STATUSES } from "@/lib/labels";
import { checkbox, dateField, enumField, optionalText, optionalUrl, positiveInt, requiredText } from "@/lib/validation";

const hexColor = (label: string) =>
  z.preprocess((v) => String(v ?? "").trim().toLowerCase(), z.string().regex(/^#[0-9a-f]{6}$/, `${label}: bitte eine Farbe wählen.`));

export const groupSchema = z.object({
  name: requiredText("Name", 60),
  kind: enumField(INTEL_GROUP_KINDS, "Art"),
  relation: enumField(INTEL_RELATIONS, "Verhältnis"),
  color: hexColor("Farbe"),
  useColor2: checkbox,
  color2: hexColor("Zweite Farbe").optional().catch(undefined),
  leader: optionalText("Anführer", 80),
  area: optionalText("Gebiet", 160),
  notes: optionalText("Notizen", 4000),
  ringWeapons: checkbox,
  ringDrugs: checkbox,
  ringFence: checkbox,
  /** Grund, wenn das Verhältnis geändert wird (landet als Vorfall in der Kartei) */
  relationReason: optionalText("Grund", 300),
});

export const personSchema = z.object({
  name: requiredText("Name", 80),
  nickname: optionalText("Spitzname", 60),
  role: optionalText("Rolle", 60),
  phone: optionalText("Telefon", 40),
  vehicles: optionalText("Fahrzeuge", 300),
  status: enumField(INTEL_PERSON_STATUSES, "Status"),
  danger: enumField(INTEL_DANGERS, "Gefahr"),
  imageUrl: optionalUrl,
  notes: optionalText("Notizen", 2000),
  confidential: checkbox,
});

/** Ankauf: Material, das die Gruppe kauft, und ihr Preis pro Stück */
export const purchaseSchema = z.object({
  item: requiredText("Material", 60),
  price: positiveInt("Preis pro Stück", 100_000_000),
  date: dateField("Stand"),
  notes: optionalText("Notiz", 300),
  confidential: checkbox,
});

export const incidentSchema = z.object({
  date: dateField("Datum"),
  type: enumField(INTEL_INCIDENT_TYPES, "Art"),
  title: requiredText("Was ist passiert", 120),
  description: optionalText("Ablauf", 3000),
  involved: optionalText("Beteiligte", 500),
  consequences: optionalText("Folgen", 500),
  confidential: checkbox,
});
