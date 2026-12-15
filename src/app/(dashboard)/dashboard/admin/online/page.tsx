import { redirect } from "next/navigation";
import { getCurrentAccess } from "@/lib/access";
import { prisma } from "@/lib/prisma";
import { writeAuditLog } from "@/lib/audit";
import OnlineUsersClient from "@/components/admin/OnlineUsersClient";
import { Users } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function OnlineUsersPage() {
  const access = await getCurrentAccess();
  if (!access) redirect("/login");
  if (!access.permissions.includes("online.view")) redirect("/dashboard/no-access");

  const now = new Date();
  const users = await prisma.user.findMany({
    where: { isActive: true }, orderBy: [{ lastSeenAt: "desc" }, { name: "asc" }],
    select: {
      id: true, username: true, name: true, role: true, lastSeenAt: true,
      presenceSessions: {
        where: { endedAt: null, expiresAt: { gt: now } }, orderBy: { lastHeartbeatAt: "desc" },
        select: { id: true, lastHeartbeatAt: true, expiresAt: true, userAgent: true },
      },
      auditLogs: { where: { action: { notIn: ["VIEW_ONLINE_USERS", "VIEW_ACTIVITY_LOG"] } }, orderBy: { createdAt: "desc" }, take: 1, select: { action: true, createdAt: true } },
    },
  });
  const actionLabels: Record<string, string> = {
    LOGIN_SUCCESS: "ورود موفق", LOGOUT: "خروج از سامانه", LOGIN_FAILED: "ورود ناموفق",
    CREATE_ITEM: "ثبت قلم درخواست", CREATE_REQUEST: "ثبت درخواست چندقلمی", UPDATE_ITEM: "ویرایش درخواست",
    DELETE_ITEM: "حذف درخواست", DELIVER: "ثبت تحویل", CREATE_USER: "ایجاد کاربر", UPDATE_USER: "ویرایش کاربر",
    UPDATE_USER_PERMISSIONS: "تغییر دسترسی", CHANGE_PASSWORD: "تغییر رمز عبور", ACTIVATE_USER: "فعال‌سازی کاربر",
    DEACTIVATE_USER: "غیرفعال‌سازی کاربر", CHANGE_ROLE: "تغییر نقش کاربر", BACKUP: "تهیه پشتیبان", RESTORE: "بازیابی پشتیبان",
  };
  const deviceLabel = (ua: string | null) => !ua ? "دستگاه نامشخص" : `${/Edg\//.test(ua) ? "Edge" : /Chrome\//.test(ua) ? "Chrome" : /Firefox\//.test(ua) ? "Firefox" : /Safari\//.test(ua) && !/Chrome\//.test(ua) ? "Safari" : "مرورگر دیگر"} · ${/Windows/.test(ua) ? "Windows" : /Android/.test(ua) ? "Android" : /iPhone|iPad|iOS/.test(ua) ? "iOS" : /Mac OS/.test(ua) ? "macOS" : /Linux/.test(ua) ? "Linux" : "دستگاه دیگر"}`;
  const initialUsers = users.map((user) => {
    const latestSession = user.presenceSessions[0];
    const latest = user.auditLogs[0];
    return {
      id: user.id, username: user.username, name: user.name, role: user.role,
      lastSeenAt: (latestSession?.lastHeartbeatAt ?? user.lastSeenAt)?.toISOString() ?? null,
      online: user.presenceSessions.length > 0,
      activeSessions: user.presenceSessions.length,
      devices: [...new Set(user.presenceSessions.map((session) => deviceLabel(session.userAgent)))],
      lastHeartbeatAt: latestSession?.lastHeartbeatAt.toISOString() ?? null,
      lastAction: latest ? actionLabels[latest.action] || latest.action : null,
      lastActionAt: latest?.createdAt.toISOString() ?? null,
    };
  });

  await writeAuditLog({ userId: access.user.id, action: "VIEW_ONLINE_USERS", entityType: "User", details: { activeUsers: users.length } });

  return (
    <div className="page-stack">
      <header className="page-heading">
        <div className="page-heading-icon"><Users /></div>
        <div><h1>نظارت بر کاربران</h1><p>وضعیت نشست‌های فعال، دستگاه‌ها و آخرین heartbeat کاربران؛ نشست بدون heartbeat معتبر آفلاین است.</p></div>
      </header>
      <OnlineUsersClient initialUsers={initialUsers} canViewAudit={access.permissions.includes("audit.view")} />
    </div>
  );
}
