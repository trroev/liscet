import type { RuleSetKey } from "@repo/rules-engine/rule-sets"
import { RULE_SETS } from "@repo/rules-engine/rule-sets"
import type { License } from "../types/License"

/**
 * Resolve a License's `(state, licenseType)` pair to the key of its shipped
 * Rule Set, or `null` when none ships for that pair.
 */
export const ruleSetKeyFor = ({
  state,
  licenseType,
}: Pick<License, "state" | "licenseType">): RuleSetKey | null => {
  const key = `${state}-${licenseType}`
  return key in RULE_SETS ? (key as RuleSetKey) : null
}
