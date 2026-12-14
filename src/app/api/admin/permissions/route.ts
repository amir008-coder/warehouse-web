import { NextRequest, NextResponse } from "next/server";
import { getCurrentAccess } from "@/lib/access";
import { prisma } from "@/lib/prisma";
import { ALL_PERMISSIONS, ASSIGNABLE_ROLES } from "@/lib/permissions";
import { writeAuditLog } from "@/lib/audit";

export async function PUT(req: NextRequest) {
  const access = await getCurrentAccess();
  if (!access) return NextResponse.json({ error: "ابتدا وارد سامانه شوید" }, { status: 401 });
  if (!access.permissions.includes("permissions.manage")) return NextResponse.json({ error: "اجازه تغییر دسترسی‌ها را ندارید" }, { status: 403 });

  try {
    const body = await req.json();
    const userId = typeof body.userId === "string" ? body.userId : "";
    if (!userId) return NextResponse.json({ error: "شناسه کاربر الزامی است" }, { status: 400 });
    if (userId === access.user.id) return NextResponse.json({ error: "برای امنیت، دسترسی حساب فعلی از این صفحه قابل تغییر نیست" }, { status: 400 });

    const target = await prisma.user.findUnique({ where: { id: userId }, select: { id: true, role: true, username: true } });
    if (!target) return NextResponse.json({ error: "کاربر پیدا نشد" }, { status: 404 });
    if (target.role === "SUPER_ADMIN") return NextResponse.json({ error: "دسترسی مدیر ارشد قابل تغییر نیست" }, { status: 403 });
    if (target.role === "ADMIN" && access.user.role !== "SUPER_ADMIN") {
      return NextResponse.json({ error: "تغییر حساب مدیر سیستم فقط توسط مدیر ارشد مجاز است." }, { status: 403 });
    }

    const requestedRole = body.role === undefined ? target.role : body.role;
    const role = requestedRole === "USER" ? "REQUESTER" : requestedRole;
    if (!(ASSIGNABLE_ROLES as readonly string[]).includes(role)) return NextResponse.json({ error: "نقش انتخاب‌شده معتبر نیست" }, { status: 400 });
    if (role === "ADMIN" && access.user.role !== "SUPER_ADMIN") {
      return NextResponse.json({ error: "ساخت یا ارتقای مدیر سیستم فقط توسط مدیر ارشد مجاز است." }, { status: 403 });
    }

    let permissionsValue: string;
    if (body.permissions === null || body.permissions === undefined) {
      permissionsValue = "null";
    } else if (Array.isArray(body.permissions) && body.permissions.every((key: unknown) => typeof key === "string" && ALL_PERMISSIONS.includes(key as never))) {
      permissionsValue = JSON.stringify([...new Set(body.permissions as string[])]);
    } else {
      return NextResponse.json({ error: "فهرست مجوزها نامعتبر است" }, { status: 400 });
    }

    await prisma.user.update({
      where: { id: userId },
      data: { role, permissions: permissionsValue },
    });

    const requestMeta = {
      ipAddress: req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip"),
      userAgent: req.headers.get("user-agent"),
    };
    if (role !== target.role) {
      await writeAuditLog({ userId: access.user.id, action: "CHANGE_ROLE", entityType: "User", entityId: userId, details: { username: target.username, previousRole: target.role, newRole: role }, ...requestMeta });
    }
    await writeAuditLog({ userId: access.user.id, action: "UPDATE_USER_PERMISSIONS", entityType: "User", entityId: userId, details: { username: target.username, role, permissions: body.permissions === null || body.permissions === undefined ? "INHERIT_ROLE" : body.permissions }, ...requestMeta });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Permission update failed:", error);
    return NextResponse.json({ error: "ذخیره دسترسی‌ها با خطا روبرو شد" }, { status: 500 });
  }
}
