import type { RuleSet } from "@repo/rules-engine/types/RuleSet"
import { describe, expect, it } from "vitest"
import { RULE_SETS } from "./index"

const partlyOverlap = ([a, b]: readonly [
  ReadonlyArray<string>,
  ReadonlyArray<string>,
]): boolean => {
  const shared = a.filter((value) => b.includes(value)).length
  return shared > 0 && shared < a.length && shared < b.length
}

const pairsOf = (
  groups: ReadonlyArray<ReadonlyArray<string>>
): Array<readonly [ReadonlyArray<string>, ReadonlyArray<string>]> =>
  groups.flatMap((group, index) =>
    groups.slice(index + 1).map((other) => [group, other] as const)
  )

describe("RULE_SETS", () => {
  it.each(Object.entries(RULE_SETS))(
    "keys %s by its rule set's state and license type",
    (key, ruleSet) => {
      expect(key).toBe(`${ruleSet.state}-${ruleSet.licenseType}`)
    }
  )

  it.each<[string, RuleSet]>(Object.entries(RULE_SETS))(
    "keeps the max caps of each kind in %s separate or nested",
    (_key, ruleSet) => {
      const cappedFormats = ruleSet.formatConstraints
        .filter((constraint) => constraint.kind !== "min-hours")
        .map((constraint) => constraint.formats)
      const cappedBodies = ruleSet.approvingBodyCaps.map(
        (cap) => cap.approvingBodies
      )

      expect(pairsOf(cappedFormats).filter(partlyOverlap)).toEqual([])
      expect(pairsOf(cappedBodies).filter(partlyOverlap)).toEqual([])
    }
  )
})
