import { evaluateCourse } from "@repo/rules-engine/evaluators/evaluateCourse"
import { RULE_SETS } from "@repo/rules-engine/rule-sets"
import type { Course } from "../types/Course"
import type { License } from "../types/License"
import { ruleSetKeyFor } from "./rule-set-key"
import { toEvaluatedCourse } from "./to-evaluated-course"

/** A Course Credit as the evaluation service writes it. */
export type CreditToPersist = Readonly<{
  courseId: string
  licenseId: string
  creditedHours: number
  creditedCategories: ReadonlyArray<string>
  evaluatedAt: Date
  completedAt: Date
  format: string
  approvingBody: string | null
  ruleSetKey: string
  ruleSetVersion: number
}>

type CreditCourseForLicenseArgs = Readonly<{
  license: License
  course: Course
  evaluatedAt: Date
}>

/**
 * Evaluate one Course against one License and shape the result for
 * persistence. Returns `null` when no Rule Set ships for the License or the
 * Course earns no credit. The renewal cycle comes from the Rule Set: the
 * License's own `renewalCycleMonths` is ignored, as it defaults to 24 months
 * even where the Rule Set says otherwise (CT 12, MI 36).
 */
export const creditCourseForLicense = ({
  license,
  course,
  evaluatedAt,
}: CreditCourseForLicenseArgs): CreditToPersist | null => {
  const key = ruleSetKeyFor(license)
  if (key === null) {
    return null
  }
  const result = evaluateCourse({
    course: toEvaluatedCourse(course),
    evaluatedAt,
    license: { expiresAt: license.expiresAt, id: license.id },
    ruleSet: RULE_SETS[key],
  })
  if (result === null) {
    return null
  }
  return { ...result, ruleSetKey: key }
}
