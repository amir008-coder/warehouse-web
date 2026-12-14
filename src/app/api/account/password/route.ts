import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { writeAuditLog } from "@/lib/audit";

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  const userId = session?.user?.id;
  if (!userId) return NextResponse.json({ error: "ابتدا وارد سامانه شوید" }, { status: 401 });

  try {
    const body = await req.json();
    const currentPassword = typeof body.currentPassword === "string" ? body.currentPassword : "";
    const newPassword = typeof body.newPassword === "string" ? body.newPassword : "";
    const confirmPassword = typeof body.confirmPassword === "string" ? body.confirmPassword : "";

    if (newPassword.length < 12 || newPassword.length > 128) {
      return NextResponse.json({ error: "رمز جدید باید حداقل ۱۲ و حداکثر ۱۲۸ کاراکتر باشد." }, { status: 400 });
    }
    if (newPassword !== confirmPassword) {
      return NextResponse.json({ error: "تکرار رمز جدید با رمز واردشده یکسان نیست." }, { status: 400 });
    }

    const user = await prisma.user.findUnique({ where: { id: userId }, select: { id: true, username: true, password: true, isActive: true } });
    if (!user || !user.isActive) return NextResponse.json({ error: "حساب کاربری فعال نیست" }, { status: 403 });

    const isCurrentPasswordValid = await bcrypt.compare(currentPassword, user.password);
    if (!isCurrentPasswordValid) return NextResponse.json({ error: "رمز فعلی صحیح نیست." }, { status: 400 });
    if (await bcrypt.compare(newPassword, user.password)) {
      return NextResponse.json({ error: "رمز جدید باید با رمز فعلی متفاوت باشد." }, { status: 400 });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 12);
    await prisma.user.update({
      where: { id: user.id },
      data: { password: hashedPassword, mustChangePassword: false, failedLoginAttempts: 0, lockedUntil: null },
    });

    await writeAuditLog({
      userId: user.id,
      action: "CHANGE_PASSWORD",
      entityType: "User",
      entityId: user.id,
      details: { username: user.username, forcedChange: true },
      ipAddress: req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip"),
      userAgent: req.headers.get("user-agent"),
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Password change failed:", error);
    return NextResponse.json({ error: "تغییر رمز عبور انجام نشد." }, { status: 500 });
  }
}
