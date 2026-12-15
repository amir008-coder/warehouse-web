-- Additive migration: preserve every existing WarehouseItem, Delivery and User row.
ALTER TABLE "WarehouseItem" ADD COLUMN "description" TEXT NOT NULL DEFAULT '';
ALTER TABLE "WarehouseItem" ADD COLUMN "specifications" TEXT NOT NULL DEFAULT '[]';

CREATE TABLE "RequestHeader" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "requestNumber" TEXT NOT NULL,
  "orderNumber" TEXT NOT NULL DEFAULT '',
  "department" TEXT NOT NULL DEFAULT '',
  "requestedFor" TEXT NOT NULL DEFAULT '',
  "deliveryLocation" TEXT NOT NULL DEFAULT '',
  "deliveryContact" TEXT NOT NULL DEFAULT '',
  "costCenter" TEXT NOT NULL DEFAULT '',
  "purpose" TEXT NOT NULL DEFAULT '',
  "priority" TEXT NOT NULL DEFAULT 'NORMAL',
  "neededByDate" TEXT,
  "notes" TEXT NOT NULL DEFAULT '',
  "customFields" TEXT NOT NULL DEFAULT '[]',
  "status" TEXT NOT NULL DEFAULT 'SUBMITTED',
  "submittedById" TEXT,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "RequestHeader_submittedById_fkey" FOREIGN KEY ("submittedById") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "RequestHeader_requestNumber_key" ON "RequestHeader"("requestNumber");
CREATE INDEX "RequestHeader_submittedById_createdAt_idx" ON "RequestHeader"("submittedById", "createdAt");
CREATE INDEX "RequestHeader_status_priority_idx" ON "RequestHeader"("status", "priority");
CREATE INDEX "RequestHeader_neededByDate_idx" ON "RequestHeader"("neededByDate");

-- Group legacy single-line / multi-line requests by their existing request number.
INSERT OR IGNORE INTO "RequestHeader" (
  "id", "requestNumber", "orderNumber", "status", "createdAt", "updatedAt"
)
SELECT
  'legacy-' || lower(hex(randomblob(12))),
  "requestNumber",
  MIN("orderNumber"),
  'LEGACY',
  MIN("createdAt"),
  MAX("updatedAt")
FROM "WarehouseItem"
GROUP BY "requestNumber";

CREATE TABLE "PresenceSession" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "userId" TEXT NOT NULL,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "lastHeartbeatAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "expiresAt" DATETIME NOT NULL,
  "endedAt" DATETIME,
  "userAgent" TEXT,
  CONSTRAINT "PresenceSession_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "PresenceSession_userId_endedAt_expiresAt_idx" ON "PresenceSession"("userId", "endedAt", "expiresAt");
CREATE INDEX "PresenceSession_expiresAt_idx" ON "PresenceSession"("expiresAt");
