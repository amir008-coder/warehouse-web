import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session || (session.user as any).role !== "ADMIN") {
    return NextResponse.json({ error: "دسترسی غیرمجاز" }, { status: 403 });
  }

  try {
    const body = await req.json();

    if (!body.items || !Array.isArray(body.items)) {
      return NextResponse.json({ error: "فایل پشتیبان نامعتبر است" }, { status: 400 });
    }

    // Clear existing data (except users for safety - we keep current users)
    await prisma.delivery.deleteMany();
    await prisma.warehouseItem.deleteMany();

    // Restore items
    for (const item of body.items) {
      await prisma.warehouseItem.create({
        data: {
          id: item.id,
          requestDate: item.requestDate,
          requestNumber: item.requestNumber,
          itemType: item.itemType,
          itemCode: item.itemCode,
          requestedQuantity: item.requestedQuantity,
          deliveredQuantity: item.deliveredQuantity ?? 0,
          remainingQuantity: item.remainingQuantity,
          orderNumber: item.orderNumber,
          unit: item.unit || "عدد",
        },
      });
    }

    // Restore deliveries
    let deliveriesCount = 0;
    if (body.deliveries && Array.isArray(body.deliveries)) {
      for (const d of body.deliveries) {
        await prisma.delivery.create({
          data: {
            id: d.id,
            warehouseItemId: d.warehouseItemId,
            deliveryDate: d.deliveryDate,
            quantity: d.quantity,
            note: d.note || "",
          },
        });
        deliveriesCount++;
      }
    }

    return NextResponse.json({
      success: true,
      items: body.items.length,
      deliveries: deliveriesCount,
    });
  } catch (error) {
    console.error("Restore error:", error);
    return NextResponse.json(
      { error: "خطا در بازیابی. ممکن است فرمت فایل نادرست باشد." },
      { status: 500 }
    );
  }
}
