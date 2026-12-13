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
    const { requestNumber, itemType, itemCode, orderNumber, requestedQuantity, unit } = body;

    if (!requestNumber || !itemType || !itemCode || !orderNumber || !requestedQuantity) {
      return NextResponse.json({ error: "تمام فیلدهای الزامی را پر کنید" }, { status: 400 });
    }

    const today = new Date().toISOString().split("T")[0];

    const item = await prisma.warehouseItem.create({
      data: {
        requestDate: today,
        requestNumber,
        itemType,
        itemCode,
        orderNumber,
        requestedQuantity,
        deliveredQuantity: 0,
        remainingQuantity: requestedQuantity,
        unit: unit || "عدد",
      },
    });

    return NextResponse.json({ id: item.id });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "خطای سرور" }, { status: 500 });
  }
}
