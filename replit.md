# PrintNow Smart Printing System

A self-service web printing system for FEB Unpad students. Students upload documents, choose print settings, pay via QRIS simulation, and track their print job — all without queuing at a physical printer.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string, `SESSION_SECRET` — session signing key

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)
- Frontend: React + Vite + Wouter + TanStack Query + shadcn/ui
- Auth: express-session (session-based)

## Where things live

- `lib/api-spec/openapi.yaml` — API contract (source of truth)
- `lib/db/src/schema/` — Drizzle table definitions (users, machines, pricing, printJobs, transactions)
- `artifacts/api-server/src/routes/` — Express route handlers
- `artifacts/printnow/src/` — React frontend

## Architecture decisions

- Session-based auth (express-session) — simple and stateless-session-compatible for university project scope
- Password "hashing" uses a deterministic function suitable for academic demo (not production-grade)
- Print job status auto-advances: paid → printing (3s) → completed (8s) via setTimeout to simulate real machine behavior
- Pricing is stored in a single-row table, fetched live on the upload form for real-time price calculation
- Admin vs user data visibility enforced server-side by checking `req.session.userId` role

## Product

- **User flow**: Register/Login → Upload doc (simulate) → Configure print settings → Pay QRIS → Track status → View history
- **Admin flow**: Dashboard with stats → Manage users, machines, pricing → View all transactions
- **Roles**: user, admin, operator

## Seed accounts (password: `password123`)

- Admin: `admin@printnow.id`
- User: `budi@student.unpad.ac.id`
- Operator: `operator@printnow.id`

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- After DB schema changes, run `pnpm --filter @workspace/db run push` then `pnpm run typecheck:libs`
- After OpenAPI spec changes, always run codegen before touching routes or frontend
- Session credentials are shared across all routes via `req.session.userId`
- The `SESSION_SECRET` env var is used for signing sessions

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
