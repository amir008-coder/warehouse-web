import { redirect } from "next/navigation";
import { getCurrentAccess } from "@/lib/access";
import { prisma } from "@/lib/prisma";
import NewItemForm from "@/components/items/NewItemForm";

export default async function NewItemPage() {
  const access = await getCurrentAccess();
  if (!access) redirect("/login");
  if (!access.permissions.includes("items.create")) redirect("/dashboard/no-access");
  const [products, past, sums] = await Promise.all([
    prisma.product.findMany({ where: { isActive: true } }),
    prisma.warehouseItem.findMany({ orderBy: { id: "desc" }, take: 3000, select: { itemType: true, itemCode: true, unit: true } }),
    prisma.stockMovement.groupBy({ by: ["productId"], _sum: { quantity: true } }),
  ]);
  const showStock = access.permissions.includes("stock.view");
  const codes = new Set(products.map((p) => p.code));
  const seen = new Set<string>();
  const suggestions = [
    ...products.map((p) => ({ name: p.name, code: p.code, unit: p.unit, stock: showStock ? sums.find((s) => s.productId === p.id)?._sum.quantity ?? 0 : null })),
    ...past
      .filter((i) => {
        const key = `${i.itemType}|${i.itemCode}|${i.unit}`;
        if (codes.has(i.itemCode) || seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .map((i) => ({ name: i.itemType, code: i.itemCode, unit: i.unit, stock: null })),
  ];
  return <NewItemForm suggestions={suggestions} />;
}
