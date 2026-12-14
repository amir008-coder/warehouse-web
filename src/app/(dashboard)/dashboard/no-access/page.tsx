import { ShieldAlert } from "lucide-react";

export default function NoAccessPage() {
  return (
    <div className="min-h-[65vh] flex items-center justify-center">
      <section className="surface-card max-w-xl w-full p-7 text-center">
        <div className="page-heading-icon mx-auto mb-4"><ShieldAlert /></div>
        <h1 className="text-xl font-extrabold text-slate-800">دسترسی کافی ندارید</h1>
        <p className="text-sm text-slate-500 mt-3 leading-8">برای هیچ‌یک از بخش‌های فعلی مجوزی به حساب شما اختصاص داده نشده است. از مدیر سیستم بخواهید دسترسی مناسب را برای شما فعال کند.</p>
      </section>
    </div>
  );
}
