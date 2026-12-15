import { NextRequest, NextResponse } from "next/server";
import { getCurrentAccess } from "@/lib/access";
import { prisma } from "@/lib/prisma";
import { balanceOf, clientIp } from "@/lib/inventory";

const TYPES = ["RECEIPT", "ISSUE", "ADJUST", "TRANSFER"] as const;

export async function POST(req: NextRequest) {
  const access = await getCurrentAccess();
  if (!access) return NextResponse.json({ error: "ابتدا وارد سامانه شوید" }, { status: 401 });
  try {
    const b = await req.json();
    const type = String(b.type);
    if (!(TYPES as readonly string[]).includes(type)) return NextResponse.json({ error: "نوع عملیات معتبر نیست" }, { status: 400 });
    const need = type === "ADJUST" ? "stock.adjust" : "stock.move";
    if (!access.permissions.includes(need)) return NextResponse.json({ error: "اجازه این عملیات را ندارید" }, { status: 403 });

    const productId = Number(b.productId), warehouseId = Number(b.warehouseId), qty = Number(b.quantity);
    const toWarehouseId = type === "TRANSFER" ? Number(b.toWarehouseId) : null;
    const reference = String(b.reference ?? "").trim().slice(0, 100);
    const note = String(b.note ?? "").trim().slice(0, 500);
    if (![productId, warehouseId, qty].every(Number.isSafeInteger) || productId <= 0 || warehouseId <= 0) return NextResponse.json({ error: "کالا، انبار و مقدار باید معتبر باشند" }, { status: 400 });
    if (type === "ADJUST" ? qty === 0 : qty <= 0) return NextResponse.json({ error: type === "ADJUST" ? "مقدار اصلاح نمی‌تواند صفر باشد (منفی = کسری)" : "مقدار باید بزرگ‌تر از صفر باشد" }, { status: 400 });
    if (type === "ADJUST" && !note) return NextResponse.json({ error: "برای اصلاح موجودی، توضیح الزامی است" }, { status: 400 });
    if (type === "TRANSFER" && (!Number.isSafeInteger(toWarehouseId) || toWarehouseId! <= 0 || toWarehouseId === warehouseId)) return NextResponse.json({ error: "انبار مقصد معتبر نیست" }, { status: 400 });

    const [product, wh] = await Promise.all([
      prisma.product.findUnique({ where: { id: productId } }),
      prisma.warehouse.findUnique({ where: { id: warehouseId } }),
    ]);
    const toWh = type === "TRANSFER" && toWarehouseId
      ? await prisma.warehouse.findUnique({ where: { id: toWarehouseId } })
      : null;
    if (!product || !product.isActive) return NextResponse.json({ error: "کالا یافت نشد یا غیرفعال است" }, { status: 404 });
    if (!wh || !wh.isActive) return NextResponse.json({ error: "انبار مبدأ یافت نشد یا غیرفعال است" }, { status: 404 });
    if (type === "TRANSFER" && (!toWh || !toWh.isActive)) {
      return NextResponse.json({ error: "انبار مقصد یافت نشد یا غیرفعال است" }, { status: 400 });
    }

    const delta = type === "RECEIPT" ? qty : type === "ADJUST" ? qty : -qty;
    const auditDetails = JSON.stringify({ code: product.code, warehouseId, toWarehouseId, quantity: qty, reference, note });
    await prisma.$transaction(async (tx) => {
      if (delta < 0 && (await balanceOf(tx, productId, warehouseId)) + delta < 0) throw new Error("INSUFFICIENT_STOCK");
      const base = { productId, reference, note, userId: access.user.id };
      if (type === "TRANSFER") {
        await tx.stockMovement.create({ data: { ...base, warehouseId, type: "TRANSFER_OUT", quantity: -qty } });
        await tx.stockMovement.create({ data: { ...base, warehouseId: toWarehouseId!, type: "TRANSFER_IN", quantity: qty } });
      } else {
        await tx.stockMovement.create({ data: { ...base, warehouseId, type, quantity: delta } });
      }
      // Keep the audit record in the same transaction as the stock ledger.
      await tx.auditLog.create({
        data: {
          userId: access.user.id,
          action: `STOCK_${type}`,
          entityType: "Product",
          entityId: String(productId),
          details: auditDetails,
          ipAddress: clientIp(req),
          userAgent: req.headers.get("user-agent"),
        },
      });
    });
    return NextResponse.json({ success: true });
  } catch (e) {
    if (e instanceof Error && e.message === "INSUFFICIENT_STOCK") return NextResponse.json({ error: "موجودی انبار برای این عملیات کافی نیست" }, { status: 409 });
    console.error("Stock movement failed:", e);
    return NextResponse.json({ error: "ثبت عملیات با خطا روبرو شد" }, { status: 500 });
  }
}
