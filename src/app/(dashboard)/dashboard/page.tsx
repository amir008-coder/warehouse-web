import { prisma } from "@/lib/prisma";
import { formatNumber } from "@/lib/utils";
import { Package, Archive, Truck, TrendingUp } from "lucide-react";
import Link from "next/link";

async function getStats() {
  const [total, active, archived, deliveries] = await Promise.all([
    prisma.warehouseItem.count(),
    prisma.warehouseItem.count({ where: { remainingQuantity: { gt: 0 } } }),
    prisma.warehouseItem.count({ where: { remainingQuantity: { lte: 0 } } }),
    prisma.delivery.count(),
  ]);

  const recent = await prisma.warehouseItem.findMany({
    take: 8,
    orderBy: { id: "desc" },
    include: { _count: { select: { deliveries: true } } },
  });

  return { total, active, archived, deliveries, recent };
}

export default async function DashboardPage() {
  const stats = await getStats();

  const cards = [
    {
      title: "کل درخواست‌ها",
      value: stats.total,
      icon: Package,
      color: "text-[#4a90d9]",
      href: "/dashboard/items",
    },
    {
      title: "فعال",
      value: stats.active,
      icon: TrendingUp,
      color: "text-[#2ecc71]",
      href: "/dashboard/items?status=active",
    },
    {
      title: "بایگانی",
      value: stats.archived,
      icon: Archive,
      color: "text-[#f39c12]",
      href: "/dashboard/archive",
    },
    {
      title: "کل تحویل‌ها",
      value: stats.deliveries,
      icon: Truck,
      color: "text-[#9b59b6]",
      href: "/dashboard/stats",
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">داشبورد</h1>
        <p className="text-[#7f8c8d] mt-1">خلاصه وضعیت سامانه مدیریت انبار</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <Link key={card.title} href={card.href} className="neu p-5 hover:scale-[1.02] transition-transform">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-[#7f8c8d]">{card.title}</p>
                  <p className="text-3xl font-bold mt-2">{formatNumber(card.value)}</p>
                </div>
                <div className="neu-sm p-3">
                  <Icon className={`w-7 h-7 ${card.color}`} />
                </div>
              </div>
            </Link>
          );
        })}
      </div>

      <div className="neu p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold">آخرین درخواست‌ها</h2>
          <Link href="/dashboard/items" className="text-sm text-[#4a90d9] hover:underline">
            مشاهده همه
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-[#7f8c8d] border-b border-[#d1d9e6]">
                <th className="py-3 text-right font-medium">شماره درخواست</th>
                <th className="py-3 text-right font-medium">نوع کالا</th>
                <th className="py-3 text-right font-medium">کد کالا</th>
                <th className="py-3 text-right font-medium">مانده</th>
                <th className="py-3 text-right font-medium">وضعیت</th>
              </tr>
            </thead>
            <tbody>
              {stats.recent.map((item) => (
                <tr key={item.id} className="border-b border-[#e0e5ec] hover:bg-[#e8edf3]">
                  <td className="py-3">
                    <Link href={`/dashboard/items/${item.id}`} className="text-[#4a90d9] hover:underline">
                      {item.requestNumber}
                    </Link>
                  </td>
                  <td className="py-3">{item.itemType}</td>
                  <td className="py-3 font-mono text-xs" dir="ltr">
                    {item.itemCode}
                  </td>
                  <td className="py-3">
                    {formatNumber(item.remainingQuantity)} {item.unit}
                  </td>
                  <td className="py-3">
                    <span
                      className={`inline-block px-2 py-1 rounded-full text-xs ${
                        item.remainingQuantity > 0
                          ? "bg-green-100 text-green-700"
                          : "bg-orange-100 text-orange-700"
                      }`}
                    >
                      {item.remainingQuantity > 0 ? "فعال" : "تکمیل‌شده"}
                    </span>
                  </td>
                </tr>
              ))}
              {stats.recent.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-[#7f8c8d]">
                    هنوز درخواستی ثبت نشده است
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
