import type { EvaluatedCourse } from "@repo/rules-engine/types/EvaluatedCourse"
import type { Course } from "../types/Course"

/** Shape a persisted Course into the rules engine's input. */
export const toEvaluatedCourse = (
  course: Pick<
    Course,
    "id" | "completedAt" | "hours" | "format" | "subjectCategories" | "provider"
  >
): EvaluatedCourse => ({
  approvingBody: course.provider,
  completedAt: course.completedAt,
  courseId: course.id,
  format: course.format,
  hours: course.hours,
  subjectCategories: course.subjectCategories,
})
