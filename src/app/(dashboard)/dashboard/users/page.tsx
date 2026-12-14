import Link from "next/link";
import { redirect } from "next/navigation";
import { Plus, ShieldCheck, Users } from "lucide-react";
import { getCurrentAccess } from "@/lib/access";
import { prisma } from "@/lib/prisma";
import { ROLE_LABELS } from "@/lib/permissions";
import { formatPersianDateTime } from "@/lib/persian-date";
import AddUserForm from "@/components/AddUserForm";
import DeleteUserButton from "@/components/DeleteUserButton";

export const dynamic = "force-dynamic";

export default async function UsersPage() {
  const access = await getCurrentAccess();
  if (!access) redirect("/login");
  if (!access.permissions.includes("users.view")) redirect("/dashboard/no-access");

  const users = await prisma.user.findMany({
    orderBy: [{ isActive: "desc" }, { createdAt: "desc" }],
    select: { id: true, username: true, name: true, role: true, isActive: true, createdAt: true, lastSeenAt: true },
  });
  const canCreate = access.permissions.includes("users.create");
  const canDeactivate = access.permissions.includes("users.delete");
  const canManagePermissions = access.permissions.includes("permissions.manage");

  return (
    <div className="page-stack">
      <header className="page-heading">
        <div className="page-heading-icon"><Users /></div>
        <div><h1>مدیریت کاربران</h1><p>ایجاد حساب، مشاهده وضعیت و مدیریت نقش کاربران سامانه</p></div>
      </header>

      {canCreate && <section className="surface-card p-5 sm:p-6"><div className="flex items-center gap-2 mb-5"><Plus className="h-5 w-5 text-blue-600"/><h2 className="font-bold">افزودن کاربر جدید</h2></div><AddUserForm canManageRoles={canManagePermissions} isSuperAdmin={access.user.role === "SUPER_ADMIN"} /></section>}

      <section className="surface-card overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-bold">فهرست کاربران</h2><p className="text-xs text-slate-500 mt-1">{users.length.toLocaleString("fa-IR")} حساب ثبت‌شده</p></div>{canManagePermissions && <Link href="/dashboard/admin/permissions" className="btn-secondary"><ShieldCheck className="h-4 w-4"/> تنظیم دسترسی‌ها</Link>}</div>
        <div className="overflow-x-auto">
          <table className="data-table w-full text-sm">
            <thead><tr><th>نام کاربر</th><th>نام کاربری</th><th>نقش</th><th>وضعیت</th><th>آخرین حضور</th><th>تاریخ ایجاد</th><th>عملیات</th></tr></thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id}>
                  <td className="font-semibold">{user.name}</td>
                  <td className="font-mono text-xs" dir="ltr">{user.username}</td>
                  <td><span className="role-pill">{ROLE_LABELS[user.role] || user.role}</span></td>
                  <td><span className={user.isActive ? "status-pill status-online" : "status-pill status-offline"}>{user.isActive ? "فعال" : "غیرفعال"}</span></td>
                  <td className="whitespace-nowrap">{user.lastSeenAt ? formatPersianDateTime(user.lastSeenAt) : "هرگز"}</td>
                  <td className="whitespace-nowrap">{formatPersianDateTime(user.createdAt)}</td>
                  <td><div className="flex flex-wrap items-center gap-3">
                    {access.permissions.includes("audit.view") && <Link href={`/dashboard/admin/activity?userId=${encodeURIComponent(user.id)}`} className="text-xs font-semibold text-blue-700 hover:text-blue-900">گزارش فعالیت</Link>}
                    {user.id === access.user.id ? <span className="text-xs text-slate-400">حساب شما</span> : user.role === "SUPER_ADMIN" || (user.role === "ADMIN" && access.user.role !== "SUPER_ADMIN") ? <span className="text-xs text-slate-400">محافظت‌شده</span> : canDeactivate ? <DeleteUserButton userId={user.id} username={user.username} isActive={user.isActive} /> : null}
                  </div></td>
                </tr>
              ))}
              {users.length === 0 && <tr><td colSpan={7} className="py-10 text-center text-slate-500">کاربری ثبت نشده است.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
