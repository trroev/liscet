# Renovate (Mend cloud app) for dependency updates

We adopt **Renovate**, hosted via the Mend GitHub App, as the single tool for keeping both npm packages and GitHub Actions current — replacing the Actions-only `dependabot.yml`, which is deleted. The deciding factor is that most shared deps are versioned once in `pnpm-workspace.yaml` under `catalog:` / `catalogs.peers`, and Renovate has native pnpm-catalog support that Dependabot lacks; consolidating on one bot also gives a single dependency dashboard across the 19-package monorepo.

## Considered options

- **Dependabot** — already half-configured here, no new service, but effectively blind to the pnpm catalog, so it would leave the majority of shared deps unmanaged. Rejected on catalog support.
- **`taze`** (scheduled workflow) — catalog-aware and dead simple, but one bulk PR with no per-group automerge, no vulnerability alerts, and no dashboard. Rejected on control/visibility.
- **Renovate / Mend cloud app** — chosen.

## Consequences

- **Automerge is gated only by CI.** *(Updated by ADR 0003.)* Originally, `main: review` required an approving review, so the Renovate app needed a `pull_request` bypass on that ruleset, and signed commits were satisfied because Mend commits through GitHub's API. ADR 0003 replaced the review, merge-protection and tag rulesets with a single `main` ruleset (`.github/rulesets/main.json`) that requires no review and no signing and has no bypass actors. Renovate needs no special access, and an automerge lands only once the required CI checks pass.
- **Automerge is scoped to what the suite can vouch for.** Testing tooling (minor/patch) and GitHub Actions (minor/patch) automerge; Storybook automerges patch-only (SB 10.3.6 has broken CSF factory globalTypes before). Everything that can change generated types, the DB schema, or runtime behavior — the `payload`/`@payloadcms/**` group, the `drizzle`/`pg` group, the React/Next peers, and runtime singles — always waits for a human, because a Payload bump can regenerate the committed `payload-types.ts` (failing the `git diff` gate) or require a migration.
- **`postUpdateOptions: ["pnpmDedupe"]` is required for our pnpm catalog.** Without it, Renovate can commit a `pnpm-lock.yaml` whose `catalogs:` snapshot isn't fully re-resolved against `pnpm-workspace.yaml`, so CI's `pnpm install --frozen-lockfile` fails with `ERR_PNPM_LOCKFILE_CONFIG_MISMATCH`. Forcing a `pnpm dedupe` after each update makes Renovate re-resolve the whole lockfile (matching what a local `pnpm install` produces). This first surfaced when the initial security backlog bumped `pnpm` itself (10.33.2 → 10.34.5) across stacked branches.
