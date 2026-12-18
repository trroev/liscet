# `@repo/utils`

Pure helper functions — no React, no I/O, no env access. One utility per
camelCase directory under `src/<name>/index.ts`, imported as
`@repo/utils/<name>`. There is no barrel.

**Layer position:** foundation. May depend only on other foundation packages; see [Import boundaries](../../README.md#import-boundaries).

## Adding a utility

1. Create `src/<utilName>/index.ts` and a sibling `src/<utilName>/<util-name>.test.ts`.
2. Use named exports only.
3. Prefer [`ts-pattern`](https://github.com/gvergnaud/ts-pattern) over chained
   `if`/`switch` so exhaustiveness is checked at compile time.
