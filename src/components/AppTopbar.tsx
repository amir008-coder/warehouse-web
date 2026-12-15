"use client";

import { useMemo, useState, type ChangeEvent, type FormEvent } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import { Bell, Menu, Moon, Search, Sun, Plus } from "lucide-react";
import { useTheme } from "@/components/ThemeProvider";
import type { PermissionKey } from "@/lib/permissions";

interface AppTopbarProps {
  user: { name: string; role: string };
  permissions: PermissionKey[];
  onOpenMobileMenu: () => void;
}

const pageLabels: Record<string, { title: string; subtitle: string }> = {
  "/dashboard": { title: "داشبورد هوشمند", subtitle: "نمای کلی درخواست‌ها و عملیات ثبت‌شده" },
  "/dashboard/items": { title: "درخواست‌های کالا", subtitle: "مدیریت و پیگیری درخواست‌های ثبت‌شده" },
  "/dashboard/items/new": { title: "ثبت درخواست جدید", subtitle: "چند قلم کالا و مشخصات دلخواه را در یک درخواست ثبت کنید" },
  "/dashboard/assistant": { title: "دستیار هوشمند", subtitle: "پاسخ به پرسش‌ها بر اساس اطلاعات مجاز سامانه" },
  "/dashboard/archive": { title: "بایگانی", subtitle: "مشاهده درخواست‌های تکمیل‌شده" },
  "/dashboard/stats": { title: "آمار و گزارش‌ها", subtitle: "گزارش عملکرد درخواست‌ها و تحویل‌ها" },
  "/dashboard/users": { title: "مدیریت کاربران", subtitle: "مدیریت حساب‌ها و وضعیت کاربران" },
  "/dashboard/admin": { title: "تنظیمات و پشتیبان", subtitle: "تنظیمات مدیریتی و پشتیبان‌گیری" },
  "/dashboard/admin/online": { title: "کاربران آنلاین", subtitle: "نمایش وضعیت حضور و آخرین فعالیت کاربران" },
  "/dashboard/admin/activity": { title: "گزارش فعالیت‌ها", subtitle: "ردیابی رویدادهای ثبت‌شده در سامانه" },
  "/dashboard/admin/permissions": { title: "نقش و دسترسی‌ها", subtitle: "مدیریت مجوزهای حساب‌های کاربری" },
};

export default function AppTopbar({ user, permissions, onOpenMobileMenu }: AppTopbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const [query, setQuery] = useState("");
  const canSearchItems = permissions.includes("items.view");
  const canCreate = permissions.includes("items.create");
  const page = useMemo(() => {
    if (!pathname) return pageLabels["/dashboard"];
    if (pageLabels[pathname]) return pageLabels[pathname];
    if (pathname.startsWith("/dashboard/items/")) return { title: "جزئیات درخواست", subtitle: "مشاهده اطلاعات و سوابق تحویل" };
    return { title: "فضای کاری", subtitle: "سامانه مدیریت هوشمند انبار" };
  }, [pathname]);

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = query.trim();
    if (!value || !canSearchItems) return;
    router.push(`/dashboard/items?q=${encodeURIComponent(value)}`);
    setQuery("");
  }

  return (
    <header className="app-topbar">
      <div className="topbar-heading">
        <button type="button" className="topbar-mobile-menu lg:hidden" onClick={onOpenMobileMenu} aria-label="باز کردن منو">
          <Menu size={20} />
        </button>
        <div className="topbar-title-wrap">
          <div className="topbar-eyebrow">SMART WAREHOUSE / WORKSPACE</div>
          <h1>{page.title}</h1>
          <p>{page.subtitle}</p>
        </div>
      </div>

      <div className="topbar-actions">
        {canSearchItems && (
          <form className="topbar-search hidden md:flex" onSubmit={handleSearch} role="search">
            <Search size={17} />
            <input value={query} onChange={(event: ChangeEvent<HTMLInputElement>) => setQuery(event.target.value)} placeholder="جست‌وجو در درخواست‌ها..." aria-label="جست‌وجو در درخواست‌ها" />
            <kbd>Enter</kbd>
          </form>
        )}
        {canCreate && (
          <Link href="/dashboard/items/new" className="topbar-primary-action" aria-label="ثبت درخواست جدید" title="ثبت درخواست جدید">
            <Plus size={17} /><span className="hidden xl:inline">درخواست جدید</span>
          </Link>
        )}
        {permissions.includes("audit.view") && (
          <Link href="/dashboard/admin/activity" className="topbar-icon-button" aria-label="گزارش فعالیت‌ها" title="گزارش فعالیت‌ها">
            <Bell size={18} />
          </Link>
        )}
        <button type="button" className="topbar-icon-button" onClick={toggleTheme} aria-label={theme === "dark" ? "فعال‌کردن حالت روشن" : "فعال‌کردن حالت تاریک"} title={theme === "dark" ? "حالت روشن" : "حالت تاریک"}>
          {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
        </button>
        <div className="topbar-user hidden sm:flex" title={user.name}>
          <span className="topbar-user-avatar">{(user.name || "ک").slice(0, 1)}</span>
          <span className="topbar-user-name">{user.name}</span>
        </div>
      </div>
    </header>
  );
}
