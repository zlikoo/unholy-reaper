-- Enforcer sehen alle Schließfächer, die für Fullpatches freigegeben sind.
INSERT OR IGNORE INTO "LockerAccess" ("lockerId", "role")
SELECT "lockerId", 'ENFORCER' FROM "LockerAccess" WHERE "role" = 'MEMBER';
