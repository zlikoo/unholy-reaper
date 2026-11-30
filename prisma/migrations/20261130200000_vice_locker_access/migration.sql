-- Der Vice President sieht alle Schließfächer (wie der President).
INSERT OR IGNORE INTO "LockerAccess" ("lockerId", "role")
SELECT "id", 'VICE_PRESIDENT' FROM "Locker";
