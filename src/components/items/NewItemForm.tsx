"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowRight, Plus, Trash2, Loader2, ClipboardList, PackagePlus, Copy,
  CalendarDays, Building2, UserRound, FileText, Sparkles,
} from "lucide-react";

import SuggestInput, { type Suggestion } from "./SuggestInput";

type LineItem = {
  id: string;
  itemType: string;
  itemCode: string;
  requestedQuantity: string;
  unit: string;
  description: string;
  specifications: CustomField[];
};
type CustomField = { id: string; label: string; value: string };

const UNIT_SUGGESTIONS = ["عدد", "بسته", "کارتن", "جعبه", "دست", "کیلوگرم", "گرم", "تن", "متر", "سانتی‌متر", "لیتر", "مترمربع", "شاخه", "رول", "حلقه", "ست", "دستگاه"];
const newLine = (id: string): LineItem => ({ id, itemType: "", itemCode: "", requestedQuantity: "1", unit: "عدد", description: "", specifications: [] });
const newRequestNumber = () => `REQ-${new Date().toISOString().slice(0, 10).replaceAll("-", "")}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;

export default function NewItemForm({ suggestions }: { suggestions: Suggestion[] }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [requestNumber, setRequestNumber] = useState("");
  const [orderNumber, setOrderNumber] = useState("");
  const [department, setDepartment] = useState("");
  const [requestedFor, setRequestedFor] = useState("");
  const [deliveryLocation, setDeliveryLocation] = useState("");
  const [deliveryContact, setDeliveryContact] = useState("");
  const [costCenter, setCostCenter] = useState("");
  const [purpose, setPurpose] = useState("");
  const [priority, setPriority] = useState("NORMAL");
  const [neededByDate, setNeededByDate] = useState("");
  const [notes, setNotes] = useState("");
  const [lines, setLines] = useState<LineItem[]>([newLine("line-1")]);
  const [customFields, setCustomFields] = useState<CustomField[]>([]);

  useEffect(() => setRequestNumber(newRequestNumber()), []);
  const validLines = useMemo(() => lines.filter((line) => line.itemType.trim() && Number(line.requestedQuantity) > 0), [lines]);

  function updateLine(id: string, field: keyof Omit<LineItem, "id">, value: string) {
    setLines((current) => current.map((line) => line.id === id ? { ...line, [field]: value } : line));
  }
  function pickSuggestion(id: string, s: Suggestion) {
    setLines((current) => current.map((line) => line.id === id ? { ...line, itemType: s.name, itemCode: s.code, unit: s.unit } : line));
  }
  function addLine(source?: LineItem) {
    if (lines.length >= 100) return;
    const id = `line-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setLines((current) => [...current, source
      ? { ...source, id, specifications: source.specifications.map((field) => ({ ...field, id: `spec-${Date.now()}-${Math.random().toString(36).slice(2, 7)}` })) }
      : newLine(id)]);
  }
  function updateLineSpec(lineId: string, fieldId: string, key: "label" | "value", value: string) {
    setLines((current) => current.map((line) => line.id === lineId
      ? { ...line, specifications: line.specifications.map((field) => field.id === fieldId ? { ...field, [key]: value } : field) }
      : line));
  }
  function addLineSpec(lineId: string) {
    setLines((current) => current.map((line) => line.id === lineId
      ? { ...line, specifications: line.specifications.length >= 20 ? line.specifications : [...line.specifications, { id: `spec-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, label: "", value: "" }] }
      : line));
  }
  function removeLineSpec(lineId: string, fieldId: string) {
    setLines((current) => current.map((line) => line.id === lineId
      ? { ...line, specifications: line.specifications.filter((field) => field.id !== fieldId) }
      : line));
  }
  function updateCustom(id: string, key: "label" | "value", value: string) {
    setCustomFields((current) => current.map((field) => field.id === id ? { ...field, [key]: value } : field));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!requestNumber.trim()) return setError("شماره درخواست را وارد کنید.");
    if (!validLines.length || validLines.length !== lines.length) return setError("برای همه ردیف‌ها نام کالا و مقدار معتبر وارد کنید.");
    const incompleteLineSpec = lines.findIndex((line) => line.specifications.some((field) => Boolean(field.label.trim()) !== Boolean(field.value.trim())));
    if (incompleteLineSpec >= 0) return setError(`مشخصات اختصاصی قلم ${incompleteLineSpec + 1}: عنوان و مقدار را هر دو تکمیل کنید یا هر دو را خالی بگذارید.`);
    if (customFields.some((field) => Boolean(field.label.trim()) !== Boolean(field.value.trim()))) return setError("در فیلدهای اختصاصی درخواست، عنوان و مقدار را کامل کنید یا هر دو را خالی بگذارید.");
    if (customFields.length > 50) return setError("حداکثر ۵۰ فیلد اختصاصی قابل ثبت است.");
    setLoading(true);
    try {
      const response = await fetch("/api/items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          requestNumber: requestNumber.trim(), orderNumber: orderNumber.trim(), department: department.trim(),
          requestedFor: requestedFor.trim(), deliveryLocation: deliveryLocation.trim(), deliveryContact: deliveryContact.trim(), costCenter: costCenter.trim(), purpose: purpose.trim(), priority, neededByDate: neededByDate || null,
          notes: notes.trim(), customFields: customFields.map(({ label, value }) => ({ label, value })),
          items: lines.map(({ itemType, itemCode, requestedQuantity, unit, description, specifications }) => ({
            itemType: itemType.trim(), itemCode: itemCode.trim(), requestedQuantity: Number(requestedQuantity),
            unit: unit.trim(), description: description.trim(),
            specifications: specifications.map(({ label, value }) => ({ label: label.trim(), value: value.trim() })).filter((field) => field.label && field.value),
          })),
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || "ثبت درخواست انجام نشد.");
        return;
      }
      router.push(data.id ? `/dashboard/items/${data.id}` : "/dashboard/items");
      router.refresh();
    } catch {
      setError("ارتباط با سرور برقرار نشد. اطلاعات فرم را دوباره بررسی کنید.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-5 max-w-5xl mx-auto">
      <header className="page-heading flex-wrap justify-between">
        <div className="flex items-center gap-3">
          <Link href="/dashboard/items" className="btn-secondary !p-2" aria-label="بازگشت"><ArrowRight size={18}/></Link>
          <div className="page-heading-icon"><ClipboardList/></div>
          <div><h1>ثبت درخواست کالا</h1><p>یک درخواست با چندین قلم دلخواه، مشخصات و توضیحات اختصاصی ثبت کنید.</p></div>
        </div>
        <div className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs" style={{ background: "var(--brand-soft)", color: "var(--brand)" }}>
          <Sparkles size={15}/> فرم منعطف · تا ۱۰۰ قلم کالا
        </div>
      </header>

      <form onSubmit={handleSubmit} className="space-y-5">
        <section className="surface-card p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-3"><div><h2 className="font-bold">اطلاعات اصلی درخواست</h2><p className="text-xs mt-1" style={{color:"var(--muted)"}}>شماره درخواست، واحد متقاضی و زمان موردنیاز را مشخص کنید.</p></div><FileText size={20} style={{color:"var(--brand)"}}/></div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <label className="form-field"><span>شماره درخواست *</span><input className="neu-input" value={requestNumber} onChange={(e)=>setRequestNumber(e.target.value)} maxLength={80} required dir="ltr"/></label>
            <label className="form-field"><span>شماره سفارش / پروژه</span><input className="neu-input" value={orderNumber} onChange={(e)=>setOrderNumber(e.target.value)} maxLength={120} placeholder="اختیاری" dir="ltr"/></label>
            <label className="form-field"><span>واحد / دپارتمان</span><div className="relative"><Building2 className="absolute right-3 top-3.5 h-4 w-4" style={{color:"var(--muted)"}}/><input className="neu-input pr-10" value={department} onChange={(e)=>setDepartment(e.target.value)} maxLength={120} placeholder="مثلاً واحد فنی"/></div></label>
            <label className="form-field"><span>درخواست برای</span><div className="relative"><UserRound className="absolute right-3 top-3.5 h-4 w-4" style={{color:"var(--muted)"}}/><input className="neu-input pr-10" value={requestedFor} onChange={(e)=>setRequestedFor(e.target.value)} maxLength={120} placeholder="نام شخص یا واحد تحویل‌گیرنده"/></div></label>
            <label className="form-field"><span>محل تحویل</span><input className="neu-input" value={deliveryLocation} onChange={(e)=>setDeliveryLocation(e.target.value)} maxLength={160} placeholder="ساختمان، طبقه یا محل مصرف"/></label>
            <label className="form-field"><span>تحویل‌گیرنده / تماس</span><input className="neu-input" value={deliveryContact} onChange={(e)=>setDeliveryContact(e.target.value)} maxLength={120} placeholder="نام یا شماره داخلی"/></label>
            <label className="form-field"><span>مرکز هزینه</span><input className="neu-input" value={costCenter} onChange={(e)=>setCostCenter(e.target.value)} maxLength={80} placeholder="کد مرکز هزینه (اختیاری)"/></label>
            <label className="form-field"><span>اولویت</span><select className="neu-input" value={priority} onChange={(e)=>setPriority(e.target.value)}><option value="LOW">کم</option><option value="NORMAL">عادی</option><option value="HIGH">زیاد</option><option value="URGENT">فوری</option></select></label>
            <label className="form-field"><span>تاریخ موردنیاز</span><div className="relative"><CalendarDays className="absolute right-3 top-3.5 h-4 w-4" style={{color:"var(--muted)"}}/><input className="neu-input pr-10" type="date" value={neededByDate} onChange={(e)=>setNeededByDate(e.target.value)}/></div></label>
          </div>
          <label className="form-field"><span>هدف / علت درخواست</span><textarea className="neu-input min-h-20 resize-y" value={purpose} onChange={(e)=>setPurpose(e.target.value)} maxLength={1000} placeholder="توضیح دهید کالاها برای چه کاری نیاز هستند..."/></label>
        </section>

        <section className="surface-card p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2"><div className="page-heading-icon !w-9 !h-9"><PackagePlus size={18}/></div><div><h2 className="font-bold">اقلام درخواستی</h2><p className="text-xs mt-1" style={{color:"var(--muted)"}}>{validLines.length.toLocaleString("fa-IR")} قلم معتبر از {lines.length.toLocaleString("fa-IR")} ردیف</p></div></div>
            <button type="button" className="btn-secondary" onClick={() => addLine()} disabled={lines.length>=100}><Plus size={16}/> افزودن قلم</button>
          </div>
          <datalist id="warehouse-units">{UNIT_SUGGESTIONS.map((unit)=><option key={unit} value={unit}/>)}</datalist>
          <div className="space-y-3">
            {lines.map((line,index)=>(
              <div key={line.id} className="rounded-2xl p-4 space-y-3" style={{background:"var(--surface-muted)",border:"1px solid var(--line)"}}>
                <div className="flex items-center justify-between gap-2"><span className="text-sm font-bold">قلم {index+1}</span><div className="flex items-center gap-1"><button type="button" className="btn-icon" disabled={lines.length>=100} onClick={()=>addLine(line)} title="تکثیر این قلم"><Copy size={15}/></button><button type="button" className="btn-icon text-rose-600" disabled={lines.length===1} onClick={()=>setLines((current)=>current.filter((x)=>x.id!==line.id))} aria-label={`حذف قلم ${index+1}`} title="حذف قلم"><Trash2 size={16}/></button></div></div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <label className="form-field lg:col-span-2"><span>نام / نوع کالا *</span><SuggestInput suggestions={suggestions} value={line.itemType} onChange={(v)=>updateLine(line.id,"itemType",v)} onPick={(s)=>pickSuggestion(line.id,s)} maxLength={160} placeholder="نام دقیق کالا یا خدمت" required/></label>
                  <label className="form-field"><span>کد کالا (اختیاری)</span><SuggestInput suggestions={suggestions} value={line.itemCode} onChange={(v)=>updateLine(line.id,"itemCode",v)} onPick={(s)=>pickSuggestion(line.id,s)} maxLength={80} placeholder="SKU یا کد داخلی" dir="ltr"/></label>
                  <label className="form-field"><span>مقدار *</span><input className="neu-input" type="number" min="1" step="1" value={line.requestedQuantity} onChange={(e)=>updateLine(line.id,"requestedQuantity",e.target.value)} required/></label>
                  <label className="form-field"><span>واحد دلخواه *</span><input className="neu-input" list="warehouse-units" value={line.unit} onChange={(e)=>updateLine(line.id,"unit",e.target.value)} maxLength={40} placeholder="هر واحد دلخواه" required/></label>
                  <label className="form-field sm:col-span-2 lg:col-span-3"><span>مشخصات / توضیحات قلم</span><textarea className="neu-input min-h-20 resize-y" value={line.description} onChange={(e)=>updateLine(line.id,"description",e.target.value)} maxLength={1000} placeholder="توضیحات تکمیلی این قلم..."/></label>
                </div>
                <div className="rounded-xl p-3 space-y-3" style={{background:"var(--surface)",border:"1px dashed var(--line)"}}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div><p className="text-sm font-semibold">مشخصات اختصاصی این قلم</p><p className="text-xs mt-1" style={{color:"var(--muted)"}}>مثلاً برند، مدل، رنگ، ابعاد، جنس، استاندارد یا هر ویژگی دلخواه (حداکثر ۲۰ مورد)</p></div>
                    <button type="button" className="btn-secondary" onClick={()=>addLineSpec(line.id)} disabled={line.specifications.length>=20}><Plus size={14}/> افزودن مشخصه</button>
                  </div>
                  {line.specifications.map((field,fieldIndex)=>(
                    <div key={field.id} className="grid grid-cols-1 sm:grid-cols-[1fr_2fr_auto] gap-2 items-end">
                      <label className="form-field"><span>عنوان {fieldIndex+1}</span><input className="neu-input" value={field.label} onChange={(e)=>updateLineSpec(line.id,field.id,"label",e.target.value)} maxLength={60} placeholder="مثلاً برند"/></label>
                      <label className="form-field"><span>مقدار</span><input className="neu-input" value={field.value} onChange={(e)=>updateLineSpec(line.id,field.id,"value",e.target.value)} maxLength={300} placeholder="مثلاً Bosch"/></label>
                      <button type="button" className="btn-icon text-rose-600" onClick={()=>removeLineSpec(line.id,field.id)} aria-label="حذف مشخصه"><Trash2 size={15}/></button>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <button type="button" className="btn-secondary w-full justify-center border-dashed" onClick={() => addLine()} disabled={lines.length>=100}><Plus size={16}/> افزودن ردیف دیگر</button>
        </section>

        <section className="surface-card p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-3"><div><h2 className="font-bold">فیلدهای اختصاصی</h2><p className="text-xs mt-1" style={{color:"var(--muted)"}}>برای اطلاعاتی که در فرم استاندارد نیست، فیلد دلخواه بسازید.</p></div><button type="button" className="btn-secondary" onClick={()=>setCustomFields((v)=>v.length>=50?v:[...v,{id:`custom-${Date.now()}`,label:"",value:""}])} disabled={customFields.length>=50}><Plus size={15}/> فیلد دلخواه</button></div>
          {customFields.length===0 ? <p className="text-sm rounded-xl p-4" style={{background:"var(--surface-muted)",color:"var(--muted)"}}>هنوز فیلد اختصاصی اضافه نشده است.</p> : customFields.map((field,index)=>(
            <div key={field.id} className="grid grid-cols-1 sm:grid-cols-[1fr_2fr_auto] gap-2 items-end"><label className="form-field"><span>عنوان فیلد {index+1}</span><input className="neu-input" value={field.label} onChange={(e)=>updateCustom(field.id,"label",e.target.value)} maxLength={60} placeholder="مثلاً مرکز هزینه"/></label><label className="form-field"><span>مقدار</span><input className="neu-input" value={field.value} onChange={(e)=>updateCustom(field.id,"value",e.target.value)} maxLength={300} placeholder="مقدار دلخواه"/></label><button type="button" className="btn-icon text-rose-600" onClick={()=>setCustomFields((v)=>v.filter((x)=>x.id!==field.id))} aria-label="حذف فیلد"><Trash2 size={16}/></button></div>
          ))}
          <label className="form-field"><span>توضیحات تکمیلی درخواست</span><textarea className="neu-input min-h-24 resize-y" value={notes} onChange={(e)=>setNotes(e.target.value)} maxLength={3000} placeholder="توضیحات، شرایط تحویل، نکات ایمنی یا هر مورد دیگری..."/></label>
        </section>

        {error && <div role="alert" className="rounded-xl p-3 text-sm text-rose-700 bg-rose-50 border border-rose-200">{error}</div>}
        <div className="flex flex-wrap items-center justify-between gap-3 surface-card p-4">
          <p className="text-xs" style={{color:"var(--muted)"}}>با ثبت نهایی، درخواست برای بررسی و پیگیری در سامانه ذخیره می‌شود.</p>
          <div className="flex gap-2"><Link href="/dashboard/items" className="btn-secondary">انصراف</Link><button type="submit" disabled={loading} className="btn-primary min-w-40 justify-center">{loading?<><Loader2 size={17} className="animate-spin"/> در حال ثبت...</>:<><ClipboardList size={17}/> ثبت درخواست ({lines.length})</>}</button></div>
        </div>
      </form>
    </div>
  );
}
