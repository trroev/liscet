import { summarizeLicense } from "@repo/rules-engine/evaluators/summarizeLicense"
import { RULE_SETS } from "@repo/rules-engine/rule-sets"
import type { ProgressSummary } from "@repo/rules-engine/types/ProgressSummary"
import type { CourseCredit } from "../types/CourseCredit"
import type { License } from "../types/License"
import { ruleSetKeyFor } from "./rule-set-key"
import { toCreditResult } from "./to-credit-result"

type SummarizeLicenseFromRowsArgs = Readonly<{
  license: License
  creditRows: ReadonlyArray<CourseCredit>
  /** Wall-clock reference for selecting the current recurrence window. */
  today: Date
}>

/**
 * Run the rules engine's `summarizeLicense` over a License's persisted Course
 * Credits. The Renewal Cycle comes from the Rule Set. Returns `null` when no
 * Rule Set ships for the License.
 */
export const summarizeLicenseFromRows = ({
  license,
  creditRows,
  today,
}: SummarizeLicenseFromRowsArgs): ProgressSummary | null => {
  const key = ruleSetKeyFor(license)
  if (key === null) {
    return null
  }
  const ruleSet = RULE_SETS[key]
  return summarizeLicense({
    credits: creditRows.map(toCreditResult),
    license: {
      id: license.id,
      issuedAt: license.issuedAt,
      reactivationDate: license.reactivationDate,
      renewalCycleMonths: ruleSet.renewalCycleMonths,
    },
    ruleSet,
    today,
  })
}
