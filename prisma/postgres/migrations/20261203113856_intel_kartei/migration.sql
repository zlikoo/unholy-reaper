-- CreateEnum
CREATE TYPE "IntelPersonStatus" AS ENUM ('ACTIVE', 'JAILED', 'DEAD', 'UNKNOWN');

-- CreateEnum
CREATE TYPE "IntelDanger" AS ENUM ('LOW', 'MEDIUM', 'HIGH');

-- CreateEnum
CREATE TYPE "IntelIncidentType" AS ENUM ('SHOOTING', 'ROBBERY', 'BEEF', 'MEETING', 'DEAL', 'RELATION', 'OTHER');

-- AlterTable
ALTER TABLE "IntelGroup" ADD COLUMN     "ringDrugs" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "ringFence" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "ringWeapons" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "IntelPerson" (
    "id" TEXT NOT NULL,
    "groupId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "nickname" TEXT,
    "role" TEXT,
    "phone" TEXT,
    "vehicles" TEXT,
    "status" "IntelPersonStatus" NOT NULL DEFAULT 'ACTIVE',
    "danger" "IntelDanger" NOT NULL DEFAULT 'MEDIUM',
    "imageUrl" TEXT,
    "notes" TEXT,
    "confidential" BOOLEAN NOT NULL DEFAULT false,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "IntelPerson_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "IntelPurchase" (
    "id" TEXT NOT NULL,
    "groupId" TEXT NOT NULL,
    "item" TEXT NOT NULL,
    "price" INTEGER NOT NULL,
    "notes" TEXT,
    "date" TIMESTAMP(3) NOT NULL,
    "confidential" BOOLEAN NOT NULL DEFAULT false,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "IntelPurchase_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "IntelIncident" (
    "id" TEXT NOT NULL,
    "groupId" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "type" "IntelIncidentType" NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "involved" TEXT,
    "consequences" TEXT,
    "confidential" BOOLEAN NOT NULL DEFAULT false,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "IntelIncident_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "IntelPerson_groupId_idx" ON "IntelPerson"("groupId");

-- CreateIndex
CREATE INDEX "IntelPurchase_groupId_idx" ON "IntelPurchase"("groupId");

-- CreateIndex
CREATE INDEX "IntelPurchase_item_idx" ON "IntelPurchase"("item");

-- CreateIndex
CREATE INDEX "IntelIncident_groupId_date_idx" ON "IntelIncident"("groupId", "date");

-- AddForeignKey
ALTER TABLE "IntelPerson" ADD CONSTRAINT "IntelPerson_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "IntelGroup"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "IntelPerson" ADD CONSTRAINT "IntelPerson_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "IntelPurchase" ADD CONSTRAINT "IntelPurchase_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "IntelGroup"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "IntelPurchase" ADD CONSTRAINT "IntelPurchase_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "IntelIncident" ADD CONSTRAINT "IntelIncident_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "IntelGroup"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "IntelIncident" ADD CONSTRAINT "IntelIncident_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

