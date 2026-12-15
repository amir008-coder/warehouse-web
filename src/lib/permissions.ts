export const PERMISSION_GROUPS = [
  {
    title: "داشبورد و مشاهده اطلاعات",
    permissions: [
      { key: "dashboard.view", label: "مشاهده داشبورد" },
      { key: "items.view", label: "مشاهده درخواست‌ها و جزئیات کالا" },
      { key: "archive.view", label: "مشاهده بایگانی" },
      { key: "stats.view", label: "مشاهده آمار و گزارش‌ها" },
    ],
  },
  {
    title: "عملیات درخواست و تحویل",
    permissions: [
      { key: "items.create", label: "ثبت درخواست جدید" },
      { key: "items.update", label: "ویرایش درخواست‌ها" },
      { key: "items.delete", label: "حذف درخواست‌ها" },
      { key: "items.deliver", label: "ثبت تحویل کالا" },
    ],
  },
  {
    title: "مدیریت کاربران و نظارت",
    permissions: [
      { key: "users.view", label: "مشاهده فهرست کاربران" },
      { key: "users.create", label: "ایجاد کاربر" },
      { key: "users.delete", label: "غیرفعال‌سازی کاربران" },
      { key: "permissions.manage", label: "تغییر نقش و تنظیم دسترسی کاربران" },
      { key: "online.view", label: "مشاهده کاربران آنلاین" },
      { key: "audit.view", label: "مشاهده گزارش فعالیت‌ها" },
    ],
  },
  {
    title: "انبار و موجودی",
    permissions: [
      { key: "products.manage", label: "تعریف کالا و انبار" },
      { key: "stock.view", label: "مشاهده موجودی و گردش کالا" },
      { key: "stock.move", label: "ثبت رسید ورود، حواله خروج و انتقال" },
      { key: "stock.adjust", label: "اصلاح موجودی و انبارگردانی" },
    ],
  },
  {
    title: "دستیار هوشمند",
    permissions: [
      { key: "assistant.use", label: "استفاده از دستیار هوشمند" },
    ],
  },
  {
    title: "مدیریت و پشتیبان‌گیری",
    permissions: [
      { key: "admin.view", label: "مشاهده پنل مدیریت" },
      { key: "backup.create", label: "تهیه نسخه پشتیبان" },
      { key: "backup.restore", label: "بازیابی نسخه پشتیبان" },
    ],
  },
] as const;

export type PermissionKey = (typeof PERMISSION_GROUPS)[number]["permissions"][number]["key"];
export const ALL_PERMISSIONS = PERMISSION_GROUPS.flatMap((group) =>
  group.permissions.map((permission) => permission.key)
) as PermissionKey[];

export const ROLE_LABELS: Record<string, string> = {
  SUPER_ADMIN: "مدیر ارشد",
  ADMIN: "مدیر سیستم",
  MANAGER: "مدیر انبار",
  OPERATOR: "اپراتور",
  REQUESTER: "درخواست‌کننده",
  AUDITOR: "حسابرس",
  USER: "کاربر عادی",
};

export const ASSIGNABLE_ROLES = ["ADMIN", "MANAGER", "OPERATOR", "REQUESTER", "AUDITOR"] as const;

const ROLE_DEFAULTS: Record<string, PermissionKey[]> = {
  SUPER_ADMIN: ALL_PERMISSIONS,
  ADMIN: ALL_PERMISSIONS,
  MANAGER: [
    "dashboard.view", "items.view", "items.create", "items.update", "items.deliver", "assistant.use",
    "archive.view", "stats.view", "online.view", "admin.view", "backup.create",
    "stock.view", "stock.move", "stock.adjust", "products.manage",
  ],
  OPERATOR: ["dashboard.view", "items.view", "items.create", "items.deliver", "stock.view", "stock.move", "assistant.use"],
  REQUESTER: ["dashboard.view", "items.view", "items.create", "stock.view", "assistant.use"],
  AUDITOR: ["dashboard.view", "items.view", "archive.view", "stats.view", "online.view", "audit.view", "stock.view", "assistant.use"],
  USER: ["dashboard.view", "items.view", "items.create", "assistant.use"],
};

export function parseCustomPermissions(value: string | null | undefined): PermissionKey[] | null {
  if (value === null || value === undefined || value === "null") return null;
  try {
    const parsed: unknown = JSON.parse(value);
    if (!Array.isArray(parsed)) return [];
    return [...new Set(parsed.filter((key): key is PermissionKey =>
      typeof key === "string" && ALL_PERMISSIONS.includes(key as PermissionKey)
    ))];
  } catch {
    // Corrupt custom permissions must fail closed, never fall back to a role's wider defaults.
    return [];
  }
}

export function resolvePermissions(role: string, customValue?: string | null): PermissionKey[] {
  if (role === "SUPER_ADMIN") return [...ALL_PERMISSIONS];
  const custom = parseCustomPermissions(customValue);
  if (custom !== null) return custom;
  return [...(ROLE_DEFAULTS[role] || ROLE_DEFAULTS.REQUESTER)];
}

export function hasPermission(permissions: readonly string[], permission: PermissionKey): boolean {
  return permissions.includes(permission);
}
