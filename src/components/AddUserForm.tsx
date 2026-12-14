"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, UserPlus } from "lucide-react";
import { ASSIGNABLE_ROLES, ROLE_LABELS } from "@/lib/permissions";

export default function AddUserForm({ canManageRoles, isSuperAdmin }: { canManageRoles: boolean; isSuperAdmin: boolean }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({ username: "", password: "", name: "", role: "REQUESTER" });

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault(); setError(""); setLoading(true);
    try {
      const response = await fetch("/api/admin/users", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "ایجاد کاربر ناموفق بود");
      setForm({ username: "", password: "", name: "", role: "REQUESTER" });
      router.refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "خطای ارتباط با سرور");
    } finally { setLoading(false); }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <label className="field-label">نام و نام خانوادگی
          <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="neu-input mt-2" required minLength={2} maxLength={80} placeholder="مثلاً علی رضایی" />
        </label>
        <label className="field-label">نام کاربری
          <input value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} className="neu-input mt-2" required minLength={3} maxLength={32} dir="ltr" placeholder="username" />
        </label>
        <label className="field-label">رمز اولیه (حداقل ۱۰ کاراکتر؛ تغییر اجباری در ورود اول)
          <input value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="neu-input mt-2" type="password" required minLength={10} dir="ltr" autoComplete="new-password" />
        </label>
        <label className="field-label">نقش پایه
          <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} className="neu-input mt-2">
            {ASSIGNABLE_ROLES.filter((role) => role !== "ADMIN" || isSuperAdmin).filter((role) => canManageRoles || role === "REQUESTER").map((role) => <option key={role} value={role}>{ROLE_LABELS[role]}</option>)}
          </select>
        </label>
      </div>
      {error && <div className="notice notice-error">{error}</div>}
      <button type="submit" disabled={loading} className="btn-primary">{loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4" />} ایجاد حساب کاربری</button>
      <p className="text-xs text-slate-500">{canManageRoles ? (isSuperAdmin ? "پس از ایجاد حساب، نقش پایه و مجوزهای اختصاصی آن را از بخش «نقش و دسترسی‌ها» تنظیم کنید." : "مدیر سیستم می‌تواند نقش‌های عادی را تعیین کند؛ ایجاد مدیر سیستم فقط در اختیار مدیر ارشد است.") : "حساب جدید با نقش درخواست‌کننده ساخته می‌شود؛ برای نقش یا دسترسی‌های دیگر با مدیر سیستم تماس بگیرید."}</p>
    </form>
  );
}
