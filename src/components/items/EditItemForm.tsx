"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Pencil, Save } from "lucide-react";

interface EditableItem {
  id: number;
  requestNumber: string;
  itemType: string;
  itemCode: string;
  orderNumber: string;
  requestedQuantity: number;
  deliveredQuantity: number;
  unit: string;
}

export default function EditItemForm({ item }: { item: EditableItem }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    requestNumber: item.requestNumber,
    itemType: item.itemType,
    itemCode: item.itemCode,
    orderNumber: item.orderNumber,
    requestedQuantity: String(item.requestedQuantity),
    unit: item.unit,
  });

  const submit = async (event: React.FormEvent) => {
    event.preventDefault(); setLoading(true); setError("");
    try {
      const response = await fetch("/api/items", {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, id: item.id, requestedQuantity: Number(form.requestedQuantity) }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "ویرایش انجام نشد");
      setOpen(false); router.refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "خطای ارتباط با سرور");
    } finally { setLoading(false); }
  };

  return (
    <div className="surface-card p-5 space-y-3">
      <button type="button" className="btn-secondary w-full" onClick={() => setOpen((value) => !value)}><Pencil className="h-4 w-4" /> {open ? "بستن فرم ویرایش" : "ویرایش اطلاعات درخواست"}</button>
      {open && <form onSubmit={submit} className="space-y-3 pt-2">
        <p className="text-xs text-slate-500">مقدار درخواستی نمی‌تواند کمتر از مقدار تحویل‌شده ({item.deliveredQuantity.toLocaleString("fa-IR")}) باشد.</p>
        <label className="field-label block">شماره درخواست<input className="neu-input mt-1" required maxLength={80} value={form.requestNumber} onChange={(e) => setForm({ ...form, requestNumber: e.target.value })}/></label>
        <label className="field-label block">نوع کالا<input className="neu-input mt-1" required maxLength={120} value={form.itemType} onChange={(e) => setForm({ ...form, itemType: e.target.value })}/></label>
        <label className="field-label block">کد کالا<input className="neu-input mt-1" required maxLength={80} dir="ltr" value={form.itemCode} onChange={(e) => setForm({ ...form, itemCode: e.target.value })}/></label>
        <label className="field-label block">شماره سفارش<input className="neu-input mt-1" required maxLength={80} value={form.orderNumber} onChange={(e) => setForm({ ...form, orderNumber: e.target.value })}/></label>
        <label className="field-label block">مقدار درخواستی<input className="neu-input mt-1" type="number" min={item.deliveredQuantity} step={1} required value={form.requestedQuantity} onChange={(e) => setForm({ ...form, requestedQuantity: e.target.value })}/></label>
        <label className="field-label block">واحد<input className="neu-input mt-1" required maxLength={30} value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })}/></label>
        {error && <div className="notice notice-error">{error}</div>}
        <button disabled={loading} className="btn-primary w-full">{loading ? <Loader2 className="h-4 w-4 animate-spin"/> : <Save className="h-4 w-4"/>} ذخیره تغییرات</button>
      </form>}
    </div>
  );
}
