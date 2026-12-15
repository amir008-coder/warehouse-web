import { NextRequest, NextResponse } from "next/server";
import { getCurrentAccess } from "@/lib/access";
import { prisma } from "@/lib/prisma";
import { writeAuditLog } from "@/lib/audit";
import { clientIp } from "@/lib/inventory";

export async function POST(req: NextRequest) {
  const access = await getCurrentAccess();
  if (!access) return NextResponse.json({ error: "ابتدا وارد سامانه شوید" }, { status: 401 });
  if (!access.permissions.includes("products.manage")) return NextResponse.json({ error: "اجازه تعریف انبار ندارید" }, { status: 403 });
  try {
    const b = await req.json();
    const code = String(b.code ?? "").trim().slice(0, 30);
    const name = String(b.name ?? "").trim().slice(0, 100);
    const address = String(b.address ?? "").trim().slice(0, 300);
    if (!code || !name) return NextResponse.json({ error: "کد و نام انبار الزامی است" }, { status: 400 });
    if (await prisma.warehouse.findUnique({ where: { code } })) return NextResponse.json({ error: "این کد انبار قبلاً ثبت شده است" }, { status: 409 });
    const w = await prisma.warehouse.create({ data: { code, name, address } });
    await writeAuditLog({ userId: access.user.id, action: "CREATE_WAREHOUSE", entityType: "Warehouse", entityId: w.id, details: { code, name }, ipAddress: clientIp(req), userAgent: req.headers.get("user-agent") });
    return NextResponse.json({ success: true, id: w.id });
  } catch (e) {
    console.error("Create warehouse failed:", e);
    return NextResponse.json({ error: "ثبت انبار با خطا روبرو شد" }, { status: 500 });
  }
}
