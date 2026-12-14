# Turso connection patch for warehouse-web

This patch keeps the project on Prisma ORM 6.19.3, with the matching libSQL adapter 6.19.3. It does not move the project to Prisma 7, avoiding Prisma 7's generator/output/config breaking changes.

## Files to replace

- `package.json`
- `src/lib/prisma.ts`
- `prisma/seed.ts`

`prisma/schema.prisma` remains SQLite-compatible and keeps `url = env("DATABASE_URL")` for local Prisma CLI/schema-diff commands. `DATABASE_URL` is a local SQLite file URL; application runtime uses `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` when both are set.

## Local environment

Keep a local `.env` file (never commit it) with:

```env
DATABASE_URL="file:./dev.db"
TURSO_DATABASE_URL="libsql://YOUR-DATABASE-USERNAME.turso.io"
TURSO_AUTH_TOKEN="YOUR_DATABASE_TOKEN"
NEXTAUTH_SECRET="YOUR_LOCAL_SECRET"
NEXTAUTH_URL="http://localhost:3000"
```

The `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` must be the same credentials configured in Vercel. Do not put their values in GitHub or in chat.

## Install and validate

Run in the project root:

```cmd
npm install
npm run lint
npm run build
```

`npm install` updates `package-lock.json` for the aligned Prisma versions. Do not hand-edit the lockfile.

## Create the initial SQL for Turso

Do not run `prisma db push` against the remote Turso URL. Prisma's Turso guide recommends generating SQL from the Prisma schema and applying it through the Turso CLI.

With `DATABASE_URL` set to the local SQLite file in `.env`, run:

```cmd
npx prisma migrate diff --from-empty --to-schema-datamodel prisma/schema.prisma --script > prisma\turso-init.sql
```

Before applying it, inspect the Turso database and ensure it has no existing application tables. If it is empty, apply the SQL using the Turso CLI after logging in:

```cmd
turso auth login
turso db list
turso db shell YOUR_DATABASE_NAME < prisma\turso-init.sql
```

Replace `YOUR_DATABASE_NAME` with the exact database name returned by `turso db list`. Do not run the initialization SQL if the tables already exist; inspect the schema first to avoid duplicate-table errors or overwriting data.

## Seed the Turso database

Once the tables exist, `npm run db:seed` connects directly to Turso via the adapter and creates the initial admin/user plus sample items. The current seed defaults are `admin / admin123` and `user1 / user123`; change those passwords immediately after the first successful login. The upsert does not reset an existing user's password.

## Vercel Environment Variables

Ensure these exist for Production (and Preview if used):

- `TURSO_DATABASE_URL`
- `TURSO_AUTH_TOKEN`
- `NEXTAUTH_SECRET`

The existing Vercel `NEXTAUTH_SECRET` should remain. `NEXTAUTH_URL` is normally auto-detected by NextAuth on Vercel, but if you set it manually, use the canonical production URL for this Vercel project.

After the source is pushed to GitHub, redeploy from Vercel. Runtime Prisma queries will use Turso.
