# `web`

The Next.js 16 application — the single deployable in this monorepo. Data
access goes through [`@repo/db`](../../packages/db/README.md) (Drizzle over
Postgres). Pages live under `src/app/`, feature modules under
`src/features/`, and shared chrome / UI come from
[`@repo/chrome`](../../packages/chrome/README.md) and
[`@repo/ui`](../../packages/ui/README.md).

For the full stack overview, getting-started flow, and env handling, see the
[repo root README](../../README.md).

## Run locally

From the repo root:

```sh
pnpm install
docker compose up -d postgres          # local Postgres on :5432
pnpm dev                               # this app at https://liscet.localhost
```

Or from this directory:

```sh
pnpm dev
```

## Scripts

| Script | Description |
|---|---|
| `pnpm dev` | Next.js dev server with Turbopack |
| `pnpm build` | Production build |
| `pnpm start` | Run the production build |
| `pnpm typecheck` | `next typegen` then `tsc --noEmit` |
| `pnpm test` | Vitest |
| `pnpm seed` | Seed the fixture Practitioners. Refuses the production database, and needs `DOTENV_PRIVATE_KEY_PRODUCTION` (in `.env.keys` or the environment) to prove the target is not production |
| `pnpm rules:reevaluate` | Re-credit every License on a Rule Set after a version bump |

`pnpm with-env <cmd>` is the shared wrapper for `dotenvx run
--convention=nextjs --`.

## Layout

- `src/app/` — App Router routes and layouts.
- `src/features/<name>/` — Self-contained feature modules. Cross-feature
  imports are banned by Biome's `noRestrictedImports`; intra-feature imports
  use relative paths only, and a relative path may not leave the feature.
- `src/components/` — Shared in-app components that don't fit a single feature.
- `src/lib/` — App-local helpers (server actions, auth glue).

## Deployment

This app deploys as a single Vercel project; see
[`vercel.json`](./vercel.json) and the root README's "Deployment" section.
