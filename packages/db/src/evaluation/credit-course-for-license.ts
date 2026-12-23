import type { RuleSetKey } from "@repo/rules-engine/rule-sets"
import type { CourseCreditResult } from "@repo/rules-engine/types/CourseCreditResult"
import type { Course } from "../types/Course"
import type { License } from "../types/License"

import { evaluateCourse } from "@repo/rules-engine/evaluators/evaluateCourse"
import { RULE_SETS } from "@repo/rules-engine/rule-sets"

import { ruleSetKeyFor } from "./rule-set-key"
import { toEvaluatedCourse } from "./to-evaluated-course"

export type CreditToPersist = CourseCreditResult &
  Readonly<{ ruleSetKey: RuleSetKey }>

type CreditCourseForLicenseArgs = Readonly<{
  license: License
  course: Course
  evaluatedAt: Date
}>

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
