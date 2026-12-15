# راه‌اندازی Turso برای سامانه مدیریت انبار

۱. در Turso دیتابیس موردنظر را انتخاب کنید و URL و Auth Token آن را دریافت کنید.
۲. مقادیر `TURSO_DATABASE_URL` و `TURSO_AUTH_TOKEN` را در `.env` محلی قرار دهید. مقدارها را برای هیچ‌کس ارسال نکنید.
۳. اتصال را بررسی کنید:

```cmd
npm run db:turso:check
```

۴. اگر دیتابیس جدول‌های فعلی برنامه را دارد، قبل از هر تغییری backup بگیرید و مهاجرت افزایشی کامل پنل مدیریتی را اجرا کنید؛ این مهاجرت ستون‌های امنیتی User و جدول AuditLog را ایجاد می‌کند:

```cmd
set CONFIRM_TURSO_HOST=نام-میزبان-دیتابیس-تأییدشده
npm run db:turso:migrate-admin-schema
set CONFIRM_TURSO_HOST=
npx prisma generate
```

۵. مدیر اولیه را در صورت نیاز با اسکریپت امن بسازید:

```cmd
set BOOTSTRAP_USERNAME=your_admin_name
set BOOTSTRAP_PASSWORD=Use_A_Long_Unique_Password
set BOOTSTRAP_NAME=مدیر ارشد
npm run bootstrap:admin
```

۶. در Vercel متغیرهای `TURSO_DATABASE_URL`، `TURSO_AUTH_TOKEN`، `NEXTAUTH_SECRET` و `NEXTAUTH_URL` را در محیط Production تنظیم کنید.

**مهم:** از حساب‌های پیش‌فرض قدیمی استفاده نکنید. دستور seed را روی Production اجرا نکنید. هیچ دستور `prisma migrate`، `prisma db push`، `prisma migrate reset` یا `db:turso:apply` را روی دیتابیس Remote فعلی اجرا نکنید. جزئیات بیشتر در `APPLY-INSTRUCTIONS.md` است.

## مهاجرت تکمیلی دستیار هوشمند و درخواست منعطف

پس از تهیه Export تازه و تطبیق Host، راهنمای `AI-AND-FLEXIBLE-REQUESTS-WINDOWS-CMD.md` را اجرا کنید. مهاجرت `db:turso:migrate-assistant-requests-presence` جدول `RequestHeader` و `PresenceSession` را می‌سازد و ستون `WarehouseItem.specifications` را در صورت نبودن اضافه می‌کند. ابتدا حتماً Dry Run را اجرا کنید. هیچ رمز، توکن یا فایل `.env` را ارسال یا Commit نکنید.
