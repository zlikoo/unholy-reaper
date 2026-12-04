-- AlterTable
ALTER TABLE "PriceCategory" ADD COLUMN     "showLegal" BOOLEAN NOT NULL DEFAULT false;


-- Legal/illegal nur bei Pistolen und Schrotflinten anzeigen
UPDATE "PriceCategory" SET "showLegal" = true
WHERE lower("name") LIKE '%pistol%' OR lower("name") LIKE '%schrot%' OR lower("name") LIKE '%shotgun%';
