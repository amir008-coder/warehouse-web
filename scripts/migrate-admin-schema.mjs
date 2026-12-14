import { createClient } from "@libsql/client";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { loadEnvConfig } = require("@next/env");
loadEnvConfig(process.cwd());

const url = process.env.TURSO_DATABASE_URL;
const authToken = process.env.TURSO_AUTH_TOKEN;

if (!url || !authToken) {
  console.error("TURSO_DATABASE_URL و TURSO_AUTH_TOKEN باید در محیط اجرا تنظیم شده باشند.");
  process.exit(1);
}

let actualHost;
try {
  actualHost = new URL(url).hostname;
} catch {
  console.error("فرمت TURSO_DATABASE_URL معتبر نیست.");
  process.exit(1);
}

const confirmedHost = process.env.CONFIRM_TURSO_HOST?.trim();
if (!confirmedHost || confirmedHost !== actualHost) {
  console.error("برای جلوگیری از تغییر دیتابیس اشتباه، نام میزبان باید صریحاً تأیید شود.");
  console.error(`میزبان خوانده‌شده از TURSO_DATABASE_URL: ${actualHost}`);
  console.error("در CMD مقدار CONFIRM_TURSO_HOST را دقیقاً برابر همین میزبان قرار دهید و دوباره اجرا کنید.");
  process.exit(1);
}

const client = createClient({ url, authToken });

const requiredExistingTables = {
  User: ["id", "username", "password", "name", "role", "createdAt", "updatedAt"],
  WarehouseItem: [
    "id", "requestDate", "requestNumber", "itemType", "itemCode",
    "requestedQuantity", "deliveredQuantity", "remainingQuantity", "orderNumber",
    "unit", "createdAt", "updatedAt",
  ],
  Delivery: ["id", "warehouseItemId", "deliveryDate", "quantity", "note", "createdAt"],
};

const userColumnsToAdd = [
  { name: "permissions", sql: `ALTER TABLE "User" ADD COLUMN "permissions" TEXT NOT NULL DEFAULT 'null'` },
  { name: "isActive", sql: `ALTER TABLE "User" ADD COLUMN "isActive" BOOLEAN NOT NULL DEFAULT true` },
  { name: "mustChangePassword", sql: `ALTER TABLE "User" ADD COLUMN "mustChangePassword" BOOLEAN NOT NULL DEFAULT false` },
  { name: "lastSeenAt", sql: `ALTER TABLE "User" ADD COLUMN "lastSeenAt" DATETIME` },
  { name: "failedLoginAttempts", sql: `ALTER TABLE "User" ADD COLUMN "failedLoginAttempts" INTEGER NOT NULL DEFAULT 0` },
  { name: "lockedUntil", sql: `ALTER TABLE "User" ADD COLUMN "lockedUntil" DATETIME` },
];

async function getColumns(tableName) {
  const result = await client.execute(`PRAGMA table_info("${tableName}")`);
  return new Set(result.rows.map((row) => String(row.name)));
}

async function getCount(tableName) {
  const result = await client.execute(`SELECT COUNT(*) AS count FROM "${tableName}"`);
  return Number(result.rows[0]?.count ?? 0);
}

async function main() {
  console.log(`اتصال تأیید شد: ${actualHost}`);
  console.log("مرحله ۱ از ۴: بررسی جدول‌ها و ستون‌های پایه...");

  const tableResult = await client.execute(
    "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'",
  );
  const existingTables = new Set(tableResult.rows.map((row) => String(row.name)));

  for (const [tableName, requiredColumns] of Object.entries(requiredExistingTables)) {
    if (!existingTables.has(tableName)) {
      throw new Error(`جدول پایه ${tableName} پیدا نشد؛ مهاجرت متوقف شد.`);
    }
    const columns = await getColumns(tableName);
    const missing = requiredColumns.filter((column) => !columns.has(column));
    if (missing.length) {
      throw new Error(`ساختار جدول ${tableName} با نسخه مورد انتظار سازگار نیست. ستون‌های پایه ناموجود: ${missing.join(", ")}`);
    }
  }

  const countsBefore = {
    User: await getCount("User"),
    WarehouseItem: await getCount("WarehouseItem"),
    Delivery: await getCount("Delivery"),
  };
  console.log(`تعداد رکوردهای فعلی: User=${countsBefore.User}, WarehouseItem=${countsBefore.WarehouseItem}, Delivery=${countsBefore.Delivery}`);

  console.log("مرحله ۲ از ۴: افزودن ستون‌های امنیتیِ موجود در schema...");
  let addedColumns = 0;
  let userColumns = await getColumns("User");
  for (const column of userColumnsToAdd) {
    if (!userColumns.has(column.name)) {
      await client.execute(column.sql);
      addedColumns += 1;
      console.log(`ستون افزوده شد: User.${column.name}`);
      userColumns = await getColumns("User");
    } else {
      console.log(`از قبل وجود دارد: User.${column.name}`);
    }
  }

  console.log("مرحله ۳ از ۴: ایجاد جدول AuditLog و ایندکس‌های لازم (در صورت نبودن)...");
  const duplicateUsername = await client.execute(
    `SELECT "username", COUNT(*) AS count FROM "User" GROUP BY "username" HAVING COUNT(*) > 1 LIMIT 1`,
  );
  if (duplicateUsername.rows.length) {
    throw new Error("نام کاربری تکراری در جدول User پیدا شد؛ برای جلوگیری از تغییر ناخواسته، ایجاد ایندکس یکتا متوقف شد.");
  }

  await client.execute(`
    CREATE TABLE IF NOT EXISTS "AuditLog" (
      "id" TEXT NOT NULL PRIMARY KEY,
      "userId" TEXT,
      "action" TEXT NOT NULL,
      "entityType" TEXT,
      "entityId" TEXT,
      "details" TEXT,
      "ipAddress" TEXT,
      "userAgent" TEXT,
      "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT "AuditLog_userId_fkey"
        FOREIGN KEY ("userId") REFERENCES "User" ("id")
        ON DELETE SET NULL ON UPDATE CASCADE
    )
  `);

  const indexes = [
    `CREATE UNIQUE INDEX IF NOT EXISTS "User_username_key" ON "User"("username")`,
    `CREATE INDEX IF NOT EXISTS "User_role_idx" ON "User"("role")`,
    `CREATE INDEX IF NOT EXISTS "User_lastSeenAt_idx" ON "User"("lastSeenAt")`,
    `CREATE INDEX IF NOT EXISTS "User_isActive_idx" ON "User"("isActive")`,
    `CREATE INDEX IF NOT EXISTS "AuditLog_userId_idx" ON "AuditLog"("userId")`,
    `CREATE INDEX IF NOT EXISTS "AuditLog_action_idx" ON "AuditLog"("action")`,
    `CREATE INDEX IF NOT EXISTS "AuditLog_createdAt_idx" ON "AuditLog"("createdAt")`,
    `CREATE INDEX IF NOT EXISTS "AuditLog_entityType_entityId_idx" ON "AuditLog"("entityType", "entityId")`,
    `CREATE INDEX IF NOT EXISTS "WarehouseItem_requestNumber_idx" ON "WarehouseItem"("requestNumber")`,
    `CREATE INDEX IF NOT EXISTS "WarehouseItem_itemCode_idx" ON "WarehouseItem"("itemCode")`,
    `CREATE INDEX IF NOT EXISTS "WarehouseItem_orderNumber_idx" ON "WarehouseItem"("orderNumber")`,
    `CREATE INDEX IF NOT EXISTS "WarehouseItem_remainingQuantity_idx" ON "WarehouseItem"("remainingQuantity")`,
    `CREATE INDEX IF NOT EXISTS "Delivery_warehouseItemId_idx" ON "Delivery"("warehouseItemId")`,
    `CREATE INDEX IF NOT EXISTS "Delivery_deliveryDate_idx" ON "Delivery"("deliveryDate")`,
  ];
  for (const sql of indexes) await client.execute(sql);

  console.log("مرحله ۴ از ۴: کنترل نهایی ساختار و حفظ تعداد رکوردها...");
  const requiredUserColumns = [
    ...requiredExistingTables.User,
    ...userColumnsToAdd.map((column) => column.name),
  ];
  const finalUserColumns = await getColumns("User");
  const missingFinalColumns = requiredUserColumns.filter((column) => !finalUserColumns.has(column));
  if (missingFinalColumns.length) {
    throw new Error(`کنترل نهایی User ناموفق بود. ستون‌های ناموجود: ${missingFinalColumns.join(", ")}`);
  }

  const auditColumns = await getColumns("AuditLog");
  const requiredAuditColumns = ["id", "userId", "action", "entityType", "entityId", "details", "ipAddress", "userAgent", "createdAt"];
  const missingAuditColumns = requiredAuditColumns.filter((column) => !auditColumns.has(column));
  if (missingAuditColumns.length) {
    throw new Error(`کنترل نهایی AuditLog ناموفق بود. ستون‌های ناموجود: ${missingAuditColumns.join(", ")}`);
  }

  const countsAfter = {
    User: await getCount("User"),
    WarehouseItem: await getCount("WarehouseItem"),
    Delivery: await getCount("Delivery"),
  };
  if (JSON.stringify(countsBefore) !== JSON.stringify(countsAfter)) {
    throw new Error(`تعداد رکوردها تغییر کرده است. قبل: ${JSON.stringify(countsBefore)}؛ بعد: ${JSON.stringify(countsAfter)}`);
  }

  console.log("مهاجرت مدیریتی با موفقیت انجام شد.");
  console.log(`ستون جدید اضافه‌شده: ${addedColumns}`);
  console.log("جدول AuditLog و ایندکس‌های لازم بررسی/ایجاد شدند.");
  console.log(`تعداد رکوردها حفظ شد: User=${countsAfter.User}, WarehouseItem=${countsAfter.WarehouseItem}, Delivery=${countsAfter.Delivery}`);
  console.log("هیچ رکورد قدیمی حذف یا بازنویسی نشد.");
}

main()
  .catch((error) => {
    console.error("مهاجرت مدیریتی انجام نشد:", error.message || error);
    console.error("این اسکریپت idempotent است؛ پس از بررسی خطا و ساختار دیتابیس، می‌توان آن را دوباره اجرا کرد.");
    process.exitCode = 1;
  })
  .finally(async () => {
    await client.close();
  });
