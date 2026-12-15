import type { CourseCreditResult } from "@repo/rules-engine/types/CourseCreditResult"
import type { CourseCredit } from "../types/CourseCredit"

export const toCreditResult = (row: CourseCredit): CourseCreditResult => ({
  approvingBody: row.approvingBody,
  completedAt: row.completedAt,
  courseId: row.courseId,
  creditedCategories: row.creditedCategories,
  creditedHours: row.creditedHours,
  evaluatedAt: row.evaluatedAt,
  format: row.format,
  licenseId: row.licenseId,
  ruleSetVersion: row.ruleSetVersion,
})
