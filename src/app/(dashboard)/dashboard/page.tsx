import Link from "next/link";
import { redirect } from "next/navigation";
import {
  Activity,
  Archive,
  BellRing,
  Boxes,
  ClipboardList,
  Plus,
  ShieldCheck,
  Truck,
  TrendingUp,
  Users,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentAccess } from "@/lib/access";
import { formatNumber } from "@/lib/utils";

export const dynamic = "force-dynamic";

const ACTION_LABELS: Record<string, string> = {
  LOGIN_SUCCESS: "ورود موفق به سامانه",
  LOGIN_FAILED: "تلاش ناموفق برای ورود",
  LOGOUT: "خروج از سامانه",
  CREATE_ITEM: "ثبت قلم درخواست",
  CREATE_REQUEST: "ثبت درخواست چندقلمی",
  UPDATE_ITEM: "ویرایش درخواست کالا",
  DELETE_ITEM: "حذف درخواست کالا",
  DELIVER: "ثبت تحویل کالا",
  CREATE_USER: "ایجاد حساب کاربری",
  CHANGE_ROLE: "تغییر نقش کاربر",
  UPDATE_PERMISSIONS: "تغییر سطح دسترسی",
};

function formatDate(value: Date) {
  return new Intl.DateTimeFormat("fa-IR", { dateStyle: "short", timeStyle: "short" }).format(value);
}

export default async function DashboardPage() {
  const access = await getCurrentAccess();
  if (!access) redirect("/login");
  if (!access.permissions.includes("dashboard.view")) {
    redirect(access.permissions.includes("items.view") ? "/dashboard/items" : "/dashboard/no-access");
  }

  const canViewItems = access.permissions.includes("items.view");
  const canViewStats = access.permissions.includes("stats.view");
  const canViewAudit = access.permissions.includes("audit.view");
  const canCreate = access.permissions.includes("items.create");
  const canManageUsers = access.permissions.includes("users.view");

  const [total, active, completed, deliveryCount, recentItems, recentLogs] = await Promise.all([
    prisma.warehouseItem.count(),
    prisma.warehouseItem.count({ where: { remainingQuantity: { gt: 0 } } }),
    prisma.warehouseItem.count({ where: { remainingQuantity: { lte: 0 } } }),
    prisma.delivery.count(),
    canViewItems ? prisma.warehouseItem.findMany({ take: 6, orderBy: { id: "desc" } }) : Promise.resolve([]),
    canViewAudit
      ? prisma.auditLog.findMany({ take: 6, orderBy: { createdAt: "desc" }, include: { user: { select: { name: true, username: true } } } })
      : Promise.resolve([]),
  ]);

  const activePercent = total > 0 ? Math.round((active / total) * 100) : 0;
  const completedPercent = total > 0 ? Math.round((completed / total) * 100) : 0;
  const metrics = [
    { label: "کل درخواست‌ها", value: total, hint: "تمام درخواست‌های ثبت‌شده", icon: ClipboardList, color: "#3276b7", bg: "rgba(50,118,183,.12)" },
    { label: "درخواست‌های فعال", value: active, hint: `${formatNumber(activePercent)}٪ از کل درخواست‌ها`, icon: TrendingUp, color: "#16835d", bg: "rgba(22,131,93,.12)" },
    { label: "تکمیل‌شده و بایگانی", value: completed, hint: `${formatNumber(completedPercent)}٪ از کل درخواست‌ها`, icon: Archive, color: "#b47a2c", bg: "rgba(180,122,44,.13)" },
    { label: "دفعات تحویل ثبت‌شده", value: deliveryCount, hint: "سندهای تحویل ثبت‌شده", icon: Truck, color: "#7b61a8", bg: "rgba(123,97,168,.13)" },
  ];

  const quickActions: { href: string; label: string; description: string; icon: typeof Plus }[] = [];
  if (canCreate) quickActions.push({ href: "/dashboard/items/new", label: "ثبت درخواست جدید", description: "ایجاد درخواست کالا", icon: Plus });
  if (canViewItems) quickActions.push({ href: "/dashboard/items", label: "مشاهده درخواست‌ها", description: "جست‌وجو و پیگیری", icon: ClipboardList });
  if (canViewStats) quickActions.push({ href: "/dashboard/stats", label: "گزارش عملکرد", description: "آمار ثبت و تحویل", icon: Activity });
  if (canManageUsers) quickActions.push({ href: "/dashboard/users", label: "مدیریت کاربران", description: "حساب‌ها و وضعیت‌ها", icon: Users });

  return (
    <div className="page-stack">
      <section className="dashboard-welcome">
        <div className="dashboard-welcome-copy">
          <div className="dashboard-welcome-eyebrow">SMART WAREHOUSE / OVERVIEW</div>
          <h2>خوش آمدید، {access.user.name}</h2>
          <p>نمای یکپارچه وضعیت درخواست‌ها، تحویل‌ها و فعالیت‌های ثبت‌شده سامانه.</p>
        </div>
        <div className="dashboard-welcome-actions">
          {canCreate && <Link href="/dashboard/items/new"><Plus size={16} /> ثبت درخواست</Link>}
          {canViewStats && <Link href="/dashboard/stats"><TrendingUp size={16} /> مشاهده گزارش‌ها</Link>}
        </div>
      </section>

      <section className="dashboard-kpi-grid" aria-label="شاخص‌های اصلی">
        {metrics.map((metric) => {
          const Icon = metric.icon;
          return (
            <article key={metric.label} className="dashboard-kpi">
              <div className="dashboard-kpi-icon" style={{ color: metric.color, background: metric.bg }}><Icon size={20} /></div>
              <div className="min-w-0">
                <p className="dashboard-kpi-label">{metric.label}</p>
                <p className="dashboard-kpi-value">{formatNumber(metric.value)}</p>
                <p className="dashboard-kpi-hint">{metric.hint}</p>
              </div>
            </article>
          );
        })}
      </section>

      {quickActions.length > 0 && (
        <section className="dashboard-quick-grid" aria-label="دسترسی سریع">
          {quickActions.map((action) => {
            const Icon = action.icon;
            return (
              <Link href={action.href} key={action.href} className="dashboard-quick-link">
                <div className="dashboard-quick-link-icon"><Icon size={17} /></div>
                <div className="min-w-0"><strong>{action.label}</strong><span>{action.description}</span></div>
              </Link>
            );
          })}
        </section>
      )}

      <section className="dashboard-content-grid">
        <div className="dashboard-panel">
          <div className="dashboard-panel-header">
            <div><h3>وضعیت درخواست‌ها</h3><p>خلاصه بر اساس اطلاعات ثبت‌شده در سامانه</p></div>
            {canViewItems && <Link href="/dashboard/items" className="text-xs font-semibold" style={{ color: "var(--brand)" }}>مشاهده همه</Link>}
          </div>
          <div className="dashboard-panel-body">
            <div className="dashboard-status-row">
              <div className="dashboard-status-icon" style={{ color: "var(--success)", background: "color-mix(in srgb, var(--success) 12%, var(--surface))" }}><TrendingUp size={17} /></div>
              <div className="dashboard-status-copy"><strong>درخواست‌های فعال</strong><span>دارای مقدار تحویل‌نشده</span></div>
              <span className="dashboard-status-value">{formatNumber(active)}</span>
            </div>
            <div className="dashboard-progress"><span style={{ width: `${activePercent}%`, background: "var(--success)" }} /></div>
            <div className="dashboard-status-row mt-5">
              <div className="dashboard-status-icon" style={{ color: "var(--warning)", background: "color-mix(in srgb, var(--warning) 12%, var(--surface))" }}><Archive size={17} /></div>
              <div className="dashboard-status-copy"><strong>درخواست‌های تکمیل‌شده</strong><span>بدون مانده قابل تحویل</span></div>
              <span className="dashboard-status-value">{formatNumber(completed)}</span>
            </div>
            <div className="dashboard-progress"><span style={{ width: `${completedPercent}%`, background: "var(--warning)" }} /></div>
            <div className="dashboard-note mt-5">
              <BellRing size={16} className="mt-1 shrink-0" />
              <span>این داشبورد در نسخه فعلی، آمار درخواست و تحویل را نمایش می‌دهد. موجودی فیزیکی، ظرفیت قفسه‌ها و ارزش ریالی کالا تا زمان تکمیل موتور واقعی WMS محاسبه نمی‌شوند.</span>
            </div>
          </div>
        </div>

        <div className="dashboard-panel">
          <div className="dashboard-panel-header">
            <div><h3>آخرین فعالیت‌های ثبت‌شده</h3><p>رویدادهای موجود در گزارش ممیزی</p></div>
            {canViewAudit && <Link href="/dashboard/admin/activity" className="text-xs font-semibold" style={{ color: "var(--brand)" }}>گزارش کامل</Link>}
          </div>
          <div className="dashboard-panel-body">
            {canViewAudit ? recentLogs.length > 0 ? recentLogs.map((log) => (
              <div className="dashboard-activity" key={log.id}>
                <div className="dashboard-activity-icon"><ShieldCheck size={15} /></div>
                <div className="dashboard-activity-copy">
                  <p>{ACTION_LABELS[log.action] || log.action.replaceAll("_", " ")}</p>
                  <span>{log.user?.name || log.user?.username || "کاربر نامشخص"} · {formatDate(log.createdAt)}</span>
                </div>
              </div>
            )) : <div className="py-8 text-center text-sm" style={{ color: "var(--muted)" }}>هنوز فعالیتی در گزارش ثبت نشده است.</div>
              : <div className="py-8 text-center text-sm" style={{ color: "var(--muted)" }}>مجوز مشاهده گزارش فعالیت برای حساب شما فعال نیست.</div>}
          </div>
        </div>
      </section>

      {canViewItems && (
        <section className="dashboard-panel overflow-hidden">
          <div className="dashboard-panel-header">
            <div><h3>آخرین درخواست‌های کالا</h3><p>جدیدترین درخواست‌های ثبت‌شده در سامانه</p></div>
            <Link href="/dashboard/items" className="text-xs font-semibold" style={{ color: "var(--brand)" }}>فهرست درخواست‌ها</Link>
          </div>
          <div className="overflow-x-auto">
            <table className="data-table w-full text-sm">
              <thead><tr><th>شماره درخواست</th><th>نوع کالا</th><th>کد کالا</th><th>درخواستی</th><th>تحویلی</th><th>مانده</th><th>وضعیت</th></tr></thead>
              <tbody>
                {recentItems.map((item) => (
                  <tr key={item.id}>
                    <td><Link href={`/dashboard/items/${item.id}`} className="font-bold" style={{ color: "var(--brand)" }}>{item.requestNumber}</Link></td>
                    <td>{item.itemType}</td>
                    <td dir="ltr" className="font-mono text-xs">{item.itemCode}</td>
                    <td>{formatNumber(item.requestedQuantity)} {item.unit}</td>
                    <td>{formatNumber(item.deliveredQuantity)} {item.unit}</td>
                    <td className="font-bold">{formatNumber(item.remainingQuantity)} {item.unit}</td>
                    <td><span className={item.remainingQuantity > 0 ? "status-pill status-online" : "status-pill status-offline"}>{item.remainingQuantity > 0 ? "فعال" : "تکمیل‌شده"}</span></td>
                  </tr>
                ))}
                {recentItems.length === 0 && <tr><td colSpan={7} className="py-9 text-center" style={{ color: "var(--muted)" }}>هنوز درخواستی ثبت نشده است.</td></tr>}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <div className="dashboard-note">
        <Boxes size={16} className="mt-1 shrink-0" />
        <span>نمایش چند انبار، موقعیت قفسه‌ها، بارکد و گردش واقعی موجودی پس از تکمیل مدل‌های کالا، انبار، موقعیت و تراکنش موجودی فعال خواهد شد.</span>
      </div>
    </div>
  );
}
