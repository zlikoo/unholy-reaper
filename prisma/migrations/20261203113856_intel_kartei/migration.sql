-- CreateTable
CREATE TABLE "IntelPerson" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "groupId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "nickname" TEXT,
    "role" TEXT,
    "phone" TEXT,
    "vehicles" TEXT,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "danger" TEXT NOT NULL DEFAULT 'MEDIUM',
    "imageUrl" TEXT,
    "notes" TEXT,
    "confidential" BOOLEAN NOT NULL DEFAULT false,
    "createdById" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "IntelPerson_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "IntelGroup" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "IntelPerson_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "IntelPurchase" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "groupId" TEXT NOT NULL,
    "item" TEXT NOT NULL,
    "price" INTEGER NOT NULL,
    "notes" TEXT,
    "date" DATETIME NOT NULL,
    "confidential" BOOLEAN NOT NULL DEFAULT false,
    "createdById" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "IntelPurchase_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "IntelGroup" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "IntelPurchase_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "IntelIncident" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "groupId" TEXT NOT NULL,
    "date" DATETIME NOT NULL,
    "type" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "involved" TEXT,
    "consequences" TEXT,
    "confidential" BOOLEAN NOT NULL DEFAULT false,
    "createdById" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "IntelIncident_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "IntelGroup" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "IntelIncident_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_IntelGroup" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "kind" TEXT NOT NULL DEFAULT 'GANG',
    "relation" TEXT NOT NULL DEFAULT 'NEUTRAL',
    "color" TEXT NOT NULL DEFAULT '#71717a',
    "color2" TEXT,
    "leader" TEXT,
    "area" TEXT,
    "notes" TEXT,
    "ringWeapons" BOOLEAN NOT NULL DEFAULT false,
    "ringDrugs" BOOLEAN NOT NULL DEFAULT false,
    "ringFence" BOOLEAN NOT NULL DEFAULT false,
    "createdById" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "IntelGroup_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_IntelGroup" ("area", "color", "color2", "createdAt", "createdById", "id", "kind", "leader", "name", "notes", "relation", "updatedAt") SELECT "area", "color", "color2", "createdAt", "createdById", "id", "kind", "leader", "name", "notes", "relation", "updatedAt" FROM "IntelGroup";
DROP TABLE "IntelGroup";
ALTER TABLE "new_IntelGroup" RENAME TO "IntelGroup";
CREATE INDEX "IntelGroup_name_idx" ON "IntelGroup"("name");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE INDEX "IntelPerson_groupId_idx" ON "IntelPerson"("groupId");

-- CreateIndex
CREATE INDEX "IntelPurchase_groupId_idx" ON "IntelPurchase"("groupId");

-- CreateIndex
CREATE INDEX "IntelPurchase_item_idx" ON "IntelPurchase"("item");

-- CreateIndex
CREATE INDEX "IntelIncident_groupId_date_idx" ON "IntelIncident"("groupId", "date");
