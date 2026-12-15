# نصب Smart Warehouse UI V3 در Windows CMD

> این بسته فقط تغییرات رابط کاربری را دارد و مهاجرت دیتابیس لازم ندارد. فایل `.env` و پوشه `.git` فعلی را نگه دارید.

## 1) آماده‌سازی

1. فایل `warehouse-web-smart-ui-v3.zip` را در Downloads قرار دهید.
2. از پوشه `warehouse-web-publish` یک نسخه پشتیبان جداگانه بگیرید.
3. ZIP را در یک پوشه موقت استخراج کنید.

نمونه دستورها در CMD:

```cmd
cd /d "C:\Users\AMIR A\Downloads"
mkdir "warehouse-web-smart-ui-v3-extracted"
tar -xf "warehouse-web-smart-ui-v3.zip" -C "warehouse-web-smart-ui-v3-extracted"
```

## 2) کپی فایل‌ها روی پروژه موجود

```cmd
robocopy "C:\Users\AMIR A\Downloads\warehouse-web-smart-ui-v3-extracted" "C:\Users\AMIR A\Downloads\warehouse-web-publish" /E /XD ".git" ".vercel" "node_modules" ".next" /XF ".env" ".env.local" ".env.production" "*.db" "*.sqlite" "*.sqlite3" "*.db-journal"
```

از `/MIR` استفاده نکنید. این دستور پوشه‌های Git/Vercel، نصب بسته‌ها و فایل‌های محیطی را جایگزین نمی‌کند.

## 3) بررسی محلی

```cmd
cd /d "C:\Users\AMIR A\Downloads\warehouse-web-publish"
npx prisma generate
npm run lint
npm run build
```

از آنجا که `package.json` و `package-lock.json` این نسخه تغییر نکرده‌اند، در حالت عادی نیازی به نصب مجدد بسته‌ها نیست. اگر نصب محلی خراب یا ناقص است، ابتدا مطمئن شوید شبکه به registry.npmjs.org دسترسی دارد، سپس `npm ci` را اجرا کنید.

## 4) بررسی رابط کاربری

پس از موفقیت lint و build، در صورت تمایل محیط محلی را اجرا کنید:

```cmd
npm run dev
```

هشدار: اگر `.env` محلی همچنان به دیتابیس Production Turso اشاره می‌کند، اجرای محیط محلی ممکن است داده‌های اصلی را بخواند یا تغییر دهد. برای تست نوشتنی، از دیتابیس آزمایشی جداگانه استفاده کنید. در UI V3 برای اجرا نیازی به تغییر دیتابیس نیست.

موارد تست:
- منوی شناور در دسکتاپ ثابت در سمت راست است.
- دکمه جمع/باز کردن منو، عرض محتوای اصلی را نیز تنظیم می‌کند.
- در موبایل، منو کشویی است و با کلیک روی پس‌زمینه یا Escape بسته می‌شود.
- حالت روشن/تاریک پس از بارگذاری مجدد حفظ می‌شود.
- جست‌وجوی نوار بالا به جست‌وجوی درخواست‌های موجود هدایت می‌شود.
- کارت‌های داشبورد از داده واقعی درخواست و تحویل استفاده می‌کنند.
- نمایش داشبورد با کاربری که مجوز Audit ندارد، بدون خواندن گزارش فعالیت انجام می‌شود.

## 5) انتشار روی همان GitHub/Vercel

فقط پس از موفقیت lint و build:

```cmd
git status --short
git add -A
git diff --cached --name-only
git diff --cached --check
```

بررسی کنید `.env`، فایل‌های دیتابیس، توکن‌ها، رمزها و فایل ZIP در لیست stage نشده باشند. سپس:

```cmd
git commit -m "Redesign Smart Warehouse UI with floating navigation and theme support"
git push origin main
```

Vercel باید از همان مخزن و پروژه فعلی deploy کند. هیچ پروژه یا دامنه جدیدی نسازید.
