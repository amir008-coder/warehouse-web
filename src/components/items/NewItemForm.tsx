"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight, Loader2 } from "lucide-react";

const UNITS = [
  "عدد", "تن", "کیلوگرم", "گرم", "دست", "شاخه", "جین", "برگ", "متر", "سانتی متر", "اینچ", "طاق",
];

export default function NewItemForm() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    requestNumber: "",
    itemType: "",
    itemCode: "",
    orderNumber: "",
    requestedQuantity: "",
    unit: "عدد",
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          requestedQuantity: parseInt(form.requestedQuantity),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "خطا در ثبت");
        return;
      }

      router.push(`/dashboard/items/${data.id}`);
    } catch {
      setError("خطا در برقراری ارتباط");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div className="flex items-center gap-3">
        <Link href="/dashboard/items" className="neu-btn p-2">
          <ArrowRight className="w-5 h-5" />
        </Link>
        <h1 className="text-2xl font-bold">ثبت درخواست جدید</h1>
      </div>

      <form onSubmit={handleSubmit} className="neu p-6 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm mb-1.5">شماره درخواست *</label>
            <input
              name="requestNumber"
              value={form.requestNumber}
              onChange={handleChange}
              className="neu-input"
              required
              placeholder="REQ-1403-000001"
            />
          </div>
          <div>
            <label className="block text-sm mb-1.5">شماره سفارش *</label>
            <input
              name="orderNumber"
              value={form.orderNumber}
              onChange={handleChange}
              className="neu-input"
              required
              placeholder="ORD-1403-00001"
            />
          </div>
          <div>
            <label className="block text-sm mb-1.5">نوع کالا *</label>
            <input
              name="itemType"
              value={form.itemType}
              onChange={handleChange}
              className="neu-input"
              required
              placeholder="مثلاً تیرآهن"
            />
          </div>
          <div>
            <label className="block text-sm mb-1.5">کد کالا *</label>
            <input
              name="itemCode"
              value={form.itemCode}
              onChange={handleChange}
              className="neu-input"
              required
              placeholder="ITM-0001-A"
              dir="ltr"
            />
          </div>
          <div>
            <label className="block text-sm mb-1.5">مقدار درخواستی *</label>
            <input
              name="requestedQuantity"
              type="number"
              min={1}
              value={form.requestedQuantity}
              onChange={handleChange}
              className="neu-input"
              required
            />
          </div>
          <div>
            <label className="block text-sm mb-1.5">واحد</label>
            <select
              name="unit"
              value={form.unit}
              onChange={handleChange}
              className="neu-input"
            >
              {UNITS.map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </select>
          </div>
        </div>

        {error && (
          <p className="text-sm text-[#e74c3c] text-center">{error}</p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="neu-btn-primary w-full py-3 flex items-center justify-center gap-2"
        >
          {loading ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              در حال ثبت...
            </>
          ) : (
            "ثبت درخواست"
          )}
        </button>
      </form>
    </div>
  );
}
