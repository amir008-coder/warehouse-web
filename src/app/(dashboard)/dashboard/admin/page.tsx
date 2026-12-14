import Link from "next/link";
import { redirect } from "next/navigation";
import { Activity, Archive, Database, ShieldCheck, Users, Wifi } from "lucide-react";
import { getCurrentAccess } from "@/lib/access";
import { prisma } from "@/lib/prisma";
import { formatNumber } from "@/lib/utils";
import BackupRestore from "@/components/BackupRestore";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const access = await getCurrentAccess();
  if (!access) redirect("/login");
  if (!access.permissions.includes("admin.view")) redirect("/dashboard/no-access");

  const [usersCount, onlineCount, itemsCount, logsCount] = await Promise.all([
    prisma.user.count({ where: { isActive: true } }),
    prisma.user.count({ where: { isActive: true, lastSeenAt: { gte: new Date(Date.now() - 90_000) } } }),
    prisma.warehouseItem.count(),
    prisma.auditLog.count(),
  ]);

  const shortcuts = [
    { href: "/dashboard/users", label: "کاربران", detail: "ساخت، وضعیت و مدیریت حساب‌ها", icon: Users, permission: "users.view" },
    { href: "/dashboard/admin/permissions", label: "نقش و دسترسی", detail: "تعریف مجوز اختصاصی برای هر کاربر", icon: ShieldCheck, permission: "permissions.manage" },
    { href: "/dashboard/admin/online", label: "نظارت زنده", detail: "مشاهده کاربران آنلاین و آخرین فعالیت", icon: Wifi, permission: "online.view" },
    { href: "/dashboard/admin/activity", label: "گزارش فعالیت", detail: "ردیابی ورود و عملیات ثبت‌شده", icon: Activity, permission: "audit.view" },
  ];

  return (
    <div className="page-stack">
      <header className="page-heading"><div className="page-heading-icon"><ShieldCheck /></div><div><h1>مرکز مدیریت سیستم</h1><p>نظارت بر کاربران، امنیت، گزارش فعالیت و پشتیبان‌گیری</p></div></header>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="stat-card"><div className="stat-icon stat-icon-blue"><Users /></div><div><p>کاربران فعال</p><strong>{formatNumber(usersCount)}</strong></div></div>
        <div className="stat-card"><div className="stat-icon stat-icon-green"><Wifi /></div><div><p>آنلاین در ۹۰ ثانیه اخیر</p><strong>{formatNumber(onlineCount)}</strong></div></div>
        <div className="stat-card"><div className="stat-icon stat-icon-slate"><Archive /></div><div><p>درخواست‌ها</p><strong>{formatNumber(itemsCount)}</strong></div></div>
        <div className="stat-card"><div className="stat-icon stat-icon-blue"><Activity /></div><div><p>رویدادهای ثبت‌شده</p><strong>{formatNumber(logsCount)}</strong></div></div>
      </div>

      <section className="surface-card p-5 sm:p-6">
        <div className="mb-4"><h2 className="font-bold text-slate-800">ابزارهای مدیریتی</h2><p className="text-xs text-slate-500 mt-1">هر بخش بر اساس مجوزهای حساب شما نمایش داده می‌شود.</p></div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {shortcuts.filter((item) => access.permissions.includes(item.permission as never)).map((item) => {
            const Icon = item.icon;
            return <Link key={item.href} href={item.href} className="group flex items-center gap-4 p-4 rounded-2xl border border-slate-100 hover:border-blue-200 hover:bg-blue-50/40 transition"><span className="page-heading-icon group-hover:bg-white"><Icon /></span><span><strong className="block text-sm text-slate-800">{item.label}</strong><small className="block text-xs text-slate-500 mt-1">{item.detail}</small></span></Link>;
          })}
        </div>
      </section>

      {(access.permissions.includes("backup.create") || access.permissions.includes("backup.restore")) && <section className="surface-card p-5 sm:p-6"><div className="flex items-center gap-3 mb-3"><div className="page-heading-icon"><Database /></div><div><h2 className="font-bold">پشتیبان‌گیری و بازیابی</h2><p className="text-xs text-slate-500 mt-1">نسخه پشتیبان شامل اطلاعات عملیاتی است؛ رمز عبور کاربران هرگز در فایل قرار نمی‌گیرد.</p></div></div><BackupRestore canBackup={access.permissions.includes("backup.create")} canRestore={access.permissions.includes("backup.restore")} /></section>}
    </div>
  );
}
