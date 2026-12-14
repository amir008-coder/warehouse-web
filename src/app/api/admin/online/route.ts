import { NextResponse } from "next/server";
import { getCurrentAccess } from "@/lib/access";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";
const ONLINE_WINDOW_MS = 90_000;

const ACTION_LABELS: Record<string, string> = {
  LOGIN_SUCCESS: "ورود موفق",
  LOGOUT: "خروج از سامانه",
  LOGIN_FAILED: "ورود ناموفق",
  VIEW_ONLINE_USERS: "مشاهده کاربران آنلاین",
  VIEW_ACTIVITY_LOG: "مشاهده گزارش فعالیت",
  CREATE_ITEM: "ثبت درخواست",
  UPDATE_ITEM: "ویرایش درخواست",
  DELETE_ITEM: "حذف درخواست",
  DELIVER: "ثبت تحویل",
  CREATE_USER: "ایجاد کاربر",
  UPDATE_USER: "ویرایش کاربر",
  UPDATE_USER_PERMISSIONS: "تغییر دسترسی",
  CHANGE_PASSWORD: "تغییر رمز عبور",
  DEACTIVATE_USER: "غیرفعال‌سازی کاربر",
  ACTIVATE_USER: "فعال‌سازی کاربر",
  CHANGE_ROLE: "تغییر نقش کاربر",
  BACKUP: "تهیه پشتیبان",
  RESTORE: "بازیابی پشتیبان",
};

export async function GET() {
  const access = await getCurrentAccess();
  if (!access) return NextResponse.json({ error: "غیرمجاز" }, { status: 401 });
  if (!access.permissions.includes("online.view")) {
    return NextResponse.json({ error: "دسترسی غیرمجاز" }, { status: 403 });
  }

  const users = await prisma.user.findMany({
    where: { isActive: true },
    orderBy: [{ lastSeenAt: "desc" }, { name: "asc" }],
    select: {
      id: true, username: true, name: true, role: true, lastSeenAt: true,
      auditLogs: { where: { action: { notIn: ["VIEW_ONLINE_USERS", "VIEW_ACTIVITY_LOG"] } }, orderBy: { createdAt: "desc" }, take: 1, select: { action: true, createdAt: true } },
    },
  });

  const now = Date.now();
  const shaped = users.map((user) => {
    const latest = user.auditLogs[0];
    const lastSeenMs = user.lastSeenAt?.getTime() ?? 0;
    return {
      id: user.id,
      username: user.username,
      name: user.name,
      role: user.role,
      lastSeenAt: user.lastSeenAt?.toISOString() ?? null,
      online: lastSeenMs > 0 && now - lastSeenMs <= ONLINE_WINDOW_MS,
      lastAction: latest ? (ACTION_LABELS[latest.action] || latest.action) : null,
      lastActionAt: latest?.createdAt.toISOString() ?? null,
    };
  });

  return NextResponse.json({ users: shaped, serverTime: new Date().toISOString() }, { headers: { "Cache-Control": "no-store, max-age=0" } });
}
