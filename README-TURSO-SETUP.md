# Turso setup helper for warehouse-web

This helper assumes the project uses Prisma ORM 6.19.3 with the matching `@prisma/adapter-libsql` 6.19.3, and that `.env` contains real `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` values. Never commit `.env` or paste tokens into chat.

## 1. Copy files

Copy `package.json`, `prisma/seed.ts`, and `scripts/turso-schema.mjs` into the project, preserving the folder structure. The package file adds two scripts: `db:turso:check` and `db:turso:apply`.

## 2. Install and confirm matching versions

```cmd
npm install
npm ls prisma @prisma/client @prisma/adapter-libsql
```

All three Prisma packages should resolve to 6.19.3.

## 3. Generate SQL from the Prisma schema

The project's schema uses the SQLite provider and `DATABASE_URL=file:./dev.db` for local Prisma CLI schema operations. Generate a SQL file; this does not apply anything to Turso:

```cmd
npx prisma migrate diff --from-empty --to-schema-datamodel prisma/schema.prisma --script > prisma\turso-init.sql
```

Inspect `prisma/turso-init.sql` before applying. It should contain CREATE TABLE statements for the project's Prisma models (`User`, `WarehouseItem`, and `Delivery`) plus indexes and constraints. It should not contain secrets.

## 4. Check the remote database before changing it

```cmd
npm run db:turso:check
```

This connects using the credentials from `.env` and lists non-system tables. If any tables are listed, stop and inspect them; do not initialize the schema blindly.

## 5. Apply only to an empty database

Only if the check reports that no application tables exist:

```cmd
npm run db:turso:apply
```

The script checks again and refuses to proceed if any non-system tables already exist. It applies the generated SQL using `@libsql/client`'s `executeMultiple`, so the Turso CLI is not required.

## 6. Seed initial accounts and sample records

Only after the schema has been created successfully:

```cmd
npm run db:seed
```

The seed reads `.env`, connects directly to Turso, and creates the initial users if they do not already exist. Initial credentials are `admin / admin123` and `user1 / user123`; change both passwords immediately after first login. The upsert does not reset an existing user's password.

## 7. Deploy

Ensure Vercel Production has `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`, and `NEXTAUTH_SECRET`. Commit and push the source and lockfile, then redeploy. Do not upload `.env` or any local `.db` file.
