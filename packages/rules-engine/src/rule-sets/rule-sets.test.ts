import { describe, expect, it } from "vitest"
import { RULE_SETS } from "./index"

describe("RULE_SETS", () => {
  it.each(Object.entries(RULE_SETS))(
    "keys %s by its rule set's state and license type",
    (key, ruleSet) => {
      expect(key).toBe(`${ruleSet.state}-${ruleSet.licenseType}`)
    }
  )
})
