-- Fresh-database bootstrap only. Existing databases must use the additive migration script.
CREATE TABLE "User" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "username" TEXT NOT NULL,
  "password" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "role" TEXT NOT NULL DEFAULT 'REQUESTER',
  "permissions" TEXT NOT NULL DEFAULT 'null',
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "mustChangePassword" BOOLEAN NOT NULL DEFAULT false,
  "lastSeenAt" DATETIME,
  "failedLoginAttempts" INTEGER NOT NULL DEFAULT 0,
  "lockedUntil" DATETIME,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL
);

CREATE TABLE "AuditLog" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "userId" TEXT,
  "action" TEXT NOT NULL,
  "entityType" TEXT,
  "entityId" TEXT,
  "details" TEXT,
  "ipAddress" TEXT,
  "userAgent" TEXT,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AuditLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE TABLE "WarehouseItem" (
  "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
  "requestDate" TEXT NOT NULL,
  "requestNumber" TEXT NOT NULL,
  "itemType" TEXT NOT NULL,
  "itemCode" TEXT NOT NULL,
  "requestedQuantity" INTEGER NOT NULL,
  "deliveredQuantity" INTEGER NOT NULL DEFAULT 0,
  "remainingQuantity" INTEGER NOT NULL,
  "orderNumber" TEXT NOT NULL,
  "unit" TEXT NOT NULL DEFAULT 'عدد',
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL
);

CREATE TABLE "Delivery" (
  "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
  "warehouseItemId" INTEGER NOT NULL,
  "deliveryDate" TEXT NOT NULL,
  "quantity" INTEGER NOT NULL,
  "note" TEXT NOT NULL DEFAULT '',
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Delivery_warehouseItemId_fkey" FOREIGN KEY ("warehouseItemId") REFERENCES "WarehouseItem" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "User_username_key" ON "User"("username");
CREATE INDEX "User_role_idx" ON "User"("role");
CREATE INDEX "User_lastSeenAt_idx" ON "User"("lastSeenAt");
CREATE INDEX "User_isActive_idx" ON "User"("isActive");
CREATE INDEX "AuditLog_userId_idx" ON "AuditLog"("userId");
CREATE INDEX "AuditLog_action_idx" ON "AuditLog"("action");
CREATE INDEX "AuditLog_createdAt_idx" ON "AuditLog"("createdAt");
CREATE INDEX "AuditLog_entityType_entityId_idx" ON "AuditLog"("entityType", "entityId");
CREATE INDEX "WarehouseItem_requestNumber_idx" ON "WarehouseItem"("requestNumber");
CREATE INDEX "WarehouseItem_itemCode_idx" ON "WarehouseItem"("itemCode");
CREATE INDEX "WarehouseItem_orderNumber_idx" ON "WarehouseItem"("orderNumber");
CREATE INDEX "WarehouseItem_remainingQuantity_idx" ON "WarehouseItem"("remainingQuantity");
CREATE INDEX "Delivery_warehouseItemId_idx" ON "Delivery"("warehouseItemId");
CREATE INDEX "Delivery_deliveryDate_idx" ON "Delivery"("deliveryDate");
