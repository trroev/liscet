import type { RuleSetKey } from "@repo/rules-engine/rule-sets"
import { RULE_SETS } from "@repo/rules-engine/rule-sets"
import type {
  RuleSetLicenseType,
  RuleSetState,
} from "@repo/rules-engine/types/RuleSet"
import { formatLicenseLabel } from "~/lib/license-label"

export type LicenseOptionValue = RuleSetKey

export type LicenseOption = {
  readonly label: string
  readonly licenseType: RuleSetLicenseType
  readonly state: RuleSetState
  readonly value: LicenseOptionValue
}

const isRuleSetKey = (key: string): key is LicenseOptionValue =>
  Object.hasOwn(RULE_SETS, key)

const toLicenseOption = (value: LicenseOptionValue): LicenseOption => {
  const { licenseType, state } = RULE_SETS[value]
  return {
    label: formatLicenseLabel({ licenseType, state }),
    licenseType,
    state,
    value,
  }
}

/**
 * One option per shipped Rule Set, sorted by label. Shipping a Rule Set makes
 * it selectable at onboarding with no change here.
 */
export const LICENSE_OPTIONS: ReadonlyArray<LicenseOption> = Object.keys(
  RULE_SETS
)
  .filter(isRuleSetKey)
  .map(toLicenseOption)
  .sort((a, b) => a.label.localeCompare(b.label))

export const LICENSE_OPTION_VALUES: ReadonlyArray<LicenseOptionValue> =
  LICENSE_OPTIONS.map((option) => option.value)

export const findLicenseOption = (value: string): LicenseOption | undefined =>
  LICENSE_OPTIONS.find((option) => option.value === value)
