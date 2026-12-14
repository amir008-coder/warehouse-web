
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { createRequire } from "node:module";
import { createClient } from "@libsql/client";

// Load @next/env as CommonJS for compatibility with Node.js 20.
const require = createRequire(import.meta.url);
const { loadEnvConfig } = require("@next/env");

loadEnvConfig(process.cwd());

const command = process.argv[2];
const confirmed = process.argv.includes("--confirm-empty-database");

const url = process.env.TURSO_DATABASE_URL;
const authToken = process.env.TURSO_AUTH_TOKEN;

if (!url || !authToken) {
  console.error("Missing TURSO_DATABASE_URL or TURSO_AUTH_TOKEN in .env.");
  process.exit(1);
}

if (!url.startsWith("libsql://") && !url.startsWith("https://")) {
  console.error("TURSO_DATABASE_URL is not a valid remote URL.");
  process.exit(1);
}

const client = createClient({ url, authToken });

async function getTables() {
  const result = await client.execute(
    "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name"
  );

  return result.rows.map((row) => String(row.name));
}

try {
  if (command === "check") {
    const tables = await getTables();

    if (tables.length === 0) {
      console.log(
        "Turso connection successful. No application tables exist yet."
      );
    } else {
      console.log("Turso connection successful. Existing tables:");

      for (const table of tables) {
        console.log(`- ${table}`);
      }

      console.log(
        "Do not initialize the schema until these tables have been reviewed."
      );
    }
  } else if (command === "apply") {
    if (!confirmed) {
      console.error("Database initialization was not explicitly confirmed.");
      process.exitCode = 1;
    } else {
      const existing = await getTables();

      if (existing.length > 0) {
        console.error("Refusing to initialize a non-empty database.");

        for (const table of existing) {
          console.error(`- ${table}`);
        }

        process.exitCode = 1;
      } else {
        const sqlPath = resolve(
          process.cwd(),
          "prisma",
          "turso-init.sql"
        );

        const sql = await readFile(sqlPath, "utf8");

        if (!sql.trim()) {
          throw new Error("prisma/turso-init.sql is empty.");
        }

        console.log("Applying schema to the empty Turso database...");

        await client.executeMultiple(sql);

        const created = await getTables();

        console.log("Schema applied. Tables now present:");

        for (const table of created) {
          console.log(`- ${table}`);
        }
      }
    }
  } else {
    console.error("Usage: node scripts/turso-schema.mjs check|apply");
    process.exitCode = 1;
  }
} catch (error) {
  console.error("Turso schema operation failed:");
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
} finally {
  client.close();
}
