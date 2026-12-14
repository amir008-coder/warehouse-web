"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Circle, RefreshCw, Wifi, WifiOff } from "lucide-react";
import { ROLE_LABELS } from "@/lib/permissions";

export interface OnlineUserRow {
  id: string;
  username: string;
  name: string;
  role: string;
  lastSeenAt: string | null;
  online: boolean;
  lastAction: string | null;
  lastActionAt: string | null;
}

function formatDate(value: string | null) {
  if (!value) return "هرگز";
  return new Intl.DateTimeFormat("fa-IR", {
    dateStyle: "short",
    timeStyle: "medium",
  }).format(new Date(value));
}

export default function OnlineUsersClient({ initialUsers, canViewAudit }: { initialUsers: OnlineUserRow[]; canViewAudit: boolean }) {
  const [users, setUsers] = useState(initialUsers);
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const online = users.filter((user) => user.online);
  const offline = users.filter((user) => !user.online);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/admin/online", { cache: "no-store" });
      if (response.ok) {
        const data = await response.json();
        if (Array.isArray(data.users)) {
          setUsers(data.users);
          setUpdatedAt(new Date().toISOString());
        }
      }
    } catch {
      // Keep the last known presence state during a temporary network issue.
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setUpdatedAt(new Date().toISOString());
    const timer = window.setInterval(() => void refresh(), 30_000);
    return () => window.clearInterval(timer);
  }, [refresh]);

  const renderRows = (rows: OnlineUserRow[]) => (
    <div className="overflow-x-auto">
      <table className="data-table w-full text-sm">
        <thead>
          <tr>
            <th>وضعیت</th><th>نام و نام کاربری</th><th>نقش</th><th>آخرین حضور</th><th>آخرین اقدام ثبت‌شده</th>{canViewAudit && <th>گزارش</th>}
          </tr>
        </thead>
        <tbody>
          {rows.map((user) => (
            <tr key={user.id}>
              <td>
                <span className={user.online ? "status-pill status-online" : "status-pill status-offline"}>
                  <Circle className="h-2 w-2 fill-current" />{user.online ? "آنلاین" : "آفلاین"}
                </span>
              </td>
              <td>
                <div className="font-semibold text-slate-800">{user.name}</div>
                <div className="text-xs text-slate-500 font-mono" dir="ltr">{user.username}</div>
              </td>
              <td><span className="role-pill">{ROLE_LABELS[user.role] || user.role}</span></td>
              <td className="whitespace-nowrap text-slate-600">{formatDate(user.lastSeenAt)}</td>
              <td>
                <div className="font-medium text-slate-700">{user.lastAction || "هنوز فعالیتی ثبت نشده"}</div>
                <div className="text-xs text-slate-500">{formatDate(user.lastActionAt)}</div>
              </td>
              {canViewAudit && <td><Link href={`/dashboard/admin/activity?userId=${encodeURIComponent(user.id)}`} className="text-xs font-semibold text-blue-700 hover:text-blue-900">مشاهده سوابق</Link></td>}
            </tr>
          ))}
          {rows.length === 0 && <tr><td colSpan={canViewAudit ? 6 : 5} className="py-10 text-center text-slate-500">کاربری در این بخش وجود ندارد.</td></tr>}
        </tbody>
      </table>
    </div>
  );

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="stat-card"><div className="stat-icon stat-icon-green"><Wifi /></div><div><p>آنلاین</p><strong>{online.length.toLocaleString("fa-IR")}</strong></div></div>
        <div className="stat-card"><div className="stat-icon stat-icon-slate"><WifiOff /></div><div><p>آفلاین</p><strong>{offline.length.toLocaleString("fa-IR")}</strong></div></div>
        <div className="stat-card"><div className="stat-icon stat-icon-blue"><Circle /></div><div><p>کل کاربران فعال</p><strong>{users.length.toLocaleString("fa-IR")}</strong></div></div>
      </div>

      <div className="surface-card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 p-5 border-b border-slate-100">
          <div><h2 className="font-bold text-slate-800">وضعیت کاربران</h2><p className="text-xs text-slate-500 mt-1">به‌روزرسانی خودکار هر ۳۰ ثانیه؛ مهلت تشخیص آنلاین بودن ۹۰ ثانیه است.</p></div>
          <button onClick={() => void refresh()} disabled={loading} className="btn-secondary"><RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} /> بروزرسانی</button>
        </div>
        <div className="p-5 space-y-6">
          <section><div className="flex items-center gap-2 mb-3"><span className="status-dot bg-emerald-500"/><h3 className="font-semibold">کاربران آنلاین ({online.length.toLocaleString("fa-IR")})</h3></div>{renderRows(online)}</section>
          <section><div className="flex items-center gap-2 mb-3"><span className="status-dot bg-slate-400"/><h3 className="font-semibold">کاربران آفلاین ({offline.length.toLocaleString("fa-IR")})</h3></div>{renderRows(offline)}</section>
          <p className="text-xs text-slate-400 text-left">آخرین بروزرسانی: {formatDate(updatedAt)}</p>
        </div>
      </div>
    </div>
  );
}
