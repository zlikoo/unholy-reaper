-- Der Vice President sieht alle Schließfächer (wie der President).
INSERT INTO "LockerAccess" ("lockerId", "role")
SELECT "id", 'VICE_PRESIDENT' FROM "Locker"
ON CONFLICT DO NOTHING;
