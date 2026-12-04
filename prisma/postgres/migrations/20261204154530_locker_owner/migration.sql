-- Besitzer eines Schließfachs ist jetzt ein Mitglied statt Freitext (nur er oder sie trägt die Miete ein).
-- Vorhandene Einträge werden einem Mitglied zugeordnet, wenn der Text eindeutig zu Charaktername,
-- Vorname, Road Name oder Benutzername passt. Sonst bleibt der alte Text in den Notizen stehen.

-- AlterTable
ALTER TABLE "Locker" ADD COLUMN "ownerId" TEXT;

UPDATE "Locker" AS l
SET "ownerId" = (
    SELECT u."id" FROM "User" u
    WHERE lower(btrim(l."purpose")) IN (lower(u."name"), lower(split_part(u."name", ' ', 1)), lower(u."roadName"), lower(u."username"))
)
WHERE btrim(coalesce(l."purpose", '')) <> ''
  AND (
    SELECT count(*) FROM "User" u
    WHERE lower(btrim(l."purpose")) IN (lower(u."name"), lower(split_part(u."name", ' ', 1)), lower(u."roadName"), lower(u."username"))
  ) = 1;

UPDATE "Locker"
SET "notes" = coalesce("notes" || E'\n', '') || 'Besitzer (alt): ' || btrim("purpose")
WHERE "ownerId" IS NULL AND btrim(coalesce("purpose", '')) <> '';

ALTER TABLE "Locker" DROP COLUMN "purpose";

-- CreateIndex
CREATE INDEX "Locker_ownerId_idx" ON "Locker"("ownerId");

-- AddForeignKey
ALTER TABLE "Locker" ADD CONSTRAINT "Locker_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
