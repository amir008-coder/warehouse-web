"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import {
  LayoutDashboard,
  Package,
  Archive,
  BarChart3,
  Users,
  LogOut,
  Plus,
  Shield,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface SidebarProps {
  user: {
    name?: string | null;
    role?: string;
    username?: string;
  };
}

const menuItems = [
  { href: "/dashboard", label: "داشبورد", icon: LayoutDashboard },
  { href: "/dashboard/items", label: "درخواست‌ها", icon: Package },
  { href: "/dashboard/archive", label: "بایگانی", icon: Archive },
  { href: "/dashboard/stats", label: "آمار مصرف", icon: BarChart3 },
  { href: "/dashboard/admin", label: "پنل ادمین", icon: Shield, adminOnly: true },
  { href: "/dashboard/users", label: "کاربران", icon: Users, adminOnly: true },
];

export default function Sidebar({ user }: SidebarProps) {
  const pathname = usePathname();
  const isAdmin = user.role === "ADMIN";

  return (
    <aside className="w-64 neu m-4 p-4 flex flex-col h-[calc(100vh-2rem)] sticky top-4">
      <div className="mb-8 text-center">
        <div className="neu-sm inline-flex p-3 mb-3">
          <Package className="w-8 h-8 text-[#4a90d9]" />
        </div>
        <h2 className="font-bold text-lg">مدیریت انبار</h2>
        <p className="text-xs text-[#7f8c8d] mt-1">{user.name}</p>
        <span
          className={cn(
            "inline-block mt-2 text-xs px-3 py-1 rounded-full",
            isAdmin ? "bg-blue-100 text-blue-700" : "bg-gray-100 text-gray-600"
          )}
        >
          {isAdmin ? "مدیر سیستم" : "کاربر"}
        </span>
      </div>

      <nav className="flex-1 space-y-2">
        {menuItems
          .filter((item) => !item.adminOnly || isAdmin)
          .map((item) => {
            const Icon = item.icon;
            const active =
              pathname === item.href ||
              (item.href !== "/dashboard" && pathname.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 px-4 py-3 rounded-xl transition-all",
                  active
                    ? "neu-inset text-[#4a90d9] font-medium"
                    : "hover:neu-sm text-[#2c3e50]"
                )}
              >
                <Icon className="w-5 h-5" />
                {item.label}
              </Link>
            );
          })}
      </nav>

      <div className="space-y-2 mt-4">
        <Link
          href="/dashboard/items/new"
          className="neu-btn-primary flex items-center justify-center gap-2 py-3 w-full"
        >
          <Plus className="w-5 h-5" />
          درخواست جدید
        </Link>

        <button
          onClick={() => signOut({ callbackUrl: "/login" })}
          className="neu-btn flex items-center justify-center gap-2 py-3 w-full text-[#e74c3c]"
        >
          <LogOut className="w-5 h-5" />
          خروج
        </button>
      </div>
    </aside>
  );
}
