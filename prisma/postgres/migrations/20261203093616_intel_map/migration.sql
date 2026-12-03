-- CreateEnum
CREATE TYPE "IntelGroupKind" AS ENUM ('MC', 'GANG', 'MAFIA', 'CARTEL', 'COMPANY', 'AUTHORITY', 'OTHER');

-- CreateEnum
CREATE TYPE "IntelRelation" AS ENUM ('OWN', 'ALLIED', 'FRIENDLY', 'NEUTRAL', 'TENSE', 'HOSTILE');

-- CreateTable
CREATE TABLE "IntelGroup" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "kind" "IntelGroupKind" NOT NULL DEFAULT 'GANG',
    "relation" "IntelRelation" NOT NULL DEFAULT 'NEUTRAL',
    "color" TEXT NOT NULL DEFAULT '#71717a',
    "color2" TEXT,
    "leader" TEXT,
    "area" TEXT,
    "notes" TEXT,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "IntelGroup_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Turf" (
    "id" TEXT NOT NULL,
    "groupId" TEXT NOT NULL,
    "name" TEXT,
    "points" TEXT NOT NULL,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Turf_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MapTile" (
    "version" INTEGER NOT NULL,
    "z" INTEGER NOT NULL,
    "x" INTEGER NOT NULL,
    "y" INTEGER NOT NULL,
    "data" BYTEA NOT NULL,

    CONSTRAINT "MapTile_pkey" PRIMARY KEY ("version","z","x","y")
);

-- CreateIndex
CREATE INDEX "IntelGroup_name_idx" ON "IntelGroup"("name");

-- CreateIndex
CREATE INDEX "Turf_groupId_idx" ON "Turf"("groupId");

-- AddForeignKey
ALTER TABLE "IntelGroup" ADD CONSTRAINT "IntelGroup_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Turf" ADD CONSTRAINT "Turf_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "IntelGroup"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Turf" ADD CONSTRAINT "Turf_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

