// Schritte eines Rezepts als Text: je Zeile "Schritt: Teil, Teil, 6x Teil".
// Zeilen ohne Doppelpunkt sind freie Hinweise.

export type RecipeStep =
  | { kind: "step"; title: string; parts: { amount: number | null; name: string }[] }
  | { kind: "text"; text: string };

export function parseSteps(text: string): RecipeStep[] {
  return text
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line): RecipeStep => {
      const colon = line.indexOf(":");
      if (colon <= 0) return { kind: "text", text: line };
      const title = line.slice(0, colon).trim();
      const parts = line
        .slice(colon + 1)
        .split(/[,;]/)
        .map((p) => p.trim())
        .filter(Boolean)
        .map((p) => {
          const match = /^(\d+)\s*[x×]\s*(.+)$/i.exec(p);
          return match ? { amount: Number(match[1]), name: match[2].trim() } : { amount: null, name: p };
        });
      return { kind: "step", title, parts };
    });
}
