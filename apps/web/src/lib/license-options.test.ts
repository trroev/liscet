import { RULE_SETS } from "@repo/rules-engine/rule-sets"
import { describe, expect, it } from "vitest"

import { LICENSE_OPTIONS } from "./license-options"

describe("LICENSE_OPTIONS", () => {
  it("offers one option per shipped Rule Set, valued by its key", () => {
    expect(LICENSE_OPTIONS.map((option) => option.value).sort()).toEqual(
      Object.keys(RULE_SETS).sort(),
    )
  })

  it.each([
    { label: "California — LCSW", value: "CA-LCSW" },
    { label: "Connecticut — LICSW", value: "CT-LICSW" },
    { label: "Massachusetts — LICSW", value: "MA-LICSW" },
    { label: "Michigan — LMSW-C", value: "MI-LMSW-C" },
  ])("labels $value as $label", ({ label, value }) => {
    expect(LICENSE_OPTIONS).toContainEqual(
      expect.objectContaining({ label, value }),
    )
  })

  it("lists options alphabetically by label", () => {
    const labels = LICENSE_OPTIONS.map((option) => option.label)

    expect(labels).toEqual([...labels].sort((a, b) => a.localeCompare(b)))
  })
})
