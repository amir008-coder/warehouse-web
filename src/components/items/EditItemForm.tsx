"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Copy, Loader2, Pencil, Plus, Save, Trash2 } from "lucide-react";

interface EditableLineInput {
  id: number;
  itemType: string;
  itemCode: string;
  requestedQuantity: number;
  deliveredQuantity: number;
  unit: string;
  description?: string;
  specifications?: string;
  hasDeliveries?: boolean;
}
interface EditableItem extends EditableLineInput {
  requestNumber: string;
  orderNumber: string;
}
interface EditableHeader {
  department?: string;
  requestedFor?: string;
  deliveryLocation?: string;
  deliveryContact?: string;
  costCenter?: string;
  purpose?: string;
  priority?: string;
  neededByDate?: string | null;
  notes?: string;
  customFields?: string;
}
interface RequestLine {
  key: string;
  id: number | null;
  itemType: string;
  itemCode: string;
  requestedQuantity: string;
  deliveredQuantity: number;
  unit: string;
  description: string;
  specifications: CustomField[];
  hasDeliveries: boolean;
}
interface CustomField { key: string; label: string; value: string }

const UNIT_SUGGESTIONS = ["عدد", "بسته", "کارتن", "جعبه", "دست", "کیلوگرم", "گرم", "تن", "متر", "سانتی‌متر", "لیتر", "مترمربع", "شاخه", "رول", "حلقه", "ست", "دستگاه"];
const newKey = () => `new-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

function parseCustomFields(value?: string): CustomField[] {
  try {
    const parsed: unknown = JSON.parse(value || "[]");
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((field): field is Record<string, unknown> =>
      Boolean(field) && typeof field === "object" && !Array.isArray(field)
      && typeof (field as Record<string, unknown>).label === "string"
      && typeof (field as Record<string, unknown>).value === "string"
    ).slice(0, 50).map((field) => ({
      key: newKey(), label: String(field.label), value: String(field.value),
    }));
  } catch { return []; }
}

function parseLineSpecifications(value?: string): CustomField[] {
  try {
    const parsed: unknown = JSON.parse(value || "[]");
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((field): field is Record<string, unknown> =>
      Boolean(field) && typeof field === "object" && !Array.isArray(field)
      && typeof (field as Record<string, unknown>).label === "string"
      && typeof (field as Record<string, unknown>).value === "string"
    ).slice(0, 20).map((field) => ({ key: newKey(), label: String(field.label), value: String(field.value) }));
  } catch { return []; }
}

export default function EditItemForm({
  item,
  requestHeader,
  requestLines,
}: {
  item: EditableItem;
  requestHeader?: EditableHeader | null;
  requestLines?: EditableLineInput[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [requestNumber, setRequestNumber] = useState(item.requestNumber);
  const [orderNumber, setOrderNumber] = useState(item.orderNumber);
  const [lines, setLines] = useState<RequestLine[]>(() => (requestLines?.length ? requestLines : [item]).map((line) => ({
    key: String(line.id), id: line.id, itemType: line.itemType, itemCode: line.itemCode,
    requestedQuantity: String(line.requestedQuantity), deliveredQuantity: line.deliveredQuantity,
    unit: line.unit, description: line.description || "", specifications: parseLineSpecifications(line.specifications), hasDeliveries: Boolean(line.hasDeliveries),
  })));
  const [header, setHeader] = useState({
    department: requestHeader?.department || "", requestedFor: requestHeader?.requestedFor || "",
    deliveryLocation: requestHeader?.deliveryLocation || "", deliveryContact: requestHeader?.deliveryContact || "",
    costCenter: requestHeader?.costCenter || "", purpose: requestHeader?.purpose || "",
    priority: requestHeader?.priority || "NORMAL", neededByDate: requestHeader?.neededByDate || "",
    notes: requestHeader?.notes || "",
  });
  const [customFields, setCustomFields] = useState<CustomField[]>(() => parseCustomFields(requestHeader?.customFields));

  const updateLine = (key: string, field: keyof Omit<RequestLine, "key" | "id" | "deliveredQuantity" | "hasDeliveries" | "specifications">, value: string) => {
    setLines((current) => current.map((line) => line.key === key ? { ...line, [field]: value } : line));
  };
  const updateHeader = (key: keyof typeof header, value: string) => setHeader((current) => ({ ...current, [key]: value }));
  const addLine = (source?: RequestLine) => {
    setLines((current) => current.length >= 100 ? current : [...current, {
      key: newKey(), id: null, itemType: source?.itemType || "", itemCode: source?.itemCode || "",
      requestedQuantity: source?.requestedQuantity || "1", deliveredQuantity: 0,
      unit: source?.unit || "عدد", description: source?.description || "", specifications: source ? source.specifications.map((field) => ({ ...field, key: newKey() })) : [], hasDeliveries: false,
    }]);
  };
  const addLineSpec = (lineKey: string) => setLines((current) => current.map((line) => line.key === lineKey
    ? { ...line, specifications: line.specifications.length >= 20 ? line.specifications : [...line.specifications, { key: newKey(), label: "", value: "" }] }
    : line));
  const updateLineSpec = (lineKey: string, specKey: string, field: "label" | "value", value: string) => setLines((current) => current.map((line) => line.key === lineKey
    ? { ...line, specifications: line.specifications.map((spec) => spec.key === specKey ? { ...spec, [field]: value } : spec) }
    : line));
  const removeLineSpec = (lineKey: string, specKey: string) => setLines((current) => current.map((line) => line.key === lineKey
    ? { ...line, specifications: line.specifications.filter((spec) => spec.key !== specKey) }
    : line));

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      if (!requestNumber.trim()) throw new Error("شماره درخواست الزامی است.");
      if (lines.length < 1 || lines.length > 100) throw new Error("درخواست باید حداقل یک و حداکثر ۱۰۰ قلم داشته باشد.");
      for (let index = 0; index < lines.length; index += 1) {
        const line = lines[index];
        if (line.specifications.some((field) => Boolean(field.label.trim()) !== Boolean(field.value.trim()))) {
          throw new Error(`مشخصات اختصاصی قلم ${index + 1}: عنوان و مقدار را هر دو تکمیل کنید یا هر دو را خالی بگذارید.`);
        }
        const quantity = Number(line.requestedQuantity);
        if (!line.itemType.trim() || !line.unit.trim() || !Number.isSafeInteger(quantity) || quantity <= 0) {
          throw new Error(`اطلاعات قلم ${index + 1} کامل یا معتبر نیست.`);
        }
        if (quantity < line.deliveredQuantity) {
          throw new Error(`مقدار قلم ${index + 1} نمی‌تواند کمتر از مقدار تحویل‌شده باشد.`);
        }
      }
      if (customFields.some((field) => Boolean(field.label.trim()) !== Boolean(field.value.trim()))) {
        throw new Error("در فیلدهای اختصاصی درخواست، عنوان و مقدار را کامل کنید یا هر دو را خالی بگذارید.");
      }
      if (customFields.length > 50) throw new Error("حداکثر ۵۰ فیلد اختصاصی قابل ثبت است.");
      const response = await fetch("/api/items", {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: item.id, requestNumber: requestNumber.trim(), orderNumber: orderNumber.trim(),
          requestHeader: { ...header, customFields: customFields.map(({ label, value }) => ({ label, value })) },
          requestLines: lines.map((line) => ({
            id: line.id, itemType: line.itemType.trim(), itemCode: line.itemCode.trim(),
            requestedQuantity: Number(line.requestedQuantity), unit: line.unit.trim(), description: line.description.trim(),
            specifications: line.specifications.map(({ label, value }) => ({ label: label.trim(), value: value.trim() })).filter((field) => field.label && field.value),
          })),
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "ویرایش انجام نشد.");
      setOpen(false);
      router.refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "خطای ارتباط با سرور");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="surface-card p-5 space-y-3">
      <button type="button" className="btn-secondary w-full" onClick={() => setOpen((value) => !value)}>
        <Pencil className="h-4 w-4"/> {open ? "بستن ویرایش درخواست" : "ویرایش همه مشخصات و اقلام درخواست"}
      </button>
      {open && <form onSubmit={submit} className="space-y-5 pt-2">
        <section className="space-y-3">
          <h3 className="font-bold text-sm">مشخصات کلی درخواست</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="form-field">شماره درخواست<input className="neu-input" required maxLength={80} value={requestNumber} onChange={(e) => setRequestNumber(e.target.value)}/></label>
            <label className="form-field">شماره سفارش / پروژه<input className="neu-input" maxLength={120} value={orderNumber} onChange={(e) => setOrderNumber(e.target.value)}/></label>
            <label className="form-field">واحد / دپارتمان<input className="neu-input" maxLength={120} value={header.department} onChange={(e) => updateHeader("department", e.target.value)}/></label>
            <label className="form-field">درخواست برای<input className="neu-input" maxLength={120} value={header.requestedFor} onChange={(e) => updateHeader("requestedFor", e.target.value)}/></label>
            <label className="form-field">محل تحویل<input className="neu-input" maxLength={160} value={header.deliveryLocation} onChange={(e) => updateHeader("deliveryLocation", e.target.value)}/></label>
            <label className="form-field">تحویل‌گیرنده / تماس<input className="neu-input" maxLength={120} value={header.deliveryContact} onChange={(e) => updateHeader("deliveryContact", e.target.value)}/></label>
            <label className="form-field">مرکز هزینه<input className="neu-input" maxLength={80} value={header.costCenter} onChange={(e) => updateHeader("costCenter", e.target.value)}/></label>
            <label className="form-field">اولویت<select className="neu-input" value={header.priority} onChange={(e) => updateHeader("priority", e.target.value)}><option value="LOW">کم</option><option value="NORMAL">عادی</option><option value="HIGH">زیاد</option><option value="URGENT">فوری</option></select></label>
            <label className="form-field">تاریخ موردنیاز<input className="neu-input" type="date" value={header.neededByDate} onChange={(e) => updateHeader("neededByDate", e.target.value)}/></label>
          </div>
          <label className="form-field">هدف / علت درخواست<textarea className="neu-input min-h-20" maxLength={1000} value={header.purpose} onChange={(e) => updateHeader("purpose", e.target.value)}/></label>
          <label className="form-field">توضیحات تکمیلی<textarea className="neu-input min-h-20" maxLength={3000} value={header.notes} onChange={(e) => updateHeader("notes", e.target.value)}/></label>
        </section>

        <section className="space-y-3 border-t pt-4" style={{ borderColor: "var(--line)" }}>
          <div className="flex items-center justify-between gap-2"><div><h3 className="font-bold text-sm">تمام اقلام درخواست ({lines.length})</h3><p className="text-xs mt-1" style={{ color: "var(--muted)" }}>می‌توانی قلم جدید اضافه یا یک قلم را تکثیر کنی؛ اقلام دارای سابقه تحویل حذف یا از نظر کد/واحد تغییر هویت نمی‌دهند.</p></div><button type="button" className="btn-secondary" onClick={() => addLine()} disabled={lines.length >= 100}><Plus size={15}/> افزودن قلم</button></div>
          <datalist id="edit-warehouse-units">{UNIT_SUGGESTIONS.map((unit) => <option key={unit} value={unit}/>)}</datalist>
          {lines.map((line, index) => (
            <div key={line.key} className="rounded-xl p-3 space-y-3" style={{ background: "var(--surface-muted)", border: "1px solid var(--line)" }}>
              <div className="flex flex-wrap items-center justify-between gap-2"><div className="flex items-center gap-2"><strong className="text-sm">قلم {index + 1}</strong>{line.deliveredQuantity > 0 && <span className="role-pill">دارای تحویل</span>}</div><div className="flex gap-1"><button type="button" className="btn-icon" title="تکثیر قلم" onClick={() => addLine(line)} disabled={lines.length >= 100}><Copy size={15}/></button><button type="button" className="btn-icon text-rose-600" title="حذف قلم" onClick={() => setLines((current) => current.filter((entry) => entry.key !== line.key))} disabled={lines.length === 1 || line.deliveredQuantity > 0 || line.hasDeliveries}><Trash2 size={15}/></button></div></div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="form-field sm:col-span-2">نام / شرح کالا *<input className="neu-input" required maxLength={160} value={line.itemType} onChange={(e) => updateLine(line.key, "itemType", e.target.value)} disabled={line.deliveredQuantity > 0}/></label>
                <label className="form-field">کد کالا<input className="neu-input" dir="ltr" maxLength={80} value={line.itemCode} onChange={(e) => updateLine(line.key, "itemCode", e.target.value)} disabled={line.deliveredQuantity > 0}/></label>
                <label className="form-field">مقدار درخواستی *<input className="neu-input" type="number" step="1" min={Math.max(1, line.deliveredQuantity)} required value={line.requestedQuantity} onChange={(e) => updateLine(line.key, "requestedQuantity", e.target.value)}/></label>
                <label className="form-field">واحد *<input className="neu-input" list="edit-warehouse-units" maxLength={40} required value={line.unit} onChange={(e) => updateLine(line.key, "unit", e.target.value)} disabled={line.deliveredQuantity > 0}/></label>
                <label className="form-field sm:col-span-2">مشخصات و توضیحات<textarea className="neu-input min-h-20" maxLength={1000} value={line.description} onChange={(e) => updateLine(line.key, "description", e.target.value)}/></label>
              </div>
              <div className="rounded-lg p-3 space-y-3" style={{background:"var(--surface)",border:"1px dashed var(--line)"}}>
                <div className="flex flex-wrap items-center justify-between gap-2"><div><p className="text-xs font-semibold">مشخصات اختصاصی قلم</p><p className="text-[11px] mt-1" style={{color:"var(--muted)"}}>حداکثر ۲۰ ویژگی دلخواه</p></div><button type="button" className="btn-secondary" onClick={() => addLineSpec(line.key)} disabled={line.specifications.length >= 20 || line.deliveredQuantity > 0}><Plus size={14}/> افزودن مشخصه</button></div>
                {line.specifications.map((spec, specIndex) => <div key={spec.key} className="grid grid-cols-1 sm:grid-cols-[1fr_2fr_auto] gap-2 items-end"><label className="form-field">عنوان {specIndex + 1}<input className="neu-input" maxLength={60} value={spec.label} onChange={(e) => updateLineSpec(line.key, spec.key, "label", e.target.value)} disabled={line.deliveredQuantity > 0}/></label><label className="form-field">مقدار<input className="neu-input" maxLength={300} value={spec.value} onChange={(e) => updateLineSpec(line.key, spec.key, "value", e.target.value)} disabled={line.deliveredQuantity > 0}/></label><button type="button" className="btn-icon text-rose-600" onClick={() => removeLineSpec(line.key, spec.key)} aria-label="حذف مشخصه" disabled={line.deliveredQuantity > 0}><Trash2 size={15}/></button></div>)}
              </div>
              {line.deliveredQuantity > 0 && <p className="text-xs" style={{ color: "var(--muted)" }}>تحویل‌شده: {line.deliveredQuantity.toLocaleString("fa-IR")} {line.unit}. نام، کد و واحد این قلم برای حفظ صحت سوابق قفل شده‌اند.</p>}
              {line.hasDeliveries && line.deliveredQuantity === 0 && <p className="text-xs text-amber-700">برای این قلم سابقه سند تحویل وجود دارد؛ حذف آن مجاز نیست.</p>}
            </div>
          ))}
        </section>

        <section className="space-y-3 border-t pt-4" style={{ borderColor: "var(--line)" }}>
          <div className="flex items-center justify-between gap-2"><div><h3 className="font-bold text-sm">فیلدهای اختصاصی</h3><p className="text-xs mt-1" style={{ color: "var(--muted)" }}>حداکثر ۵۰ فیلد دلخواه برای اطلاعات اضافه.</p></div><button type="button" className="btn-secondary" disabled={customFields.length >= 50} onClick={() => setCustomFields((current) => current.length >= 50 ? current : [...current, { key: newKey(), label: "", value: "" }])}><Plus size={15}/> افزودن فیلد</button></div>
          {customFields.map((field, index) => <div key={field.key} className="grid grid-cols-1 sm:grid-cols-[1fr_2fr_auto] items-end gap-2"><label className="form-field">عنوان {index + 1}<input className="neu-input" maxLength={60} value={field.label} onChange={(e) => setCustomFields((current) => current.map((entry) => entry.key === field.key ? { ...entry, label: e.target.value } : entry))}/></label><label className="form-field">مقدار<input className="neu-input" maxLength={300} value={field.value} onChange={(e) => setCustomFields((current) => current.map((entry) => entry.key === field.key ? { ...entry, value: e.target.value } : entry))}/></label><button type="button" className="btn-icon text-rose-600" onClick={() => setCustomFields((current) => current.filter((entry) => entry.key !== field.key))} aria-label="حذف فیلد"><Trash2 size={15}/></button></div>)}
        </section>

        {error && <div role="alert" className="notice notice-error">{error}</div>}
        <button disabled={loading} className="btn-primary w-full justify-center">{loading ? <Loader2 className="h-4 w-4 animate-spin"/> : <Save className="h-4 w-4"/>} ذخیره همه تغییرات درخواست</button>
      </form>}
    </div>
  );
}
