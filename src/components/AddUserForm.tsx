"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

export default function AddUserForm() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    username: "",
    password: "",
    name: "",
    role: "USER",
  });

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "خطا در ایجاد کاربر");
        return;
      }

      setForm({ username: "", password: "", name: "", role: "USER" });
      router.refresh();
    } catch {
      setError("خطا در برقراری ارتباط");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm mb-1.5">نام کامل *</label>
          <input
            name="name"
            value={form.name}
            onChange={handleChange}
            className="neu-input"
            required
            placeholder="مثلاً علی رضایی"
          />
        </div>
        <div>
          <label className="block text-sm mb-1.5">نام کاربری *</label>
          <input
            name="username"
            value={form.username}
            onChange={handleChange}
            className="neu-input"
            required
            placeholder="username"
            dir="ltr"
          />
        </div>
        <div>
          <label className="block text-sm mb-1.5">رمز عبور *</label>
          <input
            name="password"
            type="password"
            value={form.password}
            onChange={handleChange}
            className="neu-input"
            required
            minLength={4}
            placeholder="حداقل ۴ کاراکتر"
            dir="ltr"
          />
        </div>
        <div>
          <label className="block text-sm mb-1.5">نقش *</label>
          <select
            name="role"
            value={form.role}
            onChange={handleChange}
            className="neu-input"
          >
            <option value="USER">کاربر عادی</option>
            <option value="ADMIN">مدیر سیستم</option>
          </select>
        </div>
      </div>

      {error && (
        <p className="text-sm text-[#e74c3c] text-center">{error}</p>
      )}

      <button
        type="submit"
        disabled={loading}
        className="neu-btn-primary px-6 py-2.5 flex items-center gap-2"
      >
        {loading ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            در حال ایجاد...
          </>
        ) : (
          "ایجاد کاربر"
        )}
      </button>
    </form>
  );
}
