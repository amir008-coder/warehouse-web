import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { formatNumber } from "@/lib/utils";
import { toShamsi } from "@/lib/persian-date";
import Link from "next/link";
import { ClipboardList, Plus } from "lucide-react";
import ItemsSearch from "@/components/ItemsSearch";
import { getCurrentAccess } from "@/lib/access";
import { redirect } from "next/navigation";

interface Props {
  searchParams: Promise<{ q?: string; status?: string; page?: string }>;
}

export default async function ItemsPage({ searchParams }: Props) {
  const access = await getCurrentAccess();
  if (!access) redirect("/login");
  if (!access.permissions.includes("items.view")) redirect("/dashboard/no-access");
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
    }),
    prisma.warehouseItem.count({ where }),
  ]);

  const totalPages = Math.ceil(total / pageSize);

  return (
    <div className="page-stack">
      <header className="page-heading flex-wrap justify-between">
        <div className="flex items-center gap-4">
          <div className="page-heading-icon"><ClipboardList /></div>
          <div><h1>درخواست‌های کالا</h1><p>{formatNumber(total)} مورد یافت شد</p></div>
        </div>
        {access.permissions.includes("items.create") && <Link href="/dashboard/items/new" className="btn-primary"><Plus className="w-5 h-5" /> درخواست جدید</Link>}
      </header>

      <ItemsSearch initialQ={q} initialStatus={status} />

      <section className="surface-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="data-table w-full text-sm">
            <thead>
              <tr>
                <th >#</th>
                <th >شماره درخواست</th>
                <th >تاریخ</th>
                <th >نوع کالا</th>
                <th >کد کالا</th>
                <th >درخواستی</th>
                <th >تحویلی</th>
                <th >مانده</th>
                <th >وضعیت</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item, idx) => (
                <tr
                  key={item.id}

                >
                  <td className="text-xs text-slate-400">
                    {(page - 1) * pageSize + idx + 1}
                  </td>
                  <td >
                    <Link
                      href={`/dashboard/items/${item.id}`}
                      className="text-[#4a90d9] hover:underline font-medium"
                    >
                      {item.requestNumber}
                    </Link>
                  </td>
                  <td >{toShamsi(item.requestDate)}</td>
                  <td >{item.itemType}</td>
                  <td className="font-mono text-xs" dir="ltr">
                    {item.itemCode}
                  </td>
                  <td >
                    {formatNumber(item.requestedQuantity)} {item.unit}
                  </td>
                  <td >
                    {formatNumber(item.deliveredQuantity)} {item.unit}
                  </td>
                  <td className="font-medium">
                    {formatNumber(item.remainingQuantity)} {item.unit}
                  </td>
                  <td >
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
          <div className="flex items-center justify-center gap-2 p-4 border-t border-slate-100">
            {page > 1 && (
              <Link
                href={`/dashboard/items?${new URLSearchParams({ q, status, page: String(page - 1) }).toString()}`}
                className="btn-secondary"
              >
                قبلی
              </Link>
            )}
            <span className="text-sm text-[#7f8c8d] px-3">
              صفحه {formatNumber(page)} از {formatNumber(totalPages)}
            </span>
            {page < totalPages && (
              <Link
                href={`/dashboard/items?${new URLSearchParams({ q, status, page: String(page + 1) }).toString()}`}
                className="btn-secondary"
              >
                بعدی
              </Link>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
