"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Trash2 } from "lucide-react";

export default function DeleteItemButton({ itemId, requestNumber }: { itemId: number; requestNumber: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const remove = async () => {
    if (!confirm(`درخواست «${requestNumber}» حذف شود؟ این عملیات فقط برای درخواست بدون تحویل مجاز است و در گزارش فعالیت ثبت خواهد شد.`)) return;
    setLoading(true); setError("");
    try {
      const response = await fetch(`/api/items?id=${itemId}`, { method: "DELETE" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "حذف انجام نشد");
      router.push("/dashboard/items");
      router.refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "خطای ارتباط با سرور");
    } finally { setLoading(false); }
  };

  return <div className="space-y-2">
    <button onClick={() => void remove()} disabled={loading} className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-semibold text-rose-700 hover:bg-rose-100">
      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />} حذف درخواست
    </button>
    {error && <p className="text-xs text-rose-600">{error}</p>}
  </div>;
}
