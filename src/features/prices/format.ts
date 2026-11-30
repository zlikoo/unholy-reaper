/** Kurzinfo zu einer Waffe, z. B. "38 ACP · 12 Schuss · 30 Joule · 80 m". */
export function itemDetails(item: { ammo: string | null; rounds: number | null; joule: number | null; range: number | null }) {
  return [
    item.ammo,
    item.rounds !== null ? `${item.rounds} Schuss` : null,
    item.joule !== null ? `${item.joule} Joule` : null,
    item.range !== null ? `${item.range} m` : null,
  ]
    .filter(Boolean)
    .join(" · ");
}
