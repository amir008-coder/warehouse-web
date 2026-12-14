"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2, RotateCcw, Save, ShieldCheck, UserRound } from "lucide-react";
import { ALL_PERMISSIONS, PERMISSION_GROUPS, ROLE_LABELS, ASSIGNABLE_ROLES, resolvePermissions } from "@/lib/permissions";

interface ManagedUser {
  id: string;
  name: string;
  username: string;
  role: string;
  isActive: boolean;
  permissions: string;
}

function customPermissions(value: string): string[] | null {
  if (value === "null") return null;
  try {
    const parsed: unknown = JSON.parse(value || "null");
    return Array.isArray(parsed) ? [...new Set(parsed.filter((key): key is string => typeof key === "string" && ALL_PERMISSIONS.includes(key as never)))] : [];
  } catch {
    return [];
  }
}

export default function PermissionManager({ users, currentUserId, isSuperAdmin }: { users: ManagedUser[]; currentUserId: string; isSuperAdmin: boolean }) {
  const router = useRouter();
  const firstEditable = users.find((user) => user.id !== currentUserId && user.role !== "SUPER_ADMIN" && (isSuperAdmin || user.role !== "ADMIN"))
    ?? users.find((user) => user.id !== currentUserId && user.role !== "SUPER_ADMIN")
    ?? users[0];
  const [selectedId, setSelectedId] = useState(firstEditable?.id ?? "");
  const selected = users.find((user) => user.id === selectedId);
  const initialCustom = selected ? customPermissions(selected.permissions) : null;
  const normalizedRole = (value: string) => value === "USER" ? "REQUESTER" : value;
  const [role, setRole] = useState(selected ? normalizedRole(selected.role) : "REQUESTER");
  const [inheritRole, setInheritRole] = useState(initialCustom === null);
  const [granted, setGranted] = useState<string[]>(initialCustom ?? (selected ? resolvePermissions(selected.role) : []));
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const isSelf = selected?.id === currentUserId;

  const selectedCount = useMemo(() => granted.length, [granted]);
  const editable = Boolean(selected && !isSelf && selected.role !== "SUPER_ADMIN" && (selected.role !== "ADMIN" || isSuperAdmin));

  const selectUser = (id: string) => {
    const next = users.find((user) => user.id === id);
    if (!next) return;
    const custom = customPermissions(next.permissions);
    setSelectedId(id);
    setRole(normalizedRole(next.role));
    setInheritRole(custom === null);
    setGranted(custom ?? resolvePermissions(next.role));
    setMessage("");
    setError("");
  };

  const togglePermission = (key: string) => {
    setInheritRole(false);
    setGranted((current) => current.includes(key) ? current.filter((entry) => entry !== key) : [...current, key]);
  };

  const changeRole = (nextRole: string) => {
    setRole(nextRole);
    if (inheritRole) setGranted(resolvePermissions(nextRole));
  };

  const save = async () => {
    if (!selected || isSelf) return;
    setSaving(true); setMessage(""); setError("");
    try {
      const response = await fetch("/api/admin/permissions", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: selected.id, role, permissions: inheritRole ? null : granted }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "ذخیره دسترسی‌ها ناموفق بود");
      setMessage("تغییرات دسترسی با موفقیت ذخیره شد.");
      router.refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "خطای ارتباط با سرور");
    } finally {
      setSaving(false);
    }
  };

  const reset = () => {
    if (!selected) return;
    setInheritRole(true);
    setGranted(resolvePermissions(role));
    setMessage("دسترسی‌ها به پیش‌فرض نقش برمی‌گردند؛ برای اعمال، ذخیره را بزنید.");
    setError("");
  };

  if (!selected) return <div className="surface-card p-8 text-center text-slate-500">هنوز کاربری برای تنظیم دسترسی وجود ندارد.</div>;

  return (
    <div className="grid grid-cols-1 xl:grid-cols-[300px_minmax(0,1fr)] gap-5">
      <aside className="surface-card p-4 h-fit">
        <h2 className="font-bold text-slate-800 px-2 mb-3">انتخاب کاربر</h2>
        <div className="space-y-1">
          {users.map((user) => (
            <button key={user.id} type="button" onClick={() => selectUser(user.id)} className={`w-full text-right p-3 rounded-xl transition ${selectedId === user.id ? "bg-blue-50 ring-1 ring-blue-200" : "hover:bg-slate-50"}`}>
              <div className="flex items-center gap-3">
                <span className="user-avatar"><UserRound className="h-4 w-4" /></span>
                <span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-slate-800 truncate">{user.name}</span><span className="block text-xs text-slate-500" dir="ltr">{user.username}</span></span>
                {!user.isActive && <span className="text-[10px] text-rose-600">غیرفعال</span>}
              </div>
            </button>
          ))}
        </div>
      </aside>

      <section className="surface-card overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3"><div className="page-heading-icon"><ShieldCheck /></div><div><h2 className="font-bold text-slate-800">تنظیم دسترسی‌ها</h2><p className="text-xs text-slate-500 mt-1">{selected.name} · {selected.username}</p></div></div>
          <span className="role-pill">{ROLE_LABELS[role] || role}</span>
        </div>

        <div className="p-5 space-y-5">
          {isSelf && <div className="notice notice-info">برای جلوگیری از قفل‌شدن حساب مدیر، دسترسی حسابی که اکنون با آن وارد شده‌اید از این صفحه قابل تغییر نیست.</div>}
          {selected.role === "SUPER_ADMIN" && <div className="notice notice-info">حساب مدیر ارشد همیشه همه دسترسی‌ها را دارد و قابل ویرایش نیست.</div>}
          {selected.role === "ADMIN" && !isSuperAdmin && <div className="notice notice-info">حساب مدیر سیستم فقط توسط مدیر ارشد قابل تغییر است.</div>}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="field-label">نقش پایه
              <select value={role} onChange={(event) => changeRole(event.target.value)} disabled={!editable} className="neu-input mt-2">
                {ASSIGNABLE_ROLES.filter((item) => item !== "ADMIN" || isSuperAdmin).map((item) => <option key={item} value={item}>{ROLE_LABELS[item]}</option>)}
              </select>
            </label>
            <div className="permission-mode">
              <label className="flex items-start gap-3 cursor-pointer">
                <input type="checkbox" checked={inheritRole} disabled={!editable} onChange={(event) => { setInheritRole(event.target.checked); if (event.target.checked) setGranted(resolvePermissions(role)); }} className="mt-1 h-4 w-4 accent-blue-600" />
                <span><strong className="block text-sm text-slate-800">استفاده از دسترسی‌های پیش‌فرض نقش</strong><small className="text-slate-500">با تغییر نقش، مجوزها به‌صورت خودکار تغییر می‌کنند.</small></span>
              </label>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="font-bold text-slate-800">مجوزهای جزئی</h3><p className="text-xs text-slate-500 mt-1">{selectedCount.toLocaleString("fa-IR")} مجوز فعال از {ALL_PERMISSIONS.length.toLocaleString("fa-IR")}</p></div><button type="button" disabled={!editable} onClick={reset} className="btn-secondary"><RotateCcw className="h-4 w-4"/> بازگشت به پیش‌فرض نقش</button></div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {PERMISSION_GROUPS.map((group) => (
              <div key={group.title} className="permission-group">
                <h4 className="font-semibold text-sm text-slate-800 mb-3">{group.title}</h4>
                <div className="space-y-3">
                  {group.permissions.map((permission) => (
                    <label key={permission.key} className="flex items-center gap-3 text-sm text-slate-700 cursor-pointer">
                      <input type="checkbox" checked={granted.includes(permission.key)} disabled={inheritRole || !editable} onChange={() => togglePermission(permission.key)} className="h-4 w-4 accent-blue-600 rounded" />
                      <span>{permission.label}</span>
                      {granted.includes(permission.key) && <Check className="mr-auto h-4 w-4 text-emerald-600" />}
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {message && <div className="notice notice-success">{message}</div>}
          {error && <div className="notice notice-error">{error}</div>}
          <div className="flex justify-end border-t border-slate-100 pt-4"><button type="button" disabled={saving || !editable} onClick={() => void save()} className="btn-primary">{saving ? <Loader2 className="h-4 w-4 animate-spin"/> : <Save className="h-4 w-4"/>} ذخیره دسترسی‌ها</button></div>
        </div>
      </section>
    </div>
  );
}
