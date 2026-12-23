# Liscet

Liscet helps licensed practitioners stay on track to renew: it records their licenses and renewal cycles, logs completed courses with certificate PDFs, shows progress in CE hours against each state's requirements, and sends renewal reminders. It is not a substitute for verifying compliance with the state board.

Domain terms are defined in [`GLOSSARY.md`](./GLOSSARY.md), and architecture decisions are recorded in [`docs/adr/`](./docs/adr/).

---

## Stack

| Concern | Choice |
|---|---|
| Framework | Next.js 16 (App Router) |
| Database | Postgres (local Docker or hosted, e.g. Neon) via Drizzle ORM; drizzle-kit migrations |
| Content | Public pages are MDX via `@next/mdx` |
| Auth | better-auth |
| Files | Vercel Blob (one private store; certificate PDFs and data exports) |
| Styling | TailwindCSS v4 |
| Headless UI | Base UI |
| Forms | TanStack Form |
| Validation | Zod |
| Pattern matching | ts-pattern |
| Linting / formatting | Biome (via kemptlint) |
| Component workshop | Storybook |
| Testing | Vitest, Playwright |
| Hosting | Vercel (single deployment) |

---

## Getting started

```sh
pnpm install
docker compose up -d postgres          # local Postgres on :5432
pnpm dev                               # first run trusts a local CA (sudo); app at https://liscet.localhost
```

> `pnpm dev` serves over HTTPS on `.localhost` domains via [portless](#local-dev-domains-portless). To stay on plain `http://localhost:3000`, run `PORTLESS=0 pnpm dev`.

### Prerequisites

- Node.js ≥ 24
- pnpm (managed via corepack — `corepack enable`)
- Docker (for local Postgres)

### Environment

Env loading goes through [dotenvx](https://dotenvx.com) (`--convention=nextjs`). The committed `apps/web/.env.development` ships **working dummy defaults** — a local Postgres URL, dev-only secrets — so a fresh clone runs `pnpm dev` with no env setup. Override anything per-machine in the gitignored `apps/web/.env.development.local` (or `.env.local`); those win over the committed defaults.

The dev-only `BETTER_AUTH_SECRET` is a placeholder — **replace it before deploying anywhere real.** For shared or production secrets, put real values in `apps/web/.env.production` (or `.env.development`) and encrypt them in place:

```sh
cd apps/web
dotenvx encrypt -f .env.production
```

This generates `apps/web/.env.keys` (the private decryption key, gitignored) and rewrites the env file with encrypted ciphertext. Commit the encrypted file; **never commit `.env.keys`** — keep it in your password manager. To add or update a secret later:

```sh
dotenvx set SOME_SECRET "value" -f .env.production
```

Each `@repo/env/<subsystem>` module validates only the keys it owns; see [`packages/env/README.md`](./packages/env/README.md) for the subpath map.

### Local dev domains (portless)

`pnpm dev` serves the web app over HTTPS on a stable `.localhost` domain via [portless](https://portless.sh) — a catalogued dev dependency, so `pnpm install` is all the setup required (no global install):

| App | URL                        |
| --- | -------------------------- |
| web | <https://liscet.localhost> |

portless runs a reverse proxy on `:443`. The root `predev` hook starts it automatically; on first run it generates and trusts a local CA (prompts for `sudo` on macOS to bind `:443`) so there are no browser warnings. Requires Node 24+ (already the floor). Storybook stays on plain `http://localhost:6006`.

To stay on plain `http://localhost:3000` instead — e.g. if you can't trust the CA — bypass portless:

```sh
PORTLESS=0 pnpm dev
```

In bypass mode the app serves on `localhost:3000`; for auth flows there, override `BASE_URL` / `BETTER_AUTH_URL` to match in `apps/web/.env.development.local`.

### Database (Postgres)

The app and Better Auth share one Postgres connection, configured via `DATABASE_URL` in the env files. `docker-compose.yml` ships a local `postgres` service (`:5432`) — start it with `docker compose up -d postgres`. Production deploys point at a managed Postgres (e.g. a Neon database).

### Migrations

drizzle-kit is the only migration system. The migrations live in `packages/db/drizzle`, starting from `0000_baseline.sql`, and the same command applies them everywhere:

```sh
pnpm migrate
```

- **Local dev** — run it after `docker compose up -d postgres`, and again after pulling new migrations. It applies them to the database in `apps/web/.env.development` (the local Docker Postgres by default). Sign-in fails with Postgres `relation "user" does not exist` until it has run.
- **Production** — `apps/web/vercel.json` runs it ahead of the build, so a deploy migrates before serving traffic.

After changing a table in `packages/db/src/schema`, generate the migration and commit it with the change (see [`packages/db/README.md`](./packages/db/README.md#schema-ownership)):

```sh
pnpm --filter @repo/db db:generate
```

> **Preview deploys run the build command too.** Point each preview at its own database (e.g. a Neon branch) so a preview build never migrates the production schema.

---

## Repository structure

```
liscet/
├── apps/
│   ├── web/                  # Next.js 16 — the deployable
│   ├── storybook/            # Component workshop
│   └── e2e/                  # Playwright suite driving apps/web
├── packages/
│   ├── auth/                 # better-auth configuration
│   ├── chrome/               # App shell (header, nav, user menu)
│   ├── db/                   # Drizzle schema, migrations, shared client
│   ├── db-seed/              # Fixture Practitioners and the seeder behind `pnpm seed`
│   ├── emails/               # React Email templates and the typed Resend sender
│   ├── env/                  # Per-subsystem env validation
│   ├── logger/               # Structured logger (pino via LogLayer)
│   ├── rules-engine/         # Pure CE-credit evaluation + state rule sets
│   ├── testing/              # MSW handlers, factories, render helpers
│   ├── ui/                   # Base UI–wrapped component library
│   └── utils/                # Pure helpers
├── tooling/
│   └── github/               # Composite GitHub Actions
└── docs/
    ├── adr/                  # Architecture decision records
    ├── agents/               # Issue tracker, triage and domain-doc conventions for agents
    ├── rule-sets/            # Human-readable state CE requirements
    ├── design.md             # Design direction
    └── observability.md
```

Where an app, package or tooling directory has a README, it sits at the root of that directory.

### Import boundaries

Which workspace packages a package may depend on is enforced by `pnpm boundaries` (Turborepo's `turbo boundaries`, run in the CI lint job). Each layered package has a tag in its own `turbo.json`, and the root `turbo.json` gives each tag an allow list under `boundaries.tags`:

- `foundation` (`packages/{utils,env,logger}`) may depend only on other `foundation` packages
- `ui` (`packages/ui`) may depend only on `@repo/utils`
- `rules-engine` (`packages/rules-engine`) may depend only on `foundation` packages

The lists cover `devDependencies` too, and packages reached through another package. Anything not on a list is rejected, so a new package is off limits to these three until its tag is added to an allow list. The same command also rejects importing a package not declared in the importing package's `package.json`, and importing a file outside the importing package's directory. Turborepo marks boundaries as experimental; [ADR 0007](./docs/adr/0007-package-layering-with-turborepo-boundary-tags.md) records the choice and what would make us go back.

Rules about app and feature paths, and about packages outside the workspace, are enforced by Biome in `biome.json`, through its `noRestrictedImports` rule and, for relative imports in features, the plugin in `tooling/biome/`:

- `packages/ui` and `packages/chrome` may not import from any app
- `packages/rules-engine` may not import Next.js or React
- Inside `apps/web`, `@repo/db-seed` may be imported only from `apps/web/src/scripts/**`
- `apps/web/src/features/**` may not import via the `~/features/*` alias at all (cross-feature imports are banned, and intra-feature imports must use relative paths) and may not import from `~/app/**`
- Relative imports in `apps/web/src/features/<name>/**` may not leave the feature: another feature and `app` are off limits, and `lib` and `components` are imported through `~/lib` and `~/components`

**Adding a new feature requires no `biome.json` edits** — the features override and plugin apply to every feature.

The relative-import ban is a GritQL plugin with one pattern per folder depth, because how many `../` it takes to leave a feature depends on how deep the file is. It reads the file's path from `$filename`, which works but isn't in Biome's docs, so a Biome update could break it; the test below fails if that happens. It is exact up to four folders below `features/` (such as `courses/components/CourseForm/parts/`). In a deeper file, leaving the feature still fails, but so does a same-feature import that climbs four or more folders; if you need one, limit the last pattern to its own depth and add another for the files below it.

`scripts/biome-import-rules.test.mjs` (run by `pnpm test:scripts`) lints sample imports with the real `biome.json` and fails when a ban stops working. When you add or change a ban, update its samples there.

See [`tooling/github/README.md`](./tooling/github/README.md) for the full CI layout.

---

## Scripts

| Script | Description |
|---|---|
| `pnpm dev` | Start all apps in watch mode |
| `pnpm build` | Build all apps and packages |
| `pnpm lint` | Run every lint check |
| `pnpm lint:fix` | Auto-fix lint and formatting issues |
| `pnpm format` | Check formatting and import order |
| `pnpm format:fix` | Auto-fix formatting and import order |
| `pnpm typecheck` | Type-check all packages |
| `pnpm test` | Run test suite |
| `pnpm coverage` | Run `rules-engine` and `db` tests with coverage |
| `pnpm boundaries` | `turbo boundaries` — package layering tags and undeclared dependencies |
| `pnpm knip` | Find unused files, exports and dependencies |
| `pnpm migrate` | Apply pending Drizzle migrations |
| `pnpm seed` | Seed the fixture Practitioners (refuses the production database) |

---

## Logging

`@repo/logger` is the sanctioned logging primitive; `console.*` is banned by Biome. See [`packages/logger/README.md`](./packages/logger/README.md).

---

## CI

`.github/workflows/ci.yml` runs on every PR and on pushes to `main`. The composite actions in `tooling/github/ci/` enforce:

- Clean lockfile (`pnpm install --frozen-lockfile`)
- Lint, type-check, tests (including a check that every schema change has a migration), and a successful build
- Codecov upload for `packages/rules-engine` and `packages/db` only, with an 80% patch coverage gate (configured in `codecov.yml`)

`SKIP_ENV_VALIDATION` is set for the type-check and E2E steps so they don't require real credentials. See [`tooling/github/README.md`](./tooling/github/README.md) for per-action detail.

### Remote caching (optional)

CI and local builds can share a Turborepo cache via [Vercel Remote Cache](https://turborepo.com/docs/core-concepts/remote-caching). It's **off** until `TURBO_TOKEN` / `TURBO_TEAM` are set: `ci.yml` reads them, and while they're missing turbo simply logs `Remote caching disabled` and falls back to local caching. CI still passes.

To enable it:

1. Get your Vercel **team slug** (Vercel → Settings → General) — this is `TURBO_TEAM`. A team is enough; you don't need a deployed project.
2. Create a token: `npx turbo login && npx turbo link`, or Vercel → Account Settings → Tokens.
3. In GitHub → Settings → Secrets and variables → Actions, add:
   - Secret `TURBO_TOKEN` = the token
   - Variable `TURBO_TEAM` = the team slug
4. Push, let CI run once to seed the cache, then push again — the lint/type-check/test/coverage jobs should show remote cache hits.

---

## Deployment

The app deploys as a single Vercel project.

```sh
turbo run build --filter=web
```

See `apps/web/vercel.json` for the build command Vercel uses. Build skipping is handled by Vercel's native [Skip unaffected projects](https://vercel.com/docs/monorepos#skipping-unaffected-projects) feature (on by default for GitHub-connected pnpm-workspace monorepos), so Vercel skips the build whenever a push doesn't touch `web` or anything in its dependency graph. Unlike a custom `ignoreCommand`, native skipping does not occupy a concurrent build slot. The graph is derived from each package's `package.json` dependencies, so a new `web` dependency must be declared there to be tracked.
