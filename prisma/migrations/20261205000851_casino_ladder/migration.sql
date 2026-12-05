-- AlterTable
ALTER TABLE "CasinoSession" ADD COLUMN "ladderSpinId" TEXT;

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_CasinoSpin" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "sessionId" TEXT NOT NULL,
    "bet" INTEGER NOT NULL,
    "reels" TEXT NOT NULL,
    "payout" INTEGER NOT NULL,
    "ladder" INTEGER NOT NULL DEFAULT 0,
    "ladderSteps" INTEGER NOT NULL DEFAULT 0,
    "balanceAfter" INTEGER NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "CasinoSpin_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "CasinoSession" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_CasinoSpin" ("balanceAfter", "bet", "createdAt", "id", "payout", "reels", "sessionId") SELECT "balanceAfter", "bet", "createdAt", "id", "payout", "reels", "sessionId" FROM "CasinoSpin";
DROP TABLE "CasinoSpin";
ALTER TABLE "new_CasinoSpin" RENAME TO "CasinoSpin";
CREATE INDEX "CasinoSpin_sessionId_createdAt_idx" ON "CasinoSpin"("sessionId", "createdAt");
CREATE INDEX "CasinoSpin_createdAt_idx" ON "CasinoSpin"("createdAt");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

