import type { Metadata } from "next";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { FilterForm, SearchInput } from "@/components/ui/filter-form";
import { AccessDenied, BackLink, EmptyState } from "@/components/ui/misc";
import { PageHeader } from "@/components/ui/page-header";
import { Table, TD, TH, TR } from "@/components/ui/table";
import { can } from "@/features/auth/permissions";
import { requireUser } from "@/features/auth/session";
import { Swatch } from "@/features/intel/components/swatch";
import { db } from "@/lib/db";
import { formatDate, formatMoney } from "@/lib/format";
import { textContains } from "@/lib/search";
import { getParam } from "@/lib/search-params";

export const metadata: Metadata = { title: "Ankaufspreise" };

/** Wer kauft welches Material zu welchem Preis? Je Material der höchste Preis zuerst. */
export default async function BuyingPricesPage({ searchParams }: PageProps<"/akte/ankauf">) {
  const user = await requireUser();
  if (!can(user, "intel.view")) return <AccessDenied message="Die Akte sehen alle Vollmitglieder." />;
  const manage = can(user, "intel.manage");
  const q = getParam(await searchParams, "q");

  const rows = await db.intelPurchase.findMany({
    where: { ...(can(user, "intel.confidential") ? {} : { confidential: false }), ...(q ? { OR: [{ item: textContains(q) }, { group: { name: textContains(q) } }] } : {}) },
    include: { group: { select: { id: true, name: true, color: true, color2: true } } },
  });
  const byItem = new Map<string, typeof rows>();
  for (const r of rows) {
    const key = r.item.trim().toLowerCase();
    byItem.set(key, [...(byItem.get(key) ?? []), r]);
  }
  const materials = [...byItem.values()]
    .map((list) => list.sort((a, b) => b.price - a.price))
    .sort((a, b) => a[0].item.localeCompare(b[0].item, "de"));

  return (
    <>
      <PageHeader
        title="Ankaufspreise"
        description="Welche Gruppe welches Material ankauft und was sie pro Stück zahlt. Je Material steht der beste Preis oben."
        back={<BackLink href="/akte">Zur Akte</BackLink>}
      />
      <Card>
        <div className="border-b border-line px-4 py-3 sm:px-5">
          <FilterForm action="/akte/ankauf">
            <SearchInput defaultValue={q} placeholder="Material oder Gruppe" />
          </FilterForm>
        </div>
        {materials.length === 0 ? (
          <div className="p-5">
            <EmptyState title={q ? "Nichts gefunden" : "Noch keine Ankaufspreise"}>
              {!q && "Eingetragen wird in der Kartei der jeweiligen Gruppe unter „Ankauf“."}
            </EmptyState>
          </div>
        ) : (
          <Table fit>
            <thead>
              <tr>
                <TH>Material</TH>
                <TH>Gruppe</TH>
                <TH className="text-right">zahlt pro Stück</TH>
                <TH>Stand</TH>
                <TH>Notiz</TH>
              </tr>
            </thead>
            {materials.map((list) => (
              <tbody key={list[0].item} data-testid="buying-prices">
                {list.map((r, i) => (
                  <TR key={r.id}>
                    <TD className="font-medium text-bone">{i === 0 ? r.item : ""}</TD>
                    <TD>
                      <Link href={`/akte/gruppen/${r.group.id}`} className="inline-flex items-center gap-2 text-bone hover:text-red-300">
                        <Swatch color={r.group.color} color2={r.group.color2} />
                        {r.group.name}
                      </Link>
                      {r.confidential && (
                        <Badge tone="violet" className="ml-2">
                          vertraulich
                        </Badge>
                      )}
                    </TD>
                    <TD className="text-right tabular-nums">
                      {i === 0 && list.length > 1 && (
                        <Badge tone="green" className="mr-2">
                          bester Preis
                        </Badge>
                      )}
                      <span className={i === 0 ? "font-medium text-bone" : "text-ash"}>{formatMoney(r.price)}</span>
                    </TD>
                    <TD className="whitespace-nowrap text-ash">{formatDate(r.date)}</TD>
                    <TD className="text-xs text-ash">{r.notes ?? ""}</TD>
                  </TR>
                ))}
              </tbody>
            ))}
          </Table>
        )}
      </Card>
    </>
  );
}
