import { prisma } from "@/lib/prisma";
import { formatNumber } from "@/lib/utils";
import { toShamsi } from "@/lib/persian-date";
import Link from "next/link";
import { getCurrentAccess } from "@/lib/access";
import { redirect } from "next/navigation";
import { Archive } from "lucide-react";

export default async function ArchivePage() {
  const access = await getCurrentAccess();
  if (!access) redirect("/login");
  if (!access.permissions.includes("archive.view")) redirect("/dashboard/no-access");
  const canViewItems = access.permissions.includes("items.view");
  const items = await prisma.warehouseItem.findMany({
    where: { remainingQuantity: { lte: 0 } },
    orderBy: { id: "desc" },
    take: 50,
  });

  return (
    <div className="page-stack">
      <header className="page-heading"><div className="page-heading-icon"><Archive /></div><div><h1>بایگانی</h1><p>درخواست‌هایی که مانده آن‌ها صفر شده است</p></div></header>

      <section className="surface-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="data-table w-full text-sm">
            <thead>
              <tr>
                <th>شماره درخواست</th>
                <th>تاریخ</th>
                <th>نوع کالا</th>
                <th>کد کالا</th>
                <th>مقدار کل</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id}>
                  <td>
                    {canViewItems ? <Link href={`/dashboard/items/${item.id}`} className="text-blue-700 hover:underline">{item.requestNumber}</Link> : item.requestNumber}
                  </td>
                  <td >{toShamsi(item.requestDate)}</td>
                  <td >{item.itemType}</td>
                  <td className="font-mono text-xs" dir="ltr">{item.itemCode}</td>
                  <td >
                    {formatNumber(item.requestedQuantity)} {item.unit}
                  </td>
                </tr>
              ))}
              {items.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-[#7f8c8d]">
                    موردی در بایگانی وجود ندارد
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
