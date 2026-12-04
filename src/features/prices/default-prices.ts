// Startinhalt der Preisliste (aus der Excel-Tabelle des Clubs). Preise und Details
// werden in der App gepflegt; diese Liste dient nur für neue Datenbanken und den Seed.
export type DefaultPriceItem = { name: string; ammo?: string; rounds?: number; joule?: number; range?: number };

export const DEFAULT_PRICE_LIST: Array<{ name: string; showLegal?: boolean; items: DefaultPriceItem[] }> = [
  {
    name: "Pistolen",
    showLegal: true,
    items: [
      "Tropic Igel",
      "Billigpistole",
      "Bretta",
      "Bretta Storm",
      "Klog",
      "EM 1911",
      "Bretta 92 (MK2)",
      "Raving Bull",
      "Raving Bull (MK2)",
      "Western Pisole",
      "Piraten Pistole",
    ].map((name) => ({ name })),
  },
  { name: "Auto Waffen", items: ["Klog A", "Kek9", "Spider", "Scorp", "Thick Saui MPX", "Otzi"].map((name) => ({ name })) },
  { name: "Schrot", showLegal: true, items: ["Double Barrel", "Abgesägte", "Bamington", "Bamington MK2", "Bamington Slug", "Molli"].map((name) => ({ name })) },
  {
    name: "SMG groß",
    items: ["MP V", "AMK S 47", "Thicksauer PDW", "EM 4", "EM 16", "AMK 47", "SCUR H", "PFAL", "MUSKETE"].map((name) => ({ name })),
  },
  { name: "Sniper", items: [{ name: "L95A2" }] },
  {
    name: "Ammo",
    items: ["25 ACP", "38 ACP", "45 ACP", "50 ACP", "65 SCHROT", "76 SCHROT", "556 NATO", "762 NATO", "12,7 NATO", "44 ACP", "Slug"].map(
      (name) => ({ name }),
    ),
  },
];
