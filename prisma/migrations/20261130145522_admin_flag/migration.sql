-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_User" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "username" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "roadName" TEXT,
    "role" TEXT NOT NULL DEFAULT 'PROSPECT',
    "active" BOOLEAN NOT NULL DEFAULT true,
    "isAdmin" BOOLEAN NOT NULL DEFAULT false,
    "joinedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "notes" TEXT,
    "sponsorId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "User_sponsorId_fkey" FOREIGN KEY ("sponsorId") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_User" ("active", "createdAt", "id", "joinedAt", "name", "notes", "passwordHash", "roadName", "role", "sponsorId", "updatedAt", "username") SELECT "active", "createdAt", "id", "joinedAt", "name", "notes", "passwordHash", "roadName", "role", "sponsorId", "updatedAt", "username" FROM "User";
DROP TABLE "User";
ALTER TABLE "new_User" RENAME TO "User";
CREATE UNIQUE INDEX "User_username_key" ON "User"("username");
-- IT ist kein Rang mehr: bisherige IT-Konten werden Fullpatch mit Admin-Häkchen
UPDATE "User" SET "isAdmin" = true, "role" = 'MEMBER' WHERE "role" = 'IT';
DELETE FROM "LockerAccess" WHERE "role" = 'IT';
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
