import { defineConfig } from "vitest/config"

/**
 * Base Vitest config every package merges via `mergeConfig`.
 *
 * Vite reserves `BASE_URL` as its public base path and injects "/" into
 * `process.env` whenever a Vitest config loads. "/" is not a valid URL, so any
 * module reading `BASE_URL` through `@repo/env/app` (required) or
 * `@repo/env/fetch` (optional) would throw at module-eval time under test.
 * `test.env` overrides it with a valid placeholder that satisfies both slices.
 * A package may still override `test.env.BASE_URL` when a test exercises
 * base-URL behavior. `apps/web/test/base-url-env.test.ts` guards the override.
 */
export const sharedConfig = defineConfig({
  test: {
    environment: "node",
    globals: true,
    passWithNoTests: true,
    env: { BASE_URL: "http://localhost:3000" } satisfies Record<string, string>,
  },
})
