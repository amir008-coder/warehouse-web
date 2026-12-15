import Link from "next/link";
import { redirect } from "next/navigation";
import { Activity, ChevronLeft, ChevronRight } from "lucide-react";
import { getCurrentAccess } from "@/lib/access";
import { prisma } from "@/lib/prisma";
import { writeAuditLog } from "@/lib/audit";
import { formatPersianDateTime } from "@/lib/persian-date";
import { PERMISSION_GROUPS } from "@/lib/permissions";

export const dynamic = "force-dynamic";

const ACTION_LABELS: Record<string, string> = {
  LOGIN_SUCCESS: "ورود موفق", LOGIN_FAILED: "ورود ناموفق", LOGOUT: "خروج",
  BOOTSTRAP_ADMIN: "ایجاد مدیر اولیه", CREATE_ITEM: "ثبت قلم درخواست", CREATE_REQUEST: "ثبت درخواست چندقلمی", UPDATE_ITEM: "ویرایش درخواست",
  DELIVER: "ثبت تحویل", DELETE_ITEM: "حذف درخواست", ARCHIVE_ITEM: "بایگانی", STOCK_RECEIPT: "ورود موجودی", STOCK_ISSUE: "خروج موجودی", STOCK_TRANSFER: "انتقال موجودی", STOCK_ADJUST: "اصلاح موجودی", CREATE_USER: "ایجاد کاربر", UPDATE_USER: "ویرایش کاربر",
  CHANGE_ROLE: "تغییر نقش", UPDATE_USER_PERMISSIONS: "تغییر دسترسی کاربر", DEACTIVATE_USER: "غیرفعال‌سازی کاربر",
  ACTIVATE_USER: "فعال‌سازی کاربر", BACKUP: "تهیه پشتیبان", RESTORE: "بازیابی پشتیبان",
  CHANGE_PASSWORD: "تغییر رمز", VIEW_ONLINE_USERS: "مشاهده کاربران آنلاین", VIEW_ACTIVITY_LOG: "مشاهده گزارش فعالیت",
};

const DETAIL_LABELS: Record<string, string> = {
  username: "نام کاربری", name: "نام", role: "نقش", previousRole: "نقش قبلی", newRole: "نقش جدید",
  requestNumber: "شماره درخواست", itemType: "نوع کالا", itemCode: "کد کالا", orderNumber: "شماره سفارش",
  requestedQuantity: "مقدار درخواستی", deliveredQuantity: "مقدار تحویلی", remainingQuantity: "مانده",
  quantity: "مقدار", unit: "واحد", note: "توضیحات", permissions: "مجوزها", before: "قبل از تغییر",
  after: "بعد از تغییر", activeUsers: "تعداد کاربران فعال", items: "تعداد درخواست‌ها", deliveries: "تعداد تحویل‌ها",
  INHERIT_ROLE: "دریافت دسترسی‌های پیش‌فرض نقش",
  users: "تعداد کاربران", forcedChange: "تغییر رمز اجباری", reason: "علت", attempts: "تعداد تلاش ناموفق",
};
const PERMISSION_LABELS = new Map<string, string>(PERMISSION_GROUPS.flatMap((group) => group.permissions.map((item) => [item.key, item.label] as [string, string])));

function formatDetailValue(value: unknown): string {
  if (value === null || value === undefined) return "—";
  if (Array.isArray(value)) return value.map((entry) => typeof entry === "string" ? (PERMISSION_LABELS.get(entry) || entry) : formatDetailValue(entry)).join("، ");
  if (typeof value === "object") return Object.entries(value as Record<string, unknown>).map(([key, entry]) => `${DETAIL_LABELS[key] || key}: ${formatDetailValue(entry)}`).join("\n");
  if (typeof value === "boolean") return value ? "بله" : "خیر";
  if (typeof value === "string" && PERMISSION_LABELS.has(value)) return PERMISSION_LABELS.get(value)!;
  return String(value);
}

function readableDetails(value: string | null) {
  if (!value) return "—";
  try {
    return formatDetailValue(JSON.parse(value));
  } catch {
    return value;
  }
}

export default async function ActivityLogPage({ searchParams }: { searchParams: Promise<{ page?: string; action?: string; userId?: string }> }) {
  const access = await getCurrentAccess();
  if (!access) redirect("/login");
  if (!access.permissions.includes("audit.view")) redirect("/dashboard/no-access");

  const params = await searchParams;
  const page = Math.max(1, parseInt(params.page || "1", 10) || 1);
  const pageSize = 30;
  const actionFilter = params.action || undefined;
  const userFilter = params.userId || undefined;
  const where = { ...(actionFilter ? { action: actionFilter } : {}), ...(userFilter ? { userId: userFilter } : {}) };

  const [logs, total, users] = await Promise.all([
    prisma.auditLog.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * pageSize, take: pageSize, include: { user: { select: { name: true, username: true } } } }),
    prisma.auditLog.count({ where }),
    prisma.user.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, username: true, isActive: true } }),
  ]);
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  await writeAuditLog({ userId: access.user.id, action: "VIEW_ACTIVITY_LOG", entityType: "AuditLog", details: { page, actionFilter: actionFilter || null, userFilter: userFilter || null } });

  const query = (nextPage: number) => {
    const values = new URLSearchParams();
    if (actionFilter) values.set("action", actionFilter);
    if (userFilter) values.set("userId", userFilter);
    if (nextPage > 1) values.set("page", String(nextPage));
    const suffix = values.toString();
    return `/dashboard/admin/activity${suffix ? `?${suffix}` : ""}`;
  };

  return (
    <div className="page-stack">
      <header className="page-heading"><div className="page-heading-icon"><Activity /></div><div><h1>گزارش فعالیت کاربران</h1><p>ردیابی ورودها، ثبت درخواست‌ها، تحویل‌ها و تغییرات مدیریتی</p></div></header>
      <section className="surface-card p-4 sm:p-5 space-y-4">
        <form className="flex flex-wrap gap-3" method="get">
          <select name="action" defaultValue={actionFilter || ""} className="neu-input max-w-xs"><option value="">همه عملیات</option>{Object.entries(ACTION_LABELS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select>
          <select name="userId" defaultValue={userFilter || ""} className="neu-input max-w-xs"><option value="">همه کاربران</option>{users.map((user) => <option key={user.id} value={user.id}>{user.name} ({user.username}){user.isActive ? "" : " · غیرفعال"}</option>)}</select>
          <button type="submit" className="btn-primary">اعمال فیلتر</button>
          <Link href="/dashboard/admin/activity" className="btn-secondary">پاک کردن فیلتر</Link>
        </form>
        <div className="overflow-x-auto">
          <table className="data-table w-full text-sm">
            <thead><tr><th>زمان</th><th>کاربر انجام‌دهنده</th><th>عملیات</th><th>موضوع</th><th>جزئیات</th><th>IP</th></tr></thead>
            <tbody>
              {logs.map((log) => (
                <tr key={log.id}>
                  <td className="whitespace-nowrap text-xs">{formatPersianDateTime(log.createdAt)}</td>
                  <td>{log.user ? <><div className="font-semibold">{log.user.name}</div><div className="text-xs text-slate-500 font-mono" dir="ltr">{log.user.username}</div></> : <span className="text-slate-400">سیستم / کاربر حذف‌شده</span>}</td>
                  <td><span className="role-pill">{ACTION_LABELS[log.action] || log.action}</span></td>
                  <td className="text-xs">{log.entityType || "—"}{log.entityId ? <span className="text-slate-400"> · #{log.entityId}</span> : null}</td>
                  <td className="max-w-[360px]"><details className="text-xs"><summary className="cursor-pointer text-blue-700 font-semibold">مشاهده جزئیات</summary><pre className="mt-2 p-3 whitespace-pre-wrap break-words rounded-lg bg-slate-50 text-slate-600" dir="auto">{readableDetails(log.details)}</pre>{log.userAgent && <p className="mt-2 text-slate-400 break-all" dir="ltr">{log.userAgent}</p>}</details></td>
                  <td className="text-xs font-mono" dir="ltr">{log.ipAddress || "—"}</td>
                </tr>
              ))}
              {logs.length === 0 && <tr><td colSpan={6} className="py-10 text-center text-slate-500">فعالیتی برای فیلتر انتخاب‌شده وجود ندارد.</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-4"><span className="text-xs text-slate-500">{total.toLocaleString("fa-IR")} رویداد · صفحه {page.toLocaleString("fa-IR")} از {totalPages.toLocaleString("fa-IR")}</span><div className="flex gap-2">{page > 1 && <Link href={query(page - 1)} className="btn-secondary"><ChevronRight className="h-4 w-4"/> قبلی</Link>}{page < totalPages && <Link href={query(page + 1)} className="btn-secondary">بعدی <ChevronLeft className="h-4 w-4"/></Link>}</div></div>
      </section>
    </div>
  );
}
