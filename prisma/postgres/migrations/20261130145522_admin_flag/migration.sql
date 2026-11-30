-- AlterTable
ALTER TABLE "User" ADD COLUMN     "isAdmin" BOOLEAN NOT NULL DEFAULT false;

-- IT ist kein Rang mehr: bisherige IT-Konten werden Fullpatch mit Admin-Häkchen.
-- Muss vor der Enum-Änderung laufen, sonst scheitert die Umwandlung an vorhandenen IT-Werten.
UPDATE "User" SET "isAdmin" = true, "role" = 'MEMBER' WHERE "role" = 'IT';
DELETE FROM "LockerAccess" WHERE "role" = 'IT';

-- AlterEnum
BEGIN;
CREATE TYPE "Role_new" AS ENUM ('PRESIDENT', 'VICE_PRESIDENT', 'SERGEANT_AT_ARMS', 'TREASURER', 'ROAD_CAPTAIN', 'MEMBER', 'PROSPECT', 'HANGAROUND');
ALTER TABLE "User" ALTER COLUMN "role" DROP DEFAULT;
ALTER TABLE "User" ALTER COLUMN "role" TYPE "Role_new" USING ("role"::text::"Role_new");
ALTER TABLE "LockerAccess" ALTER COLUMN "role" TYPE "Role_new" USING ("role"::text::"Role_new");
ALTER TYPE "Role" RENAME TO "Role_old";
ALTER TYPE "Role_new" RENAME TO "Role";
DROP TYPE "Role_old";
ALTER TABLE "User" ALTER COLUMN "role" SET DEFAULT 'PROSPECT';
COMMIT;
