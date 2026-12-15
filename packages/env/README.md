# `@repo/env`

Per-subsystem environment validation built on [`@t3-oss/env-nextjs`](https://env.t3.gg/). Each consumer imports only the subpath it needs — e.g. `@repo/env/auth`, `@repo/env/logger` — and validates only those keys at first access.

**Layer position:** foundation. Imports no higher-layer package; see [Import boundaries](../../README.md#import-boundaries).

## Layout

| Subpath | Owns |
|---|---|
| `@repo/env/app` | `BASE_URL` (required), `CRON_SECRET`, Sentry keys, `NODE_ENV` |
| `@repo/env/auth` | `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `SIGNUP_ALLOWLIST` |
| `@repo/env/blob` | `BLOB_PRIVATE_READ_WRITE_TOKEN`, `BLOB_SIGNED_URL_TTL_SECONDS` |
| `@repo/env/database` | `DATABASE_URL` (Postgres connection string, required) |
| `@repo/env/email` | `RESEND_API_KEY`, `RESEND_FROM_ADDRESS`, `RESEND_WEBHOOK_SECRET` |
| `@repo/env/fetch` | `BASE_URL` (optional) |
| `@repo/env/logger` | `LOG_LEVEL`, `NODE_ENV` (with default) |
| `./shared` (internal) | `baseEnvOptions`, `baseUrlSchema`, `nodeEnvSchema`, `resolveBaseUrl()` |

`shared.ts` is the single source of truth for cross-cutting concerns: the `createEnv` options every module spreads (`emptyStringAsUndefined`, `skipValidation`), the `NODE_ENV` and `BASE_URL` Zod schemas, and the `resolveBaseUrl()` helper that normalises `BASE_URL`/`VERCEL_URL` into a fully-qualified URL on `process.env`.

## Build-time vs runtime values

Values live in encrypted, committed `apps/web/.env.production` / `.env.development`, decrypted with `DOTENV_PRIVATE_KEY` (the gitignored `.env.keys` symlink). `dotenvx run` injects decrypted values only into the process it wraps, which on Vercel is **only the build command** (`pnpm migrate` + `next build`, via the root `migrate` and web `with-env` scripts). Vercel never runs the app's `start` script for App Router functions, so at runtime `process.env.*` is whatever Vercel injects.

At runtime Next.js also loads `.env.production` from the function's disk for any var Vercel did not set, and reads the file *as committed*: an encrypted value arrives as its `encrypted:…` ciphertext, which still passes `z.string()`. A runtime secret missing from a Vercel environment therefore fails silently instead of crashing (verified on a preview, Dec 2026: Production-only secrets were ciphertext and `BASE_URL` was the production origin). This package reads `process.env` at module load (no `dotenvx.get()`), so:

- **Runtime server secrets** (`DATABASE_URL`, `BETTER_AUTH_SECRET`, `BASE_URL`, `BLOB_PRIVATE_READ_WRITE_TOKEN`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `SIGNUP_ALLOWLIST`, `RESEND_*`, `CRON_SECRET`): set as **native Vercel env vars** (Production + Preview) **and** keep them in the encrypted files for local dev, CI and the build-time migrate step.
- **Build-only / inlined vars** (`NEXT_PUBLIC_*`, `SENTRY_AUTH_TOKEN`/`ORG`/`PROJECT` for source maps): the encrypted files are enough.

Vercel stores only `DOTENV_PRIVATE_KEY_PRODUCTION` (Production **and** Preview) plus the runtime secrets above. Every Vercel build runs with `NODE_ENV=production`, so `--convention=nextjs` loads `.env.production` for previews too, and `DOTENV_PRIVATE_KEY` is unused there. dotenvx never overwrites a var that is already set, so the Neon integration's per-branch `DATABASE_URL` wins and preview migrate/seed hit the branch database. `@dotenvx/dotenvx` is a runtime `dependency` so it is never pruned from the build.

## Canonical origin

`BASE_URL` is the single source of truth for the public origin. `resolveBaseUrl()` falls back to `https://${VERCEL_URL}`; on a Vercel preview, `VERCEL_BRANCH_URL` then `VERCEL_URL` override `BASE_URL`, because the production `BASE_URL` from `.env.production` would otherwise point previews at production. `BETTER_AUTH_URL` is an optional override that defaults to the resolved `BASE_URL`: set it only when auth runs on a different origin (e.g. a subdomain). It is not kept in the `.env` files.

## Adding a var

1. Add it to the owning subpath module above.
2. List it in `turbo.json` `globalEnv` if `next build` reads it (every validated var is), or a changed value won't bust the build cache and stale inlined `NEXT_PUBLIC_*` can ship.
3. Set it in the encrypted file (`dotenvx set KEY "value" -f apps/web/.env.production`), and as a native Vercel var if it is a runtime secret.
