# راهنمای اتصال Turso

برنامه در Vercel از Turso/libSQL برای دیتابیس پایدار استفاده می‌کند. در نسخه فعلی، `DATABASE_URL` در توسعه محلی برای SQLite نگه داشته می‌شود و اتصال Remote از `TURSO_DATABASE_URL` و `TURSO_AUTH_TOKEN` استفاده می‌کند.

## متغیرهای محیطی

در فایل `.env` محلی و در Vercel Environment Variables این مقادیر را تنظیم کنید:

- `TURSO_DATABASE_URL`
- `TURSO_AUTH_TOKEN`
- `NEXTAUTH_SECRET`
- `NEXTAUTH_URL`

هرگز مقدار واقعی Token یا Secret را در چت، GitHub یا فایل ZIP منتشر نکنید.

## بررسی دیتابیس موجود

```cmd
npm run db:turso:check
```

اگر جدول‌های برنامه از قبل وجود دارند، فایل `prisma/turso-init.sql` را اجرا نکنید. این فایل فقط برای دیتابیس خالی است.

## مهاجرت افزایشی پنل مدیریتی

پس از تهیه نسخه پشتیبان از دیتابیس هدف:

```cmd
set CONFIRM_TURSO_HOST=نام-میزبان-دیتابیس-تأییدشده
npm run db:turso:migrate-admin-schema
set CONFIRM_TURSO_HOST=
```

این دستور میزبان را با مقدار تأییدشده مقایسه می‌کند، ستون‌های امنیتی موردنیاز را در `User` اضافه می‌کند، جدول `AuditLog` و ایندکس‌هایش را در صورت نبودن ایجاد می‌کند و تعداد رکوردهای `User`، `WarehouseItem` و `Delivery` را قبل و بعد کنترل می‌کند. برای دیتابیس موجود، این مهاجرت کامل لازم است؛ اسکریپت قدیمی افزودن فقط `permissions` کافی نیست.

پس از مهاجرت:

```cmd
npx prisma generate
npm run lint
npm run build
```

## ساخت مدیر ارشد

```cmd
set BOOTSTRAP_USERNAME=your_admin_name
set BOOTSTRAP_PASSWORD=Use_A_Long_Unique_Password
set BOOTSTRAP_NAME=مدیر ارشد
npm run bootstrap:admin
```

اسکریپت مدیر ارشد در صورتی که حساب انتخاب‌شده از قبل وجود داشته باشد، رمز یا نقش او را بازنویسی نمی‌کند.

از حساب‌های پیش‌فرض ثابت استفاده نکنید. اجرای seed در Production غیرفعال است و seed نیز حساب کاربری یا رمز ثابت ایجاد نمی‌کند.
