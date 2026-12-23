import { describe, expect, it } from "vitest"

import { ruleSetKeyFor } from "./rule-set-key"

describe("ruleSetKeyFor", () => {
  it("resolves a shipped state + license type to its Rule Set key", () => {
    expect(ruleSetKeyFor({ licenseType: "LCSW", state: "CA" })).toBe("CA-LCSW")
  })

  it("returns null when no Rule Set ships for the pair", () => {
    expect(ruleSetKeyFor({ licenseType: "LICSW", state: "CA" })).toBeNull()
  })
})
