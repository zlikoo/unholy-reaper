-- CreateTable
CREATE TABLE "MapPlace" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "type" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "x" REAL NOT NULL,
    "y" REAL NOT NULL,
    "groupId" TEXT,
    "notes" TEXT,
    "confidential" BOOLEAN NOT NULL DEFAULT false,
    "createdById" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "MapPlace_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "IntelGroup" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "MapPlace_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "MapPlace_groupId_idx" ON "MapPlace"("groupId");
