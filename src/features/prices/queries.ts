import "server-only";
import { db } from "@/lib/db";

export async function getPriceList() {
  return db.priceCategory.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    include: { items: { orderBy: [{ sortOrder: "asc" }, { name: "asc" }] } },
  });
}

export type PriceList = Awaited<ReturnType<typeof getPriceList>>;
