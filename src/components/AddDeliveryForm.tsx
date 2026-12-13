"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

interface Props {
  itemId: number;
  maxQuantity: number;
  unit: string;
}

export default function AddDeliveryForm({ itemId, maxQuantity, unit }: Props) {
  const router = useRouter();
  const [quantity, setQuantity] = useState("");
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/deliveries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          warehouseItemId: itemId,
          quantity: parseInt(quantity),
          note,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "خطا در ثبت تحویل");
        return;
      }

      setQuantity("");
      setNote("");
      router.refresh();
    } catch {
      setError("خطا در برقراری ارتباط");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="neu p-6">
      <h2 className="font-bold mb-4">ثبت تحویل جدید</h2>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm mb-1.5">مقدار تحویل ({unit})</label>
          <input
            type="number"
            min={1}
            max={maxQuantity}
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            className="neu-input"
            required
            placeholder={`حداکثر ${maxQuantity}`}
          />
        </div>
        <div>
          <label className="block text-sm mb-1.5">یادداشت (اختیاری)</label>
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="neu-input"
            placeholder="توضیحات..."
          />
        </div>
        {error && (
          <p className="text-sm text-[#e74c3c] text-center">{error}</p>
        )}
        <button
          type="submit"
          disabled={loading}
          className="neu-btn-primary w-full py-2.5 flex items-center justify-center gap-2"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              در حال ثبت...
            </>
          ) : (
            "ثبت تحویل"
          )}
        </button>
      </form>
    </div>
  );
}
