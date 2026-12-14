import { PrismaLibSQL } from "@prisma/adapter-libsql";
import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

function createPrismaClient(): PrismaClient {
  const tursoUrl = process.env.TURSO_DATABASE_URL;
  const tursoAuthToken = process.env.TURSO_AUTH_TOKEN;

  // Production on Vercel must use the persistent Turso database.
  if (process.env.VERCEL === "1" && (!tursoUrl || !tursoAuthToken)) {
    throw new Error(
      "Turso is not configured. Set TURSO_DATABASE_URL and TURSO_AUTH_TOKEN in Vercel Environment Variables."
    );
  }

  // Use Turso in production (and locally whenever both variables are present).
  if (tursoUrl && tursoAuthToken) {
    const adapter = new PrismaLibSQL({
      url: tursoUrl,
      authToken: tursoAuthToken,
    });

    return new PrismaClient({ adapter });
  }

  // Local development fallback. DATABASE_URL should point to a local SQLite file.
  return new PrismaClient({
    datasources: {
      db: {
        url: process.env.DATABASE_URL ?? "file:./prisma/dev.db",
      },
    },
  });
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
