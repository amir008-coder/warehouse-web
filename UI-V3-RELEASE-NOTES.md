# Smart Warehouse UI V3 — Release Notes

## What changed

- Replaced the old in-flow sidebar with a floating, fixed right-side navigation panel on desktop.
- Added expand/collapse behavior; the user's collapsed preference is saved in browser local storage.
- Added a mobile off-canvas drawer with backdrop, Escape-to-close, and background scroll locking.
- Added a contextual top bar with the current page title, a real search shortcut for the existing item-request records, quick-create action, activity link, user identity, and a light/dark theme switch.
- Added persistent light/dark theme selection, including an early theme initialization script to reduce theme flash.
- Reworked the dashboard into a Smart Warehouse-style overview with real figures from the existing request and delivery tables, recent request records, quick actions, and audit events.
- Added clearer design tokens, balanced table density, dark-mode compatibility for existing pages, responsive layouts, and reduced-motion support.
- Updated product metadata to Smart Warehouse.

## Important scope clarification

This release is a UI/UX redesign of the current application and its existing request, delivery, archive, statistics, and user-management capabilities. It does NOT implement a complete WMS data engine. The current Prisma models remain User, AuditLog, WarehouseItem, and Delivery. Real multi-warehouse inventory, locations/bins, stock ledger, purchase orders, goods receipts, stock counts, barcode/QR workflows, and warehouse-level permissions still require separate data models, APIs, validation, and tested additive database migrations.

Dashboard labels intentionally describe real existing request/delivery data. They do not claim to show physical stock, warehouse capacity, or inventory valuation.

## Database and deployment

- No Prisma schema change is included in this UI V3 package.
- No database migration is required for these UI changes.
- Keep the existing `.env`, `.git`, `.vercel`, and production Turso configuration.
- Do not run `prisma db push`, reset, seed, or any database migration for this UI-only package.

## Verification

- Syntax-transpilation check completed for 51 TypeScript/TSX source files with zero syntax diagnostics.
- A focused TypeScript check of the changed UI/layout files passed using temporary local type stubs.
- A full `npm run lint` / `npm run build` could not be run in the build environment because npm package downloads failed with DNS `EAI_AGAIN` from `registry.npmjs.org`.
- Run the full lint/build in the existing Windows project directory before committing or deploying. Do not treat this ZIP as production-verified until those commands pass.
