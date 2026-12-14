-- Additive migration. Existing users and all historical records are preserved.
ALTER TABLE "User" ADD COLUMN "permissions" TEXT NOT NULL DEFAULT 'null';
