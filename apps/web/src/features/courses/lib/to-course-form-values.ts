import type { Course } from "@repo/db/types/Course"
import type { SubjectCategory } from "@repo/rules-engine/types/RuleSet"
import { SUBJECT_CATEGORIES } from "@repo/rules-engine/types/RuleSet"
import type { CourseFormValues } from "./types"

const isSubjectCategory = (value: string): value is SubjectCategory =>
  (SUBJECT_CATEGORIES as ReadonlyArray<string>).includes(value)

/**
 * Prefills the course form from a saved Course. Free-form tags logged before
 * the form offered only known categories are dropped: they never earned
 * credit, and the form can no longer submit them.
 */
export const toCourseFormValues = (course: Course): CourseFormValues => ({
  approvingBody: course.approvingBody ?? "",
  completedAt: course.completedAt.toISOString().slice(0, 10),
  format: course.format,
  hours: String(course.hours),
  provider: course.provider ?? "",
  subjectCategories: course.subjectCategories.filter(isSubjectCategory),
  title: course.title,
})
