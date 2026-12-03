-- CreateEnum
CREATE TYPE "MapPlaceType" AS ENUM ('DEALER', 'STASH', 'MEETING', 'OTHER');

-- CreateTable
CREATE TABLE "MapPlace" (
    "id" TEXT NOT NULL,
    "type" "MapPlaceType" NOT NULL,
    "name" TEXT NOT NULL,
    "x" DOUBLE PRECISION NOT NULL,
    "y" DOUBLE PRECISION NOT NULL,
    "groupId" TEXT,
    "notes" TEXT,
    "confidential" BOOLEAN NOT NULL DEFAULT false,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MapPlace_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "MapPlace_groupId_idx" ON "MapPlace"("groupId");

-- AddForeignKey
ALTER TABLE "MapPlace" ADD CONSTRAINT "MapPlace_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "IntelGroup"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MapPlace" ADD CONSTRAINT "MapPlace_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

