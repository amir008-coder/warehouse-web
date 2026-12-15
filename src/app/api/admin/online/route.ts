import { NextResponse } from "next/server";
import { getCurrentAccess } from "@/lib/access";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const ACTION_LABELS: Record<string, string> = {
  LOGIN_SUCCESS: "ورود موفق", LOGOUT: "خروج از سامانه", LOGIN_FAILED: "ورود ناموفق", VIEW_ONLINE_USERS: "مشاهده کاربران آنلاین", VIEW_ACTIVITY_LOG: "مشاهده گزارش فعالیت", AI_ASSISTANT_QUERY: "پرسش از دستیار هوشمند",
  CREATE_ITEM: "ثبت قلم درخواست", CREATE_REQUEST: "ثبت درخواست چندقلمی", UPDATE_ITEM: "ویرایش درخواست",
  DELETE_ITEM: "حذف درخواست", DELIVER: "ثبت تحویل", CREATE_USER: "ایجاد کاربر",
  UPDATE_USER: "ویرایش کاربر", UPDATE_USER_PERMISSIONS: "تغییر دسترسی", CHANGE_PASSWORD: "تغییر رمز عبور",
  DEACTIVATE_USER: "غیرفعال‌سازی کاربر", ACTIVATE_USER: "فعال‌سازی کاربر", CHANGE_ROLE: "تغییر نقش کاربر",
  BACKUP: "تهیه پشتیبان", RESTORE: "بازیابی پشتیبان", STOCK_RECEIPT: "ورود موجودی",
  STOCK_ISSUE: "خروج موجودی", STOCK_TRANSFER: "انتقال موجودی", STOCK_ADJUST: "اصلاح موجودی",
};

function deviceLabel(ua: string | null) {
  if (!ua) return "دستگاه نامشخص";
  const browser = /Edg\//.test(ua) ? "Edge" : /Chrome\//.test(ua) ? "Chrome" : /Firefox\//.test(ua) ? "Firefox" : /Safari\//.test(ua) && !/Chrome\//.test(ua) ? "Safari" : "مرورگر دیگر";
  const platform = /Windows/.test(ua) ? "Windows" : /Android/.test(ua) ? "Android" : /iPhone|iPad|iOS/.test(ua) ? "iOS" : /Mac OS/.test(ua) ? "macOS" : /Linux/.test(ua) ? "Linux" : "دستگاه دیگر";
  return `${browser} · ${platform}`;
}

export async function GET() {
  const access = await getCurrentAccess();
  if (!access) return NextResponse.json({ error: "غیرمجاز" }, { status: 401 });
  if (!access.permissions.includes("online.view")) return NextResponse.json({ error: "دسترسی غیرمجاز" }, { status: 403 });

  const now = new Date();
  const users = await prisma.user.findMany({
    where: { isActive: true },
    orderBy: [{ lastSeenAt: "desc" }, { name: "asc" }],
    select: {
      id: true, username: true, name: true, role: true, lastSeenAt: true,
      presenceSessions: {
        where: { endedAt: null, expiresAt: { gt: now } },
        orderBy: { lastHeartbeatAt: "desc" },
        select: { id: true, lastHeartbeatAt: true, expiresAt: true, userAgent: true },
      },
      auditLogs: {
        where: { action: { notIn: ["VIEW_ONLINE_USERS", "VIEW_ACTIVITY_LOG"] } },
        orderBy: { createdAt: "desc" }, take: 1, select: { action: true, createdAt: true },
      },
    },
  });

  const shaped = users.map((user) => {
    const latestSession = user.presenceSessions[0];
    const latestAudit = user.auditLogs[0];
    const lastSeen = latestSession?.lastHeartbeatAt ?? user.lastSeenAt;
    return {
      id: user.id, username: user.username, name: user.name, role: user.role,
      lastSeenAt: lastSeen?.toISOString() ?? null,
      online: user.presenceSessions.length > 0,
      activeSessions: user.presenceSessions.length,
      devices: [...new Set(user.presenceSessions.map((session) => deviceLabel(session.userAgent)))],
      lastHeartbeatAt: latestSession?.lastHeartbeatAt.toISOString() ?? null,
      lastAction: latestAudit ? (ACTION_LABELS[latestAudit.action] || latestAudit.action) : null,
      lastActionAt: latestAudit?.createdAt.toISOString() ?? null,
    };
  });

  return NextResponse.json({ users: shaped, serverTime: now.toISOString(), leaseSeconds: 90 }, {
    headers: { "Cache-Control": "no-store, max-age=0, must-revalidate", Pragma: "no-cache" },
  });
}
