-- CreateTable
CREATE TABLE "Recipe" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "output" INTEGER,
    "outputUnit" TEXT,
    "salePrice" INTEGER,
    "buyer" TEXT,
    "steps" TEXT NOT NULL,
    "notes" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Recipe_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Recipe_name_key" ON "Recipe"("name");


-- Startinhalt der Rezepte (aus der Excel-Tabelle des Clubs)
INSERT INTO "Recipe" ("id", "name", "output", "outputUnit", "salePrice", "buyer", "steps", "notes", "sortOrder", "updatedAt") VALUES ('recipe_1', 'Moonshine', 10, NULL, NULL, 'Dealer 3057', 'Destille: Tapeziertisch, Glaskolben, Kupferkessel, Klopffass, Kochtopf
Maische: Mais, Wasserflasche
Moonshine: Glasflasche, Maische
Glasflaschen: Kupferkessel, 6x Pisswasser Bier', NULL, 0, CURRENT_TIMESTAMP);
INSERT INTO "Recipe" ("id", "name", "output", "outputUnit", "salePrice", "buyer", "steps", "notes", "sortOrder", "updatedAt") VALUES ('recipe_2', 'Hashmuffins', 20, NULL, 22, NULL, 'Muffin: Hasch, Backmischung
Ofen: 2x Bretter, Becherglas, 10x Stein, Heizstrahler, 2x Eisenbarren', 'Ofen: 100 Stück', 1, CURRENT_TIMESTAMP);
