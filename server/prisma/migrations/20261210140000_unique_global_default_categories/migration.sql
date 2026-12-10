-- Global defaults have a nullable userId, so the existing composite unique
-- constraint does not prevent duplicate global rows in PostgreSQL.
CREATE UNIQUE INDEX "categories_global_name_type_key"
ON "categories" ("name", "type")
WHERE "userId" IS NULL;
