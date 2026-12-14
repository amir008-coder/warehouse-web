/**
 * Bootstrap Super Admin (one-time, secure)
 *
 * Usage (Windows CMD):
 *   set BOOTSTRAP_USERNAME=admin
 *   set BOOTSTRAP_PASSWORD=YourStrongPassword123!
 *   set BOOTSTRAP_NAME=مدیر ارشد
 *   npm run bootstrap:admin
 *
 * Rules:
 * - Requires TURSO_DATABASE_URL + TURSO_AUTH_TOKEN in .env
 * - Only creates the user if username does not already exist
 * - Sets mustChangePassword = true
 * - Does NOT print the password
 */

import { createRequire } from "node:module";
import { PrismaClient } from "@prisma/client";
import { PrismaLibSQL } from "@prisma/adapter-libsql";
import bcrypt from "bcryptjs";

const require = createRequire(import.meta.url);
const { loadEnvConfig } = require("@next/env");
loadEnvConfig(process.cwd());

const tursoUrl = process.env.TURSO_DATABASE_URL;
const tursoAuthToken = process.env.TURSO_AUTH_TOKEN;

if (!tursoUrl || !tursoAuthToken) {
  console.error("❌ TURSO_DATABASE_URL and TURSO_AUTH_TOKEN are required in .env");
  process.exit(1);
}

const username = process.env.BOOTSTRAP_USERNAME?.trim();
const password = process.env.BOOTSTRAP_PASSWORD;
const name = process.env.BOOTSTRAP_NAME?.trim() || "مدیر ارشد";

if (!username || !password) {
  console.error("❌ Set BOOTSTRAP_USERNAME and BOOTSTRAP_PASSWORD environment variables.");
  console.error("   Example (CMD):");
  console.error("   set BOOTSTRAP_USERNAME=admin");
  console.error("   set BOOTSTRAP_PASSWORD=YourStrongPassword123!");
  console.error("   set BOOTSTRAP_NAME=مدیر ارشد");
  console.error("   npm run bootstrap:admin");
  process.exit(1);
}

if (password.length < 10) {
  console.error("❌ Password must be at least 10 characters.");
  process.exit(1);
}

const adapter = new PrismaLibSQL({ url: tursoUrl, authToken: tursoAuthToken });
const prisma = new PrismaClient({ adapter });

async function main() {
  const existing = await prisma.user.findUnique({ where: { username } });

  if (existing) {
    console.log(`⚠️  User "${username}" already exists. Bootstrap skipped (no overwrite).`);
    console.log(`   Role: ${existing.role} | Active: ${existing.isActive}`);
    return;
  }

  const hashed = await bcrypt.hash(password, 12);

  const user = await prisma.user.create({
    data: {
      username,
      password: hashed,
      name,
      role: "SUPER_ADMIN",
      isActive: true,
      mustChangePassword: true,
      failedLoginAttempts: 0,
    },
  });

  await prisma.auditLog.create({
    data: {
      userId: user.id,
      action: "BOOTSTRAP_ADMIN",
      entityType: "User",
      entityId: user.id,
      details: JSON.stringify({ username, role: "SUPER_ADMIN" }),
    },
  });

  console.log("✅ Super Admin created successfully.");
  console.log(`   Username : ${username}`);
  console.log(`   Name     : ${name}`);
  console.log(`   Role     : SUPER_ADMIN`);
  console.log("   ⚠️  You must change the password on first login.");
  console.log("   Password was NOT printed for security.");
}

main()
  .catch((e) => {
    console.error("❌ Bootstrap failed:", e.message || e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
