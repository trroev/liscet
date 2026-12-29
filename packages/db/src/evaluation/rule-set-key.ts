import type { RuleSetKey } from "@repo/rules-engine/rule-sets"
import type { License } from "../types/License"

import { isRuleSetKey } from "@repo/rules-engine/rule-sets"

export const ruleSetKeyFor = ({
  state,
  licenseType,
}: Pick<License, "state" | "licenseType">): RuleSetKey | null => {
  const key = `${state}-${licenseType}`
  return isRuleSetKey(key) ? key : null
}
