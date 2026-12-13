import { prisma } from "@/lib/prisma";
import { formatNumber } from "@/lib/utils";
import { toShamsi } from "@/lib/persian-date";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowRight, Plus } from "lucide-react";
import AddDeliveryForm from "@/components/AddDeliveryForm";

interface Props {
  params: Promise<{ id: string }>;
}

export default async function ItemDetailPage({ params }: Props) {
  const { id } = await params;
  const itemId = parseInt(id);
  if (isNaN(itemId)) notFound();

  const item = await prisma.warehouseItem.findUnique({
    where: { id: itemId },
    include: {
      deliveries: { orderBy: { deliveryDate: "desc" } },
    },
  });

  if (!item) notFound();

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/dashboard/items" className="neu-btn p-2">
          <ArrowRight className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold">{item.requestNumber}</h1>
          <p className="text-[#7f8c8d] text-sm mt-1">{item.itemType}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 space-y-5">
          <div className="neu p-6">
            <h2 className="font-bold mb-4">اطلاعات درخواست</h2>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-[#7f8c8d]">تاریخ درخواست</p>
                <p className="font-medium mt-1">{toShamsi(item.requestDate)}</p>
              </div>
              <div>
                <p className="text-[#7f8c8d]">شماره سفارش</p>
                <p className="font-medium mt-1" dir="ltr">
                  {item.orderNumber}
                </p>
              </div>
              <div>
                <p className="text-[#7f8c8d]">کد کالا</p>
                <p className="font-medium mt-1 font-mono" dir="ltr">
                  {item.itemCode}
                </p>
              </div>
              <div>
                <p className="text-[#7f8c8d]">واحد</p>
                <p className="font-medium mt-1">{item.unit}</p>
              </div>
              <div>
                <p className="text-[#7f8c8d]">مقدار درخواستی</p>
                <p className="font-medium mt-1">
                  {formatNumber(item.requestedQuantity)} {item.unit}
                </p>
              </div>
              <div>
                <p className="text-[#7f8c8d]">مقدار تحویلی</p>
                <p className="font-medium mt-1">
                  {formatNumber(item.deliveredQuantity)} {item.unit}
                </p>
              </div>
              <div>
                <p className="text-[#7f8c8d]">مانده</p>
                <p className="font-bold mt-1 text-lg">
                  {formatNumber(item.remainingQuantity)} {item.unit}
                </p>
              </div>
              <div>
                <p className="text-[#7f8c8d]">وضعیت</p>
                <span
                  className={`inline-block mt-1 px-3 py-1 rounded-full text-xs font-medium ${
                    item.remainingQuantity > 0
                      ? "bg-green-100 text-green-700"
                      : "bg-orange-100 text-orange-700"
                  }`}
                >
                  {item.remainingQuantity > 0 ? "فعال" : "تکمیل‌شده"}
                </span>
              </div>
            </div>
          </div>

          <div className="neu p-6">
            <h2 className="font-bold mb-4">
              تاریخچه تحویل ({item.deliveries.length} نوبت)
            </h2>
            {item.deliveries.length === 0 ? (
              <p className="text-[#7f8c8d] text-center py-6">
                هنوز تحویلی ثبت نشده است
              </p>
            ) : (
              <div className="space-y-3">
                {item.deliveries.map((d) => (
                  <div key={d.id} className="neu-inset p-4 flex justify-between items-center">
                    <div>
                      <p className="font-medium">
                        {formatNumber(d.quantity)} {item.unit}
                      </p>
                      {d.note && (
                        <p className="text-xs text-[#7f8c8d] mt-1">{d.note}</p>
                      )}
                    </div>
                    <p className="text-sm text-[#7f8c8d]">{toShamsi(d.deliveryDate)}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div>
          {item.remainingQuantity > 0 ? (
            <AddDeliveryForm itemId={item.id} maxQuantity={item.remainingQuantity} unit={item.unit} />
          ) : (
            <div className="neu p-6 text-center text-[#7f8c8d]">
              این درخواست تکمیل شده و امکان ثبت تحویل جدید وجود ندارد.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
