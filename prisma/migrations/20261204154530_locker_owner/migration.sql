-- Besitzer eines Schließfachs ist jetzt ein Mitglied statt Freitext (nur er oder sie trägt die Miete ein).
-- Vorhandene Einträge werden einem Mitglied zugeordnet, wenn der Text eindeutig zu Charaktername,
-- Vorname, Road Name oder Benutzername passt. Sonst bleibt der alte Text in den Notizen stehen.

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Locker" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "number" TEXT,
    "location" TEXT,
    "ownerId" TEXT,
    "paidAt" DATETIME,
    "codeEncrypted" TEXT,
    "passwordEncrypted" TEXT,
    "notes" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Locker_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_Locker" ("codeEncrypted", "createdAt", "id", "location", "name", "notes", "number", "paidAt", "passwordEncrypted", "updatedAt", "ownerId")
SELECT "codeEncrypted", "createdAt", "id", "location", "name",
    CASE
        WHEN trim(coalesce(l."purpose", '')) <> ''
            AND (SELECT count(*) FROM "User" u WHERE lower(trim(l."purpose")) IN (lower(u."name"), lower(substr(u."name", 1, instr(u."name" || ' ', ' ') - 1)), lower(u."roadName"), lower(u."username"))) <> 1
        THEN coalesce(l."notes" || char(10), '') || 'Besitzer (alt): ' || trim(l."purpose")
        ELSE l."notes"
    END,
    "number", "paidAt", "passwordEncrypted", "updatedAt",
    CASE
        WHEN trim(coalesce(l."purpose", '')) <> ''
            AND (SELECT count(*) FROM "User" u WHERE lower(trim(l."purpose")) IN (lower(u."name"), lower(substr(u."name", 1, instr(u."name" || ' ', ' ') - 1)), lower(u."roadName"), lower(u."username"))) = 1
        THEN (SELECT u."id" FROM "User" u WHERE lower(trim(l."purpose")) IN (lower(u."name"), lower(substr(u."name", 1, instr(u."name" || ' ', ' ') - 1)), lower(u."roadName"), lower(u."username")))
    END
FROM "Locker" l;
DROP TABLE "Locker";
ALTER TABLE "new_Locker" RENAME TO "Locker";
CREATE INDEX "Locker_ownerId_idx" ON "Locker"("ownerId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
