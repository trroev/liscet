import "server-only"

import { db } from "@repo/db/client"
import { forPractitioner } from "@repo/db/practitioner"
import type { CourseCreditWithLicense } from "@repo/db/types/CourseCredit"
import { toCourseView } from "./to-course-view"
import type { CoursesData } from "./types"

/**
 * Read every course a practitioner has logged, newest completion first, along
 * with the Course Credits each course earned per license. Ownership is
 * enforced by `forPractitioner`.
 */
export const getCoursesData = async (
  practitionerId: string
): Promise<CoursesData> => {
  const data = forPractitioner({ db, practitionerId })

  const courses = await data.courses()
  const credits = await data.creditsForCourses(
    courses.map((course) => course.id)
  )

  const creditsByCourse = new Map<string, Array<CourseCreditWithLicense>>()
  for (const credit of credits) {
    const existing = creditsByCourse.get(credit.courseId) ?? []
    existing.push(credit)
    creditsByCourse.set(credit.courseId, existing)
  }

  return {
    courses: courses.map((course) =>
      toCourseView({
        course,
        credits: creditsByCourse.get(course.id) ?? [],
      })
    ),
  }
}
