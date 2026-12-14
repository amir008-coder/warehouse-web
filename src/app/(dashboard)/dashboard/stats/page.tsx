import { prisma } from "@/lib/prisma";
import { formatNumber } from "@/lib/utils";
import { getCurrentAccess } from "@/lib/access";
import { redirect } from "next/navigation";
import { BarChart3, Package, Truck, TrendingUp } from "lucide-react";

export default async function StatsPage() {
  const access = await getCurrentAccess();
  if (!access) redirect("/login");
  if (!access.permissions.includes("stats.view")) redirect("/dashboard/no-access");
  const [totalItems, activeItems, totalDeliveries, totalRequested, totalDelivered] =
    await Promise.all([
      prisma.warehouseItem.count(),
      prisma.warehouseItem.count({ where: { remainingQuantity: { gt: 0 } } }),
      prisma.delivery.count(),
      prisma.warehouseItem.aggregate({ _sum: { requestedQuantity: true } }),
      prisma.warehouseItem.aggregate({ _sum: { deliveredQuantity: true } }),
    ]);

  const topItems = await prisma.warehouseItem.findMany({
    orderBy: { deliveredQuantity: "desc" },
    take: 10,
  });

  return (
    <div className="page-stack">
      <header className="page-heading"><div className="page-heading-icon"><BarChart3 /></div><div><h1>آمار مصرف</h1><p>خلاصه آماری سامانه</p></div></header>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <div className="stat-card"><div className="stat-icon stat-icon-blue"><Package /></div><div>
          <p className="text-sm text-[#7f8c8d]">کل درخواست‌ها</p>
          <p className="text-3xl font-bold mt-2">{formatNumber(totalItems)}</p>
        </div></div>
        <div className="stat-card"><div className="stat-icon stat-icon-green"><TrendingUp /></div><div>
          <p className="text-sm text-[#7f8c8d]">درخواست‌های فعال</p>
          <p className="text-3xl font-bold mt-2 text-[#2ecc71]">{formatNumber(activeItems)}</p>
        </div></div>
        <div className="stat-card"><div className="stat-icon stat-icon-slate"><Truck /></div><div>
          <p className="text-sm text-[#7f8c8d]">کل نوبت‌های تحویل</p>
          <p className="text-3xl font-bold mt-2">{formatNumber(totalDeliveries)}</p>
        </div></div>
        <div className="stat-card"><div className="stat-icon stat-icon-blue"><Package /></div><div>
          <p className="text-sm text-[#7f8c8d]">مجموع مقدار درخواستی</p>
          <p className="text-3xl font-bold mt-2">{formatNumber(totalRequested._sum.requestedQuantity || 0)}</p>
        </div></div>
        <div className="stat-card"><div className="stat-icon stat-icon-green"><Truck /></div><div>
          <p className="text-sm text-[#7f8c8d]">مجموع مقدار تحویلی</p>
          <p className="text-3xl font-bold mt-2 text-[#4a90d9]">
            {formatNumber(totalDelivered._sum.deliveredQuantity || 0)}
          </p>
        </div></div>
      </div>

      <section className="surface-card p-5 sm:p-6">
        <h2 className="font-bold mb-4">پرتحویل‌ترین کالاها</h2>
        <div className="overflow-x-auto">
          <table className="data-table w-full text-sm">
            <thead>
              <tr>
                <th>نوع کالا</th>
                <th>کد</th>
                <th>تحویل‌شده</th>
              </tr>
            </thead>
            <tbody>
              {topItems.map((item) => (
                <tr key={item.id}>
                  <td >{item.itemType}</td>
                  <td className="font-mono text-xs" dir="ltr">{item.itemCode}</td>
                  <td className="font-medium">
                    {formatNumber(item.deliveredQuantity)} {item.unit}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
