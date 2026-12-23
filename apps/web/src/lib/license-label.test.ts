import { describe, expect, it } from "vitest"

import { formatLicenseLabel } from "./license-label"

describe("formatLicenseLabel", () => {
  it("expands known state codes to full names", () => {
    expect(formatLicenseLabel({ licenseType: "LCSW", state: "CA" })).toBe(
      "California — LCSW",
    )
  })

  it("falls back to the raw code for unknown states", () => {
    expect(formatLicenseLabel({ licenseType: "LPC", state: "TX" })).toBe(
      "TX — LPC",
    )
  })
})
