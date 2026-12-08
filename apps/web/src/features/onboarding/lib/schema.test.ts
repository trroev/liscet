import { describe, expect, it } from "vitest"
import { onboardingFields } from "./schema"

describe("onboardingFields.licenseOption", () => {
  it("accepts a shipped Rule Set key", () => {
    expect(onboardingFields.licenseOption.safeParse("CT-LICSW").success).toBe(
      true
    )
  })

  it("rejects a license type with no shipped Rule Set", () => {
    const result = onboardingFields.licenseOption.safeParse("TX-LPC")

    expect(result.success).toBe(false)
    expect(result.error?.issues[0]?.message).toBe(
      "Select a state and license type."
    )
  })
})
