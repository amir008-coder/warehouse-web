// Guarded additive migration for request headers and accurate per-tab presence.
// This script never deletes or rewrites existing User, WarehouseItem, Delivery or AuditLog rows.
import { createRequire } from "node:module";
import { createClient } from "@libsql/client";

const require = createRequire(import.meta.url);
require("@next/env").loadEnvConfig(process.cwd());

const url = process.env.TURSO_DATABASE_URL;
const authToken = process.env.TURSO_AUTH_TOKEN;
const confirmedHost = process.env.CONFIRM_TURSO_HOST;
const backupConfirmed = process.env.CONFIRM_TURSO_BACKUP;
const dryRun = process.argv.includes("--dry-run");
const migrationTimestamp = new Date().toISOString().replace(/'/g, "''");

if (!url || !authToken) throw new Error("متغیرهای TURSO_DATABASE_URL و TURSO_AUTH_TOKEN تنظیم نشده‌اند.");
const parsed = new URL(url);
if (!confirmedHost || confirmedHost !== parsed.hostname) {
  throw new Error("توقف امن: CONFIRM_TURSO_HOST باید دقیقاً با Host دیتابیس برابر باشد.");
}
if (backupConfirmed !== "YES") {
  throw new Error("توقف امن: ابتدا از Turso خروجی SQLite بگیرید و CONFIRM_TURSO_BACKUP=YES را تنظیم کنید.");
}

const db = createClient({ url, authToken });
const requiredBaseTables = ["User", "WarehouseItem", "Delivery", "AuditLog"];
const optionalInventoryTables = ["Warehouse", "Product", "StockMovement"];
let preserved = [];

async function tables() {
  const r = await db.execute("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'");
  return new Set(r.rows.map((x) => String(x.name)));
}
async function columns(table) {
  const r = await db.execute(`PRAGMA table_info("${table}")`);
  return r.rows.map((x) => String(x.name));
}
async function count(table) {
  const r = await db.execute(`SELECT COUNT(*) AS n FROM "${table}"`);
  return Number(r.rows[0]?.n ?? 0);
}
async function ensureColumns(table, expected) {
  const actual = await columns(table);
  const missing = expected.filter((x) => !actual.includes(x));
  if (missing.length) throw new Error(`جدول ${table} ستون‌های لازم را ندارد: ${missing.join(", ")}`);
}

try {
  console.log("Host تأییدشده:", parsed.hostname);
  const beforeTables = await tables();
  for (const required of requiredBaseTables) {
    if (!beforeTables.has(required)) throw new Error(`جدول پایه ${required} پیدا نشد؛ دیتابیس هدف را بررسی کنید.`);
  }
  // Inventory tables are optional here: this migration can be applied before or after
  // the separate guarded inventory migration. Existing ones are counted and preserved.
  preserved = [
    ...requiredBaseTables,
    ...optionalInventoryTables.filter((table) => beforeTables.has(table)),
    ...["RequestHeader", "PresenceSession"].filter((table) => beforeTables.has(table)),
  ];
  if (optionalInventoryTables.some((table) => beforeTables.has(table)) && !optionalInventoryTables.every((table) => beforeTables.has(table))) {
    console.log("هشدار: فقط بخشی از جداول موجودی وجود دارد؛ مهاجرت جداگانه موجودی را بررسی کنید.");
  }
  await ensureColumns("User", ["id", "username", "password", "name", "role", "permissions", "isActive", "mustChangePassword", "lastSeenAt", "failedLoginAttempts", "lockedUntil", "createdAt", "updatedAt"]);
  await ensureColumns("AuditLog", ["id", "userId", "action", "entityType", "entityId", "details", "ipAddress", "userAgent", "createdAt"]);
  await ensureColumns("WarehouseItem", ["id", "requestDate", "requestNumber", "itemType", "itemCode", "requestedQuantity", "deliveredQuantity", "remainingQuantity", "orderNumber", "unit", "createdAt", "updatedAt"]);
  await ensureColumns("Delivery", ["id", "warehouseItemId", "deliveryDate", "quantity", "note", "createdAt"]);

  const before = {};
  for (const table of preserved) before[table] = await count(table);
  console.log("تعداد رکوردهای قبل از مهاجرت:", Object.entries(before).map(([k, v]) => `${k}=${v}`).join(" | "));

  const statements = [];
  const itemCols = await columns("WarehouseItem");
  if (!itemCols.includes("description")) {
    statements.push(`ALTER TABLE "WarehouseItem" ADD COLUMN "description" TEXT NOT NULL DEFAULT ''`);
  }
  if (!itemCols.includes("specifications")) {
    statements.push(`ALTER TABLE "WarehouseItem" ADD COLUMN "specifications" TEXT NOT NULL DEFAULT '[]'`);
  }

  statements.push(`CREATE TABLE IF NOT EXISTS "RequestHeader" (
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
  )`);
  const headerCols = beforeTables.has("RequestHeader") ? await columns("RequestHeader") : [];
  if (beforeTables.has("RequestHeader")) {
    // These columns are essential identity fields; a partial/unknown table is not
    // silently repaired because doing so could fabricate request identities.
    const missingIdentity = ["id", "requestNumber"].filter((column) => !headerCols.includes(column));
    if (missingIdentity.length) throw new Error(`جدول RequestHeader ساختار پایه نامعتبر دارد؛ ستون‌های ${missingIdentity.join(", ")} پیدا نشدند.`);
    for (const [column, definition] of [
      ["orderNumber", "TEXT NOT NULL DEFAULT ''"],
      ["department", "TEXT NOT NULL DEFAULT ''"],
      ["requestedFor", "TEXT NOT NULL DEFAULT ''"],
      ["deliveryLocation", "TEXT NOT NULL DEFAULT ''"],
      ["deliveryContact", "TEXT NOT NULL DEFAULT ''"],
      ["costCenter", "TEXT NOT NULL DEFAULT ''"],
      ["purpose", "TEXT NOT NULL DEFAULT ''"],
      ["priority", "TEXT NOT NULL DEFAULT 'NORMAL'"],
      ["neededByDate", "TEXT"],
      ["notes", "TEXT NOT NULL DEFAULT ''"],
      ["customFields", "TEXT NOT NULL DEFAULT '[]'"],
      ["status", "TEXT NOT NULL DEFAULT 'SUBMITTED'"],
      ["submittedById", "TEXT"],
      ["createdAt", `DATETIME NOT NULL DEFAULT '${migrationTimestamp}'`],
      ["updatedAt", `DATETIME NOT NULL DEFAULT '${migrationTimestamp}'`],
    ]) {
      if (!headerCols.includes(column)) statements.push(`ALTER TABLE "RequestHeader" ADD COLUMN "${column}" ${definition}`);
    }
  }

  const presenceCols = beforeTables.has("PresenceSession") ? await columns("PresenceSession") : [];
  if (beforeTables.has("PresenceSession")) {
    const missingIdentity = ["id", "userId"].filter((column) => !presenceCols.includes(column));
    if (missingIdentity.length) throw new Error(`جدول PresenceSession ساختار پایه نامعتبر دارد؛ ستون‌های ${missingIdentity.join(", ")} پیدا نشدند.`);
    for (const [column, definition] of [
      ["createdAt", `DATETIME NOT NULL DEFAULT '${migrationTimestamp}'`],
      ["lastHeartbeatAt", `DATETIME NOT NULL DEFAULT '${migrationTimestamp}'`],
      ["expiresAt", `DATETIME NOT NULL DEFAULT '${migrationTimestamp}'`],
      ["endedAt", "DATETIME"],
      ["userAgent", "TEXT"],
    ]) {
      if (!presenceCols.includes(column)) statements.push(`ALTER TABLE "PresenceSession" ADD COLUMN "${column}" ${definition}`);
    }
  }
  statements.push(`CREATE UNIQUE INDEX IF NOT EXISTS "RequestHeader_requestNumber_key" ON "RequestHeader"("requestNumber")`);
  statements.push(`CREATE INDEX IF NOT EXISTS "RequestHeader_submittedById_createdAt_idx" ON "RequestHeader"("submittedById", "createdAt")`);
  statements.push(`CREATE INDEX IF NOT EXISTS "RequestHeader_status_priority_idx" ON "RequestHeader"("status", "priority")`);
  statements.push(`CREATE INDEX IF NOT EXISTS "RequestHeader_neededByDate_idx" ON "RequestHeader"("neededByDate")`);
  statements.push(`INSERT OR IGNORE INTO "RequestHeader" ("id", "requestNumber", "orderNumber", "status", "createdAt", "updatedAt")
    SELECT 'legacy-' || lower(hex(randomblob(12))), "requestNumber", MIN("orderNumber"), 'LEGACY', MIN("createdAt"), MAX("updatedAt")
    FROM "WarehouseItem" GROUP BY "requestNumber"`);

  statements.push(`CREATE TABLE IF NOT EXISTS "PresenceSession" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastHeartbeatAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" DATETIME NOT NULL,
    "endedAt" DATETIME,
    "userAgent" TEXT,
    CONSTRAINT "PresenceSession_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
  )`);
  statements.push(`CREATE INDEX IF NOT EXISTS "PresenceSession_userId_endedAt_expiresAt_idx" ON "PresenceSession"("userId", "endedAt", "expiresAt")`);
  statements.push(`CREATE INDEX IF NOT EXISTS "PresenceSession_expiresAt_idx" ON "PresenceSession"("expiresAt")`);

  if (dryRun) {
    console.log(`حالت آزمایشی موفق: ${statements.length} دستور افزایشی آماده اجراست؛ هیچ تغییری اعمال نشد.`);
    console.log("جدول درخواست منعطف، نشست‌های حضور و ستون‌های توضیحات/مشخصات اختصاصی اقلام آماده ایجاد هستند.");
  } else {
    const tx = await db.transaction("write");
    try {
      for (const sql of statements) await tx.execute(sql);
      await tx.commit();
    } catch (error) {
      try { await tx.rollback(); } catch { /* transaction may already be closed */ }
      throw error;
    } finally {
      tx.close();
    }

    const afterTables = await tables();
    if (!afterTables.has("RequestHeader") || !afterTables.has("PresenceSession")) throw new Error("جدول‌های جدید پس از مهاجرت قابل مشاهده نیستند.");
    await ensureColumns("RequestHeader", ["id", "requestNumber", "department", "requestedFor", "deliveryLocation", "deliveryContact", "costCenter", "purpose", "priority", "neededByDate", "notes", "customFields", "status", "submittedById", "createdAt", "updatedAt"]);
    await ensureColumns("PresenceSession", ["id", "userId", "lastHeartbeatAt", "expiresAt", "endedAt", "userAgent"]);
    await ensureColumns("WarehouseItem", ["description", "specifications"]);
    const after = {};
    for (const table of preserved) after[table] = await count(table);
    for (const table of preserved) {
      // RequestHeader may legitimately grow because legacy request groups missing
      // a header are backfilled. Existing rows must never disappear.
      if (table === "RequestHeader") {
        if (after[table] < before[table]) throw new Error(`تعداد سربرگ‌های RequestHeader کاهش یافته است: ${before[table]} -> ${after[table]}`);
      } else if (before[table] !== after[table]) {
        throw new Error(`تعداد رکوردهای ${table} تغییر کرده است: ${before[table]} -> ${after[table]}`);
      }
    }
    const fk = await db.execute("PRAGMA foreign_key_check");
    if (fk.rows.length) throw new Error("foreign_key_check خطا گزارش کرد؛ مهاجرت باید بررسی شود.");
    const headers = await count("RequestHeader");
    console.log("مهاجرت موفق شد.");
    console.log("RequestHeader:", headers, "| PresenceSession: آماده");
    console.log("تعداد رکوردهای کنترل‌شده:", Object.entries(after).map(([k, v]) => `${k}=${before[k] ?? 0}->${v}`).join(" | "));
    console.log("سربرگ‌های LEGACY در صورت نیاز افزوده شدند؛ هیچ سربرگ قدیمی حذف نشد.");
    if (!optionalInventoryTables.every((table) => afterTables.has(table))) {
      console.log("توجه: جداول موجودی کامل نیستند؛ دستیار بخش موجودی را تا اجرای مهاجرت موجودی در دسترس اعلام نمی‌کند.");
    }
  }
} catch (error) {
  console.error("مهاجرت دستیار/درخواست/حضور متوقف شد:", error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
} finally {
  await db.close();
}
