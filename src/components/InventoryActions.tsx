"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type Opt = { id: number; code: string; name: string };
type Props = { products: Opt[]; warehouses: Opt[]; canManage: boolean; canMove: boolean; canAdjust: boolean };
type Mode = "movement" | "product" | "warehouse";

export default function InventoryActions({ products, warehouses, canManage, canMove, canAdjust }: Props) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>(canMove || canAdjust ? "movement" : "product");
  const [type, setType] = useState("RECEIPT");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function submit(url: string, e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    setBusy(true);
    setMsg(null);
    try {
      const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) setMsg({ ok: false, text: j.error || "خطا در ثبت" });
      else { setMsg({ ok: true, text: "با موفقیت ثبت شد" }); form.reset(); router.refresh(); }
    } catch {
      setMsg({ ok: false, text: "ارتباط با سرور برقرار نشد" });
    } finally {
      setBusy(false);
    }
  }

  const tabs: { key: Mode; label: string; show: boolean }[] = [
    { key: "movement", label: "ثبت ورود / خروج / انتقال", show: canMove || canAdjust },
    { key: "product", label: "تعریف کالا", show: canManage },
    { key: "warehouse", label: "تعریف انبار", show: canManage },
  ];
  const field = "flex flex-col gap-1";

  return (
    <section className="surface-card p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap gap-2">
        {tabs.filter((t) => t.show).map((t) => (
          <button key={t.key} type="button" onClick={() => { setMode(t.key); setMsg(null); }} className={mode === t.key ? "neu-btn neu-btn-primary" : "neu-btn"}>{t.label}</button>
        ))}
      </div>

      {mode === "movement" && (
        <form onSubmit={(e) => submit("/api/stock", e)} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <label className={field}><span className="field-label">نوع عملیات</span>
            <select name="type" value={type} onChange={(e) => setType(e.target.value)} className="neu-input">
              {canMove && <option value="RECEIPT">رسید ورود</option>}
              {canMove && <option value="ISSUE">حواله خروج</option>}
              {canMove && <option value="TRANSFER">انتقال بین انبارها</option>}
              {canAdjust && <option value="ADJUST">اصلاح موجودی (انبارگردانی)</option>}
            </select></label>
          <label className={field}><span className="field-label">کالا</span>
            <select name="productId" required className="neu-input">{products.map((p) => <option key={p.id} value={p.id}>{p.code} — {p.name}</option>)}</select></label>
          <label className={field}><span className="field-label">{type === "TRANSFER" ? "از انبار" : "انبار"}</span>
            <select name="warehouseId" required className="neu-input">{warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}</select></label>
          {type === "TRANSFER" && (
            <label className={field}><span className="field-label">به انبار</span>
              <select name="toWarehouseId" required className="neu-input">{warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}</select></label>
          )}
          <label className={field}><span className="field-label">{type === "ADJUST" ? "مقدار اصلاح (منفی = کسری)" : "مقدار"}</span>
            <input name="quantity" type="number" step="1" required className="neu-input" /></label>
          <label className={field}><span className="field-label">شماره مرجع (فاکتور / حواله)</span>
            <input name="reference" className="neu-input" maxLength={100} /></label>
          <label className={`${field} sm:col-span-2 lg:col-span-3`}><span className="field-label">توضیحات {type === "ADJUST" && "(الزامی)"}</span>
            <input name="note" className="neu-input" maxLength={500} required={type === "ADJUST"} /></label>
          <div><button disabled={busy} className="neu-btn neu-btn-primary">{busy ? "در حال ثبت..." : "ثبت عملیات"}</button></div>
        </form>
      )}

      {mode === "product" && (
        <form onSubmit={(e) => submit("/api/products", e)} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <label className={field}><span className="field-label">کد کالا</span><input name="code" required className="neu-input" maxLength={50} /></label>
          <label className={field}><span className="field-label">نام کالا</span><input name="name" required className="neu-input" maxLength={200} /></label>
          <label className={field}><span className="field-label">دسته‌بندی</span><input name="category" className="neu-input" maxLength={100} /></label>
          <label className={field}><span className="field-label">واحد</span><input name="unit" defaultValue="عدد" className="neu-input" maxLength={30} /></label>
          <label className={field}><span className="field-label">حداقل موجودی (هشدار)</span><input name="minStock" type="number" min={0} step={1} defaultValue={0} className="neu-input" /></label>
          <div className="self-end"><button disabled={busy} className="neu-btn neu-btn-primary">{busy ? "در حال ثبت..." : "افزودن کالا"}</button></div>
        </form>
      )}

      {mode === "warehouse" && (
        <form onSubmit={(e) => submit("/api/warehouses", e)} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <label className={field}><span className="field-label">کد انبار</span><input name="code" required className="neu-input" maxLength={30} /></label>
          <label className={field}><span className="field-label">نام انبار</span><input name="name" required className="neu-input" maxLength={100} /></label>
          <label className={field}><span className="field-label">آدرس</span><input name="address" className="neu-input" maxLength={300} /></label>
          <div><button disabled={busy} className="neu-btn neu-btn-primary">{busy ? "در حال ثبت..." : "افزودن انبار"}</button></div>
        </form>
      )}

      {msg && <p role="status" className={msg.ok ? "text-[#2ecc71] text-sm" : "text-[#e74c3c] text-sm"}>{msg.text}</p>}
    </section>
  );
}
