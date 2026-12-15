"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import {
  Activity,
  Bot,
  Archive,
  BarChart3,
  Boxes,
  Circle,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  PanelRightClose,
  PanelRightOpen,
  Plus,
  Settings2,
  ShieldCheck,
  Users,
  UserCog,
  X,
} from "lucide-react";
import { ROLE_LABELS, type PermissionKey } from "@/lib/permissions";
import { cn } from "@/lib/utils";
import { endPresenceSession } from "@/lib/presence-client";

interface SidebarProps {
  user: { id: string; name: string; role: string; username: string };
  permissions: PermissionKey[];
  collapsed: boolean;
  mobileOpen: boolean;
  onToggleCollapsed: () => void;
  onCloseMobile: () => void;
}

const menuSections = [
  {
    label: "فضای کاری",
    items: [
      { href: "/dashboard", label: "داشبورد هوشمند", icon: LayoutDashboard, permission: "dashboard.view" },
      { href: "/dashboard/items", label: "درخواست‌های کالا", icon: ClipboardList, permission: "items.view" },
      { href: "/dashboard/inventory", label: "موجودی انبار", icon: Boxes, permission: "stock.view" },
      { href: "/dashboard/assistant", label: "دستیار هوشمند", icon: Bot, permission: "assistant.use" },
      { href: "/dashboard/archive", label: "بایگانی", icon: Archive, permission: "archive.view" },
      { href: "/dashboard/stats", label: "آمار و گزارش‌ها", icon: BarChart3, permission: "stats.view" },
    ],
  },
  {
    label: "مدیریت و نظارت",
    items: [
      { href: "/dashboard/users", label: "مدیریت کاربران", icon: Users, permission: "users.view" },
      { href: "/dashboard/admin/permissions", label: "نقش و دسترسی‌ها", icon: UserCog, permission: "permissions.manage" },
      { href: "/dashboard/admin/online", label: "کاربران آنلاین", icon: Circle, permission: "online.view" },
      { href: "/dashboard/admin/activity", label: "گزارش فعالیت‌ها", icon: Activity, permission: "audit.view" },
      { href: "/dashboard/admin", label: "تنظیمات و پشتیبان", icon: Settings2, permission: "admin.view" },
    ],
  },
] as const;

export default function Sidebar({
  user,
  permissions,
  collapsed,
  mobileOpen,
  onToggleCollapsed,
  onCloseMobile,
}: SidebarProps) {
  const pathname = usePathname();
  const canCreate = permissions.includes("items.create");
  const isPrivileged = user.role === "SUPER_ADMIN" || user.role === "ADMIN";
  const handleLogout = async () => { await endPresenceSession(); await signOut({ callbackUrl: "/login" }); };

  return (
    <>
      {mobileOpen && <button aria-label="بستن منو" className="sidebar-backdrop" onClick={onCloseMobile} />}
      <aside className={cn("sidebar sidebar-floating", collapsed && "sidebar-collapsed", mobileOpen && "sidebar-mobile-open")} aria-label="منوی اصلی">
        <div className="sidebar-brand">
          <div className="brand-mark"><Boxes className="h-6 w-6" /></div>
          {!collapsed && <div className="sidebar-brand-copy min-w-0"><h2>مدیریت هوشمند انبار</h2><p>SMART WAREHOUSE</p></div>}
          <button
            type="button"
            className="sidebar-collapse-button hidden lg:inline-flex"
            onClick={onToggleCollapsed}
            aria-label={collapsed ? "باز کردن منو" : "جمع کردن منو"}
            title={collapsed ? "باز کردن منو" : "جمع کردن منو"}
          >
            {collapsed ? <PanelRightOpen size={17} /> : <PanelRightClose size={17} />}
          </button>
          <button type="button" className="sidebar-mobile-close lg:hidden" onClick={onCloseMobile} aria-label="بستن منو">
            <X size={18} />
          </button>
        </div>

        <div className="sidebar-user">
          <div className="user-avatar"><span>{(user.name || "ک").slice(0, 1)}</span></div>
          {!collapsed && <div className="min-w-0 flex-1"><p className="truncate font-semibold">{user.name}</p><p className="truncate text-xs text-slate-400" dir="ltr">{user.username}</p></div>}
          {!collapsed && <span className={cn("sidebar-role", isPrivileged && "sidebar-role-admin")}>{ROLE_LABELS[user.role] || user.role}</span>}
        </div>

        <nav className="sidebar-nav">
          {menuSections.map((section) => {
            const visibleItems = section.items.filter((item) => permissions.includes(item.permission as PermissionKey));
            if (visibleItems.length === 0) return null;
            return (
              <section key={section.label} className="sidebar-nav-section">
                {!collapsed && <p className="sidebar-section-label">{section.label}</p>}
                {visibleItems.map((item) => {
                  const Icon = item.icon;
                  const active = item.href === "/dashboard" || item.href === "/dashboard/admin"
                    ? pathname === item.href
                    : pathname === item.href || pathname.startsWith(`${item.href}/`);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={onCloseMobile}
                      className={cn("sidebar-link", active && "sidebar-link-active")}
                      title={collapsed ? item.label : undefined}
                      aria-current={active ? "page" : undefined}
                    >
                      <Icon className="sidebar-link-icon" />
                      {!collapsed && <span>{item.label}</span>}
                      {active && <span className="sidebar-active-mark" />}
                    </Link>
                  );
                })}
              </section>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          {canCreate && (
            <Link href="/dashboard/items/new" onClick={onCloseMobile} className={cn("sidebar-create-button", collapsed && "sidebar-create-collapsed")} title={collapsed ? "درخواست جدید" : undefined}>
              <Plus className="h-4 w-4" />{!collapsed && <span>درخواست جدید</span>}
            </Link>
          )}
          {permissions.includes("permissions.manage") && !collapsed && (
            <div className="sidebar-security-note"><ShieldCheck size={14} /><span>دسترسی امن و کنترل‌شده</span></div>
          )}
          <button onClick={() => void handleLogout()} className="sidebar-logout" title={collapsed ? "خروج از حساب" : undefined}>
            <LogOut className="h-4 w-4" />{!collapsed && <span>خروج از حساب</span>}
          </button>
          {!collapsed && <p className="sidebar-version">SMART WAREHOUSE · SECURE WORKSPACE</p>}
        </div>
      </aside>
    </>
  );
}
