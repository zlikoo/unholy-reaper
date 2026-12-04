-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_PriceItem" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "categoryId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "price" INTEGER,
    "ammo" TEXT,
    "rounds" INTEGER,
    "joule" INTEGER,
    "range" INTEGER,
    "legal" BOOLEAN NOT NULL DEFAULT false,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "PriceItem_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "PriceCategory" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_PriceItem" ("ammo", "categoryId", "createdAt", "id", "joule", "name", "price", "range", "rounds", "sortOrder", "updatedAt") SELECT "ammo", "categoryId", "createdAt", "id", "joule", "name", "price", "range", "rounds", "sortOrder", "updatedAt" FROM "PriceItem";
DROP TABLE "PriceItem";
ALTER TABLE "new_PriceItem" RENAME TO "PriceItem";
CREATE INDEX "PriceItem_categoryId_sortOrder_idx" ON "PriceItem"("categoryId", "sortOrder");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

