import Link from "next/link";
import { Pencil } from "lucide-react";
import { Card } from "@/components/ui/card";
import { formatMoney } from "@/lib/format";
import { parseSteps } from "../steps";

type Recipe = {
  id: string;
  name: string;
  output: number | null;
  outputUnit: string | null;
  salePrice: number | null;
  buyer: string | null;
  steps: string;
  notes: string | null;
};

export function RecipeCard({ recipe, canEdit }: { recipe: Recipe; canEdit: boolean }) {
  const steps = parseSteps(recipe.steps);
  const unit = recipe.outputUnit ?? recipe.name;
  return (
    <Card id={recipe.id} className="flex scroll-mt-6 flex-col overflow-hidden">
      <div className="flex items-start justify-between gap-3 border-b border-line bg-brass/10 px-5 py-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h2 className="font-display text-xl uppercase tracking-wide text-bone">{recipe.name}</h2>
            {canEdit && (
              <Link
                href={`/rezepte/${recipe.id}`}
                className="rounded p-1 text-ash transition-colors hover:bg-panel-2 hover:text-bone"
                aria-label={`Rezept ${recipe.name} bearbeiten`}
                title="Bearbeiten"
              >
                <Pencil className="size-3.5" />
              </Link>
            )}
          </div>
          {(recipe.buyer || recipe.salePrice !== null) && (
            <p className="mt-0.5 text-xs text-ash">
              {recipe.salePrice !== null && (
                <>
                  Erlös <span className="text-bone">{formatMoney(recipe.salePrice)}</span> pro Stück
                </>
              )}
              {recipe.salePrice !== null && recipe.buyer && " · "}
              {recipe.buyer && (
                <>
                  Abnehmer: <span className="text-bone">{recipe.buyer}</span>
                </>
              )}
            </p>
          )}
        </div>
        {recipe.output !== null && (
          <div className="shrink-0 text-right">
            <p className="font-display text-[10px] uppercase tracking-wider text-ash">Ergibt</p>
            <p className="font-display text-lg leading-tight text-brass" data-testid="recipe-output">
              {recipe.output}× {unit}
            </p>
            {recipe.salePrice !== null && (
              <p className="text-xs text-ash">≈ {formatMoney(recipe.output * recipe.salePrice)}</p>
            )}
          </div>
        )}
      </div>

      <div className="flex-1 space-y-4 px-5 py-4">
        {steps.map((step, i) =>
          step.kind === "text" ? (
            <p key={i} className="text-sm text-bone/85">
              {step.text}
            </p>
          ) : (
            <div key={i}>
              <p className="mb-1.5 font-display text-xs uppercase tracking-[0.15em] text-brass">{step.title}</p>
              <ul className="flex flex-wrap gap-1.5">
                {step.parts.map((part, j) => (
                  <li key={j} className="rounded-md border border-line bg-ink/60 px-2 py-1 text-sm text-bone">
                    {part.amount !== null && <span className="mr-1 font-semibold text-brass">{part.amount}×</span>}
                    {part.name}
                  </li>
                ))}
              </ul>
            </div>
          ),
        )}
        {recipe.notes && <p className="whitespace-pre-line border-t border-line pt-3 text-sm text-ash">{recipe.notes}</p>}
      </div>
    </Card>
  );
}
