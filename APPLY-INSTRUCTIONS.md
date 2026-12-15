# راهنمای اصلی اعمال و انتشار نسخه‌های Smart Warehouse

این فایل فقط نقطه شروع است. برای نصب نسخه فعلی دستیار هوشمند و درخواست‌های منعطف، از راهنمای زیر استفاده کنید:

`AI-AND-FLEXIBLE-REQUESTS-WINDOWS-CMD.md`

راهنمای تنظیمات، محدوده داده‌ها و امنیت:

`AI-AND-FLEXIBLE-REQUESTS-SETUP.md`

## اصول غیرقابل تغییر

- همان پوشه `warehouse-web-publish`، همان مخزن `amir008-coder/warehouse-web`، شاخه `main`، همان پروژه Vercel و همان دیتابیس Turso حفظ شوند.
- فایل `.env`، `.git`، `.vercel` و فایل دیتابیس محلی را از روی نسخه ZIP جایگزین یا حذف نکنید.
- از `robocopy /MIR` استفاده نکنید.
- روی دیتابیس Turso موجود، `npx prisma db push`، `npx prisma migrate reset`، `npm run db:turso:apply` یا `npm run db:seed` را اجرا نکنید.
- مهاجرت `db:turso:migrate-assistant-requests-presence` فقط بعد از Export تازه، تطبیق Host و موفقیت `--dry-run` اجرا شود.
- قبل از Git Push فهرست فایل‌های staged را بررسی کنید؛ `.env`، توکن‌ها، دیتابیس و ZIP نباید در GitHub قرار گیرند.

## نکته درباره APIEX

دستیار به `APIEX_API_KEY` در Environment Variables سرور نیاز دارد. کلید را فقط در Vercel یا `.env` خصوصی خود تنظیم کنید؛ آن را در کد یا GitHub قرار ندهید.

برای تنظیم مدل رایگان Qwen، متغیرهای `APIEX_API_KEY` و `APIEX_MODEL=qwen/qwen3.5-9b` را در همان پروژه Vercel وارد کنید. دستورالعمل کامل در `APIEX-FREE-AI-INSTALL.md` است.
