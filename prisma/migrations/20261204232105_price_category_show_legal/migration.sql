-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_PriceCategory" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "showLegal" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
INSERT INTO "new_PriceCategory" ("createdAt", "id", "name", "sortOrder") SELECT "createdAt", "id", "name", "sortOrder" FROM "PriceCategory";
DROP TABLE "PriceCategory";
ALTER TABLE "new_PriceCategory" RENAME TO "PriceCategory";
CREATE UNIQUE INDEX "PriceCategory_name_key" ON "PriceCategory"("name");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;


-- Legal/illegal nur bei Pistolen und Schrotflinten anzeigen
UPDATE "PriceCategory" SET "showLegal" = 1
WHERE lower("name") LIKE '%pistol%' OR lower("name") LIKE '%schrot%' OR lower("name") LIKE '%shotgun%';
