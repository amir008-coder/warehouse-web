"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Ban, CheckCircle2, Loader2 } from "lucide-react";

export default function DeleteUserButton({ userId, username, isActive }: { userId: string; username: string; isActive: boolean }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const changeStatus = async () => {
    if (isActive && !confirm(`حساب «${username}» غیرفعال شود؟ سوابق و گزارش فعالیت او حفظ می‌شود.`)) return;
    setLoading(true); setError("");
    try {
      const response = await fetch("/api/admin/users", {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: userId, isActive: !isActive }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "تغییر وضعیت انجام نشد");
      router.refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "خطای ارتباط با سرور");
    } finally { setLoading(false); }
  };

  return <div className="space-y-1">
    <button onClick={() => void changeStatus()} disabled={loading} className={`inline-flex items-center gap-1.5 text-xs font-semibold ${isActive ? "text-rose-600 hover:text-rose-800" : "text-emerald-700 hover:text-emerald-900"}`}>
      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : isActive ? <Ban className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}
      {isActive ? "غیرفعال‌سازی" : "فعال‌سازی"}
    </button>
    {error && <p className="text-[10px] text-rose-600">{error}</p>}
  </div>;
}
