import { prisma } from "@/lib/prisma";
import { formatNumber } from "@/lib/utils";
import { toShamsi } from "@/lib/persian-date";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowRight, Printer } from "lucide-react";
import AddDeliveryForm from "@/components/AddDeliveryForm";
import { getCurrentAccess } from "@/lib/access";
import { redirect } from "next/navigation";
import EditItemForm from "@/components/items/EditItemForm";
import DeleteItemButton from "@/components/items/DeleteItemButton";

interface Props {
  params: Promise<{ id: string }>;
}

export default async function ItemDetailPage({ params }: Props) {
  const access = await getCurrentAccess();
  if (!access) redirect("/login");
  if (!access.permissions.includes("items.view")) redirect("/dashboard/no-access");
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
  const parseSpecifications = (value: string | null | undefined): Array<{label:string;value:string}> => {
    try {
      const parsed: unknown = JSON.parse(value || "[]");
      if (!Array.isArray(parsed)) return [];
      return parsed.filter((field): field is { label: string; value: string } =>
        Boolean(field) && typeof field === "object" && !Array.isArray(field)
        && typeof (field as Record<string, unknown>).label === "string"
        && typeof (field as Record<string, unknown>).value === "string"
      ).slice(0, 20);
    } catch { return []; }
  };
  const [requestHeader, requestLines] = await Promise.all([
    prisma.requestHeader.findUnique({ where: { requestNumber: item.requestNumber } }).catch(() => null),
    prisma.warehouseItem.findMany({ where: { requestNumber: item.requestNumber }, orderBy: { id: "asc" }, select: { id: true, itemType: true, itemCode: true, requestedQuantity: true, deliveredQuantity: true, remainingQuantity: true, unit: true, description: true, specifications: true, _count: { select: { deliveries: true } } } }),
  ]);

  const product = item.itemCode.trim()
    ? await prisma.product.findUnique({ where: { code: item.itemCode.trim() } })
    : null;
  const activeWarehouses = product?.isActive
    ? await prisma.warehouse.findMany({ where: { isActive: true }, orderBy: { name: "asc" } })
    : [];
  const sums = activeWarehouses.length
    ? await prisma.stockMovement.groupBy({ by: ["warehouseId"], where: { productId: product!.id }, _sum: { quantity: true } })
    : [];
  const stockOptions = activeWarehouses.length
    ? activeWarehouses.map((w) => ({ id: w.id, name: w.name, balance: sums.find((s) => s.warehouseId === w.id)?._sum.quantity ?? 0 }))
    : null;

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
        <Link href={`/dashboard/items/${item.id}/print`} className="neu-btn ms-auto"><Printer className="w-4 h-4" /> چاپ حواله</Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 space-y-5">
          {requestHeader && (
            <div className="neu p-6 space-y-3">
              <div className="flex items-center justify-between gap-3"><h2 className="font-bold">مشخصات کلی درخواست</h2><span className="role-pill">{requestHeader.priority === "URGENT" ? "فوری" : requestHeader.priority === "HIGH" ? "زیاد" : requestHeader.priority === "LOW" ? "کم" : "عادی"}</span></div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                {requestHeader.orderNumber && <div><p className="text-[#7f8c8d]">شماره سفارش / پروژه</p><p className="font-medium mt-1" dir="ltr">{requestHeader.orderNumber}</p></div>}
                {requestHeader.department && <div><p className="text-[#7f8c8d]">واحد متقاضی</p><p className="font-medium mt-1">{requestHeader.department}</p></div>}
                {requestHeader.requestedFor && <div><p className="text-[#7f8c8d]">درخواست برای</p><p className="font-medium mt-1">{requestHeader.requestedFor}</p></div>}
                {requestHeader.deliveryLocation && <div><p className="text-[#7f8c8d]">محل تحویل</p><p className="font-medium mt-1">{requestHeader.deliveryLocation}</p></div>}
                {requestHeader.deliveryContact && <div><p className="text-[#7f8c8d]">تحویل‌گیرنده / تماس</p><p className="font-medium mt-1">{requestHeader.deliveryContact}</p></div>}
                {requestHeader.costCenter && <div><p className="text-[#7f8c8d]">مرکز هزینه</p><p className="font-medium mt-1">{requestHeader.costCenter}</p></div>}
                {requestHeader.neededByDate && <div><p className="text-[#7f8c8d]">تاریخ موردنیاز</p><p className="font-medium mt-1">{requestHeader.neededByDate}</p></div>}
              </div>
              {requestHeader.purpose && <div><p className="text-[#7f8c8d] text-sm">هدف درخواست</p><p className="mt-1 text-sm leading-7">{requestHeader.purpose}</p></div>}
              {requestHeader.notes && <div><p className="text-[#7f8c8d] text-sm">توضیحات تکمیلی</p><p className="mt-1 text-sm leading-7 whitespace-pre-wrap">{requestHeader.notes}</p></div>}
              {(() => { try { const fields = JSON.parse(requestHeader.customFields || "[]") as Array<{label?:string;value?:string}>; return fields.length ? <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">{fields.map((field,index)=><div key={`${field.label}-${index}`}><p className="text-[#7f8c8d] text-sm">{field.label}</p><p className="font-medium mt-1 text-sm">{field.value}</p></div>)}</div> : null; } catch { return null; } })()}
              <div className="text-xs text-[#7f8c8d]">وضعیت: {requestHeader.status === "LEGACY" ? "درخواست قدیمی" : requestHeader.status === "SUBMITTED" ? "ثبت‌شده" : requestHeader.status}</div>
            </div>
          )}

          {requestLines.length > 1 && (
            <div className="neu p-6 space-y-3">
              <h2 className="font-bold">تمام اقلام این درخواست ({requestLines.length})</h2>
              <div className="overflow-x-auto"><table className="data-table w-full text-sm"><thead><tr><th>قلم</th><th>کد</th><th>مقدار</th><th>تحویل</th><th>مانده</th></tr></thead><tbody>
                {requestLines.map((line) => <tr key={line.id}><td><Link href={`/dashboard/items/${line.id}`} className="font-semibold" style={{color:"var(--brand)"}}>{line.itemType}</Link>{line.description && <div className="text-xs text-slate-500 mt-1">{line.description}</div>}{parseSpecifications(line.specifications).map((spec,index)=><div key={`${line.id}-${index}`} className="text-[11px] mt-1" style={{color:"var(--muted)"}}>{spec.label}: {spec.value}</div>)}</td><td dir="ltr">{line.itemCode || "—"}</td><td>{formatNumber(line.requestedQuantity)} {line.unit}</td><td>{formatNumber(line.deliveredQuantity)} {line.unit}</td><td>{formatNumber(line.remainingQuantity)} {line.unit}</td></tr>)}
              </tbody></table></div>
            </div>
          )}

          <div className="neu p-6">
            <h2 className="font-bold mb-4">اطلاعات قلم درخواست</h2>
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
                <p className="text-[#7f8c8d]">شرح / مشخصات</p>
                <p className="font-medium mt-1">{item.description || "—"}</p>
              </div>
              {parseSpecifications(item.specifications).length > 0 && <div className="col-span-2 rounded-xl p-3" style={{background:"var(--surface-muted)"}}><p className="text-[#7f8c8d] mb-2">مشخصات اختصاصی</p><div className="grid grid-cols-1 sm:grid-cols-2 gap-2">{parseSpecifications(item.specifications).map((spec,index)=><div key={`${index}-${spec.label}`}><p className="text-xs" style={{color:"var(--muted)"}}>{spec.label}</p><p className="font-medium mt-1">{spec.value}</p></div>)}</div></div>}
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

        <div className="space-y-5">
          {access.permissions.includes("items.update") && <EditItemForm item={item} requestHeader={requestHeader ? { ...requestHeader, customFields: requestHeader.customFields } : null} requestLines={requestLines.map((line) => ({ ...line, hasDeliveries: line._count.deliveries > 0 }))} />}
          {access.permissions.includes("items.delete") && item.deliveredQuantity === 0 && item.deliveries.length === 0 && <DeleteItemButton itemId={item.id} requestNumber={item.requestNumber} />}
          {item.remainingQuantity > 0 && access.permissions.includes("items.deliver") ? (
            <AddDeliveryForm itemId={item.id} maxQuantity={item.remainingQuantity} unit={item.unit} warehouses={stockOptions} />
          ) : (
            <div className="neu p-6 text-center text-[#7f8c8d]">
              {item.remainingQuantity <= 0 ? "این درخواست تکمیل شده است." : "برای ثبت تحویل، دسترسی لازم را ندارید."}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
