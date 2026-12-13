import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "غیرمجاز" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { warehouseItemId, quantity, note } = body;

    if (!warehouseItemId || !quantity || quantity <= 0) {
      return NextResponse.json({ error: "داده‌های نامعتبر" }, { status: 400 });
    }

    const item = await prisma.warehouseItem.findUnique({
      where: { id: warehouseItemId },
    });

    if (!item) {
      return NextResponse.json({ error: "درخواست یافت نشد" }, { status: 404 });
    }

    if (quantity > item.remainingQuantity) {
      return NextResponse.json(
        { error: `مقدار نمی‌تواند بیشتر از مانده (${item.remainingQuantity}) باشد` },
        { status: 400 }
      );
    }

    const today = new Date().toISOString().split("T")[0];

    await prisma.$transaction([
      prisma.delivery.create({
        data: {
          warehouseItemId,
          quantity,
          note: note || "",
          deliveryDate: today,
        },
      }),
      prisma.warehouseItem.update({
        where: { id: warehouseItemId },
        data: {
          deliveredQuantity: item.deliveredQuantity + quantity,
          remainingQuantity: item.remainingQuantity - quantity,
        },
      }),
    ]);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "خطای سرور" }, { status: 500 });
  }
}
