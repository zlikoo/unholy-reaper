import type { Metadata } from "next";
import { Pencil, Tags } from "lucide-react";
import { LinkButton } from "@/components/ui/button";
import { AccessDenied, EmptyState } from "@/components/ui/misc";
import { PageHeader } from "@/components/ui/page-header";
import { can } from "@/features/auth/permissions";
import { requireUser } from "@/features/auth/session";
import { PriceCalculator } from "@/features/prices/components/price-calculator";
import { getPriceList } from "@/features/prices/queries";
import { formatDateTime } from "@/lib/format";

export const metadata: Metadata = { title: "Preisliste" };

export default async function PriceListPage() {
  // Für alle ab Fullpatch (nicht für Prospects und Hangarounds).
  const user = await requireUser();
  if (!can(user, "prices.view")) return <AccessDenied message="Die Preisliste sehen alle ab Fullpatch." />;

  const categories = await getPriceList();
  const updated = categories.flatMap((c) => c.items).reduce<Date | null>((latest, i) => (!latest || i.updatedAt > latest ? i.updatedAt : latest), null);

  return (
    <>
      <PageHeader
        title="Preisliste"
        description={`Waffen und Munition mit aktuellen Preisen, bei Pistolen und Schrot mit legal oder illegal. Mengen eintragen, um eine Bestellung auszurechnen.${updated ? ` Zuletzt geändert: ${formatDateTime(updated)}.` : ""}`}
        actions={
          can(user, "prices.manage") && (
            <LinkButton href="/preisliste/bearbeiten" variant="secondary">
              <Pencil className="size-4" /> Preise bearbeiten
            </LinkButton>
          )
        }
      />
      {categories.length === 0 ? (
        <EmptyState title="Noch keine Preisliste" icon={<Tags className="size-8" />} />
      ) : (
        <PriceCalculator
          categories={categories.map((c) => ({
            id: c.id,
            name: c.name,
            showLegal: c.showLegal,
            items: c.items.map((i) => ({ id: i.id, name: i.name, price: i.price, ammo: i.ammo, rounds: i.rounds, joule: i.joule, range: i.range, legal: i.legal })),
          }))}
        />
      )}
    </>
  );
}
