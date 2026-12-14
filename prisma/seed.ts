
import { PrismaClient } from "@prisma/client";
import { PrismaLibSQL } from "@prisma/adapter-libsql";
import { createRequire } from "node:module";
import bcrypt from "bcryptjs";

const require = createRequire(import.meta.url);

const { loadEnvConfig } = require("@next/env") as {
  loadEnvConfig: (directory: string) => unknown;
};

loadEnvConfig(process.cwd());

const tursoUrl = process.env.TURSO_DATABASE_URL;
const tursoAuthToken = process.env.TURSO_AUTH_TOKEN;

if (!tursoUrl || !tursoAuthToken) {
  throw new Error(
    "Seeding Turso requires TURSO_DATABASE_URL and TURSO_AUTH_TOKEN in your local .env file."
  );
}

const adapter = new PrismaLibSQL({ url: tursoUrl, authToken: tursoAuthToken });
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log("🌱 Seeding database...");

  // Create admin user
  const hashedPassword = await bcrypt.hash("admin123", 10);
  
  await prisma.user.upsert({
    where: { username: "admin" },
    update: {},
    create: {
      username: "admin",
      password: hashedPassword,
      name: "مدیر سیستم",
      role: "ADMIN",
    },
  });

  // Create a normal user
  const userPass = await bcrypt.hash("user123", 10);
  await prisma.user.upsert({
    where: { username: "user1" },
    update: {},
    create: {
      username: "user1",
      password: userPass,
      name: "کاربر نمونه",
      role: "USER",
    },
  });

  console.log("✅ Users created:");
  console.log("   admin / admin123  (ADMIN)");
  console.log("   user1 / user123   (USER)");

  // Sample items if empty
  const count = await prisma.warehouseItem.count();
  if (count === 0) {
    console.log("📦 Adding sample warehouse items...");
    
    const samples = [
      {
        requestDate: "2024-02-10",
        requestNumber: "REQ-1402-000001",
        itemType: "تیرآهن",
        itemCode: "ITM-1613-A",
        requestedQuantity: 25,
        deliveredQuantity: 0,
        remainingQuantity: 25,
        orderNumber: "ORD-1402-03389",
        unit: "تن",
      },
      {
        requestDate: "2023-12-21",
        requestNumber: "REQ-1402-000002",
        itemType: "نایلون حبابدار",
        itemCode: "ITM-7040-B",
        requestedQuantity: 499,
        deliveredQuantity: 100,
        remainingQuantity: 399,
        orderNumber: "ORD-1402-03686",
        unit: "عدد",
      },
      {
        requestDate: "2023-02-02",
        requestNumber: "REQ-1401-000003",
        itemType: "زانویی",
        itemCode: "ITM-8405-E",
        requestedQuantity: 251,
        deliveredQuantity: 251,
        remainingQuantity: 0,
        orderNumber: "ORD-1401-04995",
        unit: "دست",
      },
      {
        requestDate: "2024-07-25",
        requestNumber: "REQ-1403-000005",
        itemType: "پیچ یدکی",
        itemCode: "ITM-8134-E",
        requestedQuantity: 50,
        deliveredQuantity: 20,
        remainingQuantity: 30,
        orderNumber: "ORD-1403-03093",
        unit: "عدد",
      },
      {
        requestDate: "2024-05-15",
        requestNumber: "REQ-1403-000010",
        itemType: "روغن هیدرولیک",
        itemCode: "ITM-7688-D",
        requestedQuantity: 151,
        deliveredQuantity: 50,
        remainingQuantity: 101,
        orderNumber: "ORD-1403-04105",
        unit: "لیتر",
      },
    ];

    for (const s of samples) {
      const item = await prisma.warehouseItem.create({ data: s });
      
      if (s.deliveredQuantity > 0) {
        await prisma.delivery.create({
          data: {
            warehouseItemId: item.id,
            deliveryDate: s.requestDate,
            quantity: s.deliveredQuantity,
            note: "تحویل اولیه",
          },
        });
      }
    }
    console.log(`✅ ${samples.length} sample items added`);
  } else {
    console.log(`ℹ️  Database already has ${count} items. Skipping samples.`);
  }

  console.log("🎉 Seed completed!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
