-- Enforcer sehen alle Schließfächer, die für Fullpatches freigegeben sind.
-- Eigene Migration, weil ein neuer Enum-Wert erst nach dem Commit nutzbar ist.
INSERT INTO "LockerAccess" ("lockerId", "role")
SELECT "lockerId", 'ENFORCER' FROM "LockerAccess" WHERE "role" = 'MEMBER'
ON CONFLICT DO NOTHING;
