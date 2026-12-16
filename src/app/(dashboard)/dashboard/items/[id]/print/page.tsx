import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentAccess } from "@/lib/access";
import { formatNumber } from "@/lib/utils";
import { toShamsi } from "@/lib/persian-date";
import PrintButton from "@/components/items/PrintButton";

export default async function VoucherPage({ params }: { params: Promise<{ id: string }> }) {
  const access = await getCurrentAccess();
  if (!access) redirect("/login");
  if (!access.permissions.includes("items.view")) redirect("/dashboard/no-access");
  const id = Number((await params).id);
  if (!Number.isSafeInteger(id)) notFound();
  const item = await prisma.warehouseItem.findUnique({ where: { id } });
  if (!item) notFound();
  const [header, lines] = await Promise.all([
    prisma.requestHeader.findUnique({ where: { requestNumber: item.requestNumber } }),
    prisma.warehouseItem.findMany({ where: { requestNumber: item.requestNumber }, orderBy: { id: "asc" } }),
  ]);
  const info = [
    ["شماره درخواست", item.requestNumber], ["تاریخ درخواست", toShamsi(item.requestDate)],
    ["شماره سفارش", item.orderNumber], ["واحد متقاضی", header?.department],
    ["درخواست برای", header?.requestedFor], ["محل تحویل", header?.deliveryLocation],
  ].filter(([, value]) => value);

  return (
    <article className="voucher surface-card">
      <PrintButton />
      <h1>حواله تحویل کالا</h1>
      <dl>{info.map(([label, value]) => <div key={label}><dt>{label}:</dt><dd>{value}</dd></div>)}</dl>
      <table>
        <thead><tr><th>ردیف</th><th>نام کالا</th><th>کد</th><th>واحد</th><th>درخواستی</th><th>تحویلی</th><th>مانده</th></tr></thead>
        <tbody>
          {lines.map((line, i) => (
            <tr key={line.id}>
              <td>{formatNumber(i + 1)}</td><td>{line.itemType}</td><td dir="ltr">{line.itemCode || "—"}</td><td>{line.unit}</td>
              <td>{formatNumber(line.requestedQuantity)}</td><td>{formatNumber(line.deliveredQuantity)}</td><td>{formatNumber(line.remainingQuantity)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <footer><span>انباردار</span><span>تحویل‌گیرنده</span><span>تأیید مدیر</span></footer>
    </article>
  );
}
