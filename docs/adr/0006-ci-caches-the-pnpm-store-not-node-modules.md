# CI caches the pnpm store, not `node_modules`

The shared setup action (`tooling/github/setup`) uses `actions/setup-node` with `cache: pnpm`. That caches pnpm's content-addressable store, keyed on the lockfile. On a warm store, `pnpm install --frozen-lockfile --prefer-offline` makes no network requests and only links packages into `node_modules`.

`node_modules` itself is deliberately not cached. In a pnpm monorepo it is a large web of symlinks plus the `.pnpm` virtual store. Its cache-save step contended across the parallel CI jobs and was measured stalling CI. Caching the store gives most of the speedup without that contention.

## Consequences

- Every job still runs `pnpm install`. It is fast because the store is warm, but it is never skipped.
- Re-adding a `node_modules` cache, for example through `actions/cache`, reintroduces the stall. Measure it first.
