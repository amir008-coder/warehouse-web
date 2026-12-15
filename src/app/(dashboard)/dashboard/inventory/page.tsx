import { redirect } from "next/navigation";
import { Boxes, AlertTriangle, Download, Warehouse as WarehouseIcon, Package } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentAccess } from "@/lib/access";
import { formatNumber } from "@/lib/utils";
import { MOVEMENT_LABELS } from "@/lib/inventory";
import InventoryActions from "@/components/InventoryActions";

export const dynamic = "force-dynamic";

export default async function InventoryPage() {
  const access = await getCurrentAccess();
  if (!access) redirect("/login");
  if (!access.permissions.includes("stock.view")) redirect("/dashboard/no-access");
  const [products, warehouses, groups, recent] = await Promise.all([
    prisma.product.findMany({ where: { isActive: true }, orderBy: { code: "asc" } }),
    prisma.warehouse.findMany({ where: { isActive: true }, orderBy: { id: "asc" } }),
    prisma.stockMovement.groupBy({ by: ["productId", "warehouseId"], _sum: { quantity: true } }),
    prisma.stockMovement.findMany({ orderBy: { id: "desc" }, take: 30, include: { product: true, warehouse: true } }),
  ]);

  const qty = (p: number, w: number) => groups.find((g) => g.productId === p && g.warehouseId === w)?._sum.quantity ?? 0;
  const rows = products.map((p) => {
    const per = warehouses.map((w) => qty(p.id, w.id));
    const total = per.reduce((a, b) => a + b, 0);
    return { p, per, total, low: total <= p.minStock };
  });
  const lowCount = rows.filter((r) => r.low).length;
  const can = (k: string) => access.permissions.includes(k as never);

  return (
    <div className="page-stack">
      <header className="page-heading">
        <div className="page-heading-icon"><Boxes /></div>
        <div><h1>موجودی انبار</h1><p>کاتالوگ کالا، موجودی لحظه‌ای هر انبار و دفتر گردش کالا</p></div>
      </header>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="stat-card"><div className="stat-icon stat-icon-blue"><Package /></div><div><p className="text-sm text-[#7f8c8d]">تعداد کالا</p><p className="text-3xl font-bold mt-2">{formatNumber(products.length)}</p></div></div>
        <div className="stat-card"><div className="stat-icon stat-icon-slate"><WarehouseIcon /></div><div><p className="text-sm text-[#7f8c8d]">تعداد انبار</p><p className="text-3xl font-bold mt-2">{formatNumber(warehouses.length)}</p></div></div>
        <div className="stat-card"><div className="stat-icon stat-icon-green"><AlertTriangle /></div><div><p className="text-sm text-[#7f8c8d]">کالاهای زیر حداقل موجودی</p><p className="text-3xl font-bold mt-2 text-[#e74c3c]">{formatNumber(lowCount)}</p></div></div>
      </div>

      <InventoryActions
        products={products.map((p) => ({ id: p.id, code: p.code, name: p.name }))}
        warehouses={warehouses.map((w) => ({ id: w.id, code: w.code, name: w.name }))}
        canManage={can("products.manage")} canMove={can("stock.move")} canAdjust={can("stock.adjust")}
      />

      <section className="surface-card p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <h2 className="font-bold">موجودی کالاها</h2>
          <a href="/api/stock/export?type=balances" className="neu-btn inline-flex items-center gap-2"><Download size={16} /> خروجی Excel (CSV)</a>
        </div>
        <div className="overflow-x-auto">
          <table className="data-table w-full text-sm">
            <thead><tr><th>کد</th><th>نام کالا</th><th>دسته</th>{warehouses.map((w) => <th key={w.id}>{w.name}</th>)}<th>جمع</th><th>حداقل</th><th>وضعیت</th></tr></thead>
            <tbody>
              {rows.length === 0 && <tr><td colSpan={warehouses.length + 6} className="text-center py-6">هنوز کالایی تعریف نشده است.</td></tr>}
              {rows.map(({ p, per, total, low }) => (
                <tr key={p.id}>
                  <td>{p.code}</td><td>{p.name}</td><td>{p.category || "—"}</td>
                  {per.map((n, i) => <td key={i}>{formatNumber(n)}</td>)}
                  <td className="font-bold">{formatNumber(total)} {p.unit}</td><td>{formatNumber(p.minStock)}</td>
                  <td>{low ? <span className="text-[#e74c3c] font-bold">کمبود</span> : <span className="text-[#2ecc71]">عادی</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="surface-card p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <h2 className="font-bold">آخرین گردش‌ها</h2>
          <a href="/api/stock/export?type=movements" className="neu-btn inline-flex items-center gap-2"><Download size={16} /> خروجی گردش کالا (CSV)</a>
        </div>
        <div className="overflow-x-auto">
          <table className="data-table w-full text-sm">
            <thead><tr><th>تاریخ</th><th>کالا</th><th>انبار</th><th>نوع</th><th>مقدار</th><th>مرجع</th><th>توضیح</th></tr></thead>
            <tbody>
              {recent.length === 0 && <tr><td colSpan={7} className="text-center py-6">گردشی ثبت نشده است.</td></tr>}
              {recent.map((m) => (
                <tr key={m.id}>
                  <td>{m.createdAt.toLocaleString("fa-IR", { timeZone: "Asia/Tehran" })}</td>
                  <td>{m.product.code} — {m.product.name}</td><td>{m.warehouse.name}</td>
                  <td>{MOVEMENT_LABELS[m.type] ?? m.type}</td>
                  <td dir="ltr" className={m.quantity < 0 ? "text-[#e74c3c]" : "text-[#2ecc71]"}>{m.quantity > 0 ? "+" : ""}{formatNumber(m.quantity)}</td>
                  <td>{m.reference || "—"}</td><td>{m.note || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
