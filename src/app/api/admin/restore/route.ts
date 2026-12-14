import { NextRequest, NextResponse } from "next/server";
import { getCurrentAccess } from "@/lib/access";
import { prisma } from "@/lib/prisma";
import { writeAuditLog } from "@/lib/audit";

export async function POST(req: NextRequest) {
  const access = await getCurrentAccess();
  if (!access) return NextResponse.json({ error: "ابتدا وارد سامانه شوید" }, { status: 401 });
  if (!access.permissions.includes("backup.restore")) return NextResponse.json({ error: "اجازه بازیابی پشتیبان ندارید" }, { status: 403 });

  try {
    const body = await req.json();
    if (!body || !Array.isArray(body.items) || !Array.isArray(body.deliveries ?? [])) {
      return NextResponse.json({ error: "فایل پشتیبان نامعتبر است" }, { status: 400 });
    }
    if (body.items.length > 50_000 || (body.deliveries ?? []).length > 100_000) {
      return NextResponse.json({ error: "حجم فایل پشتیبان بیش از حد مجاز است" }, { status: 413 });
    }

    const itemIds = new Set<number>();
    for (const item of body.items) {
      const deliveredQuantity = item.deliveredQuantity ?? 0;
      if (
        !Number.isSafeInteger(item.id) || item.id <= 0 || itemIds.has(item.id) ||
        typeof item.requestDate !== "string" || item.requestDate.length > 40 ||
        typeof item.requestNumber !== "string" || item.requestNumber.length > 80 ||
        typeof item.itemType !== "string" || item.itemType.length > 120 ||
        typeof item.itemCode !== "string" || item.itemCode.length > 80 ||
        !Number.isSafeInteger(item.requestedQuantity) || item.requestedQuantity <= 0 ||
        !Number.isSafeInteger(deliveredQuantity) || deliveredQuantity < 0 || deliveredQuantity > item.requestedQuantity ||
        !Number.isSafeInteger(item.remainingQuantity) || item.remainingQuantity < 0 ||
        item.remainingQuantity !== item.requestedQuantity - deliveredQuantity ||
        typeof item.orderNumber !== "string" || item.orderNumber.length > 80
      ) {
        return NextResponse.json({ error: "ساختار یا مقادیر یکی از درخواست‌ها معتبر نیست؛ هیچ داده‌ای تغییر نکرد." }, { status: 400 });
      }
      itemIds.add(item.id);
    }
    const deliveryIds = new Set<number>();
    for (const delivery of (body.deliveries ?? [])) {
      if (
        !Number.isSafeInteger(delivery.id) || delivery.id <= 0 || deliveryIds.has(delivery.id) ||
        !Number.isSafeInteger(delivery.warehouseItemId) || !itemIds.has(delivery.warehouseItemId) ||
        !Number.isSafeInteger(delivery.quantity) || delivery.quantity <= 0 ||
        typeof delivery.deliveryDate !== "string" || delivery.deliveryDate.length > 40 ||
        (delivery.note !== undefined && (typeof delivery.note !== "string" || delivery.note.length > 500))
      ) {
        return NextResponse.json({ error: "ساختار یا ارتباط یکی از تحویل‌ها معتبر نیست؛ هیچ داده‌ای تغییر نکرد." }, { status: 400 });
      }
      deliveryIds.add(delivery.id);
    }

    await prisma.$transaction(async (tx) => {
      await tx.delivery.deleteMany();
      await tx.warehouseItem.deleteMany();
      for (const item of body.items) {
        await tx.warehouseItem.create({ data: {
          id: item.id, requestDate: item.requestDate, requestNumber: item.requestNumber,
          itemType: item.itemType, itemCode: item.itemCode, requestedQuantity: item.requestedQuantity,
          deliveredQuantity: item.deliveredQuantity ?? 0, remainingQuantity: item.remainingQuantity,
          orderNumber: item.orderNumber, unit: item.unit || "عدد",
        } });
      }
      for (const delivery of (body.deliveries ?? [])) {
        await tx.delivery.create({ data: {
          id: delivery.id, warehouseItemId: delivery.warehouseItemId,
          deliveryDate: delivery.deliveryDate, quantity: delivery.quantity, note: delivery.note || "",
        } });
      }
    });

    await writeAuditLog({ userId: access.user.id, action: "RESTORE", entityType: "System", details: { items: body.items.length, deliveries: (body.deliveries ?? []).length } });
    return NextResponse.json({ success: true, items: body.items.length, deliveries: (body.deliveries ?? []).length });
  } catch (error) {
    console.error("Restore error:", error);
    return NextResponse.json({ error: "بازیابی انجام نشد؛ عملیات دیتابیس به‌صورت تراکنشی اجرا شده است." }, { status: 500 });
  }
}
