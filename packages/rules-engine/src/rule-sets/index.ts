import type { RuleSet } from "@repo/rules-engine/types/RuleSet"

import { caLcswRuleSet } from "@repo/rules-engine/rule-sets/ca-lcsw"
import { ctLicswRuleSet } from "@repo/rules-engine/rule-sets/ct-licsw"
import { maLicswRuleSet } from "@repo/rules-engine/rule-sets/ma-licsw"
import { miLmswCRuleSet } from "@repo/rules-engine/rule-sets/mi-lmsw-c"

export const RULE_SETS = {
  "CA-LCSW": caLcswRuleSet,
  "MA-LICSW": maLicswRuleSet,
  "MI-LMSW-C": miLmswCRuleSet,
  "CT-LICSW": ctLicswRuleSet,
} as const satisfies Record<string, RuleSet>

export type RuleSetKey = keyof typeof RULE_SETS

export const isRuleSetKey = (key: string): key is RuleSetKey =>
  Object.hasOwn(RULE_SETS, key)
