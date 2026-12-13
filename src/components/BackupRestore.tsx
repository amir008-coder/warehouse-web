"use client";

import { useState, useRef } from "react";
import { Download, Upload, Loader2, CheckCircle, AlertCircle } from "lucide-react";

function getErrorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

export default function BackupRestore() {
  const [loadingBackup, setLoadingBackup] = useState(false);
  const [loadingRestore, setLoadingRestore] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleBackup = async () => {
    setLoadingBackup(true);
    setMessage(null);
    try {
      const res = await fetch("/api/admin/backup");
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "خطا در تهیه پشتیبان");
      }

      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      const date = new Date().toISOString().slice(0, 10);
      a.download = `warehouse-backup-${date}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);

      setMessage({ type: "success", text: "پشتیبان با موفقیت دانلود شد" });
    } catch (err: unknown) {
      setMessage({ type: "error", text: getErrorMessage(err, "خطا در تهیه پشتیبان") });
    } finally {
      setLoadingBackup(false);
    }
  };

  const handleRestore = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.name.endsWith(".json")) {
      setMessage({ type: "error", text: "فقط فایل‌های JSON پشتیبانی می‌شوند" });
      return;
    }

    const confirmed = window.confirm(
      "هشدار: بازیابی پشتیبان تمام داده‌های فعلی را جایگزین می‌کند.\nآیا مطمئن هستید؟"
    );
    if (!confirmed) {
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    setLoadingRestore(true);
    setMessage(null);

    try {
      const text = await file.text();
      const data = JSON.parse(text);

      const res = await fetch("/api/admin/restore", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      const result = await res.json();
      if (!res.ok) {
        throw new Error(result.error || "خطا در بازیابی");
      }

      setMessage({
        type: "success",
        text: `بازیابی موفق: ${result.items || 0} درخواست و ${result.deliveries || 0} تحویل`,
      });

      // Refresh after short delay
      setTimeout(() => window.location.reload(), 1500);
    } catch (err: unknown) {
      setMessage({ type: "error", text: getErrorMessage(err, "فایل نامعتبر است") });
    } finally {
      setLoadingRestore(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Backup */}
        <button
          onClick={handleBackup}
          disabled={loadingBackup}
          className="neu-btn flex items-center justify-center gap-3 py-4 px-6 text-[#2c3e50]"
        >
          {loadingBackup ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              در حال تهیه پشتیبان...
            </>
          ) : (
            <>
              <Download className="w-5 h-5 text-[#2ecc71]" />
              دانلود پشتیبان
            </>
          )}
        </button>

        {/* Restore */}
        <label className="neu-btn flex items-center justify-center gap-3 py-4 px-6 text-[#2c3e50] cursor-pointer">
          {loadingRestore ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              در حال بازیابی...
            </>
          ) : (
            <>
              <Upload className="w-5 h-5 text-[#e74c3c]" />
              بازیابی از فایل
            </>
          )}
          <input
            ref={fileInputRef}
            type="file"
            accept=".json"
            onChange={handleRestore}
            className="hidden"
            disabled={loadingRestore}
          />
        </label>
      </div>

      {message && (
        <div
          className={`neu-inset p-4 flex items-center gap-3 text-sm ${
            message.type === "success" ? "text-[#2ecc71]" : "text-[#e74c3c]"
          }`}
        >
          {message.type === "success" ? (
            <CheckCircle className="w-5 h-5 flex-shrink-0" />
          ) : (
            <AlertCircle className="w-5 h-5 flex-shrink-0" />
          )}
          {message.text}
        </div>
      )}

      <div className="text-xs text-[#7f8c8d] space-y-1">
        <p>• فایل پشتیبان به صورت JSON دانلود می‌شود و شامل تمام درخواست‌ها و تحویل‌هاست.</p>
        <p>• بازیابی باعث جایگزینی کامل داده‌های فعلی می‌شود. قبل از بازیابی حتماً پشتیبان بگیرید.</p>
      </div>
    </div>
  );
}
