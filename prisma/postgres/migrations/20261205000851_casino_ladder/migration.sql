-- AlterTable
ALTER TABLE "CasinoSession" ADD COLUMN     "ladderSpinId" TEXT;

-- AlterTable
ALTER TABLE "CasinoSpin" ADD COLUMN     "ladder" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "ladderSteps" INTEGER NOT NULL DEFAULT 0;

