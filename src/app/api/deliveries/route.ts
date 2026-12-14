import { NextRequest, NextResponse } from "next/server";
import { getCurrentAccess } from "@/lib/access";
import { prisma } from "@/lib/prisma";
import { writeAuditLog } from "@/lib/audit";

export async function POST(req: NextRequest) {
  const access = await getCurrentAccess();
  if (!access) return NextResponse.json({ error: "ابتدا وارد سامانه شوید" }, { status: 401 });
  if (!access.permissions.includes("items.deliver")) return NextResponse.json({ error: "اجازه ثبت تحویل ندارید" }, { status: 403 });

  try {
    const body = await req.json();
    const warehouseItemId = Number(body.warehouseItemId);
    const quantity = Number(body.quantity);
    const note = typeof body.note === "string" ? body.note.trim().slice(0, 500) : "";

    if (!Number.isSafeInteger(warehouseItemId) || warehouseItemId <= 0 || !Number.isSafeInteger(quantity) || quantity <= 0) {
      return NextResponse.json({ error: "شناسه درخواست و مقدار تحویل معتبر نیست" }, { status: 400 });
    }

    const item = await prisma.warehouseItem.findUnique({ where: { id: warehouseItemId } });
    if (!item) return NextResponse.json({ error: "درخواست یافت نشد" }, { status: 404 });
    if (quantity > item.remainingQuantity) {
      return NextResponse.json({ error: `مقدار نمی‌تواند بیشتر از مانده (${item.remainingQuantity}) باشد` }, { status: 400 });
    }

    const today = new Date().toISOString().split("T")[0];
    const delivery = await prisma.$transaction(async (tx) => {
      // Conditional update prevents two concurrent users from delivering the same remaining stock.
      const updated = await tx.warehouseItem.updateMany({
        where: { id: warehouseItemId, remainingQuantity: { gte: quantity } },
        data: { deliveredQuantity: { increment: quantity }, remainingQuantity: { decrement: quantity } },
      });
      if (updated.count !== 1) throw new Error("INSUFFICIENT_REMAINING_QUANTITY");

      return tx.delivery.create({
        data: { warehouseItemId, quantity, note, deliveryDate: today },
      });
    });

    await writeAuditLog({
      userId: access.user.id, action: "DELIVER", entityType: "Delivery", entityId: delivery.id,
      details: { warehouseItemId, requestNumber: item.requestNumber, itemType: item.itemType, quantity, unit: item.unit, note },
      ipAddress: req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip"),
      userAgent: req.headers.get("user-agent"),
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    if (error instanceof Error && error.message === "INSUFFICIENT_REMAINING_QUANTITY") {
      return NextResponse.json({ error: "مانده درخواست در همین لحظه تغییر کرده است؛ صفحه را تازه‌سازی و دوباره بررسی کنید." }, { status: 409 });
    }
    console.error("Create delivery failed:", error);
    return NextResponse.json({ error: "ثبت تحویل با خطا روبرو شد" }, { status: 500 });
  }
}
