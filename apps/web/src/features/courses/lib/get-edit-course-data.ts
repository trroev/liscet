import "server-only"

import type { CourseSuggestions } from "@repo/db/types/CourseSuggestions"
import type { CourseFormValues } from "./types"

import { db } from "@repo/db/client"
import { forPractitioner } from "@repo/db/practitioner"

import { toCourseFormValues } from "./to-course-form-values"

export type EditCourseData = {
  hasCertificate: boolean
  initialValues: CourseFormValues
  suggestions: CourseSuggestions
}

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
