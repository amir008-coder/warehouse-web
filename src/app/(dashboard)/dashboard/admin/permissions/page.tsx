import { redirect } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { getCurrentAccess } from "@/lib/access";
import { prisma } from "@/lib/prisma";
import PermissionManager from "@/components/admin/PermissionManager";

export const dynamic = "force-dynamic";

export default async function PermissionsPage() {
  const access = await getCurrentAccess();
  if (!access) redirect("/login");
  if (!access.permissions.includes("permissions.manage")) redirect("/dashboard/no-access");

  const users = await prisma.user.findMany({
    orderBy: [{ isActive: "desc" }, { createdAt: "desc" }],
    select: { id: true, name: true, username: true, role: true, isActive: true, permissions: true },
  });

  return (
    <div className="page-stack">
      <header className="page-heading">
        <div className="page-heading-icon"><ShieldCheck /></div>
        <div><h1>مدیریت نقش و دسترسی</h1><p>برای هر حساب، نقش پایه و مجوزهای جزئی را مستقل تنظیم کنید.</p></div>
      </header>
      <div className="notice notice-info">مدیر ارشد همیشه دسترسی کامل دارد. تغییرات سایر کاربران در لحظه در سمت سرور اعمال می‌شود و به ورود مجدد وابسته نیست.</div>
      <PermissionManager users={users} currentUserId={access.user.id} isSuperAdmin={access.user.role === "SUPER_ADMIN"} />
    </div>
  );
}
