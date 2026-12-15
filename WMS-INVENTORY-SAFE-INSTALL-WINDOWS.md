# راهنمای امن نصب ماژول موجودی WMS در Windows CMD

این نسخه فقط جداول پایه `Warehouse`، `Product` و `StockMovement` را ایجاد می‌کند. داده‌های قدیمی درخواست و تحویل را تبدیل یا حذف نمی‌کند.

## پیش‌نیازها
1. از دیتابیس درست Turso (همان Host پروژه Production) گزینه **Export Database** را اجرا کرده باش و فایل SQLite را در مکانی امن خارج از پوشه پروژه نگه دار.
2. مطمئن شو `.env` محلی همچنان به دیتابیس موردنظر وصل است. مقدار Token را چاپ یا ارسال نکن.
3. پروژه باید در پوشه `C:\Users\AMIR A\Downloads\warehouse-web-publish` باشد.

## جایگزینی فایل‌های نسخه
ZIP را در Downloads قرار بده و در CMD اجرا کن:

```cmd
cd /d "C:\Users\AMIR A\Downloads"
mkdir "warehouse-web-wms-safe-v2-extracted"
tar -xf "warehouse-web-wms-safe-v2.zip" -C "warehouse-web-wms-safe-v2-extracted"
robocopy "warehouse-web-wms-safe-v2-extracted" "warehouse-web-publish" /E /XD ".git" ".vercel" "node_modules" ".next" /XF ".env" ".env.local" ".env.production" "*.db" "*.sqlite" "*.sqlite3" "*.db-journal"
```

از `/MIR` استفاده نکن. این دستور پوشه `.git`، `.vercel`، وابستگی‌های نصب‌شده و فایل‌های محرمانه محلی را جایگزین نمی‌کند.

## تست کد قبل از دیتابیس

```cmd
cd /d "C:\Users\AMIR A\Downloads\warehouse-web-publish"
npx prisma generate
npm run lint
npm run build
```

اگر هرکدام خطا داد، ادامه نده و خروجی کامل خطا را بررسی کن.

## پیش‌بررسی بدون تغییر دیتابیس

Host تأییدشده فعلی پروژه:

```text
database-purple-dog-vercel-icfg-h2ajqnsnj2gqkes1mkyt2wbj.aws-us-east-1.turso.io
```

در همان پنجره CMD اجرا کن:

```cmd
set CONFIRM_TURSO_HOST=database-purple-dog-vercel-icfg-h2ajqnsnj2gqkes1mkyt2wbj.aws-us-east-1.turso.io
set CONFIRM_TURSO_BACKUP=YES
npm run db:turso:migrate-inventory -- --dry-run
```

`--dry-run` فقط Host، وجود Export تأییدشده، جدول‌ها، ستون‌های پایه و تعداد رکوردها را بررسی می‌کند. در این حالت هیچ جدولی ساخته نمی‌شود. اگر Host یا ساختار اشتباه بود، اسکریپت باید متوقف شود.

## اجرای واقعی مهاجرت

فقط اگر پیش‌بررسی موفق بود و فایل Export را واقعاً در اختیار داری، اجرا کن:

```cmd
npm run db:turso:migrate-inventory
```

اسکریپت سه جدول `Warehouse`، `Product` و `StockMovement` را با `IF NOT EXISTS` ایجاد می‌کند، انبار پیش‌فرض `MAIN` را در صورت نبودن اضافه می‌کند و تعداد رکوردهای `User`، `AuditLog`، `WarehouseItem` و `Delivery` را قبل و بعد مقایسه می‌کند.

پس از موفقیت:

```cmd
set CONFIRM_TURSO_HOST=
set CONFIRM_TURSO_BACKUP=
npm run db:turso:check
npx prisma generate
npm run lint
npm run build
```

## ممنوع در این مرحله

روی دیتابیس موجود این دستورها را اجرا نکن:

```cmd
npx prisma db push
npx prisma migrate reset
npm run db:turso:apply
npm run db:seed
```

## بعد از مهاجرت

- جدول `Product` خالی است؛ کالاها باید از کاتالوگ تعریف شوند.
- انبار `MAIN` ایجاد می‌شود؛ انبارهای دیگر را مدیر تعریف می‌کند.
- موجودی کالاهای قدیمی از روی درخواست‌های `WarehouseItem` حدس زده نمی‌شود. فقط رسید یا اصلاح موجودی تأییدشده، موجودی واقعی را ایجاد می‌کند.
- این نسخه هنوز Bin، رزرو، تبدیل واحد، Cycle Count، بارکد، رسید رسمی تأمین‌کننده یا خروجی XLSX/PDF واقعی را کامل ندارد.
- قبل از Push به GitHub و انتشار Vercel، صفحه موجودی را با کالای آزمایشی و مقدار کم، در دیتابیس آزمایشی بررسی کن.
