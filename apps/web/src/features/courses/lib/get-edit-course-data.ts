import "server-only"

import { db } from "@repo/db/client"
import { forPractitioner } from "@repo/db/practitioner"
import type { CourseSuggestions } from "@repo/db/types/CourseSuggestions"
import { toCourseFormValues } from "./to-course-form-values"
import type { CourseFormValues } from "./types"

export type EditCourseData = {
  hasCertificate: boolean
  initialValues: CourseFormValues
  suggestions: CourseSuggestions
}

/**
 * Read one of the Practitioner's Courses for the edit form, with the Provider
 * and title suggestions, or `null` when they hold no such Course. Ownership is
 * enforced by `forPractitioner`.
 */
export const getEditCourseData = async ({
  courseId,
  practitionerId,
}: Readonly<{
  courseId: string
  practitionerId: string
}>): Promise<EditCourseData | null> => {
  const reads = forPractitioner({ db, practitionerId })
  const [course, suggestions] = await Promise.all([
    reads.course(courseId),
    reads.courseSuggestions(),
  ])
  if (course === null) {
    return null
  }
  return {
    hasCertificate: course.certificateBlobPathname !== null,
    initialValues: toCourseFormValues(course),
    suggestions,
  }
}
