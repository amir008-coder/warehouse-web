"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import {
  Activity, Archive, BarChart3, Boxes, Circle, ClipboardList, LayoutDashboard,
  LogOut, Plus, Settings2, Users, UserCog,
} from "lucide-react";
import { ROLE_LABELS, type PermissionKey } from "@/lib/permissions";
import { cn } from "@/lib/utils";

interface SidebarProps {
  user: { id: string; name: string; role: string; username: string };
  permissions: PermissionKey[];
}

const menuSections = [
  {
    label: "فضای کاری",
    items: [
      { href: "/dashboard", label: "داشبورد", icon: LayoutDashboard, permission: "dashboard.view" },
      { href: "/dashboard/items", label: "درخواست‌های کالا", icon: ClipboardList, permission: "items.view" },
      { href: "/dashboard/archive", label: "بایگانی", icon: Archive, permission: "archive.view" },
      { href: "/dashboard/stats", label: "آمار و گزارش‌ها", icon: BarChart3, permission: "stats.view" },
    ],
  },
  {
    label: "مدیریت سیستم",
    items: [
      { href: "/dashboard/users", label: "مدیریت کاربران", icon: Users, permission: "users.view" },
      { href: "/dashboard/admin/permissions", label: "نقش و دسترسی‌ها", icon: UserCog, permission: "permissions.manage" },
      { href: "/dashboard/admin/online", label: "کاربران آنلاین", icon: Circle, permission: "online.view" },
      { href: "/dashboard/admin/activity", label: "گزارش فعالیت‌ها", icon: Activity, permission: "audit.view" },
      { href: "/dashboard/admin", label: "تنظیمات و پشتیبان", icon: Settings2, permission: "admin.view" },
    ],
  },
] as const;

export default function Sidebar({ user, permissions }: SidebarProps) {
  const pathname = usePathname();
  const canCreate = permissions.includes("items.create");
  const isPrivileged = user.role === "SUPER_ADMIN" || user.role === "ADMIN";

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <div className="brand-mark"><Boxes className="h-6 w-6" /></div>
        <div className="min-w-0"><h2>مدیریت انبار</h2><p>Warehouse Workspace</p></div>
      </div>

      <div className="sidebar-user">
        <div className="user-avatar"><span>{(user.name || "ک").slice(0, 1)}</span></div>
        <div className="min-w-0 flex-1"><p className="truncate font-semibold">{user.name}</p><p className="truncate text-xs text-slate-400" dir="ltr">{user.username}</p></div>
        <span className={cn("sidebar-role", isPrivileged && "sidebar-role-admin")}>{ROLE_LABELS[user.role] || user.role}</span>
      </div>

      <nav className="sidebar-nav">
        {menuSections.map((section) => {
          const visibleItems = section.items.filter((item) => permissions.includes(item.permission as PermissionKey));
          if (visibleItems.length === 0) return null;
          return (
            <section key={section.label} className="sidebar-nav-section">
              <p className="sidebar-section-label">{section.label}</p>
              {visibleItems.map((item) => {
                const Icon = item.icon;
                const active = item.href === "/dashboard" || item.href === "/dashboard/admin"
                  ? pathname === item.href
                  : pathname === item.href || pathname.startsWith(`${item.href}/`);
                return (
                  <Link key={item.href} href={item.href} className={cn("sidebar-link", active && "sidebar-link-active")}>
                    <Icon className="h-[18px] w-[18px]" /><span>{item.label}</span>
                    {active && <span className="sidebar-active-mark" />}
                  </Link>
                );
              })}
            </section>
          );
        })}
      </nav>

      <div className="sidebar-footer">
        {canCreate && <Link href="/dashboard/items/new" className="btn-primary w-full"><Plus className="h-4 w-4" /> درخواست جدید</Link>}
        <button onClick={() => signOut({ callbackUrl: "/login" })} className="sidebar-logout"><LogOut className="h-4 w-4" /> خروج از حساب</button>
        <p className="sidebar-version">Warehouse Management · Secure Access</p>
      </div>
    </aside>
  );
}
