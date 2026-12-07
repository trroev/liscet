# Standalone from `next-payload-starter`, with governance sized for a solo maintainer

liscet was forked from `next-payload-starter`, and until now reusable changes were expected to go back upstream. It also inherited governance designed for a team. liscet is now standalone and owes nothing upstream; the starter may copy from liscet if it wants to. Governance is cut to what one maintainer needs:

- One `main` ruleset: CI must pass and force-pushes are blocked. This replaces the separate merge-protection, review and tag rulesets, the `apply-rulesets` script, and the signed-commit and review requirements.
- The catalog-drift check (`check-catalog.mjs`) is removed.
- Codecov gates only `packages/rules-engine`, the one place where correctness is critical.
- Near-empty config packages (`tsconfig`, `vitest-config`, `tailwind`, `types`, `storybook-config`, `observability`) are folded into `apps/web` or the root config. `chrome` and `ui` are folded in gradually, as their code is touched.

These controls protect against risks that come from having many contributors, which liscet doesn't have, and they cost time on every change.

## Consequences

- The review-ruleset bypass for Renovate described in ADR 0001 no longer applies. Renovate automerge is gated only by CI.
- Biome, env validation, `@repo/logger`, E2E, migration discipline and `rules-engine` as an isolated package are kept deliberately. They pay off even for one maintainer.
