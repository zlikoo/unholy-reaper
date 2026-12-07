-- AlterEnum
ALTER TYPE "Role" ADD VALUE 'UNITY';

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "kickedAt" TIMESTAMP(3),
ADD COLUMN     "kickedReason" TEXT;

