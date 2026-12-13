# Warehouse Web – Build fixes

This archive contains source-level fixes for the ESLint/TypeScript build errors.

## Changes made

- Replaced the deprecated `next lint` script with `eslint .`.
- Replaced explicit `any` casts for NextAuth role/user fields with the project's existing NextAuth module types.
- Typed the warehouse-item Prisma filter with `Prisma.WarehouseItemWhereInput`.
- Changed `catch` parameters in `BackupRestore` from `any` to `unknown` and added safe error-message extraction.
- Removed unused imports reported by the production build.
- Removed the obsolete `@ts-ignore` from the Jalaali date helper and switched to a namespace import, using the existing `@types/jalaali-js` package.
- Added `.env.example` with placeholders only.
- Updated `.gitignore` to keep `.env` files and local SQLite database files out of commits, while allowing `.env.example`.

## Local setup

1. Run `npm ci`.
2. Copy `.env.example` to `.env` and set values for local development.
3. For local SQLite development only, set `DATABASE_URL="file:./dev.db"`.
4. Set a fresh random `NEXTAUTH_SECRET` and `NEXTAUTH_URL="http://localhost:3000"`.
5. Run `npm run db:push`, then `npm run db:seed` if you need the sample accounts/data.
6. Run `npm run lint` and `npm run build`.

## Important deployment limitation

This source still uses SQLite in `prisma/schema.prisma` and creates a plain `PrismaClient` in `src/lib/prisma.ts`. The `@prisma/adapter-libsql` and `@libsql/client` packages are present, but the adapter is not wired into the Prisma client. The uploaded project also had Prisma CLI/Client 5.22.0 alongside `@prisma/adapter-libsql` 7.10.1. Therefore this archive is **not yet a completed Turso/Vercel database migration**. Do not treat a successful build as proof that production database writes will persist on Vercel. Before production deployment, align all Prisma packages to a compatible version and implement/test the libSQL adapter configuration against Turso.

## Sensitive/local files intentionally excluded

The supplied ZIP contained a `.env` file and `prisma/dev.db`. They are intentionally not included in this cleaned source archive. Keep your own local copies secure. If the uploaded `.env` contained a real `NEXTAUTH_SECRET`, rotate it before production use. Local database contents must be backed up separately before replacing your working folder.

## Default seed credentials

The seed script creates `admin / admin123` and `user1 / user123` when those accounts do not already exist. Change these credentials before making the application publicly accessible.
