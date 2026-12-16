# Zameen.com

A real estate marketplace for Pakistan. Buyers browse and save properties for sale or rent,
agents list properties and manage leads, and admins moderate listings, users and plans.
Prices are in PKR (shown in Lakh / Crore). Areas can be in Marla, Kanal, Sq. Ft. or Sq. Yd.

**Stack:** Next.js 15 (App Router) and TypeScript · Tailwind CSS and shadcn/ui · PostgreSQL and
Prisma · Auth.js v5 · Zod and React Hook Form · Cloudinary · Leaflet with OpenStreetMap

---

## Contents

1. [Local setup](#1-local-setup)
2. [Environment variables](#2-environment-variables)
3. [Database: migrate and seed](#3-database-migrate-and-seed)
4. [Deploy to Vercel with Supabase](#4-deploy-to-vercel-with-supabase)
5. [Scheduled jobs (cron)](#5-scheduled-jobs-cron)
6. [Security notes](#6-security-notes)
7. [Scripts](#7-scripts)
8. [Troubleshooting](#8-troubleshooting)

---

## 1. Local setup

**You need:** Node.js 20 or newer, npm, and a PostgreSQL database. A local Postgres, a free
[Supabase](https://supabase.com) project or a free [Neon](https://neon.tech) project all work.
You also need a free [Cloudinary](https://cloudinary.com) account for photo uploads.

```bash
# 1. Install dependencies (this also runs `prisma generate`)
npm install

# 2. Create your env file and fill it in (see section 2)
cp .env.example .env

# 3. Create the tables
npm run db:migrate

# 4. (Optional) Load sample data
npm run db:seed

# 5. Start the dev server
npm run dev
```

Open <http://localhost:3000>.

The seed script creates these accounts. All of them use the password `Password@123`.

| Role  | Email                 |
| ----- | --------------------- |
| Admin | `admin@realestate.pk` |
| Agent | `agent@realestate.pk` |
| Buyer | `buyer@realestate.pk` |

> ⚠️ The seed script **deletes the existing data** (listings, users, payments and more) before
> inserting the samples. Never run it against a production database that holds real data.

---

## 2. Environment variables

Every variable is listed in [`.env.example`](.env.example), with comments. Locally, put them in
`.env`. On Vercel, add them under **Project → Settings → Environment Variables**.

| Variable                | Required             | What it is                                                                                                                                                                                                                                                  |
| ----------------------- | -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `DATABASE_URL`          | Yes                  | Pooled Postgres connection, used by the app at runtime. On Supabase, use the **transaction pooler** (port `6543`) and add `?pgbouncer=true`.                                                                                                                 |
| `DIRECT_URL`            | Yes                  | Direct (non-pooled) connection, used by Prisma Migrate. On Supabase, use the **session pooler** or direct connection (port `5432`). Locally, use the same value as `DATABASE_URL`.                                                                            |
| `AUTH_SECRET`           | Yes                  | Secret that signs and encrypts the session JWTs. Generate one with `npx auth secret` or `openssl rand -base64 32`. Use a different value in each environment.                                                                                                |
| `AUTH_URL`              | Only when self-hosting | Public URL of the site, for Auth.js callbacks. Vercel detects it automatically.                                                                                                                                                                            |
| `AUTH_TRUST_HOST`       | Only when self-hosting | Set to `true` when running `next start` yourself, or behind a proxy. Vercel sets it automatically.                                                                                                                                                         |
| `NEXT_PUBLIC_SITE_URL`  | Yes in production    | Public base URL with no trailing slash, for example `https://www.example.pk`. Used for canonical and Open Graph URLs, share links, `sitemap.xml`, `robots.txt` and structured data. It is built into the app, so **redeploy after changing it**.               |
| `CLOUDINARY_CLOUD_NAME` | Yes                  | Cloudinary cloud name (Console → Dashboard → API Keys).                                                                                                                                                                                                     |
| `CLOUDINARY_API_KEY`    | Yes                  | Cloudinary API key.                                                                                                                                                                                                                                         |
| `CLOUDINARY_API_SECRET` | Yes                  | Cloudinary API secret. It stays on the server; the browser only gets short-lived upload signatures.                                                                                                                                                       |
| `CRON_SECRET`           | Yes in production    | At least 16 random characters. `/api/cron/expire` only runs when called with `Authorization: Bearer <CRON_SECRET>`. Vercel Cron sends this header automatically.                                                                                           |
| `OVERPASS_API_URL`      | No                   | Overpass API endpoint(s) for "Nearby places" on property pages, comma-separated and tried in order. If empty, public servers are used, which are often busy, so point this at your own instance in production.                                             |
| `PAYMENT_PROVIDER`      | No (default `mock`)  | Which payment gateway handles plan purchases. Only `mock` exists today. It simulates payments, and the UI shows a "Test mode" label.                                                                                                                         |
| `ALLOW_MOCK_PAYMENTS`   | No (default `false`) | The mock provider refuses to run in production unless this is `true`. Set it only on test or staging deployments, never on the live site.                                                                                                                 |

---

## 3. Database: migrate and seed

The schema is in [`prisma/schema.prisma`](prisma/schema.prisma). Migrations are in
[`prisma/migrations`](prisma/migrations) and are committed with the code.

| Command                                              | When to use it                                                                                                       |
| ---------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `npm run db:migrate`                                 | **Development.** Applies pending migrations. If you changed the schema, it also creates a new migration and asks for its name. |
| `npx prisma migrate deploy`                          | **Production / CI.** Applies pending migrations only. It never creates migrations and never resets data.                     |
| `npm run db:push`                                    | Quick prototyping only. Syncs the schema without migration files. Don't use it on a database that uses migrations.  |
| `npm run db:seed`                                    | Loads sample data. **Deletes existing data first.**                                                                  |
| `npm run db:studio`                                  | Opens Prisma Studio to browse and edit the data.                                                                     |

To change the schema, edit `schema.prisma`, run `npm run db:migrate` and give the migration a
name. Then commit the new folder in `prisma/migrations`.

---

## 4. Deploy to Vercel with Supabase

### Step 1: Create the Supabase database

1. Go to <https://supabase.com> and create a new project. Pick the region closest to your users
   (for Pakistan, **Mumbai (ap-south-1)** or **Singapore**). Save the database password.
2. Open the project, click **Connect** at the top, and copy two connection strings:
   - **Transaction pooler** (port `6543`). Add `?pgbouncer=true` to the end. This is `DATABASE_URL`.
     ```
     postgresql://postgres.PROJECT_REF:PASSWORD@aws-0-REGION.pooler.supabase.com:6543/postgres?pgbouncer=true
     ```
   - **Session pooler** (port `5432`). This is `DIRECT_URL`.
     ```
     postgresql://postgres.PROJECT_REF:PASSWORD@aws-0-REGION.pooler.supabase.com:5432/postgres
     ```
   If your password contains special characters such as `@`, `#` or `/`, URL-encode them
   (for example, `@` becomes `%40`).

### Step 2: Create the tables

From your computer, put the two Supabase URLs in `.env` and run:

```bash
npx prisma migrate deploy
```

To start with sample data on a fresh database, also run `npm run db:seed`. Skip this if the
database already holds real data.

### Step 3: Set up Cloudinary

1. Sign in at <https://console.cloudinary.com>.
2. Copy the **Cloud name**, **API key** and **API secret** from Dashboard → API Keys.

### Step 4: Import the project into Vercel

1. Push the code to GitHub, GitLab or Bitbucket.
2. At <https://vercel.com/new>, import the repository. Vercel detects Next.js automatically. Keep
   the defaults: build command `npm run build`, and the install command, which runs
   `prisma generate` through `postinstall`.
3. Before clicking **Deploy**, open **Environment Variables** and add these:

   | Variable                                                              | Value                                                      |
   | --------------------------------------------------------------------- | ---------------------------------------------------------- |
   | `DATABASE_URL`                                                        | Supabase transaction pooler URL (port 6543, `?pgbouncer=true`) |
   | `DIRECT_URL`                                                          | Supabase session pooler URL (port 5432)                     |
   | `AUTH_SECRET`                                                         | Output of `openssl rand -base64 32`                        |
   | `NEXT_PUBLIC_SITE_URL`                                                | `https://your-project.vercel.app`, or your own domain      |
   | `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | From step 3                                                |
   | `CRON_SECRET`                                                         | Output of `openssl rand -base64 32`                        |
   | `PAYMENT_PROVIDER`                                                    | `mock`                                                     |
   | `ALLOW_MOCK_PAYMENTS`                                                 | `true` only for a test or staging site                     |
   | `OVERPASS_API_URL`                                                    | Optional                                                   |

   You don't need `AUTH_URL` or `AUTH_TRUST_HOST` on Vercel.

4. Click **Deploy**.

### Step 5: Custom domain (optional)

1. In Vercel, go to **Project → Settings → Domains** and add your domain. Then set the DNS records
   that Vercel shows you.
2. Change `NEXT_PUBLIC_SITE_URL` to `https://your-domain` and **redeploy**. The value is built into
   the app, so the sitemap, share links and canonical URLs only update after a new build.

### Step 6: Check the deployment

- Open the site and log in. If you seeded the database, use the accounts from section 1.
- Open `/robots.txt` and `/sitemap.xml`. Both should use your real domain.
- In Vercel, go to **Project → Settings → Cron Jobs**. You should see `/api/cron/expire`.
- If you seeded the database, change the passwords of the demo accounts, or block them in
  `/admin/users`.

### Future migrations

Before or right after deploying code that includes a new migration, run
`npx prisma migrate deploy` with the production `DIRECT_URL`. To make Vercel run it on every
deploy, go to **Settings → Build & Development Settings** and change the build command to
`npx prisma migrate deploy && npm run build`. `DIRECT_URL` must then be available to the build
environment.

---

## 5. Scheduled jobs (cron)

[`vercel.json`](vercel.json) schedules `GET /api/cron/expire` to run once a day at 19:00 UTC,
which is midnight in Pakistan. The job:

- marks subscriptions whose end date has passed as `EXPIRED`,
- removes the featured badge from listings whose `featuredUntil` has passed,
- fails `PENDING` payments that were never confirmed.

It is safe to run more often. Each run only touches rows that are due. The Vercel Hobby plan
allows daily crons. For hourly runs, use the Pro plan or an external scheduler.

To run the job by hand:

```bash
curl -H "Authorization: Bearer $CRON_SECRET" https://your-domain/api/cron/expire
```

---

## 6. Security notes

- **Authorization.** Every API route and server action re-reads the user's role and blocked flag
  from the database. The middleware only checks the JWT, as a first filter. Ownership checks for
  listings and leads are part of the database `where` clause.
- **Rate limiting.** Limits apply to login (per IP and per email), registration (per IP),
  inquiries and reports (per user and per IP), upload signatures and view counting. The rules live
  in [`src/lib/rate-limit.ts`](src/lib/rate-limit.ts).
  The default store is **in memory**. On Vercel, each serverless instance keeps its own counters,
  so the limits are approximate. To share them across instances, implement `RateLimitStore` with
  Redis (for example Upstash) and return it from `createStore()`. Nothing else has to change.
- **Input sanitization.** Free-text fields remove control characters, bidi overrides and
  zero-width characters, and are normalised to NFC inside the shared Zod schemas. This means the
  browser forms and the server apply the same rules. React escapes all rendered text, and the
  JSON-LD output is escaped separately.
- **Image uploads.** The browser checks the file type, size and magic bytes. Uploads go directly
  to Cloudinary with a short-lived signature, into a folder for that user, restricted to
  JPG, PNG and WebP. On save, the server accepts only plain delivery URLs of that user's own
  assets, then asks the Cloudinary Admin API for each new image's real format, size and
  dimensions.
- **Headers.** [`next.config.ts`](next.config.ts) sets a Content Security Policy (allowing
  Cloudinary, Unsplash, picsum and OpenStreetMap tiles), HSTS, `X-Frame-Options`,
  `X-Content-Type-Options`, `Referrer-Policy` and `Permissions-Policy`, and marks API responses
  `no-store`. If you add a new image or tile host, add it to `IMAGE_HOSTS` or `MAP_TILE_HOSTS`.

---

## 7. Scripts

| Script                | What it does                         |
| --------------------- | ------------------------------------ |
| `npm run dev`         | Starts the dev server                |
| `npm run build`       | Builds for production                |
| `npm run start`       | Serves the production build          |
| `npm run lint`        | Runs ESLint                          |
| `npm run typecheck`   | Runs the TypeScript type check       |
| `npm run db:generate` | Generates the Prisma client          |
| `npm run db:migrate`  | Creates or applies dev migrations    |
| `npm run db:push`     | Pushes the schema without migrations |
| `npm run db:seed`     | Loads sample data (wipes data first) |
| `npm run db:seed:projects` | Adds 6 sample projects (insert only, never deletes) |
| `npm run db:studio`   | Opens Prisma Studio                  |

---

## 8. Troubleshooting

| Problem                                                    | Fix                                                                                                                                                                               |
| ---------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `UntrustedHost: Host must be trusted` after `npm run start` | Set `AUTH_TRUST_HOST=true`, or set `AUTH_URL`, when serving the production build outside Vercel.                                                                                  |
| `prepared statement "s0" already exists`                   | `DATABASE_URL` points at the Supabase transaction pooler without `?pgbouncer=true`. Add it.                                                                                         |
| `prisma migrate` hangs or fails on Supabase                | `DIRECT_URL` must use port `5432` (session pooler or direct connection), not `6543`.                                                                                                |
| Photo uploads say "not configured"                         | Set all three `CLOUDINARY_*` variables, then restart or redeploy.                                                                                                                 |
| Images or map tiles are blocked in the browser console     | The host isn't in the CSP or in `images.remotePatterns`. Add it to `IMAGE_HOSTS` or `MAP_TILE_HOSTS` in `next.config.ts`.                                                         |
| Sitemap or share links show `localhost`                    | Set `NEXT_PUBLIC_SITE_URL` and redeploy.                                                                                                                                         |
| Cron returns 503                                           | `CRON_SECRET` is missing or shorter than 16 characters.                                                                                                                           |
| Plan purchase says payments are unavailable in production  | That's the mock provider's safety check. Set `ALLOW_MOCK_PAYMENTS=true` only on test sites.                                                                                       |
