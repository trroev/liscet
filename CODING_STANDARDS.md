# Coding standards

Judgement calls a reviewer checks in a diff. Anything mechanical is already enforced by Biome (`biome.json`), `tsc`, `turbo boundaries` or the pre-commit hook; this file covers what those cannot.

## TypeScript

Biome already rejects `interface`, `enum`, `Array<T>` and `ReadonlyArray<T>`, generic parameters without a `T` prefix (`Item` instead of `TItem`), value imports used only as types, default exports outside App Router files, `export *`, casts TypeScript can't check, effects that set state straight away, environment variables missing from `turbo.json`, promises nobody handles, functions with more than three parameters, and `@ts-ignore`. Check the rest by eye:

- `readonly` on props, parameters and data that is not mutated.
- Booleans named with `is` / `has` / `should` / `can`.
- Explicit return types on exported functions.
- `as const satisfies` for constant objects and lookup tables.
- A closed list of values that several modules share is declared once, as an `as const satisfies` array. Types, `pgEnum`s, schemas and options derive from it, and per-value data is a map checked with `satisfies Record<TheUnion, …>`. A subset with its own meaning, such as a Rule Set's `acceptedFormats`, stays its own list.
- `null` means "deliberately empty"; `undefined` means "not provided".
- A promise is marked `void` only when something else handles its failure, and a failure a Practitioner needs to know about reaches the screen.
- Functions with more than one parameter take a single object argument, even when an issue's acceptance criteria show a positional signature.
- Branching on a union uses ts-pattern `match(...).exhaustive()` rather than `switch` or chained `if`/`else`. Install it per package (`pnpm add ts-pattern --filter <package>`).

## Testing

Coverage gates logic; the compiler and E2E verify wiring and markup. Only `packages/rules-engine` and `packages/db` are coverage-gated, so nothing else is under pressure to test for its own sake.

- **Test:** pure functions, data shaping (`lib/`), server actions and route handlers (branching, auth, error paths), hooks, the rules engine, and components with real behaviour (conditional rendering, state, validation). Assert user-observable outcomes with Testing Library, never snapshots.
- **Flag as superfluous:** tests of `page.tsx` / `layout.tsx` / `loading.tsx` / `error.tsx`, of pure presentational components, or that assert markup, copy, a11y attributes or prop passthrough on a component with no branches. Logic found in a `page.tsx` belongs in a testable `lib/get-*-data.ts`.

## Placement and naming

- Components (`packages/ui`, `packages/chrome`, `apps/web/src/components`, `apps/web/src/features/*/components`): one PascalCase directory per component holding kebab-case files and an `index.ts` barrel, e.g. `Button/{button.tsx, button.variants.ts, index.ts}`. A `<name>.variants.ts` exists only when the component has `tailwind-variants` variants.
- Types: a shape that other modules' non-test code imports gets a PascalCase directory (`src/types/RuleSet/`). A type used only by its own function and tests is exported from that function's module (`EvaluatedLicense` in `evaluateCourse/index.ts`). Utils: camelCase directories with an `index.ts` (`src/formatDate/index.ts`).
- Imports across directories use the package's path alias (`@repo/ui/utils/cn`); siblings in one directory use `./`. Inside `apps/web/src/features/<name>`, imports stay relative; other code imports a feature's modules by path (`~/features/auth/components/SignInForm`).
- Domain concepts use the names in `GLOSSARY.md`.
- A README records what the directory and `package.json` can't show. Flag hand-kept lists of exports, components or packages: they go stale. A table or tree is fine when its entries explain something the directory and `package.json` can't show.

## Runtime conventions

- Logging goes through `@repo/logger`. A request- or job-scoped logger is made with `createLogger({ context })` or `.child()`, never by calling `.withContext()` on a long-lived logger (it mutates the receiver). Errors are reported with `captureException` / `scopeSentry` from `@repo/logger/observability`, not `@sentry/nextjs` directly.
- HTTP calls that need a typed response use Better Fetch (`@better-fetch/fetch`) with an `output` schema and `throw: false`, logging failures once at the call site. Plain `fetch` is fine otherwise.
- Server actions rely on Next.js's built-in `Origin` check for CSRF. A custom CSRF token layer is out of scope unless actions are exposed to another origin.
- A new Practitioner field is a BetterAuth `additionalFields` entry in `createAuth` (`packages/auth/src/index.ts`) with `input: false`, written through `@repo/db/practitioner`. There is no mirror table.
- No comments, JSDoc included. Say it in a name, a type or a test; record a decision as an ADR in `docs/adr/` and a hack as an issue. `pnpm comments` (part of `pnpm lint`) enforces this against `comments-baseline.json`, which only ratchets down: after deleting comments run `pnpm comments:ratchet`, and never raise a count. Tool directives (`biome-ignore`, `@ts-expect-error`, `@vitest-environment`, `@boundaries-ignore`, `@__PURE__`) are exempt.
- Icons come from `@remixicon/react` (`Ri*`), never hand-written SVG components.
