// Guarded, additive Turso migration for the first WMS inventory module.
// Requires an explicit host confirmation and a fresh database-export acknowledgement.
// Never drops or rewrites existing User / AuditLog / WarehouseItem / Delivery rows.
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { createClient } from "@libsql/client";

const require = createRequire(import.meta.url);
require("@next/env").loadEnvConfig(process.cwd());

const EXPECTED_BASE_TABLES = ["User", "AuditLog", "WarehouseItem", "Delivery"];
const PRESERVED_TABLES = [...EXPECTED_BASE_TABLES];
const EXPECTED_COLUMNS = {
  User: ["id", "username", "password", "name", "role", "permissions", "isActive", "mustChangePassword", "lastSeenAt", "failedLoginAttempts", "lockedUntil", "createdAt", "updatedAt"],
  AuditLog: ["id", "userId", "action", "entityType", "entityId", "details", "ipAddress", "userAgent", "createdAt"],
  WarehouseItem: ["id", "requestDate", "requestNumber", "itemType", "itemCode", "requestedQuantity", "deliveredQuantity", "remainingQuantity", "orderNumber", "unit", "createdAt", "updatedAt"],
  Delivery: ["id", "warehouseItemId", "deliveryDate", "quantity", "note", "createdAt"],
  Warehouse: ["id", "code", "name", "address", "isActive", "createdAt"],
  Product: ["id", "code", "name", "category", "unit", "minStock", "isActive", "createdAt", "updatedAt"],
  StockMovement: ["id", "productId", "warehouseId", "type", "quantity", "reference", "note", "userId", "createdAt"],
};

const url = process.env.TURSO_DATABASE_URL;
const authToken = process.env.TURSO_AUTH_TOKEN;
const confirmedHost = process.env.CONFIRM_TURSO_HOST;
const backupConfirmed = process.env.CONFIRM_TURSO_BACKUP;
const dryRun = process.argv.includes("--dry-run");

if (!url || !authToken) {
  console.error("متغیرهای TURSO_DATABASE_URL و TURSO_AUTH_TOKEN باید در محیط موجود باشند.");
  process.exit(1);
}

let parsedUrl;
try {
  parsedUrl = new URL(url);
} catch {
  console.error("آدرس TURSO_DATABASE_URL معتبر نیست.");
  process.exit(1);
}

if (!confirmedHost || confirmedHost !== parsedUrl.hostname) {
  console.error("توقف امن: مقدار CONFIRM_TURSO_HOST باید دقیقاً با میزبان TURSO_DATABASE_URL یکسان باشد.");
  process.exit(1);
}
if (backupConfirmed !== "YES") {
  console.error("توقف امن: ابتدا از دیتابیس Export بگیرید و سپس CONFIRM_TURSO_BACKUP=YES را تنظیم کنید.");
  process.exit(1);
}

const client = createClient({ url, authToken });

async function tableColumns(db, table) {
  const result = await db.execute(`PRAGMA table_info("${table}")`);
  return result.rows.map((row) => String(row.name));
}

async function tableCount(db, table) {
  const result = await db.execute(`SELECT COUNT(*) AS count FROM "${table}"`);
  return Number(result.rows[0]?.count ?? 0);
}

function assertColumns(table, actual, expected) {
  const missing = expected.filter((column) => !actual.includes(column));
  if (missing.length) {
    throw new Error(`ساختار جدول ${table} با نسخه مورد انتظار سازگار نیست. ستون‌های مفقود: ${missing.join(", ")}`);
  }
}

async function verifyForeignKeys(db) {
  const result = await db.execute("PRAGMA foreign_key_check");
  if (result.rows.length) throw new Error("بررسی Foreign Key ناموفق بود؛ مهاجرت متوقف شد.");
}

try {
  console.log("میزبان دیتابیس تأیید شد:", parsedUrl.hostname);

  const existingTablesResult = await client.execute(
    "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'"
  );
  const existingTables = new Set(existingTablesResult.rows.map((row) => String(row.name)));
  const missingBase = EXPECTED_BASE_TABLES.filter((table) => !existingTables.has(table));
  if (missingBase.length) {
    throw new Error(`جدول‌های پایه پیدا نشدند: ${missingBase.join(", ")}. ابتدا دیتابیس هدف و مهاجرت قبلی را بررسی کنید.`);
  }

  for (const [table, columns] of Object.entries(EXPECTED_COLUMNS)) {
    if (!existingTables.has(table)) continue;
    assertColumns(table, await tableColumns(client, table), columns);
  }
  await verifyForeignKeys(client);

  const before = {};
  for (const table of PRESERVED_TABLES) before[table] = await tableCount(client, table);
  console.log("تعداد رکوردهای فعلی:", Object.entries(before).map(([k, v]) => `${k}=${v}`).join(", "));

  const sql = await readFile("prisma/migrations/20261215120000_add_inventory/migration.sql", "utf8");
  const statements = sql
    .split(/;\s*(?:\r?\n|$)/)
    .map((statement) => statement.trim())
    .filter(Boolean);
  if (!statements.length) throw new Error("فایل مهاجرت خالی است یا قابل خواندن نیست.");

  if (dryRun) {
    console.log(`حالت آزمایشی: ${statements.length} دستور SQL آماده اجراست؛ هیچ تغییری اعمال نشد.`);
    console.log("پیش‌بررسی ساختار موفق بود؛ برای اجرای واقعی حالت --dry-run را حذف کنید.");
  } else {
    const tx = await client.transaction("write");
    try {
      for (const statement of statements) await tx.execute(statement);
      await tx.commit();
    } catch (error) {
      try { await tx.rollback(); } catch { /* transaction may already be closed by the server */ }
      throw error;
    } finally {
      tx.close();
    }

    const afterTablesResult = await client.execute(
      "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'"
    );
    const afterTables = new Set(afterTablesResult.rows.map((row) => String(row.name)));
    for (const table of ["Warehouse", "Product", "StockMovement"]) {
      if (!afterTables.has(table)) throw new Error(`جدول ${table} پس از مهاجرت ایجاد نشده است.`);
      assertColumns(table, await tableColumns(client, table), EXPECTED_COLUMNS[table]);
    }

    const mainWarehouse = await client.execute({
      sql: 'SELECT id FROM "Warehouse" WHERE code = ?',
      args: ["MAIN"],
    });
    if (!mainWarehouse.rows.length) throw new Error("انبار اصلی پیش‌فرض (MAIN) در دیتابیس موجود نیست.");

    const after = {};
    for (const table of PRESERVED_TABLES) after[table] = await tableCount(client, table);
    for (const table of PRESERVED_TABLES) {
      if (before[table] !== after[table]) {
        throw new Error(`تعداد رکوردهای ${table} تغییر کرده است (${before[table]} → ${after[table]}). بررسی دستی لازم است.`);
      }
    }
    await verifyForeignKeys(client);
    console.log("مهاجرت موجودی با موفقیت انجام شد.");
    console.log("جدول‌های اضافه‌شده/بررسی‌شده: Warehouse, Product, StockMovement");
    console.log("تعداد رکوردهای قدیمی بدون تغییر:", Object.entries(after).map(([k, v]) => `${k}=${v}`).join(", "));
    console.log("انبار اصلی MAIN آماده است؛ هیچ رکوردی از جدول‌های قبلی حذف یا بازنویسی نشد.");
  }
} catch (error) {
  console.error("مهاجرت موجودی متوقف شد:", error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
} finally {
  await client.close();
}
