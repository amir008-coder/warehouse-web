import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { getCurrentAccess } from "@/lib/access";
import { prisma } from "@/lib/prisma";
import { ASSIGNABLE_ROLES } from "@/lib/permissions";
import { writeAuditLog } from "@/lib/audit";

function requestMeta(req: NextRequest) {
  return {
    ipAddress: req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip"),
    userAgent: req.headers.get("user-agent"),
  };
}

export async function POST(req: NextRequest) {
  const access = await getCurrentAccess();
  if (!access) return NextResponse.json({ error: "ابتدا وارد سامانه شوید" }, { status: 401 });
  if (!access.permissions.includes("users.create")) return NextResponse.json({ error: "اجازه ایجاد کاربر ندارید" }, { status: 403 });

  try {
    const body = await req.json();
    const username = typeof body.username === "string" ? body.username.trim() : "";
    const password = typeof body.password === "string" ? body.password : "";
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const role = typeof body.role === "string" ? body.role : "REQUESTER";

    if (!/^[a-zA-Z0-9._-]{3,32}$/.test(username)) return NextResponse.json({ error: "نام کاربری باید ۳ تا ۳۲ کاراکتر و شامل حروف انگلیسی، عدد، نقطه، خط تیره یا زیرخط باشد." }, { status: 400 });
    if (name.length < 2 || name.length > 80) return NextResponse.json({ error: "نام باید بین ۲ تا ۸۰ کاراکتر باشد." }, { status: 400 });
    if (password.length < 10) return NextResponse.json({ error: "رمز عبور باید حداقل ۱۰ کاراکتر باشد." }, { status: 400 });
    if (!(ASSIGNABLE_ROLES as readonly string[]).includes(role)) return NextResponse.json({ error: "نقش انتخاب‌شده معتبر نیست." }, { status: 400 });
    if (role === "ADMIN" && access.user.role !== "SUPER_ADMIN") {
      return NextResponse.json({ error: "ایجاد مدیر سیستم فقط توسط مدیر ارشد مجاز است." }, { status: 403 });
    }
    if (!access.permissions.includes("permissions.manage") && role !== "REQUESTER") {
      return NextResponse.json({ error: "برای تخصیص این نقش، مجوز مدیریت نقش و دسترسی لازم است." }, { status: 403 });
    }

    const existing = await prisma.user.findUnique({ where: { username }, select: { id: true } });
    if (existing) return NextResponse.json({ error: "این نام کاربری قبلاً ثبت شده است" }, { status: 409 });

    const hashedPassword = await bcrypt.hash(password, 12);
    const user = await prisma.user.create({
      data: { username, password: hashedPassword, name, role, permissions: "null", isActive: true, mustChangePassword: true },
      select: { id: true, username: true, name: true, role: true, createdAt: true },
    });

    await writeAuditLog({ userId: access.user.id, action: "CREATE_USER", entityType: "User", entityId: user.id, details: { username, name, role }, ...requestMeta(req) });
    return NextResponse.json(user, { status: 201 });
  } catch (error) {
    console.error("Create user failed:", error);
    return NextResponse.json({ error: "ایجاد کاربر با خطا روبرو شد" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const access = await getCurrentAccess();
  if (!access) return NextResponse.json({ error: "ابتدا وارد سامانه شوید" }, { status: 401 });
  if (!access.permissions.includes("users.delete")) return NextResponse.json({ error: "اجازه تغییر وضعیت کاربر را ندارید" }, { status: 403 });

  try {
    const body = await req.json();
    const id = typeof body.id === "string" ? body.id : "";
    if (!id || id === access.user.id) return NextResponse.json({ error: "شناسه نامعتبر است یا نمی‌توانید حساب خودتان را غیرفعال کنید." }, { status: 400 });
    const target = await prisma.user.findUnique({ where: { id }, select: { id: true, username: true, role: true, isActive: true } });
    if (!target) return NextResponse.json({ error: "کاربر پیدا نشد" }, { status: 404 });
    if (target.role === "SUPER_ADMIN") return NextResponse.json({ error: "حساب مدیر ارشد قابل غیرفعال‌سازی نیست" }, { status: 403 });
    if (target.role === "ADMIN" && access.user.role !== "SUPER_ADMIN") return NextResponse.json({ error: "غیرفعال‌سازی مدیر سیستم فقط توسط مدیر ارشد مجاز است." }, { status: 403 });
    if (typeof body.isActive !== "boolean") return NextResponse.json({ error: "وضعیت جدید حساب معتبر نیست." }, { status: 400 });

    const isActive = body.isActive;
    await prisma.user.update({ where: { id }, data: { isActive } });
    await writeAuditLog({ userId: access.user.id, action: isActive ? "ACTIVATE_USER" : "DEACTIVATE_USER", entityType: "User", entityId: id, details: { username: target.username }, ...requestMeta(req) });
    return NextResponse.json({ success: true, isActive });
  } catch (error) {
    console.error("Update user state failed:", error);
    return NextResponse.json({ error: "تغییر وضعیت کاربر ناموفق بود" }, { status: 500 });
  }
}
