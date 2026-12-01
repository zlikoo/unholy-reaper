-- CreateEnum
CREATE TYPE "CasinoSessionStatus" AS ENUM ('ACTIVE', 'CASHOUT', 'CLOSED');

-- AlterTable
ALTER TABLE "Transaction" ADD COLUMN     "casinoSessionId" TEXT;

-- CreateTable
CREATE TABLE "CasinoSession" (
    "id" TEXT NOT NULL,
    "memberId" TEXT NOT NULL,
    "test" BOOLEAN NOT NULL DEFAULT false,
    "stake" INTEGER NOT NULL,
    "balance" INTEGER NOT NULL,
    "status" "CasinoSessionStatus" NOT NULL DEFAULT 'ACTIVE',
    "payout" INTEGER,
    "openedById" TEXT,
    "closedById" TEXT,
    "cashoutAt" TIMESTAMP(3),
    "closedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CasinoSession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CasinoSpin" (
    "id" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "bet" INTEGER NOT NULL,
    "reels" TEXT NOT NULL,
    "payout" INTEGER NOT NULL,
    "balanceAfter" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CasinoSpin_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "CasinoSession_memberId_status_idx" ON "CasinoSession"("memberId", "status");

-- CreateIndex
CREATE INDEX "CasinoSession_status_idx" ON "CasinoSession"("status");

-- CreateIndex
CREATE INDEX "CasinoSpin_sessionId_createdAt_idx" ON "CasinoSpin"("sessionId", "createdAt");

-- CreateIndex
CREATE INDEX "CasinoSpin_createdAt_idx" ON "CasinoSpin"("createdAt");

-- CreateIndex
CREATE INDEX "Transaction_casinoSessionId_idx" ON "Transaction"("casinoSessionId");

-- AddForeignKey
ALTER TABLE "Transaction" ADD CONSTRAINT "Transaction_casinoSessionId_fkey" FOREIGN KEY ("casinoSessionId") REFERENCES "CasinoSession"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CasinoSession" ADD CONSTRAINT "CasinoSession_memberId_fkey" FOREIGN KEY ("memberId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CasinoSession" ADD CONSTRAINT "CasinoSession_openedById_fkey" FOREIGN KEY ("openedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CasinoSession" ADD CONSTRAINT "CasinoSession_closedById_fkey" FOREIGN KEY ("closedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CasinoSpin" ADD CONSTRAINT "CasinoSpin_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "CasinoSession"("id") ON DELETE CASCADE ON UPDATE CASCADE;

