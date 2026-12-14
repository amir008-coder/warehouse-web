-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "username" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "role" TEXT NOT NULL DEFAULT 'USER',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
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

-- CreateTable
CREATE TABLE "Delivery" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "warehouseItemId" INTEGER NOT NULL,
    "deliveryDate" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "note" TEXT NOT NULL DEFAULT '',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Delivery_warehouseItemId_fkey" FOREIGN KEY ("warehouseItemId") REFERENCES "WarehouseItem" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "User_username_key" ON "User"("username");

-- CreateIndex
CREATE INDEX "WarehouseItem_requestNumber_idx" ON "WarehouseItem"("requestNumber");

-- CreateIndex
CREATE INDEX "WarehouseItem_itemCode_idx" ON "WarehouseItem"("itemCode");

-- CreateIndex
CREATE INDEX "WarehouseItem_orderNumber_idx" ON "WarehouseItem"("orderNumber");

-- CreateIndex
CREATE INDEX "WarehouseItem_remainingQuantity_idx" ON "WarehouseItem"("remainingQuantity");

-- CreateIndex
CREATE INDEX "Delivery_warehouseItemId_idx" ON "Delivery"("warehouseItemId");

-- CreateIndex
CREATE INDEX "Delivery_deliveryDate_idx" ON "Delivery"("deliveryDate");

