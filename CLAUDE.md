# Real Estate Platform (Pakistan) — Project Context

A real estate marketplace for the Pakistan market (similar to Zameen.com). Buyers browse
properties for sale/rent, agents and agencies list properties, admins moderate listings.
Prices are in PKR; area units include Marla, Kanal, Sq. Ft and Sq. Yd.

The project is being built **step by step**. Only implement what is asked in the current
step — never jump ahead (e.g. don't add auth or UI unless that step asks for it).

## Tech Stack (do not introduce other frameworks)

- **Next.js 15** (App Router) + **TypeScript** (strict mode) — frontend and backend in the
  same app (Route Handlers / Server Actions)
- **Tailwind CSS** + **shadcn/ui**
- **PostgreSQL** + **Prisma ORM** (DATABASE_URL compatible with Neon / Supabase)
- **Auth.js** (NextAuth v5)
- **Zod** for validation, **React Hook Form** for forms
- **Cloudinary** for image uploads
- **Leaflet + OpenStreetMap** for maps (free)

## Rules for Every Response

1. Always give the complete code of every file. Never write shortcuts like "rest remains the same".
2. Write the file path before each file's code.
3. If a new package is needed, give the install command.
4. Code must be type-safe and free of TypeScript/ESLint errors.
5. Any new environment variable must be added to `.env.example`.
6. At the end of each step, state: what was built, how to test it, and what the next step should be.

## Project Layout

- `src/app` — App Router pages, layouts, route handlers
- `src/components/ui` — shadcn/ui components (generated; edit sparingly)
- `src/lib` — shared utilities (`utils.ts`, `prisma.ts` singleton client)
- `prisma/schema.prisma` — database schema
- `prisma/seed.ts` — seed script (`npm run db:seed`)

## Useful Commands

- `npm run dev` — start dev server
- `npm run lint` / `npm run typecheck` — lint and type-check
- `npm run db:generate` — generate Prisma client
- `npm run db:push` — sync schema to the database (no migration files)
- `npm run db:migrate` — create/apply a dev migration
- `npm run db:seed` — seed sample data
- `npm run db:seed:projects` — add sample projects only (insert only, never deletes)
- `npm run db:studio` — open Prisma Studio

## Progress

- [x] Step 1: Project setup + database (shadcn/ui, Prisma schema, seed script)
- [x] Step 2: Auth (Auth.js v5 Credentials + JWT, register/login, role middleware, mock OTP)
- [x] Step 3: Design + homepage (emerald theme, responsive navbar/footer, homepage sections, PropertyCard, PKR Lakh/Crore formatter, skeletons)
- [x] Step 4: Property create/edit (multi-step form, Cloudinary signed uploads, Leaflet pin, POST/PUT/DELETE /api/properties, /dashboard/properties)
- [x] Step 5: Listings + detail (/properties filters/sort/pagination, GET /api/properties; detail page with gallery, agent card, inquiry, report, share, similar listings, view tracking)
- [x] Step 7: Favorites + compare (/favorites with Undo, /compare)
- [x] Step 8: Map view (?view=map, price markers, clustering, "Search this area", detail-page map + nearby places)
- [x] Step 9: Agent dashboard + leads + notifications
- [x] Step 10: Admin panel (overview + revenue, approve/reject queue, verified badges, users block/role, reports, package CRUD)
- [x] Step 11: Monetization (/pricing, package purchase → Subscription + Payment, listing limits with free tier of 3, featured boosts from plan slots, src/lib/payments provider interface + MOCK test-mode provider, /api/cron/expire with CRON_SECRET, /dashboard/billing)
- [x] Step 14: Hardening (src/lib/rate-limit.ts pluggable store on login/register/inquiry/report/upload/view, src/lib/sanitize.ts in Zod schemas, Cloudinary Admin API image verification, CSP + security headers, error/global-error/not-found/loading boundaries, sitemap/robots, RealEstateListing JSON-LD, search indexes migration, README + vercel.json cron)
- [x] Projects (Project model, /projects with city/status filters, /projects/[slug], developer inquiries → admin notifications, /admin/projects CRUD)
