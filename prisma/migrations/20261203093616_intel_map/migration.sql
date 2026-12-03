-- CreateTable
CREATE TABLE "IntelGroup" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "kind" TEXT NOT NULL DEFAULT 'GANG',
    "relation" TEXT NOT NULL DEFAULT 'NEUTRAL',
    "color" TEXT NOT NULL DEFAULT '#71717a',
    "color2" TEXT,
    "leader" TEXT,
    "area" TEXT,
    "notes" TEXT,
    "createdById" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "IntelGroup_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Turf" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "groupId" TEXT NOT NULL,
    "name" TEXT,
    "points" TEXT NOT NULL,
    "createdById" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Turf_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "IntelGroup" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Turf_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "MapTile" (
    "version" INTEGER NOT NULL,
    "z" INTEGER NOT NULL,
    "x" INTEGER NOT NULL,
    "y" INTEGER NOT NULL,
    "data" BLOB NOT NULL,

    PRIMARY KEY ("version", "z", "x", "y")
);

-- CreateIndex
CREATE INDEX "IntelGroup_name_idx" ON "IntelGroup"("name");

-- CreateIndex
CREATE INDEX "Turf_groupId_idx" ON "Turf"("groupId");
