"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Package, Lock, User, Loader2 } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await signIn("credentials", {
        username,
        password,
        redirect: false,
      });

      if (res?.error) {
        setError("نام کاربری یا رمز عبور اشتباه است");
      } else {
        router.push("/dashboard");
        router.refresh();
      }
    } catch {
      setError("خطا در برقراری ارتباط");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="neu w-full max-w-md p-8">
        <div className="flex flex-col items-center mb-8">
          <div className="neu-sm p-4 mb-4">
            <Package className="w-12 h-12 text-[#4a90d9]" />
          </div>
          <h1 className="text-2xl font-bold text-[#2c3e50]">سامانه مدیریت انبار</h1>
          <p className="text-[#7f8c8d] mt-2 text-sm">ورود به پنل مدیریت</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-sm font-medium mb-2 text-[#2c3e50]">
              نام کاربری
            </label>
            <div className="relative">
              <User className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-[#7f8c8d]" />
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="neu-input pr-11"
                placeholder="نام کاربری را وارد کنید"
                required
                dir="ltr"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2 text-[#2c3e50]">
              رمز عبور
            </label>
            <div className="relative">
              <Lock className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-[#7f8c8d]" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="neu-input pr-11"
                placeholder="رمز عبور را وارد کنید"
                required
                dir="ltr"
              />
            </div>
          </div>

          {error && (
            <div className="neu-inset p-3 text-center text-[#e74c3c] text-sm">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="neu-btn-primary w-full py-3 font-medium flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                در حال ورود...
              </>
            ) : (
              "ورود به سامانه"
            )}
          </button>
        </form>

        <div className="mt-6 text-center text-xs text-[#7f8c8d]">
          <p>حساب پیش‌فرض ادمین:</p>
          <p className="mt-1 font-mono" dir="ltr">
            admin / admin123
          </p>
        </div>
      </div>
    </div>
  );
}
