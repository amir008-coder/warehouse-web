# Smart Warehouse — Warehouse Management Workspace

A Persian RTL warehouse-management workspace built with Next.js 15, TypeScript, Tailwind CSS, NextAuth, Prisma, and Turso/libSQL.

## Current application scope

The existing live application manages item requests, partial deliveries, archive views, statistics, users, permissions, online-presence heartbeat, and audit records. Smart Warehouse UI V3 adds a floating/collapsible desktop sidebar, a mobile drawer, a contextual top bar, persistent light/dark themes, and a data-grounded management dashboard.

**Important:** this is not yet a complete inventory WMS engine. Physical multi-warehouse inventory, warehouse locations/bins, stock ledger, receipts, purchasing, stock counts, barcode/QR operations, lot/serial traceability, and per-warehouse permissions require additional schema and backend work. The current `WarehouseItem` model represents requests, not stock balances.

## Documentation

- `UI-V3-RELEASE-NOTES.md` — changes and verification status.
- `UI-V3-INSTALL-WINDOWS.md` — Windows CMD installation and deployment steps.
- `APPLY-INSTRUCTIONS.md` — earlier admin/security migration notes; do not re-run migrations for this UI-only release.

## Environment safety

Never commit `.env` or database backups. Keep the existing `.git`, `.vercel`, environment variables, Turso database, and Vercel project. Do not run `prisma db push`, reset, seed, or database migrations as part of this UI-only release.
