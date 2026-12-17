import { describe, expect, it } from "vitest"

/**
 * Regression test for the BASE_URL collision. Vite reserves BASE_URL and
 * injects "/" into process.env when a Vitest config loads, which fails the URL
 * schema in `@repo/env/app`. `sharedConfig` in the root
 * `vitest.shared.ts` overrides it with a valid placeholder URL; this locks the
 * override in.
 */
describe("shared Vitest env override", () => {
  it("exposes BASE_URL as a parseable URL inside the Vitest process", () => {
    expect(process.env.BASE_URL).toBe("http://localhost:3000")
    expect(() => new URL(process.env.BASE_URL ?? "")).not.toThrow()
  })
})
