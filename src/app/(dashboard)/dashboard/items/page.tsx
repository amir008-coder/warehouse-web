import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { formatNumber } from "@/lib/utils";
import { toShamsi } from "@/lib/persian-date";
import Link from "next/link";
import { Plus } from "lucide-react";
import ItemsSearch from "@/components/ItemsSearch";

interface Props {
  searchParams: Promise<{ q?: string; status?: string; page?: string }>;
}

export default async function ItemsPage({ searchParams }: Props) {
  const params = await searchParams;
  const q = params.q || "";
  const status = params.status || "all";
  const page = Math.max(1, parseInt(params.page || "1"));
  const pageSize = 20;

  const where: Prisma.WarehouseItemWhereInput = {};

  if (status === "active") where.remainingQuantity = { gt: 0 };
  if (status === "archived") where.remainingQuantity = { lte: 0 };

  if (q) {
    where.OR = [
      { requestNumber: { contains: q } },
      { itemCode: { contains: q } },
      { itemType: { contains: q } },
      { orderNumber: { contains: q } },
    ];
  }

  const [items, total] = await Promise.all([
    prisma.warehouseItem.findMany({
      where,
      orderBy: { id: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: { _count: { select: { deliveries: true } } },
    }),
    prisma.warehouseItem.count({ where }),
  ]);

  const totalPages = Math.ceil(total / pageSize);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">درخواست‌های کالا</h1>
          <p className="text-[#7f8c8d] mt-1">
            {formatNumber(total)} مورد یافت شد
          </p>
        </div>
        <Link
          href="/dashboard/items/new"
          className="neu-btn-primary inline-flex items-center gap-2 px-5 py-2.5"
        >
          <Plus className="w-5 h-5" />
          درخواست جدید
        </Link>
      </div>

      <ItemsSearch initialQ={q} initialStatus={status} />

      <div className="neu overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-[#d8dee9]">
              <tr className="text-[#2c3e50]">
                <th className="py-3 px-4 text-right font-medium">#</th>
                <th className="py-3 px-4 text-right font-medium">شماره درخواست</th>
                <th className="py-3 px-4 text-right font-medium">تاریخ</th>
                <th className="py-3 px-4 text-right font-medium">نوع کالا</th>
                <th className="py-3 px-4 text-right font-medium">کد کالا</th>
                <th className="py-3 px-4 text-right font-medium">درخواستی</th>
                <th className="py-3 px-4 text-right font-medium">تحویلی</th>
                <th className="py-3 px-4 text-right font-medium">مانده</th>
                <th className="py-3 px-4 text-right font-medium">وضعیت</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item, idx) => (
                <tr
                  key={item.id}
                  className="border-b border-[#e0e5ec] hover:bg-[#e8edf3] transition-colors"
                >
                  <td className="py-3 px-4 text-[#7f8c8d]">
                    {(page - 1) * pageSize + idx + 1}
                  </td>
                  <td className="py-3 px-4">
                    <Link
                      href={`/dashboard/items/${item.id}`}
                      className="text-[#4a90d9] hover:underline font-medium"
                    >
                      {item.requestNumber}
                    </Link>
                  </td>
                  <td className="py-3 px-4">{toShamsi(item.requestDate)}</td>
                  <td className="py-3 px-4">{item.itemType}</td>
                  <td className="py-3 px-4 font-mono text-xs" dir="ltr">
                    {item.itemCode}
                  </td>
                  <td className="py-3 px-4">
                    {formatNumber(item.requestedQuantity)} {item.unit}
                  </td>
                  <td className="py-3 px-4">
                    {formatNumber(item.deliveredQuantity)} {item.unit}
                  </td>
                  <td className="py-3 px-4 font-medium">
                    {formatNumber(item.remainingQuantity)} {item.unit}
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`inline-block px-2.5 py-1 rounded-full text-xs font-medium ${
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
              {items.length === 0 && (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-[#7f8c8d]">
                    موردی یافت نشد
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-2 p-4 border-t border-[#e0e5ec]">
            {page > 1 && (
              <Link
                href={`/dashboard/items?q=${q}&status=${status}&page=${page - 1}`}
                className="neu-btn px-4 py-2 text-sm"
              >
                قبلی
              </Link>
            )}
            <span className="text-sm text-[#7f8c8d] px-3">
              صفحه {formatNumber(page)} از {formatNumber(totalPages)}
            </span>
            {page < totalPages && (
              <Link
                href={`/dashboard/items?q=${q}&status=${status}&page=${page + 1}`}
                className="neu-btn px-4 py-2 text-sm"
              >
                بعدی
              </Link>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
