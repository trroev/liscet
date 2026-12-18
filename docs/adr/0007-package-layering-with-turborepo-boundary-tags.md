# Package layering with Turborepo boundary tags

Which workspace packages a package may depend on is enforced by Turborepo boundary tags, not Biome. `utils`, `env` and `logger` are tagged `foundation`, `ui` is tagged `ui` and `rules-engine` is tagged `rules-engine`, each in the package's own `turbo.json`. The root `turbo.json` gives each tag an allow list, and `pnpm boundaries` (run in the CI lint job) rejects anything not on it.

Biome's `noRestrictedImports` listed banned packages instead, so every new package was allowed until someone added it to each list. #274, #278 and #279 each patched one gap of that kind. An allow list rejects a new package by default. It also covers `devDependencies` and packages reached through another package, which an import ban in one package's files does not.

Biome keeps the rules tags can't express: app and feature paths, and Next.js and React in `rules-engine`.

## Consequences

- Turborepo marks boundaries as experimental, and a Turborepo update could change or drop tag checking. Nothing tests that the tags still reject violations, so after a Turborepo update that touches boundaries, check by hand that a disallowed dependency (such as `@repo/db` in `packages/rules-engine/package.json`) still fails `pnpm boundaries`.
- A package without a tag has no limits of its own. Deleting a layered package's `turbo.json`, or its tag, removes its limits without any check failing.
- Go back to Biome bans, or another tool, if Turborepo removes or breaks tag checking, or if a layering rule is needed that allow lists can't express.
