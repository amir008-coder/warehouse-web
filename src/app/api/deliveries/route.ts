import { NextRequest, NextResponse } from "next/server";
import { getCurrentAccess } from "@/lib/access";
import { prisma } from "@/lib/prisma";
import { writeAuditLog } from "@/lib/audit";
import { balanceOf } from "@/lib/inventory";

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

    // کالایی که کد آن در انبار تعریف شده، هنگام تحویل از موجودی کم می‌شود.
    const code = item.itemCode.trim();
    const found = code ? await prisma.product.findUnique({ where: { code } }) : null;
    const hasWarehouse = (await prisma.warehouse.count({ where: { isActive: true } })) > 0;
    const product = found?.isActive && hasWarehouse ? found : null;
    const warehouseId = Number(body.warehouseId);
    if (product) {
      if (product.unit.trim() !== item.unit.trim()) {
        return NextResponse.json({ error: `واحد درخواست (${item.unit}) با واحد کالا در انبار (${product.unit}) یکی نیست` }, { status: 400 });
      }
      const warehouse = Number.isSafeInteger(warehouseId) && warehouseId > 0
        ? await prisma.warehouse.findUnique({ where: { id: warehouseId } }) : null;
      if (!warehouse?.isActive) return NextResponse.json({ error: "انبار تحویل را انتخاب کنید" }, { status: 400 });
    }

    const today = new Date().toISOString().split("T")[0];
    const delivery = await prisma.$transaction(async (tx) => {
      // Conditional update prevents two concurrent users from delivering the same remaining stock.
      const updated = await tx.warehouseItem.updateMany({
        where: { id: warehouseItemId, remainingQuantity: { gte: quantity } },
        data: { deliveredQuantity: { increment: quantity }, remainingQuantity: { decrement: quantity } },
      });
      if (updated.count !== 1) throw new Error("INSUFFICIENT_REMAINING_QUANTITY");

      if (product) {
        if ((await balanceOf(tx, product.id, warehouseId)) < quantity) throw new Error("INSUFFICIENT_STOCK");
        await tx.stockMovement.create({
          data: { productId: product.id, warehouseId, type: "ISSUE", quantity: -quantity, reference: item.requestNumber, note, userId: access.user.id },
        });
      }

      return tx.delivery.create({
        data: { warehouseItemId, quantity, note, deliveryDate: today },
      });
    });

    await writeAuditLog({
      userId: access.user.id, action: "DELIVER", entityType: "Delivery", entityId: delivery.id,
      details: { warehouseItemId, requestNumber: item.requestNumber, itemType: item.itemType, quantity, unit: item.unit, note, stockWarehouseId: product ? warehouseId : null },
      ipAddress: req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip"),
      userAgent: req.headers.get("user-agent"),
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    if (error instanceof Error && error.message === "INSUFFICIENT_REMAINING_QUANTITY") {
      return NextResponse.json({ error: "مانده درخواست در همین لحظه تغییر کرده است؛ صفحه را تازه‌سازی و دوباره بررسی کنید." }, { status: 409 });
    }
    if (error instanceof Error && error.message === "INSUFFICIENT_STOCK") {
      return NextResponse.json({ error: "موجودی این کالا در انبار انتخاب‌شده کافی نیست" }, { status: 409 });
    }
    console.error("Create delivery failed:", error);
    return NextResponse.json({ error: "ثبت تحویل با خطا روبرو شد" }, { status: 500 });
  }
}
