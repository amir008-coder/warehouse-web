"use client";

import { useState } from "react";
import { signOut } from "next-auth/react";
import { KeyRound, Loader2 } from "lucide-react";

export default function ChangePasswordForm() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const response = await fetch("/api/account/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword, confirmPassword }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "تغییر رمز ناموفق بود");
      await signOut({ callbackUrl: "/login?passwordChanged=1" });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "ارتباط با سرور برقرار نشد.");
      setLoading(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <label className="field-label block">رمز فعلی
        <input type="password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} className="neu-input mt-2" autoComplete="current-password" required dir="ltr" />
      </label>
      <label className="field-label block">رمز جدید (حداقل ۱۲ کاراکتر)
        <input type="password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} className="neu-input mt-2" autoComplete="new-password" minLength={12} maxLength={128} required dir="ltr" />
      </label>
      <label className="field-label block">تکرار رمز جدید
        <input type="password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} className="neu-input mt-2" autoComplete="new-password" minLength={12} maxLength={128} required dir="ltr" />
      </label>
      {error && <div className="notice notice-error">{error}</div>}
      <button type="submit" disabled={loading} className="btn-primary w-full">
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
        ثبت رمز جدید
      </button>
      <p className="text-xs text-slate-500">پس از تغییر رمز، یک‌بار خارج می‌شوید و باید با رمز جدید دوباره وارد شوید.</p>
    </form>
  );
}
