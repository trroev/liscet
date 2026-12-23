import { describe, expect, it } from "vitest"

import { licenseFields } from "./license-fields"

describe("licenseFields.licenseOption", () => {
  it("accepts a shipped Rule Set key", () => {
    expect(licenseFields.licenseOption.safeParse("CT-LICSW").success).toBe(true)
  })

  it("rejects a license type with no shipped Rule Set", () => {
    const result = licenseFields.licenseOption.safeParse("TX-LPC")

    expect(result.success).toBe(false)
    expect(result.error?.issues[0]?.message).toBe(
      "Select a state and license type.",
    )
  })
})
