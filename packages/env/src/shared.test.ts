import { afterEach, describe, expect, it, vi } from "vitest"

import { resolveBaseUrl } from "./shared"

const resolveWith = (vars: Record<string, string | undefined>): unknown => {
  vi.stubEnv("BASE_URL", undefined)
  vi.stubEnv("VERCEL_ENV", undefined)
  vi.stubEnv("VERCEL_URL", undefined)
  vi.stubEnv("VERCEL_BRANCH_URL", undefined)
  for (const [key, value] of Object.entries(vars)) {
    vi.stubEnv(key, value)
  }
  resolveBaseUrl()
  return process.env.BASE_URL
}

describe("resolveBaseUrl", () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it("keeps an absolute BASE_URL", () => {
    expect(resolveWith({ BASE_URL: "https://liscet.app" })).toBe(
      "https://liscet.app",
    )
  })

  it("adds a scheme and drops a trailing slash from a bare host", () => {
    expect(resolveWith({ BASE_URL: "liscet.app/" })).toBe("https://liscet.app")
  })

  it("falls back to VERCEL_URL when BASE_URL is unset", () => {
    expect(resolveWith({ VERCEL_URL: "liscet-abc.vercel.app" })).toBe(
      "https://liscet-abc.vercel.app",
    )
  })

  it("leaves BASE_URL unset when nothing provides an origin", () => {
    expect(resolveWith({})).toBeUndefined()
  })

  it("uses the branch URL on a preview, over the production BASE_URL", () => {
    expect(
      resolveWith({
        BASE_URL: "https://liscet.app",
        VERCEL_ENV: "preview",
        VERCEL_URL: "liscet-abc.vercel.app",
        VERCEL_BRANCH_URL: "liscet-git-feat-x.vercel.app",
      }),
    ).toBe("https://liscet-git-feat-x.vercel.app")
  })

  it("uses the deployment URL on a preview without a branch URL", () => {
    expect(
      resolveWith({
        BASE_URL: "https://liscet.app",
        VERCEL_ENV: "preview",
        VERCEL_URL: "liscet-abc.vercel.app",
      }),
    ).toBe("https://liscet-abc.vercel.app")
  })

  it("keeps BASE_URL in production even when Vercel URLs are present", () => {
    expect(
      resolveWith({
        BASE_URL: "https://liscet.app",
        VERCEL_ENV: "production",
        VERCEL_URL: "liscet-abc.vercel.app",
        VERCEL_BRANCH_URL: "liscet-git-main.vercel.app",
      }),
    ).toBe("https://liscet.app")
  })
})
