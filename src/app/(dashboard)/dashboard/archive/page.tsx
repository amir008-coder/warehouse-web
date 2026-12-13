import { prisma } from "@/lib/prisma";
import { formatNumber } from "@/lib/utils";
import { toShamsi } from "@/lib/persian-date";
import Link from "next/link";

export default async function ArchivePage() {
  const items = await prisma.warehouseItem.findMany({
    where: { remainingQuantity: { lte: 0 } },
    orderBy: { id: "desc" },
    take: 50,
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">بایگانی</h1>
        <p className="text-[#7f8c8d] mt-1">
          درخواست‌هایی که مانده آن‌ها صفر شده است
        </p>
      </div>

      <div className="neu overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-[#d8dee9]">
              <tr>
                <th className="py-3 px-4 text-right font-medium">شماره درخواست</th>
                <th className="py-3 px-4 text-right font-medium">تاریخ</th>
                <th className="py-3 px-4 text-right font-medium">نوع کالا</th>
                <th className="py-3 px-4 text-right font-medium">کد کالا</th>
                <th className="py-3 px-4 text-right font-medium">مقدار کل</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id} className="border-b border-[#e0e5ec] hover:bg-[#e8edf3]">
                  <td className="py-3 px-4">
                    <Link href={`/dashboard/items/${item.id}`} className="text-[#4a90d9] hover:underline">
                      {item.requestNumber}
                    </Link>
                  </td>
                  <td className="py-3 px-4">{toShamsi(item.requestDate)}</td>
                  <td className="py-3 px-4">{item.itemType}</td>
                  <td className="py-3 px-4 font-mono text-xs" dir="ltr">{item.itemCode}</td>
                  <td className="py-3 px-4">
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
      </div>
    </div>
  );
}
