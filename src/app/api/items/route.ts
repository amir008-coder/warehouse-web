import { NextRequest, NextResponse } from "next/server";
import { getCurrentAccess } from "@/lib/access";
import { prisma } from "@/lib/prisma";
import { writeAuditLog } from "@/lib/audit";

function requestMeta(req: NextRequest) {
  return {
    ipAddress: req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip"),
    userAgent: req.headers.get("user-agent"),
  };
}

export async function POST(req: NextRequest) {
  const access = await getCurrentAccess();
  if (!access) return NextResponse.json({ error: "ابتدا وارد سامانه شوید" }, { status: 401 });
  if (!access.permissions.includes("items.create")) return NextResponse.json({ error: "اجازه ثبت درخواست ندارید" }, { status: 403 });

  try {
    const body = await req.json();
    const requestNumber = typeof body.requestNumber === "string" ? body.requestNumber.trim() : "";
    const itemType = typeof body.itemType === "string" ? body.itemType.trim() : "";
    const itemCode = typeof body.itemCode === "string" ? body.itemCode.trim() : "";
    const orderNumber = typeof body.orderNumber === "string" ? body.orderNumber.trim() : "";
    const unit = typeof body.unit === "string" && body.unit.trim() ? body.unit.trim() : "عدد";
    const requestedQuantity = Number(body.requestedQuantity);

    if (!requestNumber || !itemType || !itemCode || !orderNumber || !Number.isSafeInteger(requestedQuantity) || requestedQuantity <= 0) {
      return NextResponse.json({ error: "اطلاعات درخواست معتبر نیست؛ مقدار باید عدد صحیح و بیشتر از صفر باشد." }, { status: 400 });
    }
    if (requestNumber.length > 80 || itemType.length > 120 || itemCode.length > 80 || orderNumber.length > 80 || unit.length > 30) {
      return NextResponse.json({ error: "طول یکی از فیلدها بیش از حد مجاز است." }, { status: 400 });
    }

    const today = new Date().toISOString().split("T")[0];
    const item = await prisma.warehouseItem.create({
      data: {
        requestDate: today, requestNumber, itemType, itemCode, orderNumber,
        requestedQuantity, deliveredQuantity: 0, remainingQuantity: requestedQuantity, unit,
      },
    });

    await writeAuditLog({
      userId: access.user.id, action: "CREATE_ITEM", entityType: "WarehouseItem", entityId: item.id,
      details: { requestNumber, itemType, itemCode, orderNumber, requestedQuantity, unit },
      ...requestMeta(req),
    });

    return NextResponse.json({ id: item.id });
  } catch (error) {
    console.error("Create item failed:", error);
    return NextResponse.json({ error: "ثبت درخواست با خطا روبرو شد" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const access = await getCurrentAccess();
  if (!access) return NextResponse.json({ error: "ابتدا وارد سامانه شوید" }, { status: 401 });
  if (!access.permissions.includes("items.update")) return NextResponse.json({ error: "اجازه ویرایش درخواست‌ها را ندارید" }, { status: 403 });

  try {
    const body = await req.json();
    const id = Number(body.id);
    const requestNumber = typeof body.requestNumber === "string" ? body.requestNumber.trim() : "";
    const itemType = typeof body.itemType === "string" ? body.itemType.trim() : "";
    const itemCode = typeof body.itemCode === "string" ? body.itemCode.trim() : "";
    const orderNumber = typeof body.orderNumber === "string" ? body.orderNumber.trim() : "";
    const unit = typeof body.unit === "string" ? body.unit.trim() : "";
    const requestedQuantity = Number(body.requestedQuantity);

    if (!Number.isSafeInteger(id) || id <= 0 || !requestNumber || !itemType || !itemCode || !orderNumber || !unit || !Number.isSafeInteger(requestedQuantity) || requestedQuantity <= 0) {
      return NextResponse.json({ error: "اطلاعات واردشده معتبر نیست." }, { status: 400 });
    }
    if (requestNumber.length > 80 || itemType.length > 120 || itemCode.length > 80 || orderNumber.length > 80 || unit.length > 30) {
      return NextResponse.json({ error: "طول یکی از فیلدها بیش از حد مجاز است." }, { status: 400 });
    }

    const existing = await prisma.warehouseItem.findUnique({ where: { id } });
    if (!existing) return NextResponse.json({ error: "درخواست پیدا نشد" }, { status: 404 });
    if (requestedQuantity < existing.deliveredQuantity) {
      return NextResponse.json({ error: `مقدار درخواستی نمی‌تواند کمتر از مقدار تحویل‌شده (${existing.deliveredQuantity}) باشد.` }, { status: 400 });
    }

    const updated = await prisma.warehouseItem.update({
      where: { id },
      data: {
        requestNumber, itemType, itemCode, orderNumber, unit, requestedQuantity,
        remainingQuantity: requestedQuantity - existing.deliveredQuantity,
      },
    });

    await writeAuditLog({
      userId: access.user.id, action: "UPDATE_ITEM", entityType: "WarehouseItem", entityId: updated.id,
      details: {
        requestNumber: updated.requestNumber,
        before: { itemType: existing.itemType, itemCode: existing.itemCode, orderNumber: existing.orderNumber, requestedQuantity: existing.requestedQuantity, unit: existing.unit },
        after: { itemType: updated.itemType, itemCode: updated.itemCode, orderNumber: updated.orderNumber, requestedQuantity: updated.requestedQuantity, unit: updated.unit },
      },
      ipAddress: req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip"),
      userAgent: req.headers.get("user-agent"),
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Update item failed:", error);
    return NextResponse.json({ error: "ویرایش درخواست با خطا روبرو شد" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const access = await getCurrentAccess();
  if (!access) return NextResponse.json({ error: "ابتدا وارد سامانه شوید" }, { status: 401 });
  if (!access.permissions.includes("items.delete")) return NextResponse.json({ error: "اجازه حذف درخواست‌ها را ندارید" }, { status: 403 });

  try {
    const id = Number(new URL(req.url).searchParams.get("id"));
    if (!Number.isSafeInteger(id) || id <= 0) return NextResponse.json({ error: "شناسه درخواست معتبر نیست" }, { status: 400 });

    const item = await prisma.warehouseItem.findUnique({
      where: { id },
      include: { _count: { select: { deliveries: true } } },
    });
    if (!item) return NextResponse.json({ error: "درخواست پیدا نشد" }, { status: 404 });
    if (item.deliveredQuantity > 0 || item._count.deliveries > 0) {
      return NextResponse.json({ error: "درخواستی که تحویل برای آن ثبت شده قابل حذف نیست؛ برای حفظ سوابق، آن را نگه دارید." }, { status: 409 });
    }

    const deleted = await prisma.warehouseItem.deleteMany({
      where: { id, deliveredQuantity: 0, deliveries: { none: {} } },
    });
    if (deleted.count !== 1) {
      return NextResponse.json({ error: "وضعیت درخواست تغییر کرده است؛ صفحه را تازه‌سازی کنید." }, { status: 409 });
    }
    await writeAuditLog({
      userId: access.user.id, action: "DELETE_ITEM", entityType: "WarehouseItem", entityId: id,
      details: { requestNumber: item.requestNumber, itemType: item.itemType, itemCode: item.itemCode, requestedQuantity: item.requestedQuantity, unit: item.unit },
      ...requestMeta(req),
    });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Delete item failed:", error);
    return NextResponse.json({ error: "حذف درخواست با خطا روبرو شد" }, { status: 500 });
  }
}
