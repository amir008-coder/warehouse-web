"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { ArrowLeft, KeyRound, Loader2, Package, UserRound } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const result = await signIn("credentials", {
        username: username.trim(),
        password,
        redirect: false,
      });

      if (result?.error) {
        setError("نام کاربری یا رمز عبور صحیح نیست.");
        setLoading(false);
        return;
      }

      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("ارتباط با سرور برقرار نشد. دوباره تلاش کنید.");
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-[440px]">
        <section className="surface-card p-7 sm:p-9">
          <div className="flex flex-col items-center text-center mb-8">
            <div className="brand-mark !w-16 !h-16 !rounded-[20px] mb-5"><Package className="h-8 w-8" /></div>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-800">سامانه مدیریت انبار</h1>
            <p className="text-sm text-slate-500 mt-2">برای ورود، اطلاعات حساب خود را وارد کنید.</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <label className="field-label block">نام کاربری
              <span className="relative block mt-2">
                <UserRound className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
                <input
                  type="text" value={username} onChange={(event) => setUsername(event.target.value)}
                  className="neu-input pr-11" placeholder="نام کاربری" required autoComplete="username" dir="ltr"
                />
              </span>
            </label>

            <label className="field-label block">رمز عبور
              <span className="relative block mt-2">
                <KeyRound className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
                <input
                  type="password" value={password} onChange={(event) => setPassword(event.target.value)}
                  className="neu-input pr-11" placeholder="رمز عبور" required autoComplete="current-password" dir="ltr"
                />
              </span>
            </label>

            {error && <div role="alert" className="notice notice-error">{error}</div>}

            <button type="submit" disabled={loading} className="btn-primary w-full py-3.5">
              {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : <><span>ورود به سامانه</span><ArrowLeft className="h-4 w-4" /></>}
            </button>
          </form>

          <div className="mt-7 border-t border-slate-100 pt-5 text-center text-xs text-slate-500">
            <p>در صورت فراموشی رمز عبور، با مدیر سیستم تماس بگیرید.</p>
          </div>
        </section>
        <p className="text-center text-[11px] text-slate-400 mt-5">Warehouse Management · Secure Workspace</p>
      </div>
    </main>
  );
}
