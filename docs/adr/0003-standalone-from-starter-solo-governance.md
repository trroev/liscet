# Standalone from `next-payload-starter`, with governance sized for a solo maintainer

liscet was forked from `next-payload-starter`, and until now reusable changes were expected to go back upstream. It also inherited governance designed for a team. liscet is now standalone and owes nothing upstream; the starter may copy from liscet if it wants to. Governance is cut to what one maintainer needs:

- One `main` ruleset: CI must pass and force-pushes are blocked. This replaces the separate merge-protection, review and tag rulesets, the `apply-rulesets` script, and the signed-commit and review requirements.
- The catalog-drift check (`check-catalog.mjs`) is removed. Instead, `catalogMode: prefer` in `pnpm-workspace.yaml` makes `pnpm add` write `catalog:` for any dependency the catalog already owns, which keeps drift out in the first place. It governs only the `pnpm add` flow: nothing fails CI on a literal version added by hand. `strict` was rejected because it forces *every* dependency into the catalog when it is added, a broader rule than this repo follows.
- Codecov gates only `packages/rules-engine`, the one place where correctness is critical. *Amended:* `packages/db` joins the gate, because it owns credit reconciliation and Practitioner scoping once Payload is replaced (#159).
- Near-empty config packages (`tsconfig`, `vitest-config`, `tailwind`, `types`, `storybook-config`, `observability`) are folded into `apps/web` or the root config. `chrome` and `ui` are folded in gradually, as their code is touched.

These controls protect against risks that come from having many contributors, which liscet doesn't have, and they cost time on every change.

## Consequences

- `turbo boundaries` rejects any import that leaves its package, so a config package with TypeScript consumers in other packages cannot land in `apps/web` or the root as-is. The fold (#163) settled as follows:
  - `tsconfig` → root `tsconfig.base.json` / `tsconfig.library.json` (JSON `extends` is not boundary-checked). The Next.js options are inlined into `apps/web/tsconfig.json`.
  - `vitest-config` → root `vitest.shared.ts`. Each package imports it under a `// @boundaries-ignore` comment. `@repo/testing` can't hold it because testing → auth → testing would be a cycle.
  - `tailwind` → `apps/web/src/styles/`. Storybook loads it from there.
  - `types` → `ActionResult` into `apps/web/src/lib`, and `HeaderAuth` into `@repo/chrome/types/HeaderAuth`, since chrome renders it.
  - `storybook-config` → `@repo/ui/storybook/preview`, because ui's own stories need it and ui can't import an app.
  - `observability` → `@repo/logger/observability`, because `auth` and `payload` call it.
  - The root files are in `turbo.json` `globalDependencies` so that editing them still busts the cache.

- The review-ruleset bypass for Renovate described in ADR 0001 no longer applies. Renovate automerge is gated only by CI.
- Biome, env validation, `@repo/logger`, E2E, migration discipline and `rules-engine` as an isolated package are kept deliberately. They pay off even for one maintainer.
