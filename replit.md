# FitBuddy

A full-featured nutrition and fitness tracking web app modeled on MyFitnessPal — track meals, log workouts, monitor weight, and hit your daily goals.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm --filter @workspace/fitbuddy run dev` — run the frontend (port 23201)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite + Tailwind CSS + shadcn/ui + Recharts + Framer Motion
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `lib/api-spec/openapi.yaml` — OpenAPI spec (source of truth for all API contracts)
- `lib/db/src/schema/` — Drizzle ORM table definitions (foods, diary, exercises, weight, goals)
- `artifacts/api-server/src/routes/` — Express route handlers (foods, diary, exercises, weight, goals, dashboard)
- `artifacts/fitbuddy/src/` — React frontend (pages, components)

## Architecture decisions

- Contract-first: OpenAPI spec → codegen → React Query hooks + Zod schemas used by both client and server
- Single API server handles all REST endpoints; frontend served by Vite dev server
- Goals table always has exactly one row (upsert-style), fetched and defaulted on first access
- Dashboard summary and weekly report computed at query time from diary + exercise + weight tables
- No user authentication on first build — single-user mode with shared data

## Product

- **Dashboard** — Today's calorie ring, macro progress bars, burned calories, workout count
- **Food Diary** — Breakfast/Lunch/Dinner/Snacks sections with add/delete food entries per meal
- **Add Food** — Search the food database and log servings to a meal
- **Exercise** — Log workouts with category, duration, and calories burned
- **Progress** — Weight trend chart, weekly calorie adherence bar chart
- **Goals** — Set calorie target, macro splits, and weight goal

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- Always run `pnpm --filter @workspace/api-spec run codegen` after changing `openapi.yaml`
- Run `pnpm --filter @workspace/db run push` after changing DB schema files
- The goals table uses a single-row pattern — only one row should ever exist
- Do not run `pnpm dev` at the workspace root — use individual artifact workflows

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
