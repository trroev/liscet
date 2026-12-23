import { describe, expect, it } from "vitest"

import { isReservedSlug } from "./index"

describe("isReservedSlug", () => {
  it("flags app-route namespaces", () => {
    expect(isReservedSlug("admin")).toBe(true)
    expect(isReservedSlug("sign-in")).toBe(true)
    expect(isReservedSlug("settings")).toBe(true)
    expect(isReservedSlug("forgot-password")).toBe(true)
    expect(isReservedSlug("reset-password")).toBe(true)
  })

  it("flags literal marketing routes that shadow a Practitioner's slug", () => {
    expect(isReservedSlug("about")).toBe(true)
    expect(isReservedSlug("pricing")).toBe(true)
    expect(isReservedSlug("contact")).toBe(true)
  })

  it("does not flag arbitrary slugs", () => {
    expect(isReservedSlug("trevor-mathiak")).toBe(false)
  })
})
