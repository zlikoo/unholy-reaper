import { ArrowDown, ArrowUp, Plus, Save, Trash2 } from "lucide-react";
import { ActionButton, ActionForm, Input, Select, SubmitButton } from "@/components/ui/form";
import type { ActionState } from "@/lib/action-state";
import { cn } from "@/lib/utils";
import { deletePriceItemAction, movePriceItemAction } from "../actions";

/** Spalten der Bearbeiten-Ansicht (Kopfzeile und Zeilen nutzen dieselbe Aufteilung). */
export const PRICE_ROW_GRID = "grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-[minmax(9rem,2fr)_7rem_7rem_5rem_5rem_6rem_9rem_9rem]";

type Item = { id: string; name: string; price: number | null; ammo: string | null; rounds: number | null; joule: number | null; range: number | null };

/** Breite der Knöpfe rechts (hoch, runter, entfernen), auch als Platzhalter für Kopfzeile und neue Zeile. */
const ACTIONS_WIDTH = "w-[6.75rem]";

export function PriceRowHeader() {
  return (
    <div className="hidden items-end gap-2 lg:flex">
      <div className={cn(PRICE_ROW_GRID, "min-w-0 flex-1 px-1 font-display text-[11px] uppercase tracking-wider text-ash")}>
        <span>Name</span>
        <span>Preis $</span>
        <span>Munition</span>
        <span>Schuss</span>
        <span>Joule</span>
        <span>Reichweite m</span>
        <span>Kategorie</span>
        <span />
      </div>
      <div className={cn(ACTIONS_WIDTH, "shrink-0")} />
    </div>
  );
}

/** Eine Zeile der Preisliste zum Bearbeiten (oder leer zum Hinzufügen). */
export function PriceItemRow({
  action,
  item,
  categoryId,
  categories,
  first = false,
  last = false,
}: {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
  item?: Item;
  categoryId: string;
  categories: { id: string; name: string }[];
  first?: boolean;
  last?: boolean;
}) {
  const key = item?.id ?? `new-${categoryId}`;
  const num = (value: number | null | undefined) => (value === null || value === undefined ? "" : String(value));
  return (
    <div className="flex items-start gap-2">
      <ActionForm action={action} resetOnSuccess={!item} className="min-w-0 flex-1">
        <div className={PRICE_ROW_GRID}>
          <Input name="name" id={`${key}-name`} aria-label="Name" placeholder="Name" defaultValue={item?.name} maxLength={80} required className="col-span-2 sm:col-span-1" />
          <Input name="price" id={`${key}-price`} aria-label="Preis in $" placeholder="Preis $" inputMode="numeric" defaultValue={num(item?.price)} />
          <Input name="ammo" id={`${key}-ammo`} aria-label="Munition" placeholder="Munition" defaultValue={item?.ammo ?? ""} maxLength={40} />
          <Input name="rounds" id={`${key}-rounds`} aria-label="Schuss" placeholder="Schuss" inputMode="numeric" defaultValue={num(item?.rounds)} />
          <Input name="joule" id={`${key}-joule`} aria-label="Joule" placeholder="Joule" inputMode="numeric" defaultValue={num(item?.joule)} />
          <Input name="range" id={`${key}-range`} aria-label="Reichweite in Metern" placeholder="Reichweite m" inputMode="numeric" defaultValue={num(item?.range)} />
          {item ? (
            <Select name="categoryId" id={`${key}-category`} aria-label="Kategorie" defaultValue={categoryId}>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          ) : (
            <input type="hidden" name="categoryId" value={categoryId} />
          )}
          <SubmitButton variant={item ? "secondary" : "primary"} pendingText="…" className={cn("h-10", !item && "lg:col-start-8")}>
            {item ? <Save className="size-4" /> : <Plus className="size-4" />}
            {item ? <span className="sr-only lg:not-sr-only">Speichern</span> : "Hinzufügen"}
          </SubmitButton>
        </div>
      </ActionForm>
      {!item && <div className={cn(ACTIONS_WIDTH, "hidden shrink-0 lg:block")} />}
      {item && (
        <div className={cn(ACTIONS_WIDTH, "flex shrink-0 items-start justify-end gap-1 pt-0.5")}>
          <ActionButton action={movePriceItemAction.bind(null, item.id, "up")} variant="ghost" title="Nach oben" className={cn("px-2", first && "invisible")}>
            <ArrowUp className="size-3.5" />
            <span className="sr-only">Nach oben</span>
          </ActionButton>
          <ActionButton action={movePriceItemAction.bind(null, item.id, "down")} variant="ghost" title="Nach unten" className={cn("px-2", last && "invisible")}>
            <ArrowDown className="size-3.5" />
            <span className="sr-only">Nach unten</span>
          </ActionButton>
          <ActionButton
            action={deletePriceItemAction.bind(null, item.id)}
            confirmMessage={`„${item.name}“ aus der Preisliste entfernen?`}
            variant="ghost"
            title="Entfernen"
            className="px-2"
          >
            <Trash2 className="size-3.5" />
            <span className="sr-only">Entfernen</span>
          </ActionButton>
        </div>
      )}
    </div>
  );
}
