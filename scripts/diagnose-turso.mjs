
import { createRequire } from "node:module";
import { createClient } from "@libsql/client";
import { PrismaClient } from "@prisma/client";
import { PrismaLibSQL } from "@prisma/adapter-libsql";

const require = createRequire(import.meta.url);
require("@next/env").loadEnvConfig(process.cwd());

const url = process.env.TURSO_DATABASE_URL;
const authToken = process.env.TURSO_AUTH_TOKEN;

if (!url || !authToken) {
  throw new Error("Turso credentials are missing.");
}

const direct = createClient({ url, authToken });
const adapter = new PrismaLibSQL({ url, authToken });
const prisma = new PrismaClient({ adapter });

try {
  console.log("=== DIRECT TURSO ===");
  console.log("Host:", new URL(url).hostname);

  const directTables = await direct.execute(
    "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name"
  );

  console.log(
    "Direct tables:",
    directTables.rows.map(r => r.name)
  );

  console.log("\n=== PRISMA CONNECTION ===");

  const prismaTables = await prisma.$queryRawUnsafe(
    "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name"
  );

  console.log(
    "Prisma tables:",
    prismaTables.map(r => r.name)
  );

  console.log("User count:", await prisma.user.count());

  console.log("\nDIAGNOSTIC COMPLETED");

} catch (error) {
  console.error("\nDIAGNOSTIC ERROR:");
  console.error(error);
  process.exitCode = 1;

} finally {
  await prisma.$disconnect();
  await direct.close();
}
