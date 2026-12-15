import { NextRequest, NextResponse } from "next/server";
import { getCurrentAccess } from "@/lib/access";
import { prisma } from "@/lib/prisma";
import { writeAuditLog } from "@/lib/audit";
import { clientIp } from "@/lib/inventory";

export async function POST(req: NextRequest) {
  const access = await getCurrentAccess();
  if (!access) return NextResponse.json({ error: "ابتدا وارد سامانه شوید" }, { status: 401 });
  if (!access.permissions.includes("products.manage")) return NextResponse.json({ error: "اجازه تعریف کالا ندارید" }, { status: 403 });
  try {
    const b = await req.json();
    const code = String(b.code ?? "").trim().slice(0, 50);
    const name = String(b.name ?? "").trim().slice(0, 200);
    const category = String(b.category ?? "").trim().slice(0, 100);
    const unit = String(b.unit ?? "").trim().slice(0, 30) || "عدد";
    const minStock = b.minStock === "" || b.minStock == null ? 0 : Number(b.minStock);
    if (!code || !name) return NextResponse.json({ error: "کد و نام کالا الزامی است" }, { status: 400 });
    if (!Number.isSafeInteger(minStock) || minStock < 0) return NextResponse.json({ error: "حداقل موجودی معتبر نیست" }, { status: 400 });
    if (await prisma.product.findUnique({ where: { code } })) return NextResponse.json({ error: "این کد کالا قبلاً ثبت شده است" }, { status: 409 });
    const p = await prisma.product.create({ data: { code, name, category, unit, minStock } });
    await writeAuditLog({ userId: access.user.id, action: "CREATE_PRODUCT", entityType: "Product", entityId: p.id, details: { code, name }, ipAddress: clientIp(req), userAgent: req.headers.get("user-agent") });
    return NextResponse.json({ success: true, id: p.id });
  } catch (e) {
    console.error("Create product failed:", e);
    return NextResponse.json({ error: "ثبت کالا با خطا روبرو شد" }, { status: 500 });
  }
}
