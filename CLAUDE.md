# liscet — Claude Working Guide

## Project Overview

Liscet is a continuing-education (CEU) credit tracker for licensed practitioners: it records licenses and their renewal cycles, logs courses with certificate PDFs, surfaces upcoming deadlines, and sends renewal reminders. It is **not** a substitute for verifying compliance with a practitioner's state board (see `/legal/disclaimer`).

Liscet is a standalone product (ADR 0003): tooling, conventions and architecture decisions are owned here. Record a significant decision as an ADR in `docs/adr/`. Read `GLOSSARY.md` before naming a domain concept, `docs/design.md` before building or restyling UI, and `packages/rules-engine/README.md` before touching credit evaluation or a Rule Set. Next.js and Turborepo ship version-matched docs in their installed packages: read the relevant page in `apps/web/node_modules/next/dist/docs/` before writing Next.js code, and start from `node_modules/turbo/docs/README.md` before changing `turbo.json`, package scripts or CI.

**Stack:** Next.js 16 (App Router) · Postgres (Neon) via Drizzle (drizzle-kit migrations) · better-auth · Tailwind v4 · Base UI · TanStack Form · Turborepo + pnpm workspaces · Biome · Vitest · Storybook

---

## Tooling

- **Formatter/Linter:** Biome (extends `ultracite/biome/core|react|next`). Run `pnpm lint` and `pnpm format` from root. Lint is a single-pass root Biome invocation — intentionally *not* a turbo task, so no package defines a `lint` script and there is no `lint` entry in `turbo.json`.
- **Type checking:** `pnpm typecheck` from root. In `turbo.json`, `typecheck` depends on a `transit` node (`{ "dependsOn": ["^transit"] }`) rather than `^typecheck`: `tsc --noEmit` on a JIT consumer reads dependency *source*, not built output, so typechecks run in parallel while dependency-source changes still bust the cache.
- **Tests:** Vitest via `pnpm test`. Every package's `vitest.config.ts` merges the root `vitest.shared.ts` (imported under a `// @boundaries-ignore` comment, since `turbo boundaries` otherwise rejects imports that leave a package). Test helpers live in `packages/testing`, except the PGlite harness in `packages/db/src/testing` (testing → auth → db would otherwise be a cycle).
- **Shared root config:** `tsconfig.base.json` / `tsconfig.library.json` and `vitest.shared.ts` live at the repo root and are listed in `turbo.json` `globalDependencies`, so editing them busts every package's cache. Tailwind (design tokens + utilities) lives in `apps/web/src/styles/`; Storybook's CSF-factories `preview` lives in `@repo/ui/storybook/preview`.
- **Coverage:** Codecov gates **only `packages/rules-engine` and `packages/db`** (ADR 0003, amended). They are the only packages with a `coverage` script, so `pnpm coverage` (`turbo run coverage`) runs just those. CI runs `pnpm coverage --affected` and uploads each package's `coverage/lcov.info` under its own flag (`rules-engine`, `db`; `tooling/github/ci/coverage/action.yml`). The gate lives in `codecov.yml`: `patch: 80%` (lines changed in a PR must be ≥80% covered) and `project: auto` (total coverage may not drop by more than 1%). Adjust those rules there, not in `vitest.config.ts`. `carryforward: true` keeps `--affected` honest: a commit that doesn't touch a gated package uploads nothing for it, and Codecov reuses the previous value instead of counting it as a regression. Other packages still run their tests in the `Test` job. They just don't report coverage.
- **Migrations:** drizzle-kit is the only migration system; `packages/db/README.md` ("Schema ownership") has the workflow. After editing `packages/db/src/schema`, run `pnpm --filter @repo/db db:generate` and commit the migration with the change. `src/schema/migrations.test.ts` fails the `Test` job when the schema has changes no migration covers. `pnpm migrate` applies pending migrations, and the Vercel build runs it before `next build`.
- **Package manager:** pnpm. Always use `pnpm add`, never `npm install`.
- **Agent skills:** `.claude/skills/` is managed by the `skills` CLI (a root devDependency) and pinned in `skills-lock.json` by source commit and content hash. Never edit a skill by hand. Add one with `pnpm exec skills add <owner/repo> --skill <name> -a claude-code -y --no-gitignore`, and update with `pnpm exec skills update -p -y`. The weekly `Skills` workflow (`.github/workflows/skills.yml`) opens a tracking issue when `skills check` finds upstream changes.

---

## Conventions

### Commits
Follow [Conventional Commits](https://www.conventionalcommits.org/). Group changes logically and atomically — one concern per commit.

```
feat(utils): add formatDate helper
fix(web): correct the renewal deadline on the dashboard
chore(deps): install ts-pattern in packages/utils
```

A Husky pre-commit hook runs `biome check --write` on staged `.ts`/`.tsx`/`.json` files via lint-staged, followed by `turbo run typecheck --affected`. **Never bypass the hook with `git commit --no-verify`** — fix the underlying lint or type error instead.

### Branch protection (trunk-based, solo maintainer)

The repo uses **trunk-based development**: `main` is the single long-lived branch, and feature branches are short-lived and PR straight into `main` (squash-merged; squash-only is a GitHub repo merge setting, not part of the ruleset). There is no long-lived `dev` branch. Governance is sized for one maintainer (ADR 0003): a PR to `main` only has to pass CI. No review or commit signing is required.

There is **one ruleset**, `main`, kept as documented JSON in `.github/rulesets/main.json`. It has no bypass actors. It requires the five CI checks (`Lint`, `Typecheck`, `Test`, `Coverage`, `E2E`) to pass and be up to date, and it blocks force-pushes and deletion of `main`. Nothing applies the JSON automatically. Apply it by hand once, and re-apply it the same way after any edit. The first time, also delete the old `main: merge protection`, `main: review` and `tags: protection` rulesets on GitHub, because they still enforce review and signing until they're removed:

```sh
# create (first time)
gh api --method POST repos/{owner}/{repo}/rulesets --input .github/rulesets/main.json
# update (after editing the JSON)
gh api --method PUT repos/{owner}/{repo}/rulesets/<id> --input .github/rulesets/main.json
```

Find `<id>` with `gh api repos/{owner}/{repo}/rulesets`. The required-check names must exactly match the job `name:` values in `.github/workflows/ci.yml`, so if a job is renamed, update and re-apply the ruleset in the same change.

### TypeScript
Full conventions are loaded via the `typescript-conventions` skill (`~/.claude/skills/typescript-conventions/`). Key rules enforced by Biome:

| Rule | Enforcement |
|---|---|
| `type` not `interface` | Biome error |
| No `enum` — use `as const satisfies` | Biome error |
| `Array<T>` not `T[]` | Biome error |
| `import type` for type-only imports | Biome error |
| Named exports only | Biome error (Next.js App Router files exempted) |
| No `@ts-ignore` — use `@ts-expect-error` with description | Biome error |

Conventions that require discipline (not auto-enforced): readonly preference, boolean naming prefixes (`is`, `has`, `should`…), explicit return types on exports, `as const satisfies` for constants, null vs undefined semantics, generic `T` prefix, single-object argument pattern, prefer ts-pattern over `switch`/chained `if-else`.

### Testing philosophy

**Coverage gates logic; wiring and markup are verified by the compiler and E2E.** Write tests that are pointed and necessary — never "just to have a test." A test that asserts a component's markup or copy is brittle and tests nothing the compiler wouldn't already catch; it raises the cost of change while lowering signal.

Only `packages/rules-engine` and `packages/db` are coverage-gated (see **Coverage** above). Everything else, `apps/web` included, is tested by judgment plus the E2E suite, so there is no patch-coverage pressure to test route wiring or presentational components.

- **Test** (unit/integration): pure functions, data shaping (`lib/`), server actions and route handlers (`actions/`, `route.ts` — branching, auth, error paths), hooks, the rules engine, and components with real *behavior* (conditional rendering, state, validation, a11y semantics). Test behavior through user-observable outcomes (Testing Library) — never snapshots.
- **Don't unit-test**: `page.tsx` / `layout.tsx` / `loading.tsx` / `error.tsx` (wiring — `tsc` + `next typegen` prove the imports, E2E proves the route) or pure presentational components with no branches. Push logic out of `page.tsx` into a testable `lib/` function instead, mirroring the `get-*-data.ts` pattern.

### Package structure
- Types: PascalCase subdirectories — `src/types/HeaderAuth/`, `src/types/RuleSet/`
- Utils: camelCase subdirectories with an `index.ts` entry — `src/formatDate/index.ts`, `src/utils/cn/index.ts`
- Components (in `packages/ui`, `packages/chrome`, `apps/web/src/components`, `apps/web/src/features/*/components`): one PascalCase directory per component containing kebab-case files and a barrel — `src/components/Button/{button.tsx, button.variants.ts, index.ts}`. The `tailwind-variants` config lives in a sibling `<name>.variants.ts` only when the component has variants. Each directory is exposed via the package's wildcard exports (`./components/*` → `./src/components/*/index.ts`).
- Cross-directory imports use the package's TS path alias (e.g. `@repo/ui/utils/cn`); siblings inside the same directory use relative `./` imports.

**Filename casing is enforced by Biome's `useFilenamingConvention` rule** (per-package overrides in `biome.json`, all set to `kebab-case`). Directory casing (PascalCase for components/types, camelCase for utils) is documented above but not auto-enforced — Biome only checks filenames.

### Dependency catalog
Shared external deps (React, Next, TypeScript, `@types/*`, etc.) live in `pnpm-workspace.yaml` under `catalog:` (and named groups like `catalogs.peers`). Workspace packages reference them as `"react": "catalog:"` / `"react": "catalog:peers"`, so the version is owned in one place.

**`catalogMode: prefer`** (set in `pnpm-workspace.yaml`) makes `pnpm add` write a `catalog:` reference for any dep the catalog already owns. That is the only guard. There is no CI drift check (it was removed by ADR 0003), so a hand-edited literal version for a catalogued dep won't fail CI. Use `catalog:` when editing a `package.json` by hand. `prefer` over `strict` is deliberate: `strict` would force *every* dep into a catalog at add-time.

### Secrets & env vars (dotenvx build-time vs Vercel runtime)
Env values are managed with **dotenvx**: encrypted, git-committed `apps/web/.env.production` / `.env.development`, decrypted via `DOTENV_PRIVATE_KEY` (the gitignored `.env.keys` symlink). `dotenvx run` only injects decrypted values into the process it wraps — which on Vercel is **only the build command** (`pnpm migrate` + `next build`, both wrapped via the root `migrate` / web `with-env` scripts). Vercel does **not** run the app's `start` script for App-Router serverless/edge functions, so at **runtime** `process.env.*` is whatever Vercel injects, not the dotenvx-decrypted file. Next.js also loads `.env.production` from the function's disk at runtime for any var Vercel did not set, and it reads the file *as committed*: an encrypted value arrives as its `encrypted:…` ciphertext string, which still passes `z.string()` validation. That is why a runtime secret missing from a Vercel environment fails silently rather than crashing (verified on a preview, Dec 2026: Production-only secrets were ciphertext and `BASE_URL` was the production origin). `@repo/env/*` reads `process.env` directly at module load (no `dotenvx.get()`), so:

- **Runtime server secrets** (`DATABASE_URL`, `BETTER_AUTH_SECRET`, `BASE_URL`, `BLOB_PRIVATE_READ_WRITE_TOKEN`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `SIGNUP_ALLOWLIST`, `RESEND_*`, `CRON_SECRET`) → set as **native Vercel env vars** (Production + Preview) **and** keep in the encrypted `.env` files for local dev, CI, and the build-time migrate step. **Canonical origin:** `BASE_URL` is the single source of truth for the app's public origin; `resolveBaseUrl()` in `packages/env/src/shared.ts` resolves it (falling back to `https://${VERCEL_URL}`; on a Vercel preview, `VERCEL_BRANCH_URL` then `VERCEL_URL` override `BASE_URL`, because the production `BASE_URL` from `.env.production` would otherwise point previews at production) and both `@repo/env/app` and `@repo/env/auth` consume it. `BETTER_AUTH_URL` is an *optional* override that defaults to the resolved `BASE_URL` — set it only when better-auth's origin legitimately differs (e.g. auth on a subdomain); otherwise leave it unset (it is not kept in the `.env` files). Files live in **one private Blob store** (`BLOB_PRIVATE_READ_WRITE_TOKEN`, ADR 0002): certificate PDFs and data exports are written with the `@vercel/blob` SDK and served through short-TTL signed URLs.
- **Build-only / inlined vars** (`NEXT_PUBLIC_*` baked into the bundle at build; `SENTRY_AUTH_TOKEN`/`ORG`/`PROJECT` for source-map upload) → the encrypted `.env` files are sufficient; no Vercel runtime entry needed.
- Vercel itself stores only `DOTENV_PRIVATE_KEY_PRODUCTION` (Production **and** Preview) to decrypt the build, plus the runtime secrets above. Vercel builds every deployment with `NODE_ENV=production`, so `--convention=nextjs` loads `.env.production` for previews too; `DOTENV_PRIVATE_KEY` is not used on Vercel. Previews therefore build with production's values, except where Vercel already set a var (dotenvx does not overwrite existing env): the Neon integration's per-branch `DATABASE_URL` wins, so preview migrate/seed hit the branch database. `@dotenvx/dotenvx` is a runtime `dependency` (not a devDependency) so it is never pruned out of the build environment.

Any env var read during `next build` (which includes every `@repo/env/*`-validated var) **must** also be listed in `turbo.json` `globalEnv`, so Turbo keys its build cache on it — otherwise a value change won't bust the cache and a stale build (with stale inlined `NEXT_PUBLIC_*`) can be served. Keep `globalEnv` in sync with the `@repo/env` surface.

### Logging
`@repo/logger` is the only sanctioned logging primitive — `console.*` is banned by Biome's `noConsole` rule. Import the shared singleton or create a named sub-logger:

```ts
import { createLogger, logger } from "@repo/logger"

// Per-module sub-logger — the name becomes a structured `name` field.
const log = createLogger({ name: "notifications.dispatch" })

log.withMetadata({ status: 502 }).error("reminder email failed")
log.withError(err).error("request failed")

// Scoped logger: pass context at creation, or branch a child explicitly.
const requestLog = createLogger({ name: "api.request", context: { requestId } })
const childLog = log.child().withContext({ requestId })
```

Built on [LogLayer](https://loglayer.dev). Isomorphic via the package's `.` export conditions: the server build (`default`) uses pino (JSON in prod, pino-pretty in dev) with the level from `@repo/env/logger`; the browser build (`browser`) uses a `ConsoleTransport` and derives its level from `process.env.NODE_ENV` (never importing pino or `@repo/env`, which would throw on the client). The `logger`/`createLogger` API and default redaction are identical in both. `.withContext()` mutates its receiver; use `createLogger({ context })` or `.child()` to get a scoped logger that does not leak back onto the long-lived root. Default redact paths cover `password`, `token`, `authorization`, `cookie`, `set-cookie`, `secret` (top level and one nested level); pass `createLogger({ redact: ["apiKey"] })` to add more. Level defaults: `info` in prod, `debug` in dev.

Error reporting lives beside it at `@repo/logger/observability`: `captureException(err)` and `scopeSentry({ practitionerId, license })`. Use these instead of calling `@sentry/nextjs` directly, so identity and license context are attached in one place. They no-op when the SDK isn't initialized (e.g. in a `tsx` script). This subpath is the only part of `@repo/logger` that loads Sentry. Importing `@repo/logger` itself doesn't.

### HTTP / fetch
[Better Fetch](https://better-fetch.vercel.app/docs) is the repo's recommended HTTP client — a typed `fetch` wrapper with Standard Schema runtime validation via `output`. Recommended, not enforced: plain `fetch` is acceptable for calls that don't need typed responses. There is no global-`fetch` ban.

```ts
import { betterFetch } from "@better-fetch/fetch"
import { z } from "zod"

const widgetSchema = z.object({ id: z.string(), name: z.string() })

const { data, error } = await betterFetch("/api/widget", {
  output: widgetSchema,
  throw: false,
})

// `data` is typed as `z.infer<typeof widgetSchema>` when `error` is null.
```

Pass `throw: false` to branch on the returned `{ data, error }` tuple rather than try/catch. Log failures once at the call site through `@repo/logger` — there is no shared `onError` hook. For fire-and-forget server-to-server calls, set `retry` and `timeout` explicitly.

No package depends on it today. Add it where needed with `pnpm add @better-fetch/fetch --filter <package>`; the version is pinned in the `pnpm-workspace.yaml` catalog, so `catalogMode: prefer` writes a `catalog:` reference.

Use Better Fetch when you want typed response validation, a `{ data, error }` tuple, or built-in retry/timeout. Use plain `fetch` when you don't.

### ts-pattern
Install per-package as needed (`pnpm add ts-pattern --filter <package>`). Use `match(...).exhaustive()` wherever possible to get compile-time exhaustiveness checking.

### Next.js App Router
Default exports are required for `page.tsx`, `layout.tsx`, `error.tsx`, `loading.tsx`, `route.ts`, etc. These files are exempted from the `noDefaultExport` rule. All other files use named exports.

### CSRF / server actions
Server actions (`signOutAction`, `logCourse`, etc.) rely on Next.js 16's built-in same-origin / `Origin`-header CSRF check — the framework rejects action invocations whose `Origin` does not match the host. Do not add a custom CSRF token layer on top unless a same-origin assumption changes (e.g. exposing actions to a third-party origin, embedding in an iframe on a different domain).

### Auth bridge (BetterAuth → Practitioner)
The BetterAuth `databaseHooks` that mirror identity into the `users` Practitioner table live **inline in `apps/web/src/features/auth/auth.server.ts`**, not in `packages/auth`. They call the identity writes in `@repo/db/practitioner` (`linkPractitioner`, `updatePractitioner`, `deletePractitioner`); `createAuth(extraOptions)` accepts the hooks so the app injects them. (Issue templates that point hooks at `packages/auth/src/auth.ts` or a `syncPractitioner.ts` are inaccurate — follow the app-layer location.) The mirror and the hooks go away when identity merges into the BetterAuth `user` row (#159, phase 6).

- **Keys:** `email` is the join key for the *initial* create-sync; `betterAuthId` is the stable key for every subsequent `update`/`delete`.
- **Resilience:** every hook is wrapped so a sync failure is reported to Sentry (`captureException`) but never blocks the BetterAuth operation.
- **Deletion cascade:** `deletePractitioner` deletes the Practitioner's Course Credits, notification log, Licenses and Courses, then the Practitioner, in one transaction. It does this explicitly because the domain FKs are `ON DELETE set null` on `NOT NULL` columns.

### Import boundaries
Layered architecture is enforced by Biome's `noRestrictedImports` in `biome.json`:

- `packages/{utils,env,logger}` → may not import from `packages/{ui,chrome,auth,db}`
- `packages/ui` → may not import from `packages/chrome` or any app
- `packages/chrome` → may not import from any app
- `apps/web/src/features/**` → may not import via the `~/features/*` alias at all, and may not import from `~/app/**`

**Adding a new feature requires zero `biome.json` edits.** A single override targeting `apps/web/src/features/**` bans the `~/features/*` alias outright. This enforces two invariants in one rule:
- **No cross-feature imports** — feature B cannot reach into feature A via `~/features/a/...`.
- **Intra-feature imports use relative paths** (`./`, `../`) only — even your own feature is not reachable via `~/features/<self>/...`. Each feature stays a self-contained module accessed from the outside only through its public barrel.

`pnpm boundaries` (Turborepo's experimental `turbo boundaries`, run in the CI lint job) is a complement, not a replacement: it catches imports of packages **not declared** in a package's `package.json` dependencies — the one gap Biome's directional rules don't cover. We deliberately **do not** use its tag-based isolation rules: those would duplicate the Biome layering above, and the tagging feature is still experimental. Revisit tags only if `turbo boundaries` graduates from experimental and we want a single source of truth for layering.

---

## Agent skills

### Issue tracker

Issues live in GitHub Issues for `trroev/liscet` (via `gh`). See `docs/agents/issue-tracker.md`.

### Triage labels

Default five-role vocabulary (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`). See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: root `GLOSSARY.md` + `docs/adr/`. See `docs/agents/domain.md`.
