# Next.js Multi-Tenant Starter

Multi-tenant SaaS starter — shared DB/schema, org & branch RBAC.

## Stack

| Layer | Tech |
|---|---|
| Framework | Next.js 16 (App Router) + React 19 + TypeScript |
| UI | Tailwind CSS v4, Shadcn Base UI, Lucide icons |
| Auth | NextAuth v5 (Credentials + Google OAuth, email OTP) |
| DB | PostgreSQL + Prisma ORM (driver adapter) |
| i18n | next-intl (`en`, `km`) |
| Validation | Zod |

## Setup

```bash
npm install
cp .env.example .env      # fill in the values below
npx prisma migrate dev    # create schema in Postgres
npx prisma db seed        # optional: seed default roles/data
npm run dev                # http://localhost:3000
```

## Environment variables (`.env`)

| Var | Purpose |
|---|---|
| `NEXT_PUBLIC_APP_NAME` | App name shown in UI |
| `DATABASE_URL` | Postgres connection (pooled in prod) |
| `DIRECT_URL` | Non-pooled connection, used by Prisma migrate |
| `AUTH_SECRET` | `openssl rand -base64 32` |
| `AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET` | Google OAuth ([console](https://console.cloud.google.com/apis/credentials)) — optional |
| `SMTP_HOST/PORT/USER/PASSWORD` | Email OTP sender. Leave `SMTP_USER`/`SMTP_PASSWORD` empty in dev — emails print to console instead of sending |
| `EMAIL_FROM` / `EMAIL_FROM_NAME` | Sender address/name for OTP emails |

## Project layout

```
app/(auth)/     sign-in, sign-up, OTP
app/dashboard/  authenticated app (org/branch scoped)
app/api/        route handlers
app/actions/    server actions
auth.ts         NextAuth config
lib/            db client, theme, shared helpers
prisma/         schema.prisma, migrations, seed.ts
i18n/, messages/ next-intl config + en/km translations
```

## Core model

- **System Admin** — platform-wide, `User.isSystemAdmin`, no org scope.
- **Organization Admin** — full access within an org (`UserOrganization.organizationRole = Admin`), bypasses branch checks.
- **Team Member** — role assigned per branch (`BranchUser` → `Role` → `Permission`).

One user can belong to many organizations, each with an independent role. See [CLAUDE.md](CLAUDE.md) for the full spec.

## Scripts

```bash
npm run dev        # dev server
npm run build      # production build
npm run lint        # eslint
npx prisma studio   # inspect DB
```
