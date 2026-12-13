import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session || (session.user as any).role !== "ADMIN") {
    return NextResponse.json({ error: "دسترسی غیرمجاز" }, { status: 403 });
  }

  try {
    const [items, deliveries, users] = await Promise.all([
      prisma.warehouseItem.findMany({ orderBy: { id: "asc" } }),
      prisma.delivery.findMany({ orderBy: { id: "asc" } }),
      prisma.user.findMany({
        select: {
          id: true,
          username: true,
          name: true,
          role: true,
          createdAt: true,
        },
      }),
    ]);

    const backup = {
      version: "1.0",
      createdAt: new Date().toISOString(),
      items,
      deliveries,
      users,
    };

    const json = JSON.stringify(backup, null, 2);

    return new NextResponse(json, {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Content-Disposition": `attachment; filename="warehouse-backup.json"`,
      },
    });
  } catch (error) {
    console.error("Backup error:", error);
    return NextResponse.json({ error: "خطا در تهیه پشتیبان" }, { status: 500 });
  }
}
