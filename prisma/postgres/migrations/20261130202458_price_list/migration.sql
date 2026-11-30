-- CreateTable
CREATE TABLE "PriceCategory" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PriceCategory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PriceItem" (
    "id" TEXT NOT NULL,
    "categoryId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "price" INTEGER,
    "ammo" TEXT,
    "rounds" INTEGER,
    "joule" INTEGER,
    "range" INTEGER,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PriceItem_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "PriceCategory_name_key" ON "PriceCategory"("name");

-- CreateIndex
CREATE INDEX "PriceItem_categoryId_sortOrder_idx" ON "PriceItem"("categoryId", "sortOrder");

-- AddForeignKey
ALTER TABLE "PriceItem" ADD CONSTRAINT "PriceItem_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "PriceCategory"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Startinhalt der Preisliste (Namen aus der Excel-Tabelle, Preise werden in der App gepflegt)
INSERT INTO "PriceCategory" ("id", "name", "sortOrder") VALUES ('pricecat_1', 'Pistolen', 0);
INSERT INTO "PriceItem" ("id", "categoryId", "name", "sortOrder", "updatedAt") VALUES ('priceitem_1_1', 'pricecat_1', 'Tropic Igel', 0, CURRENT_TIMESTAMP);
INSERT INTO "PriceItem" ("id", "categoryId", "name", "sortOrder", "updatedAt") VALUES ('priceitem_1_2', 'pricecat_1', 'Billigpistole', 1, CURRENT_TIMESTAMP);
INSERT INTO "PriceItem" ("id", "categoryId", "name", "sortOrder", "updatedAt") VALUES ('priceitem_1_3', 'pricecat_1', 'Bretta', 2, CURRENT_TIMESTAMP);
INSERT INTO "PriceItem" ("id", "categoryId", "name", "sortOrder", "updatedAt") VALUES ('priceitem_1_4', 'pricecat_1', 'Bretta Storm', 3, CURRENT_TIMESTAMP);
INSERT INTO "PriceItem" ("id", "categoryId", "name", "sortOrder", "updatedAt") VALUES ('priceitem_1_5', 'pricecat_1', 'Klog', 4, CURRENT_TIMESTAMP);
INSERT INTO "PriceItem" ("id", "categoryId", "name", "sortOrder", "updatedAt") VALUES ('priceitem_1_6', 'pricecat_1', 'EM 1911', 5, CURRENT_TIMESTAMP);
INSERT INTO "PriceItem" ("id", "categoryId", "name", "sortOrder", "updatedAt") VALUES ('priceitem_1_7', 'pricecat_1', 'Bretta 92 (MK2)', 6, CURRENT_TIMESTAMP);
INSERT INTO "PriceItem" ("id", "categoryId", "name", "sortOrder", "updatedAt") VALUES ('priceitem_1_8', 'pricecat_1', 'Raving Bull', 7, CURRENT_TIMESTAMP);
INSERT INTO "PriceItem" ("id", "categoryId", "name", "sortOrder", "updatedAt") VALUES ('priceitem_1_9', 'pricecat_1', 'Raving Bull (MK2)', 8, CURRENT_TIMESTAMP);
INSERT INTO "PriceItem" ("id", "categoryId", "name", "sortOrder", "updatedAt") VALUES ('priceitem_1_10', 'pricecat_1', 'Western Pisole', 9, CURRENT_TIMESTAMP);
INSERT INTO "PriceItem" ("id", "categoryId", "name", "sortOrder", "updatedAt") VALUES ('priceitem_1_11', 'pricecat_1', 'Piraten Pistole', 10, CURRENT_TIMESTAMP);
INSERT INTO "PriceCategory" ("id", "name", "sortOrder") VALUES ('pricecat_2', 'Auto Waffen', 1);
INSERT INTO "PriceItem" ("id", "categoryId", "name", "sortOrder", "updatedAt") VALUES ('priceitem_2_1', 'pricecat_2', 'Klog A', 0, CURRENT_TIMESTAMP);
INSERT INTO "PriceItem" ("id", "categoryId", "name", "sortOrder", "updatedAt") VALUES ('priceitem_2_2', 'pricecat_2', 'Kek9', 1, CURRENT_TIMESTAMP);
INSERT INTO "PriceItem" ("id", "categoryId", "name", "sortOrder", "updatedAt") VALUES ('priceitem_2_3', 'pricecat_2', 'Spider', 2, CURRENT_TIMESTAMP);
INSERT INTO "PriceItem" ("id", "categoryId", "name", "sortOrder", "updatedAt") VALUES ('priceitem_2_4', 'pricecat_2', 'Scorp', 3, CURRENT_TIMESTAMP);
INSERT INTO "PriceItem" ("id", "categoryId", "name", "sortOrder", "updatedAt") VALUES ('priceitem_2_5', 'pricecat_2', 'Thick Saui MPX', 4, CURRENT_TIMESTAMP);
INSERT INTO "PriceItem" ("id", "categoryId", "name", "sortOrder", "updatedAt") VALUES ('priceitem_2_6', 'pricecat_2', 'Otzi', 5, CURRENT_TIMESTAMP);
INSERT INTO "PriceCategory" ("id", "name", "sortOrder") VALUES ('pricecat_3', 'Schrot', 2);
INSERT INTO "PriceItem" ("id", "categoryId", "name", "sortOrder", "updatedAt") VALUES ('priceitem_3_1', 'pricecat_3', 'Double Barrel', 0, CURRENT_TIMESTAMP);
INSERT INTO "PriceItem" ("id", "categoryId", "name", "sortOrder", "updatedAt") VALUES ('priceitem_3_2', 'pricecat_3', 'Abgesägte', 1, CURRENT_TIMESTAMP);
INSERT INTO "PriceItem" ("id", "categoryId", "name", "sortOrder", "updatedAt") VALUES ('priceitem_3_3', 'pricecat_3', 'Bamington', 2, CURRENT_TIMESTAMP);
INSERT INTO "PriceItem" ("id", "categoryId", "name", "sortOrder", "updatedAt") VALUES ('priceitem_3_4', 'pricecat_3', 'Bamington MK2', 3, CURRENT_TIMESTAMP);
INSERT INTO "PriceItem" ("id", "categoryId", "name", "sortOrder", "updatedAt") VALUES ('priceitem_3_5', 'pricecat_3', 'Bamington Slug', 4, CURRENT_TIMESTAMP);
INSERT INTO "PriceItem" ("id", "categoryId", "name", "sortOrder", "updatedAt") VALUES ('priceitem_3_6', 'pricecat_3', 'Molli', 5, CURRENT_TIMESTAMP);
INSERT INTO "PriceCategory" ("id", "name", "sortOrder") VALUES ('pricecat_4', 'SMG groß', 3);
INSERT INTO "PriceItem" ("id", "categoryId", "name", "sortOrder", "updatedAt") VALUES ('priceitem_4_1', 'pricecat_4', 'MP V', 0, CURRENT_TIMESTAMP);
INSERT INTO "PriceItem" ("id", "categoryId", "name", "sortOrder", "updatedAt") VALUES ('priceitem_4_2', 'pricecat_4', 'AMK S 47', 1, CURRENT_TIMESTAMP);
INSERT INTO "PriceItem" ("id", "categoryId", "name", "sortOrder", "updatedAt") VALUES ('priceitem_4_3', 'pricecat_4', 'Thicksauer PDW', 2, CURRENT_TIMESTAMP);
INSERT INTO "PriceItem" ("id", "categoryId", "name", "sortOrder", "updatedAt") VALUES ('priceitem_4_4', 'pricecat_4', 'EM 4', 3, CURRENT_TIMESTAMP);
INSERT INTO "PriceItem" ("id", "categoryId", "name", "sortOrder", "updatedAt") VALUES ('priceitem_4_5', 'pricecat_4', 'EM 16', 4, CURRENT_TIMESTAMP);
INSERT INTO "PriceItem" ("id", "categoryId", "name", "sortOrder", "updatedAt") VALUES ('priceitem_4_6', 'pricecat_4', 'AMK 47', 5, CURRENT_TIMESTAMP);
INSERT INTO "PriceItem" ("id", "categoryId", "name", "sortOrder", "updatedAt") VALUES ('priceitem_4_7', 'pricecat_4', 'SCUR H', 6, CURRENT_TIMESTAMP);
INSERT INTO "PriceItem" ("id", "categoryId", "name", "sortOrder", "updatedAt") VALUES ('priceitem_4_8', 'pricecat_4', 'PFAL', 7, CURRENT_TIMESTAMP);
INSERT INTO "PriceItem" ("id", "categoryId", "name", "sortOrder", "updatedAt") VALUES ('priceitem_4_9', 'pricecat_4', 'MUSKETE', 8, CURRENT_TIMESTAMP);
INSERT INTO "PriceCategory" ("id", "name", "sortOrder") VALUES ('pricecat_5', 'Sniper', 4);
INSERT INTO "PriceItem" ("id", "categoryId", "name", "sortOrder", "updatedAt") VALUES ('priceitem_5_1', 'pricecat_5', 'L95A2', 0, CURRENT_TIMESTAMP);
INSERT INTO "PriceCategory" ("id", "name", "sortOrder") VALUES ('pricecat_6', 'Ammo', 5);
INSERT INTO "PriceItem" ("id", "categoryId", "name", "sortOrder", "updatedAt") VALUES ('priceitem_6_1', 'pricecat_6', '25 ACP', 0, CURRENT_TIMESTAMP);
INSERT INTO "PriceItem" ("id", "categoryId", "name", "sortOrder", "updatedAt") VALUES ('priceitem_6_2', 'pricecat_6', '38 ACP', 1, CURRENT_TIMESTAMP);
INSERT INTO "PriceItem" ("id", "categoryId", "name", "sortOrder", "updatedAt") VALUES ('priceitem_6_3', 'pricecat_6', '45 ACP', 2, CURRENT_TIMESTAMP);
INSERT INTO "PriceItem" ("id", "categoryId", "name", "sortOrder", "updatedAt") VALUES ('priceitem_6_4', 'pricecat_6', '50 ACP', 3, CURRENT_TIMESTAMP);
INSERT INTO "PriceItem" ("id", "categoryId", "name", "sortOrder", "updatedAt") VALUES ('priceitem_6_5', 'pricecat_6', '65 SCHROT', 4, CURRENT_TIMESTAMP);
INSERT INTO "PriceItem" ("id", "categoryId", "name", "sortOrder", "updatedAt") VALUES ('priceitem_6_6', 'pricecat_6', '76 SCHROT', 5, CURRENT_TIMESTAMP);
INSERT INTO "PriceItem" ("id", "categoryId", "name", "sortOrder", "updatedAt") VALUES ('priceitem_6_7', 'pricecat_6', '556 NATO', 6, CURRENT_TIMESTAMP);
INSERT INTO "PriceItem" ("id", "categoryId", "name", "sortOrder", "updatedAt") VALUES ('priceitem_6_8', 'pricecat_6', '762 NATO', 7, CURRENT_TIMESTAMP);
INSERT INTO "PriceItem" ("id", "categoryId", "name", "sortOrder", "updatedAt") VALUES ('priceitem_6_9', 'pricecat_6', '12,7 NATO', 8, CURRENT_TIMESTAMP);
INSERT INTO "PriceItem" ("id", "categoryId", "name", "sortOrder", "updatedAt") VALUES ('priceitem_6_10', 'pricecat_6', '44 ACP', 9, CURRENT_TIMESTAMP);
INSERT INTO "PriceItem" ("id", "categoryId", "name", "sortOrder", "updatedAt") VALUES ('priceitem_6_11', 'pricecat_6', 'Slug', 10, CURRENT_TIMESTAMP);
