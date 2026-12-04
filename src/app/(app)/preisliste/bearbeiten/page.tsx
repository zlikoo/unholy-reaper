import type { Metadata } from "next";
import { ArrowDown, ArrowUp, Square, SquareCheck, Trash2 } from "lucide-react";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { ActionButton, ActionForm, Field, Input, SubmitButton } from "@/components/ui/form";
import { AccessDenied, BackLink } from "@/components/ui/misc";
import { PageHeader } from "@/components/ui/page-header";
import { can } from "@/features/auth/permissions";
import { requireUser } from "@/features/auth/session";
import {
  createPriceCategoryAction,
  createPriceItemAction,
  deletePriceCategoryAction,
  movePriceCategoryAction,
  renamePriceCategoryAction,
  togglePriceCategoryLegalAction,
  updatePriceItemAction,
} from "@/features/prices/actions";
import { PriceItemRow, PriceRowHeader } from "@/features/prices/components/price-item-row";
import { getPriceList } from "@/features/prices/queries";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Preisliste bearbeiten" };

export default async function EditPriceListPage() {
  const user = await requireUser();
  if (!can(user, "prices.manage")) {
    return <AccessDenied message="Die Preisliste pflegt der Vorstand: President, Vice President, Sergeant at Arms und Secretary/Treasurer." />;
  }
  const categories = await getPriceList();
  const options = categories.map((c) => ({ id: c.id, name: c.name }));

  return (
    <>
      <PageHeader
        title="Preisliste bearbeiten"
        description="Jede Zeile einzeln speichern. Leere Felder bleiben leer (z. B. Preis noch unbekannt). „Legal/illegal“ schaltet pro Kategorie das Häkchen ein, ohne Häkchen gilt ein Eintrag als illegal. Jede Änderung steht im Log."
        back={<BackLink href="/preisliste">Zur Preisliste</BackLink>}
      />

      <div className="space-y-6">
        {categories.map((c, index) => (
          <Card key={c.id}>
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-4 py-3 sm:px-5">
              <ActionForm action={renamePriceCategoryAction.bind(null, c.id)} className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Input
                    name="name"
                    id={`cat-${c.id}`}
                    aria-label="Name der Kategorie"
                    defaultValue={c.name}
                    maxLength={60}
                    required
                    className="max-w-60 font-display text-base"
                  />
                  <SubmitButton variant="ghost" size="sm">
                    Umbenennen
                  </SubmitButton>
                </div>
              </ActionForm>
              <div className="flex items-start gap-1">
                <ActionButton
                  action={togglePriceCategoryLegalAction.bind(null, c.id)}
                  variant="ghost"
                  title={c.showLegal ? "Markierung legal/illegal ausschalten" : "Einträge dieser Kategorie als legal/illegal markieren"}
                  className={cn(c.showLegal && "text-bone")}
                >
                  {c.showLegal ? <SquareCheck className="size-3.5 text-blood-bright" /> : <Square className="size-3.5" />}
                  Legal/illegal
                </ActionButton>
                <ActionButton action={movePriceCategoryAction.bind(null, c.id, "up")} variant="ghost" title="Kategorie nach oben" className={cn("px-2", index === 0 && "invisible")}>
                  <ArrowUp className="size-3.5" />
                  <span className="sr-only">Nach oben</span>
                </ActionButton>
                <ActionButton
                  action={movePriceCategoryAction.bind(null, c.id, "down")}
                  variant="ghost"
                  title="Kategorie nach unten"
                  className={cn("px-2", index === categories.length - 1 && "invisible")}
                >
                  <ArrowDown className="size-3.5" />
                  <span className="sr-only">Nach unten</span>
                </ActionButton>
                <ActionButton
                  action={deletePriceCategoryAction.bind(null, c.id)}
                  confirmMessage={`Kategorie „${c.name}“ löschen?`}
                  variant="ghost"
                  title={c.items.length > 0 ? "Nur leere Kategorien lassen sich löschen" : "Kategorie löschen"}
                  className="px-2"
                >
                  <Trash2 className="size-3.5" />
                  <span className="sr-only">Kategorie löschen</span>
                </ActionButton>
              </div>
            </div>
            <div className="space-y-2 px-4 py-3 sm:px-5">
              <PriceRowHeader showLegal={c.showLegal} />
              {c.items.map((item, i) => (
                <PriceItemRow
                  key={item.id}
                  action={updatePriceItemAction.bind(null, item.id)}
                  item={item}
                  categoryId={c.id}
                  categories={options}
                  first={i === 0}
                  last={i === c.items.length - 1}
                  showLegal={c.showLegal}
                />
              ))}
              <div className="border-t border-dashed border-line pt-3">
                <PriceItemRow action={createPriceItemAction} categoryId={c.id} categories={options} showLegal={c.showLegal} />
              </div>
            </div>
          </Card>
        ))}

        <Card className="max-w-xl">
          <CardHeader title="Neue Kategorie" description="z. B. „Westen“ oder „Zubehör“." />
          <CardBody>
            <ActionForm action={createPriceCategoryAction} resetOnSuccess className="flex flex-wrap items-start gap-3">
              <Field name="name" label="Name" className="min-w-48 flex-1">
                <Input name="name" maxLength={60} required />
              </Field>
              <SubmitButton variant="secondary" className="sm:mt-5">
                Anlegen
              </SubmitButton>
            </ActionForm>
          </CardBody>
        </Card>
      </div>
    </>
  );
}
