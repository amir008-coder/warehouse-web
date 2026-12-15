import { prisma } from "@/lib/prisma";

export const MOVEMENT_LABELS: Record<string, string> = {
  RECEIPT: "رسید ورود",
  ISSUE: "حواله خروج",
  ADJUST: "اصلاح موجودی",
  TRANSFER_IN: "انتقال (ورود)",
  TRANSFER_OUT: "انتقال (خروج)",
};

type Tx = Pick<typeof prisma, "stockMovement">;
export async function balanceOf(tx: Tx, productId: number, warehouseId: number) {
  const r = await tx.stockMovement.aggregate({ where: { productId, warehouseId }, _sum: { quantity: true } });
  return r._sum.quantity ?? 0;
}

export function clientIp(req: Request) {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip");
}
