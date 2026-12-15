"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Circle, RefreshCw, Wifi, WifiOff, Monitor, Clock3 } from "lucide-react";
import { ROLE_LABELS } from "@/lib/permissions";

export interface OnlineUserRow {
  id: string; username: string; name: string; role: string;
  lastSeenAt: string | null; online: boolean; activeSessions: number; devices: string[];
  lastHeartbeatAt: string | null; lastAction: string | null; lastActionAt: string | null;
}
function formatDate(value: string | null) {
  if (!value) return "هرگز";
  return new Intl.DateTimeFormat("fa-IR", { dateStyle: "short", timeStyle: "medium" }).format(new Date(value));
}

export default function OnlineUsersClient({ initialUsers, canViewAudit }: { initialUsers: OnlineUserRow[]; canViewAudit: boolean }) {
  const [users, setUsers] = useState(initialUsers);
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const online = users.filter((user) => user.online);
  const offline = users.filter((user) => !user.online);

  const refresh = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const response = await fetch("/api/admin/online", { cache: "no-store" });
      if (!response.ok) throw new Error(response.status === 403 ? "اجازه مشاهده وضعیت کاربران را ندارید." : "دریافت وضعیت کاربران ناموفق بود.");
      const data = await response.json();
      if (Array.isArray(data.users)) { setUsers(data.users); setUpdatedAt(data.serverTime || new Date().toISOString()); }
    } catch (e) {
      setError(e instanceof Error ? e.message : "ارتباط با سرور برقرار نشد.");
    } finally { setLoading(false); }
  }, []);

  useEffect(() => {
    setUpdatedAt(new Date().toISOString());
    const timer = window.setInterval(() => void refresh(), 15_000);
    const onFocus = () => void refresh();
    window.addEventListener("focus", onFocus);
    return () => { window.clearInterval(timer); window.removeEventListener("focus", onFocus); };
  }, [refresh]);

  const renderRows = (rows: OnlineUserRow[]) => (
    <div className="overflow-x-auto">
      <table className="data-table w-full text-sm">
        <thead><tr><th>وضعیت</th><th>کاربر</th><th>نقش</th><th>نشست فعال</th><th>دستگاه</th><th>آخرین heartbeat</th><th>آخرین اقدام</th>{canViewAudit && <th>گزارش</th>}</tr></thead>
        <tbody>
          {rows.map((user) => (
            <tr key={user.id}>
              <td><span className={user.online ? "status-pill status-online" : "status-pill status-offline"}><Circle className="h-2 w-2 fill-current"/>{user.online ? "آنلاین" : "آفلاین"}</span></td>
              <td><div className="font-semibold" style={{color:"var(--ink)"}}>{user.name}</div><div className="text-xs font-mono" dir="ltr" style={{color:"var(--muted)"}}>{user.username}</div></td>
              <td><span className="role-pill">{ROLE_LABELS[user.role] || user.role}</span></td>
              <td><span className="inline-flex items-center gap-1"><Monitor size={14}/>{user.activeSessions.toLocaleString("fa-IR")}</span></td>
              <td><div className="text-xs space-y-1">{user.devices.length ? user.devices.map((device)=><div key={device}>{device}</div>) : "—"}</div></td>
              <td className="whitespace-nowrap"><div>{formatDate(user.lastHeartbeatAt || user.lastSeenAt)}</div><div className="text-[10px]" style={{color:"var(--muted)"}}>{user.online ? "lease معتبر" : "نشست فعال ندارد"}</div></td>
              <td><div className="font-medium">{user.lastAction || "بدون اقدام ثبت‌شده"}</div><div className="text-xs" style={{color:"var(--muted)"}}>{formatDate(user.lastActionAt)}</div></td>
              {canViewAudit && <td><Link href={`/dashboard/admin/activity?userId=${encodeURIComponent(user.id)}`} className="text-xs font-semibold" style={{color:"var(--brand)"}}>مشاهده سوابق</Link></td>}
            </tr>
          ))}
          {rows.length === 0 && <tr><td colSpan={canViewAudit ? 8 : 7} className="py-10 text-center" style={{color:"var(--muted)"}}>کاربری در این بخش وجود ندارد.</td></tr>}
        </tbody>
      </table>
    </div>
  );

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="stat-card"><div className="stat-icon stat-icon-green"><Wifi/></div><div><p>آنلاین</p><strong>{online.length.toLocaleString("fa-IR")}</strong></div></div>
        <div className="stat-card"><div className="stat-icon stat-icon-slate"><WifiOff/></div><div><p>آفلاین</p><strong>{offline.length.toLocaleString("fa-IR")}</strong></div></div>
        <div className="stat-card"><div className="stat-icon stat-icon-blue"><Monitor/></div><div><p>نشست‌های فعال</p><strong>{online.reduce((sum,user)=>sum+user.activeSessions,0).toLocaleString("fa-IR")}</strong></div></div>
      </div>
      <div className="surface-card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 p-5 border-b" style={{borderColor:"var(--line)"}}>
          <div><h2 className="font-bold">وضعیت نشست‌های کاربران</h2><p className="text-xs mt-1" style={{color:"var(--muted)"}}>heartbeat هر ۲۵ ثانیه؛ نشست پس از ۹۰ ثانیه بدون heartbeat معتبر، آفلاین می‌شود. به‌روزرسانی فهرست هر ۱۵ ثانیه.</p></div>
          <button onClick={()=>void refresh()} disabled={loading} className="btn-secondary"><RefreshCw className={`h-4 w-4 ${loading?"animate-spin":""}`}/> بروزرسانی</button>
        </div>
        <div className="p-5 space-y-6">
          {error && <div className="rounded-lg p-3 text-sm text-rose-700 bg-rose-50">{error}</div>}
          <section><div className="flex items-center gap-2 mb-3"><span className="status-dot bg-emerald-500"/><h3 className="font-semibold">کاربران آنلاین ({online.length.toLocaleString("fa-IR")})</h3></div>{renderRows(online)}</section>
          <section><div className="flex items-center gap-2 mb-3"><span className="status-dot bg-slate-400"/><h3 className="font-semibold">کاربران آفلاین ({offline.length.toLocaleString("fa-IR")})</h3></div>{renderRows(offline)}</section>
          <p className="text-xs flex justify-end items-center gap-1" style={{color:"var(--muted)"}}><Clock3 size={13}/> آخرین بروزرسانی: {formatDate(updatedAt)}</p>
        </div>
      </div>
    </div>
  );
}
