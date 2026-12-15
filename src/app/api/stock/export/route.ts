import { NextRequest, NextResponse } from "next/server";
import { getCurrentAccess } from "@/lib/access";
import { prisma } from "@/lib/prisma";
import { MOVEMENT_LABELS } from "@/lib/inventory";

const esc = (v: unknown) => {
  let s = String(v ?? "");
  if (/^[=+\-@]/.test(s)) s = "'" + s; // neutralise spreadsheet formula injection
  return `"${s.replace(/"/g, '""')}"`;
};

export async function GET(req: NextRequest) {
  const access = await getCurrentAccess();
  if (!access) return NextResponse.json({ error: "ابتدا وارد سامانه شوید" }, { status: 401 });
  if (!access.permissions.includes("stock.view")) return NextResponse.json({ error: "اجازه مشاهده موجودی ندارید" }, { status: 403 });

  const kind = req.nextUrl.searchParams.get("type") === "movements" ? "movements" : "balances";
  let rows: unknown[][];
  if (kind === "movements") {
    const m = await prisma.stockMovement.findMany({ orderBy: { id: "desc" }, take: 20000, include: { product: true, warehouse: true } });
    rows = [["تاریخ", "کد کالا", "نام کالا", "انبار", "نوع", "مقدار", "مرجع", "توضیح"],
      ...m.map((x) => [x.createdAt.toISOString(), x.product.code, x.product.name, x.warehouse.name, MOVEMENT_LABELS[x.type] ?? x.type, x.quantity, x.reference, x.note])];
  } else {
    const [products, groups, whs] = await Promise.all([
      prisma.product.findMany({ orderBy: { code: "asc" } }),
      prisma.stockMovement.groupBy({ by: ["productId", "warehouseId"], _sum: { quantity: true } }),
      prisma.warehouse.findMany({ orderBy: { id: "asc" } }),
    ]);
    rows = [["کد کالا", "نام کالا", "دسته", "واحد", "حداقل موجودی", ...whs.map((w) => w.name), "جمع موجودی"],
      ...products.map((p) => {
        const per = whs.map((w) => groups.find((g) => g.productId === p.id && g.warehouseId === w.id)?._sum.quantity ?? 0);
        return [p.code, p.name, p.category, p.unit, p.minStock, ...per, per.reduce((a, b) => a + b, 0)];
      })];
  }
  const csv = "\uFEFF" + rows.map((r) => r.map(esc).join(",")).join("\r\n");
  return new NextResponse(csv, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="stock-${kind}.csv"`, "Cache-Control": "no-store" } });
}
