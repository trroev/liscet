# liscet — Claude Working Guide

Liscet is a continuing-education (CEU) credit tracker for licensed practitioners: it records licenses and their renewal cycles, logs courses with certificate PDFs, surfaces upcoming deadlines, and sends renewal reminders. It is **not** a substitute for verifying compliance with a practitioner's state board (see `/legal/disclaimer`).

Liscet is a standalone product (ADR 0003): tooling, conventions and architecture decisions are owned here. Record a significant decision as an ADR in `docs/adr/`.

**Stack:** Next.js 16 (App Router) · Postgres (Neon) via Drizzle · better-auth · Tailwind v4 · Base UI · TanStack Form · Turborepo + pnpm workspaces · Biome · Vitest · Storybook

## Read before you touch

- **Naming a domain concept:** `GLOSSARY.md`.
- **Writing or reviewing code, or deciding whether a test is worth writing:** `CODING_STANDARDS.md`.
- **Building or restyling UI:** `docs/design.md`.
- **Credit evaluation or a Rule Set:** `packages/rules-engine/README.md`.
- **The database schema or a migration:** `packages/db/README.md`.
- **Adding or reading an env var:** `packages/env/README.md`. Runtime secrets must also be native Vercel vars, or production silently gets ciphertext.
- **Logging or error reporting:** `packages/logger/README.md`. `console.*` is banned.
- **Next.js code:** the relevant page in `apps/web/node_modules/next/dist/docs/`.
- **`turbo.json`, package scripts or CI:** `node_modules/turbo/docs/README.md`, then `tooling/github/README.md`.
- **Branch protection or renaming a CI job:** `.github/rulesets/README.md`.

## Commands and gates

`pnpm lint` / `pnpm format` (deliberately not a turbo task; the checks `lint` runs are in `package.json`), `pnpm knip` (unused files, exports and dependencies; config in `knip.json`), `pnpm typecheck`, `pnpm test`, `pnpm e2e` (wraps dotenvx; the package is `@repo/e2e`), `pnpm coverage`.

- **Pre-commit hook** runs `biome check --write` on staged files, then `turbo run typecheck --affected`. Never bypass it with `--no-verify`; fix the error.
- **Migrations:** after editing `packages/db/src/schema`, run `pnpm --filter @repo/db db:generate` and commit the migration with the change. `src/schema/migrations.test.ts` fails CI on uncovered schema drift.
- **Coverage:** Codecov gates only `packages/rules-engine` and `packages/db`; the rules live in `codecov.yml`.
- **Env files:** `apps/web/.env.*` are dotenvx-encrypted and `.env.keys` holds private keys. Ask the user before reading keys or editing those files; auto mode blocks it.

## Workspace

- pnpm only (`pnpm add`, never `npm install`). Shared deps live in the `pnpm-workspace.yaml` catalog; `catalogMode: prefer` writes `catalog:` on `pnpm add`. Use `catalog:` when hand-editing a `package.json`; nothing in CI catches a literal version.
- Each package's `vitest.config.ts` merges the root `vitest.shared.ts` under a `// @boundaries-ignore` comment. Test helpers live in `packages/testing`, except the PGlite harness in `packages/db/src/testing`.
- Tailwind design tokens and utilities live in `apps/web/src/styles/`; Storybook's CSF-factories `preview` lives in `@repo/ui/storybook/preview`.
- Root `tsconfig.*.json` and `vitest.shared.ts` are turbo `globalDependencies`: editing them busts every cache.
- Package layering is enforced by `pnpm boundaries` through Turborepo tags in each package's `turbo.json` and allow lists in the root `turbo.json`; app and feature paths by Biome (`noRestrictedImports` and the plugin in `tooling/biome/`). A new feature under `apps/web/src/features/` needs no `biome.json` edit.
- The BetterAuth `user` row *is* the Practitioner; every domain FK is `ON DELETE CASCADE` on `user.id`.
- `.claude/skills/` is managed by the `skills` CLI and pinned in `skills-lock.json`; never edit a skill by hand. Add with `pnpm exec skills add <owner/repo> --skill <name> -a claude-code --copy -y --no-gitignore`; update with `pnpm exec skills update -p -y`, which also writes an unused, gitignored copy to `.agents/skills/`.

## Agent skills

- **Issue tracker:** GitHub Issues for `trroev/liscet` via `gh`. See `docs/agents/issue-tracker.md`.
- **Triage labels:** `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.
- **Domain docs:** root `GLOSSARY.md` + `docs/adr/`. See `docs/agents/domain.md`.
