import type { CourseCreditResult } from "@repo/rules-engine/types/CourseCreditResult"
import type {
  ApprovingBody,
  CourseFormat,
  SubjectCategory,
} from "@repo/rules-engine/types/RuleSet"
import type { CourseCredit } from "../types/CourseCredit"

export const toCreditResult = (row: CourseCredit): CourseCreditResult => ({
  approvingBody: row.approvingBody as ApprovingBody | null,
  completedAt: row.completedAt,
  courseId: row.courseId,
  creditedCategories: row.creditedCategories as ReadonlyArray<SubjectCategory>,
  creditedHours: row.creditedHours,
  evaluatedAt: row.evaluatedAt,
  format: row.format as CourseFormat,
  licenseId: row.licenseId,
  ruleSetVersion: row.ruleSetVersion,
})
