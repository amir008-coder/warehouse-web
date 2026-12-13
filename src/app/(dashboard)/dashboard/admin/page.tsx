import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { formatNumber } from "@/lib/utils";
import Link from "next/link";
import {
  Database,
  Users,
  Download,
  Upload,
  Shield,
  Settings,
  HardDrive,
} from "lucide-react";
import BackupRestore from "@/components/BackupRestore";

export default async function AdminPage() {
  const session = await getServerSession(authOptions);
  if (!session || (session.user as any).role !== "ADMIN") {
    redirect("/dashboard");
  }

  const [usersCount, itemsCount, deliveriesCount] = await Promise.all([
    prisma.user.count(),
    prisma.warehouseItem.count(),
    prisma.delivery.count(),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Shield className="w-7 h-7 text-[#4a90d9]" />
          پنل مدیریت سیستم
        </h1>
        <p className="text-[#7f8c8d] mt-1">
          تنظیمات پیشرفته، پشتیبان‌گیری و مدیریت کاربران
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <div className="neu p-5">
          <div className="flex items-center gap-3">
            <div className="neu-sm p-3">
              <Users className="w-6 h-6 text-[#4a90d9]" />
            </div>
            <div>
              <p className="text-sm text-[#7f8c8d]">کاربران</p>
              <p className="text-2xl font-bold">{formatNumber(usersCount)}</p>
            </div>
          </div>
        </div>
        <div className="neu p-5">
          <div className="flex items-center gap-3">
            <div className="neu-sm p-3">
              <Database className="w-6 h-6 text-[#2ecc71]" />
            </div>
            <div>
              <p className="text-sm text-[#7f8c8d]">درخواست‌ها</p>
              <p className="text-2xl font-bold">{formatNumber(itemsCount)}</p>
            </div>
          </div>
        </div>
        <div className="neu p-5">
          <div className="flex items-center gap-3">
            <div className="neu-sm p-3">
              <HardDrive className="w-6 h-6 text-[#9b59b6]" />
            </div>
            <div>
              <p className="text-sm text-[#7f8c8d]">تحویل‌ها</p>
              <p className="text-2xl font-bold">{formatNumber(deliveriesCount)}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Links */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <Link
          href="/dashboard/users"
          className="neu p-6 hover:scale-[1.02] transition-transform flex items-center gap-4"
        >
          <div className="neu-sm p-3">
            <Users className="w-7 h-7 text-[#4a90d9]" />
          </div>
          <div>
            <h3 className="font-bold">مدیریت کاربران</h3>
            <p className="text-sm text-[#7f8c8d] mt-1">
              مشاهده و مدیریت کاربران سیستم
            </p>
          </div>
        </Link>

        <div className="neu p-6 flex items-center gap-4 opacity-60">
          <div className="neu-sm p-3">
            <Settings className="w-7 h-7 text-[#7f8c8d]" />
          </div>
          <div>
            <h3 className="font-bold">تنظیمات سیستم</h3>
            <p className="text-sm text-[#7f8c8d] mt-1">به زودی...</p>
          </div>
        </div>
      </div>

      {/* Backup & Restore */}
      <div className="neu p-6">
        <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
          <Database className="w-5 h-5" />
          پشتیبان‌گیری و بازیابی
        </h2>
        <p className="text-sm text-[#7f8c8d] mb-6">
          از تمام داده‌های سیستم پشتیبان بگیرید یا از فایل پشتیبان بازیابی کنید.
          توصیه می‌شود قبل از هر تغییر مهم، پشتیبان تهیه کنید.
        </p>

        <BackupRestore />
      </div>
    </div>
  );
}
