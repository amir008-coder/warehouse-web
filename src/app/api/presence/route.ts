import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function POST() {
  const session = await getServerSession(authOptions);
  const userId = session?.user?.id;
  if (!userId) return NextResponse.json({ error: "غیرمجاز" }, { status: 401 });

  const result = await prisma.user.updateMany({
    where: { id: userId, isActive: true },
    data: { lastSeenAt: new Date() },
  });

  if (result.count === 0) {
    return NextResponse.json({ error: "حساب کاربری غیرفعال است" }, { status: 403 });
  }

  return NextResponse.json({ success: true });
}
