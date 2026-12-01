-- CreateEnum
CREATE TYPE "WeaponKind" AS ENUM ('WEAPON', 'AMMO', 'GEAR');

-- AlterTable
ALTER TABLE "Weapon" ADD COLUMN     "kind" "WeaponKind" NOT NULL DEFAULT 'WEAPON';


-- Vorhandene Posten nach Namen einordnen (später in der App änderbar)
UPDATE "Weapon" SET "kind" = 'AMMO' WHERE lower("name") LIKE '%munition%' OR lower("name") LIKE '%ammo%' OR lower("name") LIKE '%patrone%' OR lower("name") LIKE '%magazin%' OR lower("name") LIKE '%acp%' OR lower("name") LIKE '%nato%' OR lower("name") LIKE '%kaliber%' OR (lower("name") LIKE '%schrot%' AND lower("name") NOT LIKE '%flinte%');
-- Alles, was so heißt wie ein Eintrag der Munitions-Kategorie der Preisliste (z. B. "Slug"), ist Munition
UPDATE "Weapon" SET "kind" = 'AMMO' WHERE lower("name") IN (
  SELECT lower(i."name") FROM "PriceItem" i JOIN "PriceCategory" c ON c."id" = i."categoryId"
  WHERE lower(c."name") LIKE '%ammo%' OR lower(c."name") LIKE '%munition%'
);
-- Ausrüstung: Molotovs, Granaten, Westen usw.
UPDATE "Weapon" SET "kind" = 'GEAR' WHERE "kind" = 'WEAPON' AND (lower("name") LIKE '%molotov%' OR lower("name") LIKE '%granate%' OR lower("name") LIKE '%rohrbombe%' OR lower("name") LIKE '%pipe bomb%' OR lower("name") LIKE '%pipebomb%' OR lower("name") LIKE '%haftbombe%' OR lower("name") LIKE '%klebebombe%' OR lower("name") LIKE '%sticky bomb%' OR lower("name") LIKE '%stickybomb%' OR lower("name") LIKE '%bz%gas%' OR lower("name") LIKE '%tränengas%' OR lower("name") LIKE '%tear gas%' OR lower("name") LIKE '%leuchtfackel%' OR lower("name") LIKE '%weste%' OR lower("name") LIKE '%armor%' OR lower("name") LIKE '%armour%' OR lower("name") LIKE '%kevlar%' OR lower("name") LIKE '%fallschirm%' OR lower("name") LIKE '%parachute%' OR (lower("name") LIKE '%grenade%' AND lower("name") NOT LIKE '%launcher%') OR (lower("name") LIKE '%flare%' AND lower("name") NOT LIKE '%gun%'));
-- Geräte wie Nagelbänder, Dietriche, Bohrer, Laptops zählen auch als Ausrüstung
UPDATE "Weapon" SET "kind" = 'GEAR' WHERE "kind" = 'WEAPON' AND (lower("name") LIKE '%gerät%' OR lower("name") LIKE '%nagelb%' OR lower("name") LIKE '%spike%' OR lower("name") LIKE '%laptop%' OR lower("name") LIKE '%tablet%' OR lower("name") LIKE '%dietrich%' OR lower("name") LIKE '%lockpick%' OR lower("name") LIKE '%bohrer%' OR lower("name") LIKE '%drill%' OR lower("name") LIKE '%thermit%' OR lower("name") LIKE '%tracker%' OR lower("name") LIKE '%peilsender%' OR lower("name") LIKE '%störsender%' OR lower("name") LIKE '%jammer%' OR lower("name") LIKE '%fernglas%' OR lower("name") LIKE '%nachtsicht%' OR lower("name") LIKE '%kabelbinder%' OR lower("name") LIKE '%handschelle%');
