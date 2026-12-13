import { prisma } from "@/lib/prisma";
import { formatNumber } from "@/lib/utils";

export default async function StatsPage() {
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
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">آمار مصرف</h1>
        <p className="text-[#7f8c8d] mt-1">خلاصه آماری سامانه</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        <div className="neu p-5">
          <p className="text-sm text-[#7f8c8d]">کل درخواست‌ها</p>
          <p className="text-3xl font-bold mt-2">{formatNumber(totalItems)}</p>
        </div>
        <div className="neu p-5">
          <p className="text-sm text-[#7f8c8d]">درخواست‌های فعال</p>
          <p className="text-3xl font-bold mt-2 text-[#2ecc71]">{formatNumber(activeItems)}</p>
        </div>
        <div className="neu p-5">
          <p className="text-sm text-[#7f8c8d]">کل نوبت‌های تحویل</p>
          <p className="text-3xl font-bold mt-2">{formatNumber(totalDeliveries)}</p>
        </div>
        <div className="neu p-5">
          <p className="text-sm text-[#7f8c8d]">مجموع مقدار درخواستی</p>
          <p className="text-3xl font-bold mt-2">{formatNumber(totalRequested._sum.requestedQuantity || 0)}</p>
        </div>
        <div className="neu p-5">
          <p className="text-sm text-[#7f8c8d]">مجموع مقدار تحویلی</p>
          <p className="text-3xl font-bold mt-2 text-[#4a90d9]">
            {formatNumber(totalDelivered._sum.deliveredQuantity || 0)}
          </p>
        </div>
      </div>

      <div className="neu p-6">
        <h2 className="font-bold mb-4">پرتحویل‌ترین کالاها</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-[#7f8c8d] border-b border-[#d1d9e6]">
                <th className="py-3 text-right">نوع کالا</th>
                <th className="py-3 text-right">کد</th>
                <th className="py-3 text-right">تحویل‌شده</th>
              </tr>
            </thead>
            <tbody>
              {topItems.map((item) => (
                <tr key={item.id} className="border-b border-[#e0e5ec]">
                  <td className="py-3">{item.itemType}</td>
                  <td className="py-3 font-mono text-xs" dir="ltr">{item.itemCode}</td>
                  <td className="py-3 font-medium">
                    {formatNumber(item.deliveredQuantity)} {item.unit}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
