import type { License } from "@repo/payload/payload-types"
import type { RuleSetKey } from "@repo/rules-engine/rule-sets"
import { RULE_SETS } from "@repo/rules-engine/rule-sets"

/**
 * Resolve a License's `(state, licenseType)` pair to the key of its shipped
 * rule set, or `null` when no rule set ships for that pair. Mirrors
 * `ruleSetKeyFor` in `@repo/db/evaluation` until the evaluation hooks move
 * there (#159).
 */
export const ruleSetKeyFor = (license: License): RuleSetKey | null => {
  const key = `${license.state}-${license.licenseType}`
  return key in RULE_SETS ? (key as RuleSetKey) : null
}
