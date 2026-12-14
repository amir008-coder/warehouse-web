import { redirect } from "next/navigation";
import { KeyRound, ShieldCheck } from "lucide-react";
import { getCurrentAccess } from "@/lib/access";
import ChangePasswordForm from "@/components/ChangePasswordForm";
import PresenceHeartbeat from "@/components/PresenceHeartbeat";

export const dynamic = "force-dynamic";

export default async function ChangePasswordPage() {
  const access = await getCurrentAccess();
  if (!access) redirect("/login");
  if (!access.user.mustChangePassword) redirect("/dashboard");

  return (
    <main className="min-h-screen flex items-center justify-center p-4">
      <PresenceHeartbeat />
      <section className="surface-card w-full max-w-lg p-6 sm:p-8">
        <div className="flex items-center gap-3 mb-6">
          <div className="page-heading-icon"><KeyRound /></div>
          <div><h1 className="text-xl font-extrabold text-slate-800">تغییر رمز عبور اولیه</h1><p className="text-xs text-slate-500 mt-1">برای ادامه کار، رمز اولیه حساب خود را تغییر دهید.</p></div>
        </div>
        <div className="notice notice-info mb-5"><ShieldCheck className="inline h-4 w-4 ml-1" /> این تغییر برای حفاظت از حساب شما الزامی است. رمز جدید را فقط خودتان نگهداری کنید.</div>
        <ChangePasswordForm />
      </section>
    </main>
  );
}
