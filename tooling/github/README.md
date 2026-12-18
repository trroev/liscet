# `tooling/github`

GitHub Actions composite actions used by [`.github/workflows/ci.yml`](../../.github/workflows/ci.yml).
The workflow file itself is intentionally thin — each job calls one composite
action so the steps for that job live next to the script they run.

## Layout

```
tooling/github/
├── setup/                  # Common: pnpm + Node + frozen-lockfile install
└── ci/
    ├── lint/               # pnpm lint, boundaries, knip
    ├── typecheck/          # pnpm typecheck --affected
    ├── test/               # pnpm test --affected
    ├── coverage/           # pnpm coverage --affected + rules-engine/db Codecov uploads
    └── e2e/                # Playwright against a built apps/web
```

## `setup/`

`uses: ./tooling/github/setup` — pinned `pnpm/action-setup` + `setup-node`
(reads `.nvmrc`, pnpm cache) + `pnpm install --frozen-lockfile`. Every CI job
calls this first so installs and Node versions stay identical across jobs.

## `ci/lint/`

Three checks in one job:

- `pnpm lint` — every check in the root `lint` script, run once across the
  repo. It is deliberately *not* a turbo task: no package defines a `lint` script
  and `turbo.json` has no `lint` entry.
- `pnpm boundaries` — Turborepo's `turbo boundaries`, enforcing the package
  layering tags in `turbo.json` and catching imports of packages **not
  declared** in a `package.json`. Biome's `noRestrictedImports` covers the app
  and feature path rules.
- `pnpm knip` — [knip](https://knip.dev), configured in `knip.json`. The first
  pass finds unused files, exports, dependencies and catalog entries. The second
  (`--production`) finds files that only tests use; its `!`-prefixed `project`
  patterns leave out test and tooling code and the `packages/ui` components.
  Packages set `entry: []` because knip otherwise trusts `src/index.ts` and
  misses an unused one. Unused exported types are not reported. An ignore that is
  no longer needed fails the check.

## `ci/typecheck/`, `ci/test/`, `ci/coverage/`

In `turbo.json`, `typecheck` depends on a `transit` node (`["^transit"]`),
not `^typecheck`. `tsc --noEmit` on a JIT consumer reads dependency *source*,
not built output, so typechecks run in parallel while a dependency-source
change still busts the cache. Keep it that way.

All three call `--affected` so they only re-run packages whose source (or
dependency source) changed since the merge base. The root `test` script runs
the `scripts/` tests first, whatever `--affected` selects: they belong to no
workspace package, so turbo has no task for them. `SKIP_ENV_VALIDATION=true`
is set for the typecheck job so nothing that evaluates `@repo/env` needs real
credentials. The coverage job uploads
`packages/rules-engine/coverage/lcov.info` and `packages/db/coverage/lcov.info`,
under the `rules-engine` and `db` flags. They are the only packages with a
`coverage` script (ADR 0003), and each upload is skipped when `--affected`
didn't run that package. `codecov.yml` holds the gate (`patch: 80%`,
`project: auto`) and `carryforward: true`, so a skipped upload reuses the
previous value instead of counting as a regression.

## `ci/e2e/`

Caches Playwright browsers by `pnpm-lock.yaml` hash, then runs `@repo/e2e`
against `apps/web`. See
[`apps/e2e/README.md`](../../apps/e2e/README.md) for the suite layout.

`SKIP_ENV_VALIDATION=1` is set on the `E2E` step. CI has no dotenvx private
key, and Playwright passes its environment on to the `apps/web` server it
builds and starts, so `@repo/env` skips validation there too. The workflow
sets the variables the suite exercises (database, BetterAuth, Google OAuth).

## Remote caching

The workflow propagates `TURBO_TOKEN` (secret) and `TURBO_TEAM` (variable) so
turbo can use Vercel Remote Cache when configured. Both are optional — when
absent, turbo logs "Remote caching disabled" and falls back to local caching.
See the root README's "Remote caching" section for setup steps.
