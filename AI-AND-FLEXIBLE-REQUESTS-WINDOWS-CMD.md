# راهنمای نصب – Warehouse AI، درخواست منعطف و حضور دقیق کاربران

این بسته برای ادامه همان پروژه `warehouse-web-publish` است. مخزن GitHub، شاخه `main`، پروژه Vercel و دیتابیس Turso قبلی باید حفظ شوند. فایل واقعی `.env`، کلید APIEX و توکن Turso داخل ZIP نیستند.

## امکانات افزوده‌شده

### دستیار هوشمند
- مسیر صفحه: `/dashboard/assistant`؛ API: `POST /api/assistant`.
- پاسخ فارسی/انگلیسی بر اساس snapshot محدود داده‌های دیتابیس و مجوز همان کاربر.
- داده موجودی فقط با `stock.view`، درخواست‌ها با `items.view`، رویدادها با `audit.view` و حضور با `online.view` وارد snapshot می‌شوند.
- فقط‌خواندنی است؛ عملیات ثبت، ویرایش، حذف، رزرو یا تأیید انجام نمی‌دهد.
- ۶ پرسش در دقیقه و ۱۰۰ پرسش در ساعت برای کل سامانه، ۱۲ پیام در زمینه ارسالی و ۲۵۰۰ نویسه برای هر پیام.
- تاریخچه گفتگو در localStorage مرورگر همان کاربر ذخیره می‌شود.
- مدل پیش‌فرض `qwen/qwen3.5-9b` و متغیر قابل تنظیم `APIEX_MODEL` است.

**کلید API:** در Vercel همان پروژه → Settings → Environment Variables متغیر `APIEX_API_KEY` را برای Production اضافه کنید. در صورت نیاز Preview را هم انتخاب کنید. کلید را داخل کد، GitHub یا گفتگو نفرستید. پس از ذخیره متغیر، Deployment جدیدی در همان پروژه اجرا کنید. اگر کلید تنظیم نشده باشد، دستیار با خطای 503 پیکربندی‌نشدن پاسخ می‌دهد. مدل انتخاب‌شده در صفحه فعلی APIEX به‌عنوان رایگان فهرست شده است؛ سهمیه رایگان محدود و تابع سقف‌های روزانه/ساعتی سرویس است.

متن سؤال و خلاصه داده مجاز مرتبط برای پردازش به APIEX ارسال می‌شود. کد `store:false` ارسال نمی‌کند؛ بنابراین پیش از استفاده از داده‌های حساس، سیاست حفظ حریم خصوصی و نگهداری داده APIEX را بررسی کنید. رمز، توکن یا اطلاعات محرمانه غیرضروری وارد چت نکنید.

### فرم درخواست منعطف
- تا ۱۰۰ قلم آزاد در یک درخواست.
- نام و کد دلخواه؛ کد اختیاری.
- واحد متنی آزاد؛ مقدار باید عدد صحیح مثبت باشد (اعشار/تبدیل واحد فعلاً پشتیبانی نمی‌شود).
- توضیح مستقل هر قلم و تا ۲۰ مشخصه اختصاصی برای هر قلم.
- تا ۵۰ فیلد دلخواه برای سربرگ درخواست.
- دپارتمان، درخواست‌کننده/تحویل‌گیرنده، محل تحویل، تماس، مرکز هزینه، هدف، اولویت و تاریخ نیاز.
- تکثیر قلم و ویرایش کامل گروه درخواست.
- قلم دارای سابقه تحویل حذف نمی‌شود؛ هویت و مشخصات قلم تحویل‌شده برای حفظ سابقه قفل می‌شود.
- درخواست‌های قدیمی با `requestNumber` به سربرگ‌های `LEGACY` متصل می‌شوند؛ ردیف‌های قبلی حذف نمی‌شوند.

### حضور کاربران
- هر تب مرورگر شناسه نشست مستقل دارد.
- heartbeat هر ۲۵ ثانیه؛ نشست پس از ۹۰ ثانیه بدون heartbeat معتبر آفلاین محسوب می‌شود.
- فهرست مدیریت هر ۱۵ ثانیه تازه می‌شود.
- خروج عادی و بستن صفحه تلاش می‌کند نشست همان لحظه پایان یابد؛ هنگام crash یا قطع شبکه ممکن است تا پایان lease زمان ببرد.
- «آنلاین» یعنی حداقل یک تب معتبر از سامانه باز و heartbeat آن تازه است، نه تشخیص حضور فیزیکی کاربر.

## ۱) دانلود و پشتیبان‌گیری

ZIP را در Downloads قرار دهید. CMD را باز کنید:

```cmd
cd /d "C:\Users\AMIR A\Downloads"
robocopy "warehouse-web-publish" "warehouse-web-publish-backup-ai-v1" /E /XD ".git" ".vercel" "node_modules" ".next"
```

اگر پوشه پشتیبان از قبل وجود دارد، نام تازه‌ای انتخاب کنید. از `/MIR` استفاده نکنید.

## ۲) استخراج و جایگزینی فایل‌ها

```cmd
mkdir "warehouse-web-ai-flexible-requests-v1-extracted"
tar -xf "warehouse-web-ai-flexible-requests-v1.zip" -C "warehouse-web-ai-flexible-requests-v1-extracted"
robocopy "warehouse-web-ai-flexible-requests-v1-extracted" "warehouse-web-publish" /E /XD ".git" ".vercel" "node_modules" ".next" /XF ".env" ".env.*" "*.db" "*.sqlite" "*.sqlite3" "*.db-journal"
copy /Y "warehouse-web-ai-flexible-requests-v1-extracted\.env.example" "warehouse-web-publish\.env.example"
```

همه فایل‌های `.env` و `.env.*` خصوصی در پروژه فعلی حفظ می‌شوند؛ فقط فایل نمونه و بدون Secret یعنی `.env.example` جداگانه جایگزین می‌شود. از `/MIR` استفاده نکنید.

## ۳) تست کد روی ویندوز

```cmd
cd /d "C:\Users\AMIR A\Downloads\warehouse-web-publish"
npx prisma generate
npm run lint
npm run build
```

قبل از مهاجرت دیتابیس باید هر سه دستور بدون خطای نهایی تمام شوند. این بسته وابستگی جدیدی به `package.json` اضافه نمی‌کند؛ اگر `node_modules` موجود و سالم است، `npm ci` لازم نیست.

## ۴) پشتیبان Turso و تأیید Host

در پنل Turso از دیتابیس Production که Vercel واقعاً به آن وصل است، Export تازه SQLite بگیرید و فایل را بیرون از پوشه پروژه نگه دارید. Host مربوط به `TURSO_DATABASE_URL` را با Environment Variables در Vercel تطبیق دهید. سپس در همان CMD:

```cmd
set CONFIRM_TURSO_HOST=database-purple-dog-vercel-icfg-h2ajqnsnj2gqkes1mkyt2wbj.aws-us-east-1.turso.io
set CONFIRM_TURSO_BACKUP=YES
npm run db:turso:check
```

اگر Host دقیقاً همان دیتابیس Production نیست، متوقف شوید.

## ۵) جداول موجودی (فقط اگر هنوز ایجاد نشده‌اند)

اگر `Warehouse`، `Product` و `StockMovement` هر سه در خروجی `db:turso:check` هستند، این بخش را رد کنید. اگر هر سه وجود ندارند، ابتدا Dry Run:

```cmd
npm run db:turso:migrate-inventory -- --dry-run
```

فقط اگر Dry Run موفق و تعداد رکوردهای پایه منطقی بود:

```cmd
npm run db:turso:migrate-inventory
```

اگر فقط بخشی از این سه جدول وجود دارد یا اسکریپت خطا می‌دهد، متوقف شوید و خطا را بررسی کنید.

## ۶) مهاجرت درخواست/حضور

ابتدا Dry Run:

```cmd
npm run db:turso:migrate-assistant-requests-presence -- --dry-run
```

اگر موفق بود:

```cmd
npm run db:turso:migrate-assistant-requests-presence
```

این مهاجرت `WarehouseItem.description` و `WarehouseItem.specifications`، جدول `RequestHeader` و `PresenceSession` را به‌صورت افزایشی ایجاد می‌کند. درخواست‌های قدیمی به سربرگ‌های `LEGACY` متصل می‌شوند؛ ردیف‌های قدیمی حفظ می‌شوند. شمار رکوردهای پایه و Foreign Key check کنترل می‌شود.

بعد از موفقیت، محافظ‌ها را پاک و جدول‌ها را بررسی کنید:

```cmd
set CONFIRM_TURSO_HOST=
set CONFIRM_TURSO_BACKUP=
npm run db:turso:check
```

## ۷) تنظیم دستیار در Vercel

در همان پروژه Vercel، از مسیر Settings → Environment Variables متغیرهای زیر را اضافه کنید:

- `APIEX_API_KEY`: کلید محرمانه API که فقط خودتان از پنل APIEX می‌گیرید؛ آن را در چت، GitHub یا فایل سورس قرار ندهید.
- `APIEX_MODEL`: مقدار `qwen/qwen3.5-9b`؛ اگر حساب شما به این مدل دسترسی ندارد، شناسه مدلی را بگذارید که در حساب API شما فعال است.

برای Production و در صورت نیاز Preview انتخاب کنید و بعد از ذخیره متغیرها، Deployment جدید بسازید. بدون کلید، صفحه چت با پیام پیکربندی‌نشدن سرویس پاسخ می‌دهد. هزینه API با مصرف واقعی حساب می‌شود.

توجه: درخواست‌های چت و خلاصه محدودی از داده‌های مجاز کاربر برای پردازش به APIEX ارسال می‌شوند. پیش از استفاده از داده‌های حساس، سیاست نگهداری و حریم خصوصی APIEX را بررسی کنید. پرسش‌های مربوط به تماس با مدیر از پاسخ ثابت داخلی استفاده می‌کنند و به مدل فرستاده نمی‌شوند.

## ۹) آزمایش عملی و نکته اتصال دیتابیس

قبل از اجرای `npm run dev` مطمئن شوید `.env` به دیتابیس آزمایشی وصل است. اگر `.env` فعلی شامل `TURSO_DATABASE_URL` و `TURSO_AUTH_TOKEN` Production باشد، اجرای محلی می‌تواند به دیتابیس اصلی وصل شود. برای آزمایش عملی از Turso staging جداگانه استفاده کنید؛ روی Production با داده آزمایشی تست نکنید.

```cmd
npm run dev
```

- درخواست جدید: تا ۱۰۰ قلم، واحد آزاد، توضیح و مشخصه اختصاصی.
- ویرایش گروه درخواست: افزودن/تکثیر/حذف قلم؛ قلم تحویل‌شده نباید حذف یا از نظر هویت تغییر کند.
- آنلاین کاربران: `/dashboard/admin/online`؛ دو تب یا دو مرورگر باز کنید و تعداد نشست‌ها را بررسی کنید.
- دستیار: `/dashboard/assistant`؛ پس از تنظیم `APIEX_API_KEY` در محیطی که برنامه اجرا می‌شود سؤال آزمایشی بپرسید.
- دستیار فقط‌خواندنی است و عملیات تغییر موجودی یا تأیید را اجرا نمی‌کند.

## ۱۰) ثبت و انتشار روی همان GitHub

پس از موفقیت Build، مهاجرت روی دیتابیس آزمایشی و آزمایش عملی، وارد پوشه پروژه شوید و فایل‌های tracked تغییرکرده را اضافه کنید. برای فایل‌های جدید از مسیرهای مشخص زیر استفاده کنید تا ZIP و فایل عجیب/محلی ناخواسته وارد Git نشوند:

```cmd
git add -u
git add -- ".env.example" "AI-AND-FLEXIBLE-REQUESTS-WINDOWS-CMD.md" "AI-AND-FLEXIBLE-REQUESTS-SETUP.md" "AI-AND-FLEXIBLE-REQUESTS-RELEASE.md" "AI-AND-FLEXIBLE-REQUESTS-TEST-REPORT.md" "src/app/(dashboard)/dashboard/assistant/page.tsx" "src/app/api/assistant/route.ts" "src/components/AssistantChat.tsx" "scripts/migrate-assistant-requests-presence.mjs" "prisma/migrations/20261215190000_add_request_headers_presence/migration.sql"
git diff --cached --check
git diff --cached --name-only
```

فهرست را بررسی کنید: `.env` واقعی، فایل SQLite، ZIP، توکن یا فایل با نام ناشناس نباید در آن باشد. سپس روی همان مخزن `amir008-coder/warehouse-web` و شاخه `main` Commit/Push کنید تا همان پروژه Vercel به‌روزرسانی شود.

## دستورات ممنوع برای دیتابیس موجود

از `npx prisma db push`، `npx prisma migrate reset`، `npm run db:turso:apply` و `npm run db:seed` روی دیتابیس Production استفاده نکنید.

