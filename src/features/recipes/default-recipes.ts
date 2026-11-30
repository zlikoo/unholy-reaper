// Startinhalt der Rezepte (aus der Excel-Tabelle des Clubs). Gepflegt wird in der App.
// Schritte: je Zeile "Schritt: Teil, Teil, 6x Teil".
export type DefaultRecipe = {
  name: string;
  output: number | null;
  outputUnit: string | null;
  salePrice: number | null;
  buyer: string | null;
  steps: string;
  notes: string | null;
};

export const DEFAULT_RECIPES: DefaultRecipe[] = [
  {
    name: "Moonshine",
    output: 10,
    outputUnit: null,
    salePrice: null,
    buyer: "Dealer 3057",
    steps: [
      "Destille: Tapeziertisch, Glaskolben, Kupferkessel, Klopffass, Kochtopf",
      "Maische: Mais, Wasserflasche",
      "Moonshine: Glasflasche, Maische",
      "Glasflaschen: Kupferkessel, 6x Pisswasser Bier",
    ].join("\n"),
    notes: null,
  },
  {
    name: "Hashmuffins",
    output: 20,
    outputUnit: null,
    salePrice: 22,
    buyer: null,
    steps: ["Muffin: Hasch, Backmischung", "Ofen: 2x Bretter, Becherglas, 10x Stein, Heizstrahler, 2x Eisenbarren"].join("\n"),
    notes: "Ofen: 100 Stück",
  },
];
