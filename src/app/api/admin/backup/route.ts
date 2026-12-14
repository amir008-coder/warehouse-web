import { NextResponse } from "next/server";
import { getCurrentAccess } from "@/lib/access";
import { prisma } from "@/lib/prisma";
import { writeAuditLog } from "@/lib/audit";

export async function GET() {
  const access = await getCurrentAccess();
  if (!access) return NextResponse.json({ error: "ابتدا وارد سامانه شوید" }, { status: 401 });
  if (!access.permissions.includes("backup.create")) return NextResponse.json({ error: "اجازه تهیه پشتیبان ندارید" }, { status: 403 });

  try {
    const [items, deliveries, users] = await Promise.all([
      prisma.warehouseItem.findMany({ orderBy: { id: "asc" } }),
      prisma.delivery.findMany({ orderBy: { id: "asc" } }),
      prisma.user.findMany({ select: { id: true, username: true, name: true, role: true, isActive: true, createdAt: true } }),
    ]);

    const backup = { version: "1.1", createdAt: new Date().toISOString(), items, deliveries, users };
    await writeAuditLog({ userId: access.user.id, action: "BACKUP", entityType: "System", details: { items: items.length, deliveries: deliveries.length, users: users.length } });

    return new NextResponse(JSON.stringify(backup, null, 2), {
      status: 200,
      headers: { "Content-Type": "application/json; charset=utf-8", "Content-Disposition": 'attachment; filename="warehouse-backup.json"', "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.error("Backup error:", error);
    return NextResponse.json({ error: "خطا در تهیه پشتیبان" }, { status: 500 });
  }
}
